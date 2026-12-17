import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {openGameDatabase, gameDay} from "./database.mjs";
import {tempoPassage, tempoPassages} from "../lib/tempo-passage.mjs";

const save = (name, next = 0) => ({
  version:1,next,gear:{name},settings:{},history:[],rewards:[],keys:{},pairs:{},results:{},records:{},minigames:{},run:null
});
const secondProfile = "p-"+"a".repeat(32);

test("profiles and claimed gifts survive reopening SQLite", () => {
  const directory = mkdtempSync(join(tmpdir(),"frostfire-"));
  const file = join(directory,"test.sqlite");
  let store;
  try {
    store = openGameDatabase(file);
    store.save("original",0,save("Noor",5));
    store.save(secondProfile,0,save("Mika"));
    store.select(secondProfile);
    const day = new Date("2026-12-17T15:00:00Z");
    store.save(secondProfile,1,save("Mika",1),day);
    const gift = store.claim(secondProfile,day).claimed;
    store.close();
    store = openGameDatabase(file);
    assert.deepEqual(store.list().profiles.map(profile=>profile.record.next),[5,1]);
    assert.equal(store.list().selected,secondProfile);
    assert.equal(store.daily("original",day).eligible,false);
    assert.equal(store.daily("original",day).claimed,null);
    assert.equal(store.daily(secondProfile,day).claimed.id,gift.id);
    assert.equal(store.claim(secondProfile,day).alreadyClaimed,true);
  } finally {
    store?.close();
    rmSync(directory,{recursive:true,force:true});
  }
});

test("one surprise per profile and Dutch calendar date", () => {
  const store = openGameDatabase(":memory:");
  try {
    store.save("original",0,save("Noor"));
    const before = new Date("2026-07-14T21:59:59Z");
    const after = new Date("2026-07-14T22:00:00Z");
    assert.equal(gameDay(before),"2026-07-14");
    assert.equal(gameDay(after),"2026-07-15");
    assert.equal(store.daily("original",before).eligible,false);
    assert.throws(()=>store.claim("original",before),{status:403});
    store.save("original",1,{...save("Noor"),rounds:1},before);
    assert.equal(store.daily("original",before).eligible,false);
    store.save("original",2,save("Noor",1),before);
    const first = store.claim("original",before);
    assert.equal(store.claim("original",before).claimed.id,first.claimed.id);
    assert.equal(store.daily("original",after).eligible,false);
    assert.throws(()=>store.claim("original",after),{status:403});
    store.save("original",3,{...save("Noor",1),lastReplayClearAt:after.getTime()},after);
    const next = store.claim("original",after);
    assert.notEqual(next.claimed.id,first.claimed.id);
    assert.equal(next.items.length,2);
  } finally {store.close();}
});

test("a completed tempo challenge unlocks only that profile on that day", () => {
  const store = openGameDatabase(":memory:");
  try {
    const before = new Date("2026-07-14T21:59:59Z");
    const after = new Date("2026-07-14T22:00:00Z");
    store.save("original",0,save("Noor"));
    store.save(secondProfile,0,save("Mika"));
    const attempt = {
      id:"original", attemptId:"b".repeat(32), passageId:tempoPassage.id,
      text:tempoPassage.text, durationMs:60000, errors:10
    };
    assert.throws(()=>store.saveTempo({...attempt,text:""},before),{status:400});
    assert.equal(store.daily("original",before).eligible,false);
    store.saveTempo(attempt,before);
    assert.ok(store.claim("original",before).claimed);
    assert.throws(()=>store.claim(secondProfile,before),{status:403});
    store.saveTempo(attempt,after);
    assert.equal(store.daily("original",after).eligible,false);
    store.saveTempo({...attempt,attemptId:"c".repeat(32)},after);
    assert.ok(store.claim("original",after).claimed);
  } finally {store.close();}
});

