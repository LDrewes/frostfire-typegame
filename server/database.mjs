import {createHash, randomInt} from "node:crypto";
import {mkdirSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";
import items from "../lib/daily-items.json" with {type:"json"};
import {tempoLevels, tempoPassages} from "../lib/tempo-passage.mjs";

const catalog = new Map(items.map(item => [item.id, item]));
const passagesById = new Map(Object.entries(tempoPassages).flatMap(([level, passages]) =>
  passages.map(passage => [passage.id, {...passage, level}])
));
const timezone = "Europe/Amsterdam";
const calendar = new Intl.DateTimeFormat("en-GB", {timeZone: timezone, year:"numeric", month:"2-digit", day:"2-digit"});

export class GameError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function gameDay(now = new Date()) {
  const parts = Object.fromEntries(calendar.formatToParts(now).map(part => [part.type, part.value]));
  return parts.year+"-"+parts.month+"-"+parts.day;
}

const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const profileId = id => typeof id === "string" && /^(original|p-[a-f0-9]{32}|import-[a-f0-9]{32})$/.test(id);

function checkProfile(id) {
  if (!profileId(id)) throw new GameError(400,"Ongeldig profiel.");
}

function serialize(record) {
  if (!object(record) || record.version !== 1 || !Number.isInteger(record.next) || record.next < 0 ||
      !object(record.gear) || typeof record.gear.name !== "string" || record.gear.name.length > 18 ||
      !object(record.settings) || !Array.isArray(record.history) || !Array.isArray(record.rewards) ||
      !["keys","pairs","results","records","minigames"].every(key => object(record[key])) ||
      (record.run !== null && !object(record.run))) {
    throw new GameError(400,"Dit profielbestand is niet geldig.");
  }
  const json = JSON.stringify(record);
  if (Buffer.byteLength(json) > 1024*1024) throw new GameError(413,"Dit profielbestand is te groot.");
  return json;
}

export function openGameDatabase(path = process.env.FROSTFIRE_DB_PATH ?? resolve("data/frostfire.sqlite")) {
  if (path !== ":memory:") mkdirSync(dirname(resolve(path)), {recursive:true});
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      save_json TEXT NOT NULL,
      revision INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS game_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS daily_claims (
      profile_id TEXT NOT NULL REFERENCES profiles(id),
      day TEXT NOT NULL,
      item_id TEXT NOT NULL,
      PRIMARY KEY (profile_id, day)
    );
    CREATE TABLE IF NOT EXISTS daily_level_clears (
      profile_id TEXT NOT NULL REFERENCES profiles(id),
      day TEXT NOT NULL,
      PRIMARY KEY (profile_id, day)
    );
    CREATE TABLE IF NOT EXISTS tempo_attempts (
      profile_id TEXT NOT NULL REFERENCES profiles(id),
      attempt_id TEXT NOT NULL,
      passage_id TEXT NOT NULL,
      completed_at TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      errors INTEGER NOT NULL,
      PRIMARY KEY (profile_id, attempt_id)
    );
    CREATE INDEX IF NOT EXISTS tempo_attempts_profile
      ON tempo_attempts (passage_id, profile_id, completed_at);
  `);
  const transaction = action => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = action();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };

  function daily(id, now) {
    const day = gameDay(now);
    const claims = db.prepare("SELECT day,item_id FROM daily_claims WHERE profile_id = ? ORDER BY day").all(id);
    const levelCleared = db.prepare("SELECT 1 FROM daily_level_clears WHERE profile_id = ? AND day = ?").get(id,day);
    const latestTempo = db.prepare("SELECT MAX(completed_at) AS completed_at FROM tempo_attempts WHERE profile_id = ? AND completed_at <= ?")
      .get(id,now.toISOString()).completed_at;
    return {
      day, timezone,
      eligible: !!levelCleared || (!!latestTempo && gameDay(new Date(latestTempo)) === day),
      claimed: catalog.get(claims.find(claim => claim.day === day)?.item_id) ?? null,
      items: [...new Set(claims.map(claim => claim.item_id))].map(item => catalog.get(item)).filter(Boolean)
    };
  }

  function tempoResult({attempt_id, passage_id, completed_at, duration_ms, errors}) {
    const passage = passagesById.get(passage_id);
    const characters = passage.text.length;
    return {
      attemptId: attempt_id,
      passageId: passage_id,
      title: passage.title,
      level: passage.level,
      completedAt: completed_at,
      durationMs: duration_ms,
      wpm: (characters / 5) * 60000 / duration_ms,
      accuracy: characters / (characters + errors) * 100
    };
  }

  return {
    list() {
      const now = new Date();
      const profiles = db.prepare("SELECT * FROM profiles ORDER BY rowid").all().map(row => ({
        id:row.id, record:JSON.parse(row.save_json), revision:row.revision, daily:daily(row.id,now)
      }));
      const selected = db.prepare("SELECT value FROM game_settings WHERE key = 'profile'").get()?.value;
      return {profiles, selected:profiles.some(profile => profile.id === selected) ? selected : profiles[0]?.id ?? null};
    },
    save(id, revision, record, now = new Date()) {
      checkProfile(id);
      if (!Number.isInteger(revision) || revision < 0) throw new GameError(400,"Ongeldige opslagversie.");
      const json = serialize(record);
      return transaction(() => {
        const current = db.prepare("SELECT revision,save_json FROM profiles WHERE id = ?").get(id);
        // A save may have committed even if the browser did not receive the response.
        if (current?.save_json === json) return {revision:current.revision};
        if ((current?.revision ?? 0) !== revision) throw new GameError(409,"Dit profiel is gewijzigd in een ander venster. Herlaad om verder te spelen.");
        const next = revision+1;
        db.prepare("INSERT INTO profiles VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET save_json=excluded.save_json,revision=excluded.revision")
          .run(id,json,next);
        const previous = current && JSON.parse(current.save_json);
        const replayCleared = Number.isSafeInteger(record.lastReplayClearAt) &&
          record.lastReplayClearAt > 0 && record.lastReplayClearAt !== previous?.lastReplayClearAt;
        if (previous && (record.next > previous.next || replayCleared)) {
          db.prepare("INSERT OR IGNORE INTO daily_level_clears VALUES (?, ?)").run(id,gameDay(now));
        }
        return {revision:next};
      });
    },
    select(id) {
      checkProfile(id);
      if (!db.prepare("SELECT 1 FROM profiles WHERE id = ?").get(id)) throw new GameError(404,"Dit profiel bestaat niet.");
      db.prepare("INSERT INTO game_settings VALUES ('profile', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(id);
    },
    importProfiles(entries) {
      if (!Array.isArray(entries) || !entries.length || entries.length > 50) throw new GameError(400,"Selecteer een Frostfire-export met maximaal 50 profielen.");
      const records = entries.map(entry => {
        const {id,record} = entry ?? {};
        if (typeof id !== "string" || id.length > 80) throw new GameError(400,"Dit importbestand is niet geldig.");
        const json = serialize(record);
        const fingerprint = createHash("sha256").update(id+"\0"+json).digest("hex").slice(0,32);
        return ["import-"+fingerprint,json];
      });
      return transaction(() => {
        const statement = db.prepare("INSERT OR IGNORE INTO profiles VALUES (?, ?, 1)");
        return records.reduce((added,[id,json]) => added + Number(statement.run(id,json).changes),0);
      });
    },
    daily(id, now = new Date()) {
      checkProfile(id);
      return daily(id,now);
    },
    claim(id, now = new Date()) {
      checkProfile(id);
      return transaction(() => {
        if (!db.prepare("SELECT 1 FROM profiles WHERE id = ?").get(id)) throw new GameError(404,"Maak eerst een profiel aan.");
        const current = daily(id,now);
        if (current.claimed) return {...current,alreadyClaimed:true};
        if (!current.eligible) throw new GameError(403,"Haal vandaag een level of rond een tempochallenge af om je dagbonus te openen.");
        const owned = new Set(current.items.map(item => item.id));
        const unseen = items.filter(item => !owned.has(item.id));
        const pool = unseen.length ? unseen : items;
        const item = pool[randomInt(pool.length)];
        db.prepare("INSERT INTO daily_claims VALUES (?, ?, ?)").run(id,current.day,item.id);
        return {...daily(id,now),alreadyClaimed:false};
      });
    },
    tempo(id, level = "normal") {
      checkProfile(id);
      if (!Object.hasOwn(tempoPassages,level)) throw new GameError(400,"Ongeldige moeilijkheidsgraad.");
      const passages = tempoPassages[level];
      const lengths = JSON.stringify(Object.fromEntries(passages.map(passage=>[passage.id,passage.text.length])));
      const history = db.prepare(`
        SELECT * FROM tempo_attempts
        WHERE passage_id IN (SELECT key FROM json_each(?)) AND profile_id = ?
        ORDER BY completed_at DESC, rowid DESC
      `).all(lengths,id);
      const leaderboard = db.prepare(`
        WITH scores AS (
          SELECT attempts.*, attempts.rowid AS attempt_order,
            passage.value * 12000.0 / duration_ms AS wpm,
            passage.value * 100.0 / (passage.value + errors) AS accuracy
          FROM tempo_attempts AS attempts
          JOIN json_each(?) AS passage ON passage.key = attempts.passage_id
        ), ranked AS (
          SELECT *, ROW_NUMBER() OVER (
            PARTITION BY profile_id ORDER BY wpm DESC, accuracy DESC, completed_at, attempt_order
          ) AS place
          FROM scores
        )
        SELECT ranked.*, json_extract(profiles.save_json, '$.gear.name') AS name
        FROM ranked JOIN profiles ON profiles.id = ranked.profile_id
        WHERE place = 1 ORDER BY wpm DESC, accuracy DESC, completed_at, profile_id LIMIT 10
      `).all(lengths);
      return {
        levels: tempoLevels,
        passages,
        history: history.map(tempoResult),
        leaderboard: leaderboard.map(row => ({...tempoResult(row), name: row.name || "Speler", own: row.profile_id === id}))
      };
    },
    saveTempo({id, attemptId, passageId, text, durationMs, errors}, now = new Date()) {
      checkProfile(id);
      const passage = passagesById.get(passageId);
      if (typeof attemptId !== "string" || !/^[a-f0-9]{32}$/.test(attemptId) ||
          !passage || text !== passage.text ||
          !Number.isSafeInteger(durationMs) || durationMs < 1 ||
          !Number.isSafeInteger(errors) || errors < 0) {
        throw new GameError(400,"Deze tempopoging is niet geldig.");
      }
      if (!db.prepare("SELECT 1 FROM profiles WHERE id = ?").get(id)) throw new GameError(404,"Maak eerst een profiel aan.");
      // Reusing an attempt ID after a lost response must not add another score.
      db.prepare(`
        INSERT INTO tempo_attempts VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(profile_id, attempt_id) DO NOTHING
      `).run(id,attemptId,passageId,now.toISOString(),durationMs,errors);
      return tempoResult(db.prepare("SELECT * FROM tempo_attempts WHERE profile_id = ? AND attempt_id = ?").get(id,attemptId));
    },
    close() {db.close();}
  };
}

export function database() {
  globalThis.frostfireDatabase ??= openGameDatabase();
  return globalThis.frostfireDatabase;
}
