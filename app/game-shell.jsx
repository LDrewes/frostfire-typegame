"use client";

import {useEffect} from "react";

const scripts = ["campaign","dialogue","minigames","staging","scene","persistence","tempo","game"];
let engine;

function startEngine() {
  engine ??= scripts.reduce((ready, name) => ready.then(() => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/" + name + ".js";
    script.onload = resolve;
    script.onerror = reject;
    document.body.append(script);
  })), Promise.resolve());
  return engine;
}

export default function Game() {
  useEffect(() => {
    startEngine().catch(() => {
      document.querySelector("#save-status").textContent = "Het spel kon niet laden. Herlaad om opnieuw te proberen.";
    });
  }, []);

  return (
    <div id="game-shell" inert>

<header className="top">
  <div className="top-inner">
    <button className="brand" data-nav="home"><span className="brand-icon" aria-hidden="true">❄</span><span>FROSTFIRE<small>THE CHRISTMAS GAMES</small></span></button>
    <nav aria-label="Spelmenu">
      <button className="nav active" data-nav="home"><span aria-hidden="true">◇</span> Avontuur</button>
      <button className="nav" data-nav="map"><span aria-hidden="true">⌘</span> Wereldkaart</button>
      <button className="nav" data-nav="tempo"><span aria-hidden="true">ϟ</span> Tempo</button>
      <button className="nav" data-nav="stats"><span aria-hidden="true">♜</span> Prestaties</button>
    </nav>
    <div className="top-actions"><button id="daily-gift" className="icon daily-gift" type="button" aria-label="Dagbonus" title="Dagbonus">🎁</button>
      <button id="player-switch" className="outline" data-nav="players">Spelers</button>
      <button id="sound" className="icon" aria-label="Muziek aanzetten" title="Muziek aanzetten">♫</button>
      <button className="icon" data-nav="settings" aria-label="Instellingen" title="Instellingen">⚙</button>
      <button className="profile" data-nav="gear" title="Uitrusting" aria-label="Uitrusting">❄</button>
    </div>
  </div>
</header>
<main>
<section id="home">
  <div className="hero" id="hero" data-world="0">
    <canvas id="scene" aria-hidden="true"></canvas>
    <div className="scenic-shade"></div>
    <div id="hero-copy" className="hero-copy">
      <div id="chapter" className="chapter"><span>◆</span> HOOFDSTUK 1</div>
      <h1 id="world-title">Het bevroren<br/>dorp</h1>
      <p id="world-story">Het Winterhart is gestolen. Volg Vonk door het besneeuwde dorp en ontdek het vuur dat in je vingers schuilt.</p>
      <button id="launch" className="primary"><span aria-hidden="true">▶</span> Start avontuur</button>
    </div>
    <div id="hero-location" className="location"><span>◈</span> WINTERWERELD <b>01 / 05</b></div>
    <section id="mission-ending" className="mission-ending" aria-labelledby="ending-title" hidden>
      <div className="ending-caption">
        <div id="ending-mission" className="eyebrow"></div>
        <h2 id="ending-title"></h2>
        <p id="ending-story"></p>
        <button id="ending-next" className="primary">Bekijk resultaat</button>
      </div>
    </section>
    <div id="arena" hidden>
      <div className="arena-hud"><div><small id="arena-world"></small><h2 id="arena-title"></h2></div><button id="pause" className="outline">Pauze <kbd>Esc</kbd></button></div>
      <div className="battle-info">
        <section className="mission-hud" aria-label="Missiedoel en voortgang">
          <div className="mission-hud-top"><span id="objective"></span><strong id="mission-percent"></strong></div>
          <div id="mission-steps" className="mission-steps" aria-hidden="true"></div>
          <div className="mission-hud-bottom"><span id="mission-round"></span><span id="mission-route"></span></div>
        </section>
        <div id="combo" className="combo-hud" data-tier="0">
          <span className="combo-icon" aria-hidden="true">✦</span>
          <div><strong id="combo-count"></strong><small id="combo-note"></small></div>
        </div>
      </div>
      <div className="typing-panel" id="typing-panel">
        <div className="typing-top"><span id="action-label"></span><span id="beat-cue" hidden><span aria-hidden="true">●</span> MAAT</span><span id="live-score"></span></div>
        <div id="prompt-text" role="group" aria-label="Typeopdracht"></div>
        <div id="typing-help-slot"></div>
        <div id="typing-feedback" aria-live="polite"></div>
      </div>
    </div>
  </div>
  <div className="dashboard">
    <section className="mission-area">
      <div className="section-head"><div><div className="eyebrow"><span aria-hidden="true">◈</span> JOUW REIS</div><h2 id="mission-heading">Missies</h2></div><button className="outline maplink" data-nav="map">Wereldkaart <span aria-hidden="true">↗</span></button></div>
      <div id="chapter-progress" className="chapter-progress"></div>
      <div id="missions" className="missions"></div>
    </section>
    <aside className="guide">
      <div className="guide-head"><div className="dog-avatar" aria-hidden="true"><canvas id="dog-portrait" width="56" height="56"></canvas></div><div><div className="eyebrow">JOUW GIDS</div><h2>Vonk het hondje</h2></div></div>
      <p id="coach">‘Voel de ribbeltjes op <strong>F</strong> en <strong>J</strong>. Daar horen je wijsvingers. Niet spieken — je vingers kunnen dit!’</p>
      <div id="guide-help-slot">
        <div id="typing-help">
          <div id="keyboard" aria-label="QWERTY-toetsenbord met vingerzones"></div>
          <div className="keyboard-foot"><div id="keyboard-key"></div><button id="hint-toggle" className="outline" type="button" hidden>Toetsenhulp tonen</button></div>
        </div>
      </div>
    </aside>
  </div>
</section>
</main>
<footer><span>❄ &nbsp; FROSTFIRE</span><div className="save-notice"><span id="save-status">Spel laden…</span><button id="retry-save" className="outline" type="button" hidden>Opnieuw opslaan</button></div></footer>
<dialog id="dialog" aria-labelledby="dialog-title">
  <div className="dialog-shell">
    <div className="dialog-head"><div><div id="dialog-kicker" className="eyebrow"></div><h2 id="dialog-title"></h2></div><button id="close" className="icon" aria-label="Sluiten">×</button></div>
    <div id="dialog-content"></div>
  </div>
</dialog>

    </div>
  );
}