test("stale writes cannot overwrite another window, and an exact retry is safe", () => {
  const store = openGameDatabase(":memory:");
  try {
    assert.equal(store.save("original",0,save("Noor")).revision,1);
    assert.equal(store.save("original",1,save("Noor",2)).revision,2);
    assert.equal(store.save("original",1,save("Noor",2)).revision,2);
    assert.throws(()=>store.save("original",1,save("Noor",1)),{status:409});
    assert.equal(store.list().profiles[0].record.next,2);
  } finally {store.close();}
});

test("an export can be imported without replacing another profile", () => {
  const store = openGameDatabase(":memory:");
  try {
    store.save("original",0,save("Nieuw",1));
    const backup = [{id:"original",record:save("Oud",7)}];
    assert.equal(store.importProfiles(backup),1);
    assert.equal(store.importProfiles(backup),0);
    assert.deepEqual(store.list().profiles.map(profile=>profile.record.next),[1,7]);
  } finally {store.close();}
});

test("tempo scores persist, retries do not duplicate them, and only the best attempt ranks per profile", () => {
  const directory = mkdtempSync(join(tmpdir(),"frostfire-tempo-"));
  const file = join(directory,"test.sqlite");
  let store = openGameDatabase(file);
  const attempt = {
    id:"original", attemptId:"a".repeat(32), passageId:tempoPassage.id,
    text:tempoPassage.text, durationMs:60000, errors:1
  };
  const date = new Date("2026-12-17T15:00:00Z");
  try {
    assert.deepEqual(store.tempo("original").history,[]);
    assert.throws(()=>store.saveTempo(attempt,date),{status:404});
    store.save("original",0,save("Noor"));
    store.save(secondProfile,0,save("Mika"));
    assert.throws(()=>store.saveTempo({...attempt,text:"Niet af"},date),{status:400});
    const first = store.saveTempo(attempt,date);
    assert.equal(first.completedAt,date.toISOString());
    assert.equal(first.wpm,tempoPassage.text.length/5);
    assert.ok(first.accuracy < 100);
    assert.deepEqual(store.saveTempo(attempt,new Date()),first);
    store.saveTempo({...attempt,attemptId:"b".repeat(32),durationMs:50000},new Date("2026-12-18T15:00:00Z"));
    store.saveTempo({...attempt,id:secondProfile,durationMs:50000,errors:0},date);
    store.close();
    store = openGameDatabase(file);
    const {leaderboard,history} = store.tempo("original");
    assert.deepEqual(leaderboard.map(row=>[row.name,row.own,row.durationMs]),[["Mika",false,50000],["Noor",true,50000]]);
    assert.deepEqual(history.map(row=>row.durationMs),[50000,60000]);
    assert.equal(store.tempo(secondProfile).history.length,1);
    assert.equal(store.list().profiles[0].record.next,0);
  } finally {
    store.close();
    rmSync(directory,{recursive:true,force:true});
  }
});

test("tempo compares different passages by WPM, with separate scores for each difficulty", () => {
  const store = openGameDatabase(":memory:");
  try {
    store.save("original",0,save("Noor"));
    store.save(secondProfile,0,save("Mika"));
    const [,short,long] = tempoPassages.easy;
    const finish = (id,attemptKey,passage,durationMs) => store.saveTempo({
      id, attemptId:attemptKey.repeat(32), passageId:passage.id, text:passage.text, durationMs, errors:0
    });
    finish("original","a",short,58000);
    finish(secondProfile,"b",long,60000);
    finish("original","c",tempoPassages.hard[0],55000);
    const easy = store.tempo("original","easy");
    assert.deepEqual(easy.leaderboard.map(row=>row.name),["Mika","Noor"]);
    assert.equal(easy.history[0].passageId,short.id);
    assert.deepEqual(easy.passages,tempoPassages.easy);
    assert.equal(store.tempo("original","hard").leaderboard[0].name,"Noor");
    assert.deepEqual(store.tempo("original").history,[]);
    assert.throws(()=>store.tempo("original","constructor"),{status:400});
  } finally {store.close();}
});
