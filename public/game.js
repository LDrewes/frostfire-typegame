"use strict";

const $ = selector => document.querySelector(selector);
const {worlds,kinds,stages,bonus,zones} = Campaign;
const defaults = {music:false,sfx:true,rhythm:true,animations:!matchMedia("(prefers-reduced-motion: reduce)").matches,difficulty:"normal",hints:"auto"};
const fresh = () => ({version:1,next:0,rounds:0,keys:{},pairs:{},results:{},history:[],records:{},minigames:{},rewards:[],settings:{...defaults},gear:{outfit:"winter",shoes:"winter",skin:"medium",name:"",nameConfirmed:false},run:null});
const nameLimit = 18;
let activeProfile = "original";
let data = fresh();
let run = null;
let stage = null;
let anchor = 0;
let lastTarget = 0;
let lastHit = 0;
let openTime = 0;
let audioContext;
let nextBeat = 0;
let beatStart = 0;
let beatIndex = 0;
let downbeat = 0;
let pressedShifts = new Set();
let stopDialogue = null;
let mini = null;
let endingResult = null;
const masteryTarget = .95;
const tempoTarget = .85;

function normalizeProfile(raw) {
  if(raw?.version!==1||!Number.isInteger(raw.next)||raw.next<0||raw.next>stages.length)return fresh();
  const clean={...fresh(),...raw,settings:{...defaults,...raw.settings},gear:{...fresh().gear,...raw.gear}};
  clean.gear.name=raw.gear?.nameConfirmed||raw.gear?.name!=="Nova"?cleanPlayerName(raw.gear?.name):"";
  clean.rewards=clean.rewards.map(reward=>reward==="Sterrenvos"?bonus.reward:reward);
  clean.rounds=raw.rounds===1?1:0;
  const checkpoint=clean.run;
  if(checkpoint && (!stages[checkpoint.id] || checkpoint.id!==clean.next ||
    !Array.isArray(checkpoint.waves) || !checkpoint.waves.length ||
    checkpoint.waves.some(wave=>typeof wave!=="string"||!wave.length||[...wave].some(char=>!Campaign.allowed(char,stages[checkpoint.id].pool))) ||
    !checkpoint.waves[checkpoint.wave]?.[checkpoint.pos])) clean.run=null;
  return clean;
}

function save() {
  return Persistence.save(activeProfile,data);
}

function renderSaveStatus() {
  const entry=Persistence.profiles.get(activeProfile);
  $("#save-status").textContent=entry?.error?"● "+entry.error:
    entry?.saving?"● Voortgang opslaan…":"● Voortgang opgeslagen op deze server";
  $("#retry-save").hidden=!entry?.error||entry.conflict;
}

function button(name,action,className="outline") {
  const b=document.createElement("button");
  b.className=className;b.textContent=name;b.addEventListener("click",action);
  return b;
}

function el(tag,content,className) {
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(content!==undefined)node.textContent=content;
  return node;
}

function appendText(parent,text) {parent.append(el("p",text));}
function cleanPlayerName(value) {
  return typeof value==="string"?value.trim().replace(/\s+/g," ").slice(0,nameLimit):"";
}
function playerNameField() {
  const field=el("input");
  field.name="playerName";
  field.maxLength=nameLimit;
  field.autocomplete="nickname";
  field.value=data.gear.name;
  field.className="name-field";
  return field;
}
function setPlayerName(value) {
  const name=cleanPlayerName(value);
  if(!name)return false;
  data.gear.name=name;
  data.gear.nameConfirmed=true;
  save();
  renderCoach();
  renderPlayerButton();
  return true;
}
function area() { return stages[data.next]?.world ?? worlds.length-1; }
function done(stage) {return stage.id==="bonus" ? !!data.results.bonus : stage.id<data.next;}
function available(stage) {return stage.id==="bonus"?data.rewards.includes("Verborgen toegift"):stage.id<=data.next;}
function current() {return stages[data.next]??stages.at(-1);}
function statsGood(report) {return report.good/Math.max(1,report.good+report.bad);}
function pct(value) {return Math.floor(value*100)+"%";}
function keyStat(key) {return data.keys[key]??{good:0,bad:0,rt:0};}
function finale() {return stage?.id===stages.length-1;}
function storyCue() {return Staging.cue(stage,run.wave,run.waves.length);}
function beatMode() {return !!run&&tempoSection()&&data.settings.rhythm&&storyCue().action==="rhythm";}
function paceReady() {
  return !!stage && (done(stage)||data.rounds>0||stage.keys==="");
}
function tempoSection() {return paceReady()&&(run.wave%2===1||finale()&&run.wave>=2);}
function targetWpm() {
  const previous=data.history.findLast(entry=>entry.id===stage.id&&statsGood(entry)>=masteryTarget)?.wpm??22;
  return Math.round(Math.max(8,Math.min(30,previous*.85)));
}

function home() {
  const playing=!!run;
  const ending=!!endingResult;
  const worldIndex=playing?stage.world:ending?endingResult.item.world:area();
  const world=worlds[worldIndex];
  const hero=$("#hero");
  const slot=$(playing?"#typing-help-slot":"#guide-help-slot");
  if($("#typing-help").parentElement!==slot)slot.append($("#typing-help"));
  $("#hint-toggle").hidden=!playing;
  hero.dataset.world=worldIndex;
  hero.classList.toggle("playing",playing);
  hero.classList.toggle("cinematic",ending);
  $(".dashboard").inert=ending;
  $("#hero-copy").hidden=playing||ending;
  $("#hero-location").hidden=playing||ending;
  $("#mission-ending").hidden=!ending;
  $("#arena").hidden=!playing;
  if(!playing&&!ending) {
    $("#chapter").lastChild.textContent=" HOOFDSTUK "+(worldIndex+1);
    $("#world-title").replaceChildren(...world.lines.flatMap((line,index)=>index?[document.createElement("br"),line]:[line]));
    $("#world-story").textContent=data.next===stages.length?world.end:world.story;
    $("#launch").lastChild.textContent=data.run?" Hervat missie":data.next===0?" Start avontuur":data.next===stages.length?" Speel de finale opnieuw":" Vervolg avontuur";
    $("#hero-location b").textContent=String(worldIndex+1).padStart(2,"0")+" / 05";
    Scene.show(worldIndex,data.settings,sceneGear());
  }
  renderCards(worldIndex);
  updateSoundButton();
  renderPlayerButton();
  renderGiftButton();
  renderCoach();
  if(playing) renderRun();
}

function renderCards(index) {
  const container=$("#missions");
  container.replaceChildren();
  const roster=stages.filter(item=>item.world===index);
  const completed=roster.filter(done).length;
  const overview=$("#chapter-progress");
  const summary=el("div",undefined,"chapter-progress-summary");
  summary.append(el("strong",worlds[index].name),el("span",completed+" van "+roster.length+" missies voltooid"));
  const trail=el("div",undefined,"chapter-trail");
  trail.setAttribute("aria-hidden","true");
  for(const item of roster){
    const state=done(item)?"done":item.id===data.next?"current":"locked";
    const step=el("span",state==="done"?"✓":state==="current"?"◆":"·","chapter-step "+state);
    step.title=item.title;
    trail.append(step);
  }
  overview.replaceChildren(summary,trail);
  if(index===4&&available(bonus))roster.push(bonus);
  for(const item of roster) {
    const complete=done(item);
    const active=item.id===data.next;
    const locked=!available(item);
    const checkpoint=active&&data.run?.id===item.id?data.run:null;
    const roundProgress=checkpoint?Math.floor(checkpoint.good/checkpoint.waves.reduce((total,wave)=>total+wave.length,0)*100):0;
    const card=button("",()=>brief(item),"mission "+(complete?"completed":active?"current":locked?"locked":"available"));
    card.disabled=locked;
    if(active)card.setAttribute("aria-current","step");
    const top=el("span",undefined,"mission-top");
    const glyph=el("span",kinds[item.kind][1],"mission-glyph");
    glyph.setAttribute("aria-hidden","true");
    top.append(glyph,el("span",kinds[item.kind][0].toUpperCase(),"mission-type"));
    const progress=el("span",undefined,"mission-card-progress");
    const status=el("span",undefined,"mission-card-status");
    const badge=complete?"✓ Voltooid":active?(checkpoint?"◆ Hervatten":"◆ Volgende missie"):locked?"🔒 Vergrendeld":"Beschikbaar";
    status.append(el("span",badge,"mission-badge"));
    if(item.id!=="bonus"){
      const rounds=complete?2:active?data.rounds:0;
      const track=el("span",undefined,"mission-round-track");
      track.setAttribute("aria-hidden","true");
      for(let i=0;i<2;i++){
        const segment=el("span",undefined,i<rounds?"earned":i===rounds&&active?"next":"");
        if(i===rounds&&active)segment.style.setProperty("--round-fill",roundProgress+"%");
        track.append(segment);
      }
      status.append(el("span",rounds+"/2 rondes","mission-round-count"));
      progress.append(track);
    }
    progress.append(status);
    card.append(top,el("strong",item.title),progress);
    if(complete){
      const miniStars=data.minigames[item.id]??0;
      const miniLine=el("span",undefined,"mission-card-extra");
      const stars=el("span","★".repeat(miniStars)+"☆".repeat(3-miniStars),"mission-stars");
      stars.setAttribute("aria-label",miniStars+" van 3 sterren");
      miniLine.append(el("span",miniStars?"Minigame":"Minigame spelen"),stars);
      card.append(miniLine);
    }else if(active){
      const extra=checkpoint?roundProgress+"% van je huidige ronde":item.keys?"Toetsen: "+keyList(item.keys):"Herhaling & avontuur";
      card.append(el("span",extra,"mission-card-extra"));
    }
    container.append(card);
  }
  const tempoCard=button("",Tempo.open,"mission available tempo-card");
  const tempoTop=el("span",undefined,"mission-top");
  const icon=el("span","ϟ","mission-glyph");
  icon.setAttribute("aria-hidden","true");
  tempoTop.append(icon,el("span","BONUSLEVEL","mission-type"));
  tempoCard.append(tempoTop,el("strong","Tempochallenge"),el("span","Direct speelbaar","mission-badge"));
  container.append(tempoCard);
}
function keyList(keys) {
  return (keys.match(/⇧[LR]|./g)??[]).map(Campaign.label).join(" · ");
}
function taughtPool() {
  return run?stage.pool:stages[data.next-1]?.pool??"fj";
}
function hintEnabled() {
  if(run?.manualHint!==undefined)return run.manualHint;
  return data.settings.hints==="always" || (data.settings.hints==="auto" && (!run || !!stage.keys&&data.rounds===0&&!run.replay || run.misses>=2));
}
function renderCoach() {
  const coach=$("#coach");
  const pool=taughtPool();
  const target=run?.waves[run.wave]?.[run.pos];
  const hint=hintEnabled();
  const weak=Object.entries(data.keys).filter(([key,score])=>Campaign.allowed(key,pool)&&score.bad>=2)
    .sort((a,b)=>a[1].good/Math.max(1,a[1].good+a[1].bad)-b[1].good/Math.max(1,b[1].good+b[1].bad))[0]?.[0];
  const greeting=data.gear.name?"Welkom, "+data.gear.name+"! ":"";
  const message=!run ? (data.next===0 ? "‘"+greeting+"Voel de ribbeltjes op F en J. Daar horen je wijsvingers. Niet spieken — je vingers kunnen dit!’":
    weak ? "‘"+Campaign.label(weak)+" komt vaker terug in je volgende missie. Breng je vingers na elke beweging terug naar de basisrij.’":"‘Vingers terug op de basisrij, blik vooruit. Je hoeft echt niet sneller te zijn dan Vonk.’") :
    run.misses>=2 ? "‘Rustig. Probeer "+Campaign.instructions(target)+". De wereld wacht wel even.’" :
    run.chain>=15 ? "‘Mooie reeks, "+data.gear.name+"! Ontspan je schouders en land steeds weer op de basisrij.’" :
    run.wave===0 && run.pos<5 ? "‘Zoek de ribbeltjes op F en J. Voel je ze? Dáár is thuis.’" :
    "‘Na elke aanslag terug naar de basisrij: A S D F en J K L ;. Ik kijk wel uit voor lawines.’";
  coach.textContent=message;
  const board=$("#keyboard");
  board.hidden=!!run&&!hint;
  $("#hero").classList.toggle("show-hints",!!run&&hint);
  $("#hint-toggle").textContent=hint?"Toetsenhulp verbergen":"Toetsenhulp tonen";
  $("#hint-toggle").setAttribute("aria-expanded",String(hint));
  board.replaceChildren();
  const rows=["1234567890","qwertyuiop","asdfghjkl;","⇧Lzxcvbnm,./⇧R"," "];
  const physical=target?Campaign.physical(target):null;
  for(const line of rows) {
    const row=el("div",undefined,"key-row");
    for(const key of (line.match(/⇧[LR]|./g)??[])) {
      const shift=key.startsWith("⇧");
      const zone=shift?zones[key==="⇧L"?0:7]:Campaign.physical(key).zone;
      const nextShift=shift&&physical?.shifted&&physical.shift===(key==="⇧L"?"ShiftLeft":"ShiftRight");
      const direct=physical?.key===key;
      const taught=pool.includes(key)||nextShift||direct;
      const keyNode=el("kbd",key===" "? "Spatie":shift?"Shift":Campaign.label(key),
        "key"+(key===" "?" wide":"")+(shift?" shift":"")+(taught?" taught":"")+("fj".includes(key)?" home-key":"")+(hint&&(direct||nextShift)?" next-key":""));
      keyNode.style.setProperty("--zone",zone?.[1]??"#adc4e1");
      keyNode.title=zone?.[2]??"";
      row.append(keyNode);
    }
    board.append(row);
  }
  $("#keyboard-key").textContent=run ? hint&&target ? Campaign.instructions(target) : "" : "Kleuren tonen welke vinger bij een toets hoort.";
}

function panel(title,kicker="") {
  stopDialogue?.();
  mini=null;
  if(run)pauseClock();
  const dialog=$("#dialog");
  $("#dialog-title").textContent=title;
  $("#dialog-kicker").textContent=kicker;
  const body=$("#dialog-content");
  body.replaceChildren();
  if(!dialog.open)dialog.showModal();
  return body;
}

function hidePanel() {
  stopDialogue?.();
  mini=null;
  if($("#dialog").open)$("#dialog").close();
  if(run)resumeClock();
}
function pauseClock() {
  if(anchor&&run) {
    run.ms+=performance.now()-anchor;
    anchor=0;
    if(!run.replay) save();
  }
  Scene.paused(true);
  pressedShifts.clear();
  lastHit=0;
}
function resumeClock() {
  if(run&&!anchor){
    anchor=performance.now();
    lastTarget=anchor;
    nextBeat=0;
    Scene.paused(false);
  }
}
function stopToHome() {
  pauseClock();run=null;stage=null;anchor=0;hidePanel();home();
}
function brief(item) {
  if(!available(item))return;
  audioUnlock();
  if(!data.gear.name){askPlayerName(item);return;}
  const saved=data.run?.id===item.id&&item.id===data.next;
  if(saved||done(item)||item.id===data.next&&data.rounds>0) showInstructions(item);
  else conversation(item);
}

function askPlayerName(item) {
  const body=panel("Hoe heet je?","VONK · HONDJE");
  appendText(body,"‘Iedere atleet heeft een naam op het startbord. Welke naam zal ik voor jou opschrijven?’");
  addNameForm(body, data.run?"Verder naar je missie":"Begin je avontuur",name=>{
    setPlayerName(name);
    brief(item);
    return "";
  },true);
}

function addNameForm(body,caption,onSubmit,focus=false) {
  const form=el("form",undefined,"player-name-form");
  const field=playerNameField();
  field.value="";
  field.id="player-name";
  field.required=true;
  const label=el("label","Jouw naam");
  label.htmlFor=field.id;
  const enter=el("button",caption,"primary");
  enter.type="submit";
  form.append(label,field,enter);
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const name=cleanPlayerName(field.value);
    enter.disabled=true;
    let error;
    try {error=name?await onSubmit(name):"Vul je naam in.";}
    catch(problem){error=problem.message;}
    finally{enter.disabled=false;}
    if(error){field.setCustomValidity(error);field.reportValidity();}
  });
  field.addEventListener("input",()=>field.setCustomValidity(""));
  body.append(form);
  if(focus)field.focus();
}

function speech(name,line,reply=false) {
  const bubble=el("div",undefined,"speech"+(reply?" speech-player":""));
  bubble.append(el("strong",name),el("p",line));
  return bubble;
}

function speakLine(bubble,speaker,line,reveal,next) {
  audioUnlock();
  if(!data.settings.animations||matchMedia("(prefers-reduced-motion: reduce)").matches){
    chirp(speaker,line[0],0);
    return;
  }
  const paragraph=bubble.querySelector("p");
  const full=el("span",line,"speech-full");
  const visible=el("span","","speech-visible");
  visible.setAttribute("aria-hidden","true");
  paragraph.classList.add("speech-line");
  paragraph.replaceChildren(full,visible);
  bubble.classList.add("speaking");
  reveal.hidden=false;

  const chars=Array.from(line);
  let at=0, timer;
  function finish() {
    clearTimeout(timer);
    stopDialogue=null;
    bubble.classList.remove("speaking");
    paragraph.replaceChildren(line);
    paragraph.classList.remove("speech-line");
    if(document.activeElement===reveal && next.isConnected)next.focus();
    reveal.hidden=true;
    reveal.onclick=null;
  }
  function tick() {
    const char=chars[at];
    visible.textContent+=char;
    const punctuation=/[.!?…]/.test(char);
    if(at%2===0&&/\p{L}/u.test(char)&&!document.hidden)chirp(speaker,char,at);
    if(++at===chars.length){finish();return;}
    timer=setTimeout(tick,punctuation?124:/[,;:]/.test(char)?83:char===" "?20:25);
  }
  stopDialogue=finish;
  reveal.onclick=finish;
  tick();
}

function chirp(speaker,char,index) {
  // Original Frostfire voices: short paired notes with a different register per NPC.
  const base=220+speaker.name.codePointAt(0)%11*22;
  const pitch=base*Math.pow(2,((char.toLowerCase().codePointAt(0)+index)%9-4)/12);
  tone(pitch,.053,"triangle",.033,true);
  tone(pitch*(/[aeiouy]/i.test(char)?1.49:1.93),.042,"sine",.018,true,.009);
}

function conversation(item) {
  const {speaker,opening,reply,answer}=Dialogue.encounter(item.title);
  const body=panel(item.title,"GESPREK · "+worlds[item.world].name.toUpperCase());
  const scene=el("div",undefined,"npc-scene");
  scene.dataset.world=item.world;
  scene.style.setProperty("--speaker-color",speaker.color);
  const profile=el("div",undefined,"npc-profile");
  const portrait=el("div",speaker.mark,"npc-portrait");
  portrait.setAttribute("aria-hidden","true");
  const identity=el("div");
  identity.append(el("strong",speaker.name),el("span",speaker.role));
  profile.append(portrait,identity);
  const intro=item.id===0?opening.replace("Hé, kampioen.",()=>"Hé, "+data.gear.name+"!"):opening;
  const introduction=speech(speaker.name,intro);
  scene.append(profile,introduction);
  body.append(scene);

  const actions=el("div",undefined,"conversation-actions");
  const instructions=()=>showInstructions(item);
  const reveal=el("button","Toon hele tekst","outline");
  reveal.hidden=true;
  const respond=button(reply,()=>{
    stopDialogue?.();
    const response=speech(speaker.name,answer);
    scene.append(speech(data.gear.name,reply,true),response);
    const proceed=button("Bekijk missie-instructie",instructions,"primary");
    actions.replaceChildren(proceed,reveal);
    speakLine(response,speaker,answer,reveal,proceed);
    response.tabIndex=-1;
    response.focus();
  },"reply-choice");
  actions.append(respond,reveal,button("Gesprek overslaan",instructions));
  body.append(actions);
  speakLine(introduction,speaker,intro,reveal,respond);
  respond.focus({preventScroll:true});
}

function showInstructions(item) {
  const saved=data.run?.id===item.id&&item.id===data.next;
  const body=panel(item.title,kinds[item.kind][0].toUpperCase());
  body.append(el("h3","Missie-instructie"));
  appendText(body,item.story);
  if(item.id===0) appendText(body,"Vonk: ‘Zoek de ribbeltjes op F en J. Leg daar je wijsvingers; de andere vingers rusten op A S D en K L ;. Kijk naar de runen, niet naar je handen.’");
  const keys=(item.keys.match(/⇧[LR]|./g)??[]);
  if(keys.length) {
    body.append(el("h3",done(item)?"Deze runen komen terug":"Krachten voor deze missie"));
    const list=el("div",undefined,"chips");
    for(const key of keys) {
      let tip=key.startsWith("⇧")?Campaign.label(key)+" met je "+(key==="⇧L"?"linker":"rechter")+"pink, voor letters van de andere hand":Campaign.instructions(key);
      if(key==="!")tip="! met 1 en rechter Shift (linkerpink + rechterpink)";
      list.append(el("span",tip,"chip"));
    }
    body.append(list);
  }
  appendText(body,done(item)?"Verbeter je resultaat of speel op je eigen tempo.": "Haal in twee rondes minstens 95% over de hele ronde. Een behaalde ronde blijft staan. Tempo-opdrachten hebben een apart bonusdoel en blokkeren niets.");
  const actions=el("div",undefined,"dialog-actions");
  const play=button(saved?"Hervat vanaf je laatste rune":"Speel missie",()=>start(item,saved),"primary");
  actions.append(play,button("Bekijk gesprek",()=>conversation(item)),button(run?"Terug naar de actie":"Terug",hidePanel));
  if(done(item))actions.insertBefore(button("Speel minigame",()=>startMini(item,()=>showInstructions(item))),actions.lastChild);
  body.append(actions);
  play.focus({preventScroll:true});
}

function start(item,resume=false) {
  endingResult=null;
  const replay=done(item)||item.id==="bonus";
  const loadedRun=data.run;
  pauseClock();
  stage=item;
  run=resume&&loadedRun?.id===item.id?loadedRun:{
    id:item.id,waves:Campaign.build(item,data,replay?Math.floor(Math.random()*4):data.rounds,data.settings.difficulty),
    wave:0,pos:0,good:0,bad:0,chain:0,peak:0,misses:0,ms:0,replay,
    keys:{},last:"",onBeat:0,rhythmHits:0,splits:0,steady:0,intervals:[],bestLeap:0
  };
  if(!run.replay){data.run=run;save();}
  audioUnlock();
  Scene.start(stage,data.settings,sceneGear());
  $("#arena-title").textContent=stage.title;
  $("#arena-world").textContent=worlds[stage.world].name;
  $("#mission-steps").replaceChildren(...run.waves.map(line => {
    const segment=el("span");
    segment.style.flexGrow=line.length;
    return segment;
  }));
  $("#combo").classList.remove("combo-burst");
  $("#typing-feedback").textContent="Typ de gemarkeerde rune.";
  lastHit=0;beatStart=0;beatIndex=0;
  hidePanel();
  document.activeElement?.blur();
  home();
  window.scrollTo({top:0,behavior:"instant"});
}

function runMs() {return run.ms+(anchor?performance.now()-anchor:0);}
function wpm() {return Math.round((run.good/5)/(Math.max(1000,runMs())/60000));}
function sectionWpm() {return Math.round((run.pos/5)*60000/Math.max(1000,runMs()-(run.sectionStart??runMs())));}
function renderRun() {
  const line=run.waves[run.wave];
  const currentChar=line[run.pos];
  const cue=storyCue();
  $("#objective").textContent=cue.goal;
  const total=run.waves.reduce((sum,wave)=>sum+wave.length,0);
  const progress=run.good/total;
  $("#mission-percent").textContent=pct(progress)+" voltooid";
  $("#mission-round").textContent="Reeks "+(run.wave+1)+" van "+run.waves.length+" · "+run.pos+"/"+line.length+" tekens";
  $("#mission-route").textContent=run.replay?"Opnieuw spelen":"Beheersing: "+data.rounds+"/2 rondes · elke ronde ≥95%";
  for (const [index, segment] of [...$("#mission-steps").children].entries()) {
    segment.classList.toggle("active",index===run.wave);
    segment.style.setProperty("--fill",(index<run.wave?100:index===run.wave?run.pos/line.length*100:0)+"%");
  }
  const combo=run.chain;
  $("#combo").dataset.tier=combo>=20?3:combo>=10?2:combo>=5?1:0;
  $("#combo-count").textContent=combo>=5?"×"+combo+" combo":combo+" op rij";
  $("#combo-note").textContent=combo>=20?"Frostfire":combo>=10?"Dubbele gloed":combo>=5?"Vonkcombo":"Combo bij 5";
  const tempo=tempoSection();
  $("#typing-panel").dataset.pace=tempo?"tempo":"precise";
  $("#action-label").textContent=tempo?"Tempo · bonus: "+targetWpm()+" WPM en ≥85%":"Precisie · probeer foutloos";
  $("#beat-cue").hidden=!beatMode();
  $("#live-score").textContent=(run.good+run.bad?pct(statsGood(run)):"—")+" nauwkeurig"+(tempo&&run.pos>=3?" · "+sectionWpm()+" WPM in reeks":"");
  const target=$("#prompt-text");
  target.setAttribute("aria-label","Typ: "+Campaign.label(currentChar)+". Opdracht: "+line);
  // Keep the active part short enough to follow without scanning across the panel.
  const start=Math.max(0,run.pos-19);
  const end=Math.min(line.length,start+43);
  const nodes=[...line.slice(start,end)].map((char,index) => {
    const position=start+index;
    return el("span",char===" "&&position===run.pos?"␣":char,position<run.pos?"done":position===run.pos?"target":"pending");
  });
  target.replaceChildren(...nodes);
  const beatWaves=run.waves.slice(cue.first,cue.last);
  const beatTotal=beatWaves.reduce((sum,wave)=>sum+wave.length,0);
  const beatTyped=beatWaves.slice(0,run.wave-cue.first).reduce((sum,wave)=>sum+wave.length,run.pos);
  Scene.progress(progress,run.wave,combo,{...cue,progress:beatTyped/beatTotal});
  renderCoach();
}

function entry(map,key) {return map[key]??(map[key]={good:0,bad:0,rt:0});}
function recordKey(key,correct,elapsed,pair) {
  for(const scope of [run.keys,data.keys]) {
    const item=entry(scope,key);
    if(correct){item.good++;item.rt+=elapsed;}else{item.bad++;}
  }
  if(pair){const item=entry(data.pairs,pair);item[correct?"good":"bad"]++;}
}
function input(event) {
  if(endingResult&&!$("#dialog").open&&event.key==="Escape"){
    event.preventDefault();
    showEndingResult();
    return;
  }
  if(mini&&$("#dialog").open){
    if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.isComposing&&event.key.length===1&&event.key!==" "){
      event.preventDefault();
      if(!event.repeat)miniInput(event.key);
    }
    return;
  }
  if(event.key==="Shift"&&run&&!$("#dialog").open){
    pressedShifts.add(event.code);
    return;
  }
  if(!run||$("#dialog").open||!anchor)return;
  if(event.key===" "&&["hint-toggle","pause"].includes(event.target?.id))return;
  if(event.key==="Escape"){event.preventDefault();pause();return;}
  if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.key.length!==1)return;
  event.preventDefault();
  if(event.repeat)return;
  const expected=run.waves[run.wave][run.pos];
  if(!Campaign.allowed(expected,stage.pool)) {stopToHome();return;}
  const physical=Campaign.physical(expected);
  const validShift=!physical.shifted || pressedShifts.has(physical.shift)&&pressedShifts.size===1;
  const correct=event.key===expected&&validShift;
  const now=performance.now();
  run.sectionStart??=runMs();
  const pair=run.last?run.last+expected:"";
  recordKey(expected,correct,Math.min(8000,Math.max(0,now-lastTarget)),pair);
  if(physical.shifted) recordKey(physical.shift==="ShiftLeft"?"⇧L":"⇧R",correct,Math.min(8000,now-lastTarget));
  if(!correct){
    run.bad++;run.chain=0;run.misses++;run.intervals=[];
    run.sectionErrors=(run.sectionErrors??0)+1;
    $("#combo").classList.remove("combo-burst");
    $("#typing-feedback").textContent="Geen probleem. Probeer "+Campaign.instructions(expected)+".";
    Scene.pulse("miss",false);
    typingErrorSound();
  } else {
    run.good++;run.chain++;run.misses=0;run.peak=Math.max(run.peak,run.chain);run.last=expected;
    lastTarget=now;
    let rhythmMatch=false;
    if(beatMode()&&paceReady()&&beatStart){
      const offset=(now-beatStart)%downbeat;
      rhythmMatch=Math.min(offset,downbeat-offset)<(data.settings.difficulty==="plus"?115:170);
      if(rhythmMatch)run.onBeat++;
      run.rhythmHits++;
    }
    if(lastHit&&now-lastHit<=2400){
      const interval=now-lastHit;
      const mean=run.intervals.reduce((a,b)=>a+b,0)/Math.max(1,run.intervals.length);
      if(run.intervals.length>=2&&Math.abs(interval-mean)<mean*.27)run.steady++;
      run.intervals.push(interval);
      if(run.intervals.length>6)run.intervals.shift();
    }else run.intervals=[];
    lastHit=now;
    const complete=++run.pos===run.waves[run.wave].length;
    const action=storyCue().action;
    const effect=action==="magic"?(expected.toLowerCase()==="f"?"fire":"ice"):
      complete||["shield","sprint","distance","rhythm","boss","door"].includes(action)?action:"stride";
    const power=action==="sprint" ? (paceReady() ? Math.min(20,wpm()/2) : 0) : run.chain;
    Scene.pulse(effect,true,power);
    tone(expected.toLowerCase()==="f"?261.63:391.99,.11,"sine",.08,true);
    $("#typing-feedback").textContent=rhythmMatch?"Op de beat!":" ";
    if(run.chain===5 || run.chain%10===0){
      const combo=$("#combo");
      combo.classList.remove("combo-burst");
      if(data.settings.animations){
        void combo.offsetWidth; // Restart the burst even if the previous one is still playing.
        combo.classList.add("combo-burst");
      }
      Scene.comboPulse(run.chain);
      tone(659.25,.25,"triangle",.09,true);
      tone(run.chain>=20?1046.5:783.99,.28,"triangle",.075,true,.07);
    }
    if(complete){
      if(stage.kind==="long"||stage.kind==="high")run.bestLeap=Math.max(run.bestLeap,run.chain);
      run.splits++;
      const errors=run.sectionErrors??0;
      const speed=sectionWpm();
      const tempo=tempoSection();
      const bonus=tempo ? run.pos/(run.pos+errors)>=tempoTarget&&speed>=targetWpm() : errors===0;
      if(bonus){
        if(tempo)run.tempoBonuses=(run.tempoBonuses??0)+1;
        else run.precisionBonuses=(run.precisionBonuses??0)+1;
      }
      const feedback={relay:"Wissel gelukt.",shield:"Schild staat!",hurdles:"Sprong gelukt!",door:"Runen lichten op.",boss:"Pantser geraakt."}[action]??"Reeks klaar.";
      const score=tempo?(bonus?" Tempobonus!":" "+speed+" WPM · tempo oefenen mag."):(bonus?" Foutloos!":" Goed hersteld.");
      $("#typing-feedback").textContent=feedback+score;
      tone(523.25,.25,"triangle",.10,true);
      if(run.wave+1===run.waves.length){ finish();return;}
      run.wave++;run.pos=0;run.last="";nextBeat=0;beatStart=0;
      run.sectionStart=null;run.sectionErrors=0;
    }
  }
  save();
  renderRun();
}

function sportResult() {
  const accuracy=statsGood(run);
  const rhythm=run.rhythmHits?run.onBeat/run.rhythmHits:0;
  const speed=paceReady()?Math.min(1,wpm()/42):0;
  const ratios = {
    sprint:speed, hurdles:run.peak/run.good, long:run.bestLeap/run.good, high:run.bestLeap/run.good,
    relay:(run.splits/run.waves.length)*(.65+.35*speed), distance:Math.min(1,run.steady/Math.max(1,run.good-3)),
    rhythm:rhythm
  };
  const quality=ratios[stage.kind]??0;
  return {
    score:Math.round(accuracy*800+quality*200), accuracy, wpm:wpm(), combo:run.peak, rhythm, bestLeap:run.bestLeap,
    precisionBonuses:run.precisionBonuses??0, tempoBonuses:run.tempoBonuses??0,
    medals:accuracy>=.98&&quality>=.5?"Goud":accuracy>=.95?"Zilver":accuracy>=.88?"Brons":""
  };
}
const sports=["sprint","hurdles","long","high","relay","distance"];

function finish() {
  pauseClock();
  const item=stage, report=sportResult(), pass=report.accuracy>=masteryTarget;
  const replay=run.replay;
  const unlocked=!replay&&pass&&data.rounds===1;
  const worldCleared=unlocked&&stages[item.id+1]?.world!==item.world;
  const reward=(unlocked||item.id==="bonus")&&item.reward&&!data.rewards.includes(item.reward)?item.reward:"";
  if(reward)data.rewards.push(reward);
  if(!replay) {
    data.rounds=unlocked?0:data.rounds+Number(pass);
    if(unlocked)data.next++;
    data.run=null;
  }
  if(unlocked||replay)data.results[item.id]=true;
  const best=data.records[item.id];
  if(!best||report.score>best.score)data.records[item.id]=report;
  const played={at:Date.now(),id:item.id,good:run.good,bad:run.bad,wpm:report.wpm};
  if(replay&&pass)data.lastReplayClearAt=played.at;
  data.history.push(played);
  if(data.history.length>450)data.history.shift();
  const saved=save(), id=activeProfile;
  if(unlocked||(replay&&pass))saved.then(ok=>{if(ok)Persistence.daily(id).catch(()=>{});});
  run=null;stage=null;anchor=0;
  const result={item,report,pass,replay,unlocked,worldCleared,reward};
  if(unlocked||replay)playEnding(result);
  else {home();missionResult(result);}
}

function playEnding(result) {
  endingResult=result;
  const [,title,story,color]=Staging.ending(result.item);
  $("#ending-mission").textContent=result.item.title;
  $("#ending-title").textContent=title;
  $("#ending-story").textContent=story;
  $("#mission-ending").style.setProperty("--ending-color",color);
  $("#mission-ending").dataset.motion=data.settings.animations?"on":"off";
  home();
  Scene.end(result.item,data.settings,sceneGear());
  tone(392,.37,"triangle",.07,true);
  tone(523.25,.39,"triangle",.065,true,.18);
  tone(659.25,.58,"sine",.077,true,.39);
  $("#ending-next").focus({preventScroll:true});
  $("#hero").scrollIntoView({block:"nearest"});
}

function showEndingResult() {
  if(!endingResult)return;
  const result=endingResult;
  endingResult=null;
  home();
  missionResult(result);
}

function missionResult(result) {
  const {item,report,pass,replay,unlocked,worldCleared,reward}=result;
  const title=unlocked||replay?"Missie voltooid":pass?"Eerste ronde behaald":"Ronde afgerond";
  const body=panel(title,item.title.toUpperCase());
  appendText(body,worldCleared?worlds[item.world].end:unlocked?"Twee rondes van minimaal 95% behaald. De volgende missie is vrijgespeeld.":replay?"Je resultaat is opgeslagen. Je verhaalvoortgang blijft behouden.":"Behaalde rondes: "+data.rounds+" van 2. Nog "+(2-data.rounds)+(data.rounds===1?" ronde":" rondes")+" met minstens 95% nauwkeurigheid. "+(pass?"":"Deze ronde telt niet mee; eerder behaalde rondes blijven staan."));
  body.append(statGrid([[pct(report.accuracy),"Nauwkeurigheid"],[report.wpm,"WPM"],[report.combo,"Beste combo"]]));
  if(sports.includes(item.kind)&&report.medals)body.append(el("p","◉ "+report.medals+" · "+report.score+" punten","unlocked"));
  if(item.kind==="rhythm"&&report.rhythm>0)body.append(el("p",pct(report.rhythm)+" op de beat.","unlocked"));
  if(report.precisionBonuses||report.tempoBonuses)body.append(el("p",report.precisionBonuses+" foutloze reeksen · "+report.tempoBonuses+" tempobonussen","unlocked"));
  if(reward)body.append(el("p","✦ Vrijgespeeld: "+reward,"unlocked"));
  const actions=el("div",undefined,"dialog-actions");
  if(!unlocked&&!replay)actions.append(button("Volgende poging",()=>start(item),"primary"));
  if(unlocked&&stages[data.next])actions.append(button("Volgende missie",()=>brief(current()),"primary"));
  if(replay||data.next===stages.length)actions.append(button("Wereldkaart",mapPanel,"primary"));
  if(unlocked||replay)actions.prepend(button("Speel minigame",()=>startMini(item,()=>missionResult(result)),"primary"));
  actions.append(button("Naar het avontuur",hidePanel));body.append(actions);
}

function startMini(item,back) {
  if(!done(item))return;
  audioUnlock();
  const game=Minigames.create(item);
  const body=panel(game.definition.title,"MINIGAME · "+item.title.toUpperCase());
  mini={...game,item,back,body,feedback:""};
  renderMini();
}

function renderMini() {
  const {body,definition,pads,turns,step,preview,back,feedback,hint}=mini;
  const type=definition.type;
  const turn=turns[step];
  body.replaceChildren();
  appendText(body,definition.goal);
  const board=el("div",undefined,"mini-board");
  board.dataset.kind=type;
  board.dataset.motion=data.settings.animations?"on":"off";
  board.tabIndex=-1;
  const top=el("div",undefined,"mini-top");
  top.append(el("strong",preview?"Bekijk het rijtje":"Beurt "+(step+1)+" van "+turns.length));
  const progress=el("progress");
  progress.max=turns.length;progress.value=step;progress.ariaLabel="Voortgang minigame";
  top.append(progress);
  board.append(top);
  const lanes=el("div",undefined,"mini-lanes");
  if(type==="post"){
    const stamp=turn.stamps[turn.lanes.indexOf(turn.target)];
    board.append(el("div","Pakje met "+stamp,"mini-package"));
  }
  const symbols=preview?turns.map(turn=>turn.target):type==="bells"?pads:turn.lanes;
  for(const [index,key] of symbols.entries()){
    const tile=el("div",undefined,"mini-lane");
    const isHint=hint&&key===turn.target;
    const token=type==="post"?turn.stamps[index]:type==="snow"?(key===turn.target?"❄":"●"):"♫";
    tile.append(el("span",token,"mini-token"),el("kbd",Campaign.label(key)));
    if(type==="snow"&&key===turn.target||isHint)tile.classList.add("mini-highlight");
    if(type==="post")tile.setAttribute("aria-label","Huis "+token+" · toets "+Campaign.label(key));
    if(type==="snow")tile.setAttribute("aria-label",(key===turn.target?"Kristalvlok":"Sneeuwbal")+" · toets "+Campaign.label(key));
    if(preview)tile.classList.add("mini-preview");
    lanes.append(tile);
  }
  board.append(lanes);
  const status=el("p",feedback||(preview?"Onthoud de toetsen van links naar rechts.":"Druk op een toets onder een symbool."),"mini-feedback");
  status.setAttribute("role","status");
  board.append(status);
  body.append(board);
  const actions=el("div",undefined,"dialog-actions");
  const ready=preview?button("Verberg de bellen",()=>{
    mini.preview=false;mini.feedback="Speel nu het rijtje terug.";renderMini();
  },"primary"):null;
  if(ready)actions.append(ready);
  else if(type==="bells")actions.append(button("Toon volgende bel",()=>{
    if(!mini.hint)mini.hints++;
    mini.hint=true;mini.feedback="Volgende toets: "+Campaign.label(turn.target)+".";renderMini();
  }));
  actions.append(button("Terug zonder score",back));
  body.append(actions);
  (ready??board).focus({preventScroll:true});
}

function miniInput(key) {
  if(mini.preview||!mini.pads.includes(key))return;
  const {turns,step,definition,pads}=mini;
  if(key!==turns[step].target){
    mini.mistakes++;
    mini.feedback="Net mis. Probeer dezelfde beurt opnieuw.";
    tone(196,.1,"triangle",.06,true);
    renderMini();
    return;
  }
  tone(Minigames.bellNotes[pads.indexOf(key)],.2,"triangle",.07,true);
  mini.step++;
  mini.hint=false;
  mini.feedback={snow:"Vlok gevangen!",post:"Pakje bezorgd!",bells:"Goed onthouden!"}[definition.type];
  if(mini.step===turns.length)finishMini();
  else renderMini();
}

function finishMini() {
  const {item,definition,mistakes,hints,back}=mini;
  const stars=Math.max(1,3-Math.min(2,mistakes+hints));
  const best=Math.max(data.minigames[item.id]??0,stars);
  data.minigames[item.id]=best;
  save();
  const body=panel(definition.title+" voltooid","MINIGAME · "+item.title.toUpperCase());
  const badge=el("div","★".repeat(stars)+"☆".repeat(3-stars),"mini-stars");
  badge.ariaLabel=stars+" van 3 sterren";
  body.append(badge);
  appendText(body,stars+" van 3 sterren · Beste resultaat: "+best+" van 3.");
  const actions=el("div",undefined,"dialog-actions");
  const next=stages[data.next];
  if(next)actions.append(button("Volgende missie",()=>brief(next),"primary"));
  actions.append(button("Speel opnieuw",()=>startMini(item,back)),button("Terug",back));
  body.append(actions);
  actions.firstChild.focus();
}

function statGrid(values) {
  const grid=el("div",undefined,"stats-grid");
  for(const [value,name] of values) {
    const tile=el("div",undefined,"stat");tile.append(el("b",value),el("span",name));grid.append(tile);
  }
  return grid;
}

function pause() {
  const body=panel("Even op adem komen","MISSIE GEPAUZEERD");
  appendText(body,run.replay?"Je kunt deze oefenronde hervatten zolang je niet teruggaat naar het avontuur.":"Je plaats in deze missie is lokaal opgeslagen. Vonk blijft op wacht.");
  const actions=el("div",undefined,"dialog-actions");
  actions.append(button("Verder spelen",hidePanel,"primary"),button("Profiel wisselen",playersPanel),button("Instellingen",settings),button("Naar het avontuur",stopToHome));
  body.append(actions);
}
function mapPanel() {
  const body=panel("Wereldkaart","FROSTFIRE");
  const map=el("div",undefined,"world-map");
  map.setAttribute("role","group");
  map.setAttribute("aria-label","Kaart van de vijf winterwerelden");
  const art=el("img");
  art.src="/assets/winter-map.jpg";art.alt="";
  map.append(art);
  const route=el("div",undefined,"map-missions");
  route.setAttribute("aria-live","polite");
  body.append(map,route);
  const points=[[19,72,"❄"],[34,31,"♠"],[53,55,"◆"],[72,29,"ϟ"],[83,68,"♫"]];
  const pins=worlds.map((world,index)=>{
    const [x,y,icon]=points[index];
    const pin=button("",()=>selectRegion(index),"map-pin");
    pin.style.setProperty("--x",x+"%");pin.style.setProperty("--y",y+"%");
    pin.dataset.state=index>area()?"locked":stages.some(item=>item.world===index&&!done(item))?"open":"cleared";
    pin.append(el("span",icon,"map-marker"),el("span",world.name,"map-name"));
    pin.ariaLabel=world.name+(index>area()?" · vergrendeld":pin.dataset.state==="cleared"?" · voltooid":" · beschikbaar");
    map.append(pin);
    return pin;
  });
  function selectRegion(index){
    pins.forEach((pin,i)=>pin.setAttribute("aria-pressed",String(index===i)));
    const roster=stages.filter(item=>item.world===index);
    const availableCount=roster.filter(done).length;
    route.replaceChildren(el("h3",worlds[index].name));
    if(index>area()){
      appendText(route,"Vergrendeld — voltooi het vorige hoofdstuk om verder te reizen.");
      return;
    }
    appendText(route,availableCount+" van "+roster.length+" missies voltooid");
    const list=el("div",undefined,"dialog-list map-mission-list");
    const items=index===worlds.length-1&&available(bonus)?[...roster,bonus]:roster;
    for(const item of items) {
      const row=button("",()=>brief(item),"dialog-row");
      row.append(el("span",item.title),el("small",done(item)?"Herspelen":available(item)?"Beschikbaar":"Vergrendeld"));
      row.disabled=!available(item);list.append(row);
    }
    route.append(list);
  }
  selectRegion(area());
}
function records() {
  const body=panel("Persoonlijke prestaties","JOUW REIS");
  const recent=data.history.slice(-10);
  const total=recent.reduce((a,b)=>({good:a.good+b.good,bad:a.bad+b.bad}),{good:0,bad:0});
  body.append(statGrid([[data.next+"/"+stages.length,"Verhaalmissies"],
    [recent.length?pct(statsGood(total)):"—","Recente nauwkeurigheid"],[Math.max(0,...data.history.map(row=>row.wpm)),"Snelste WPM"]]));
  const miniStars=Object.values(data.minigames).reduce((sum,stars)=>sum+stars,0);
  if(miniStars>0)appendText(body,"★ "+miniStars+" minigamesterren, op "+Object.keys(data.minigames).length+" gespeelde minigames.");
  body.append(el("h3","Toetsenvaardigheid"));
  const chips=el("div",undefined,"chips");
  const pool=stages[data.next-1]?.pool??"";
  const keys=[...new Set([...Object.keys(data.keys),...(pool.match(/⇧[LR]|./g)??[])])].sort();
  for(const key of keys) {
    const stat=keyStat(key);
    const mastered=stat.good>0&&statsGood(stat)>=.95;
    const promoted=pool.includes(key);
    const tile=el("span",Campaign.label(key)+" "+(stat.good+stat.bad?pct(statsGood(stat)):"—"),"chip"+(mastered&&promoted?" ok":stat.bad?" warn":""));
    tile.title=stat.bad+" fouten"+(stat.good?" · gemiddeld "+Math.round(stat.rt/stat.good)+" ms reactietijd":"");
    chips.append(tile);
  }
  if(!keys.length)appendText(body,"Speel je eerste reeks om je toetsgegevens te zien.");
  else {body.append(chips);appendText(body,"Groen: vrijgespeeld en historisch minstens 95% nauwkeurig. Beweeg over een toets voor fouten en reactietijd.");}
  const troublesome=Object.entries(data.pairs).filter(([,entry])=>entry.bad>0).sort((a,b)=>b[1].bad-a[1].bad).slice(0,5);
  if(troublesome.length){body.append(el("h3","Combinaties om te oefenen"));appendText(body,troublesome.map(([key,record])=>key.replace(/ /g,"␣")+" ("+record.bad+" fouten)").join(" · "));}
  body.append(el("h3","Medailles en records"));
  const high=el("div",undefined,"dialog-list");
  for(const item of stages.filter(item=>sports.includes(item.kind)&&data.records[item.id])) {
    const row=button("",()=>brief(item),"dialog-row");
    const record=data.records[item.id];
    row.append(el("span",kinds[item.kind][0]+" · "+item.title),el("small",[record.medals,record.score+" p.",pct(record.accuracy),record.bestLeap>0&&["high","long"].includes(item.kind)?record.bestLeap+" foutloos":""].filter(Boolean).join(" · ")));
    row.disabled=!available(item);high.append(row);
  }
  if(high.children.length)body.append(high);else appendText(body,"Je eerste atletiekmedaille verschijnt hier na een sportmissie.");
  body.append(el("h3","Laatste speelrondes"));
  for(const row of recent.toReversed()){
    const date=new Intl.DateTimeFormat("nl-NL",{dateStyle:"short",timeStyle:"short"}).format(row.at);
    const line=el("div",undefined,"dialog-row");
    line.append(el("span",(stages[row.id]?.title??bonus.title)+" · "+date),el("small",pct(statsGood(row))+" · "+row.wpm+" WPM"));body.append(line);
  }
}

function setting(body,name,description,node) {
  const box=el("label",undefined,"setting");
  const field=el("span");field.append(el("strong",name),el("small",description));
  box.append(field,node);body.append(box);
}
function options(pairs,selected,change) {
  const select=el("select");
  for(const [value,name] of pairs){const option=el("option",name);option.value=value;select.append(option);}
  select.value=selected;
  select.addEventListener("change",()=>change(select.value));
  return select;
}
function settings() {
  const body=panel("Instellingen","SPEEL OP JOUW TEMPO");
  const list=el("div",undefined,"dialog-list");body.append(list);
  const fields=[
    ["music","Muziek","Originele winterpop, gegenereerd in je browser."],
    ["sfx","Geluidseffecten","Spreuken, sprongen en raakgeluiden."],
    ["rhythm","Ritme-uitdagingen","Uitgeschakeld speel je deze missies zonder beats."],
    ["animations","Animaties","Zet geanimeerde dialogen, camerabeweging en bewegende effecten aan of uit."]
  ];
  for(const [key,name,desc] of fields) {
    const input=el("input");input.type="checkbox";input.checked=data.settings[key];
    input.addEventListener("change",()=>{
      data.settings[key]=input.checked;nextBeat=0;beatStart=0;audioUnlock();save();updateSoundButton();
      if(run){Scene.start(stage,data.settings,sceneGear());Scene.paused(true);renderRun();}
      else if(endingResult&&key==="animations"){
        $("#mission-ending").dataset.motion=data.settings.animations?"on":"off";
        Scene.end(endingResult.item,data.settings,sceneGear());
      }else home();
    });
    setting(list,name,desc,input);
  }
  setting(list,"Moeilijkheid","Verandert de lengte van nieuwe reeksen en de ritmetolerantie, niet de beheersingsgrens.",
    options([["calm","Rustig"],["normal","Avontuur"],["plus","Uitdaging"]],data.settings.difficulty,value=>{data.settings.difficulty=value;save();}));
  setting(list,"Toetsenhulp","Automatisch: steeds minder hulp; keert terug als je vastloopt.",
    options([["auto","Automatisch"],["always","Altijd"],["never","Geen tijdens missies"]],data.settings.hints,value=>{data.settings.hints=value;save();renderCoach();}));
  const playlist=el("a","Open de kerstplaylist apart in Spotify");
  playlist.href="https://open.spotify.com/playlist/1abkOXHTf2VO0eu0IFRdx2";playlist.target="_blank";playlist.rel="noopener noreferrer";
  body.append(el("p","De playlist speelt niet in het spel."),playlist);
}
function localProfiles() {
  const profiles=new Map([...Persistence.profiles].map(([id,entry])=>[id,normalizeProfile(entry.record)]));
  profiles.set(activeProfile,data);
  return [...profiles].map(([id,record])=>({id,record}));
}

async function chooseProfile(id,newRecord) {
  pauseClock();
  if(!(await Persistence.flush(activeProfile))){
    throw new Error(Persistence.profiles.get(activeProfile)?.error??"Je huidige profiel is niet opgeslagen.");
  }
  if(newRecord&&!(await Persistence.save(id,newRecord)))throw new Error(Persistence.profiles.get(id).error);
  await Persistence.select(id);
  run=null;stage=null;anchor=0;endingResult=null;nextBeat=0;beatStart=0;beatIndex=0;
  hidePanel();
  activeProfile=id;
  data=normalizeProfile(Persistence.profiles.get(id).record);
  renderSaveStatus();
  home();
  window.scrollTo({top:0,behavior:"instant"});
  $("#launch").focus({preventScroll:true});
}

async function addProfile(name) {
  const profiles=localProfiles();
  if(profiles.some(profile=>profile.record.gear.name.toLocaleLowerCase("nl")===name.toLocaleLowerCase("nl"))){
    return "Er is al een profiel met die naam. Kies een andere naam of bijnaam.";
  }
  const empty=profiles.length===1&&!data.gear.name&&data.next===0&&!data.rounds&&!data.run&&!data.history.length;
  const id=empty?activeProfile:"p-"+Array.from(crypto.getRandomValues(new Uint32Array(4)),part=>part.toString(16).padStart(8,"0")).join("");
  const record=empty?structuredClone(data):fresh();
  record.gear.name=name;
  record.gear.nameConfirmed=true;
  await chooseProfile(id,record);
  return "";
}

async function playersPanel() {
  const body=panel("Spelers","FROSTFIRE · PROFIELEN");
  const loading=el("p","Profielen ophalen…");
  body.append(loading);
  try {await Persistence.refresh();}
  catch {loading.textContent="De server is niet bereikbaar. Je ziet de profielen die dit venster al heeft geladen.";}
  if(!loading.isConnected||!$("#dialog").open)return;
  if(loading.textContent==="Profielen ophalen…")loading.remove();
  appendText(body,"Ieder profiel op deze server heeft eigen missies, records en instellingen.");
  const profiles=localProfiles();
  const list=el("div",undefined,"dialog-list");
  for(const {id,record} of profiles){
    const active=id===activeProfile;
    const name=record.gear.name||"Speler zonder naam";
    const row=el("div",undefined,"dialog-row player-row");
    const details=el("div");
    details.append(el("strong",name),el("small",record.next+" van "+stages.length+" missies voltooid"+(record.run?" · missie om te hervatten":"")));
    if(active)row.append(details,el("span","Actief","player-active"));
    else {
      const choose=button("Wissel naar "+name,async()=>{
        for(const control of body.querySelectorAll("button,input"))control.disabled=true;
        try {await chooseProfile(id);}
        catch(error){
          status.textContent=error.message;
          for(const control of body.querySelectorAll("button,input"))control.disabled=false;
        }
      });
      row.append(details,choose);
    }
    list.append(row);
  }
  body.append(list,el("h3","Nieuw profiel"));
  addNameForm(body,"Profiel toevoegen",addProfile);
  if(profiles.length>1)renderProfileComparison(body,profiles);
  const importer=el("input");
  importer.type="file";importer.accept="application/json,.json";
  const label=el("label","Voortgang uit de oude game importeren","profile-import");
  label.append(importer);
  const status=el("p","");
  status.setAttribute("role","status");
  importer.addEventListener("change",async()=>{
    const file=importer.files[0];
    if(!file)return;
    importer.disabled=true;
    try{
      if(file.size>8*1024*1024)throw new Error("Dit exportbestand is te groot.");
      const backup=JSON.parse(await file.text());
      if(backup?.format!=="frostfire-profiles-v1"||!Array.isArray(backup.profiles))throw new Error("Kies een exportbestand uit de oude Frostfire-game.");
      const entries=backup.profiles.map(entry=>{
        if(entry?.record?.version!==1||!Number.isInteger(entry.record.next)||entry.record.next<0||entry.record.next>stages.length){
          throw new Error("Dit exportbestand bevat een ongeldig profiel.");
        }
        return {id:entry.id,record:normalizeProfile(entry.record)};
      });
      const added=await Persistence.import(entries);
      if(label.isConnected&&$("#dialog").open){
        await playersPanel();
        const message=$("#dialog-content .profile-import-status");
        if(message)message.textContent=added?added+" oude profiel(en) geïmporteerd.":"Deze profielen zijn al geïmporteerd.";
      }
    }catch(error){status.textContent=error.message;importer.disabled=false;}
  });
  status.className="profile-import-status";
  body.append(label,status);
}

function renderProfileComparison(body,profiles) {
  const title=el("h3","Voortgang vergelijken");
  title.id="compare-heading";
  const scroll=el("div",undefined,"player-table-wrap");
  const table=el("table",undefined,"player-table");
  table.setAttribute("aria-labelledby",title.id);
  const header=el("tr");
  for(const label of ["Speler","Missies","Toptempo","Minigamesterren"]){
    const cell=el("th",label);cell.scope="col";header.append(cell);
  }
  const head=el("thead");head.append(header);table.append(head);
  const rows=el("tbody");
  for(const {id,record} of profiles){
    const row=el("tr");
    row.classList.toggle("active-player",id===activeProfile);
    const name=el("th",record.gear.name||"Speler zonder naam");
    name.scope="row";
    const missions=el("td",record.next+" / "+stages.length);
    const progress=el("progress");
    progress.value=record.next;progress.max=stages.length;progress.setAttribute("aria-hidden","true");
    missions.append(progress);
    const fastest=Math.max(0,...record.history.map(round=>round.wpm),...Object.values(record.records).map(best=>best.wpm??0));
    const stars=Object.values(record.minigames).reduce((sum,value)=>sum+value,0);
    row.append(name,missions,el("td",fastest?fastest+" WPM":"—"),el("td",stars+" ★"));
    rows.append(row);
  }
  table.append(rows);scroll.append(table);body.append(title,scroll);
}

function renderPlayerButton() {
  const control=$("#player-switch");
  control.textContent=(data.gear.name||"Spelers")+" ▾";
  control.setAttribute("aria-label",data.gear.name?"Spelers · actief: "+data.gear.name:"Spelers");
  control.title="Spelersprofielen wisselen";
}

function giftStatus() {return Persistence.profiles.get(activeProfile)?.daily;}
function earnedGifts() {return giftStatus()?.items??[];}
function sceneGear() {
  const owned=earnedGifts();
  return {
    ...data.gear,
    giftCoat:owned.find(item=>item.id===data.gear.dailyOutfit)?.color,
    giftScarf:owned.find(item=>item.id===data.gear.accessory)?.color,
    // Keep the existing save slot so Vonk can still wear previously earned gifts.
    dogItem:owned.find(item=>item.id===data.gear.foxAccessory)
  };
}
function renderGiftButton() {
  const state=giftStatus();
  $("#daily-gift").classList.toggle("gift-ready",!!state?.eligible&&!state.claimed);
}
async function dailyPanel() {
  const body=panel("Dagbonus","VERRASSING VOOR "+(data.gear.name||"JE PROFIEL"));
  const id=activeProfile;
  const content=el("div",undefined,"gift-content");
  body.append(content);
  const visible=()=>content.isConnected&&$("#dialog").open&&id===activeProfile;
  function show(state) {
    const reward=state.claimed;
    content.replaceChildren();
    const box=el("div",undefined,"gift-box");
    box.style.setProperty("--gift-color",reward?.color??"#ffd69a");
    box.append(el("span",reward?"✦":"🎁","gift-icon"));
    if(reward){
      box.append(el("h3",reward.label));
      appendText(box,state.alreadyClaimed?"Deze bonus is vandaag al opgehaald.":"Je dagbonus zit in je uitrusting.");
      const equipped=data.gear[reward.slot]===reward.id;
      const wearLabel=reward.slot==="foxAccessory"?"Geef aan Vonk":"Nu dragen";
      box.append(button(equipped?"Bekijk uitrusting":wearLabel,()=>{
        data.gear[reward.slot]=reward.id;
        save();
        Scene.equip(sceneGear());
        gearPanel();
      }, "primary"));
    }else if(!state.eligible){
      appendText(box,"Haal vandaag een level of rond een tempochallenge af om je dagbonus te openen.");
    }else{
      appendText(box,"Elke dag staat er één verrassing klaar voor jou of Vonk. Een dag overslaan heeft geen gevolgen.");
      const open=button("Open cadeau",async()=>{
        open.disabled=true;
        status.textContent="Cadeau openen…";
        try {
          const result=await Persistence.daily(id,true);
          if(!visible())return;
          tone(659.25,.25,"triangle",.09,true);
          tone(1046.5,.4,"sine",.08,true,.13);
          show(result);
        }catch(error){
          if(!visible())return;
          if(error.status===403){dailyPanel();return;}
          status.textContent=error.message;
          open.disabled=false;
        }
      },"primary");
      const status=el("p","");
      status.setAttribute("role","status");
      box.append(open,status);
    }
    content.append(box);
    if(reward)appendText(content,"Na middernacht (Nederlandse tijd) kun je opnieuw een cadeau verdienen.");
  }
  appendText(content,"Cadeau ophalen…");
  try{
    await Persistence.flush(id);
    const state=await Persistence.daily(id);
    if(visible())show({...state,alreadyClaimed:!!state.claimed});
  }catch(error){if(visible())content.textContent=error.message;}
}

function gearPanel() {
  const body=panel("Uitrusting","ATLETENKAMER");
  const list=el("div",undefined,"dialog-list");body.append(list);
  const name=playerNameField();
  name.addEventListener("change",()=>{setPlayerName(name.value);name.value=data.gear.name;});
  setting(list,"Naam","Vonk onthoudt hoe zijn teamgenoot heet.",name);
  const outfits=[["winter","Winterjas"]];
  const shoes=[["winter","Winterschoenen"]];
  if(data.rewards.includes("Noorderlicht-jas"))outfits.push(["aurora","Noorderlicht-jas"]);
  if(data.rewards.includes("Festival-jas"))outfits.push(["festival","Festival-jas"]);
  if(data.rewards.includes("Poollicht-schoenen"))shoes.push(["aurora","Poollicht-schoenen"]);
  if(data.rewards.includes("Kristal-schoenen"))shoes.push(["crystal","Kristal-schoenen"]);
  for(const [key,label,choices] of [["outfit","Outfit",outfits],["shoes","Schoenen",shoes],["skin","Uiterlijk",[["medium","Koper"],["warm","Donker"],["light","Licht"]]]]) {
    setting(list,label,"",options(choices,data.gear[key],value=>{
      data.gear[key]=value;save();
      if(run){Scene.start(stage,data.settings,sceneGear());Scene.paused(true);renderRun();}else home();
    }));
  }
  for(const [slot,label] of [["dailyOutfit","Bonusjas"],["accessory","Accessoire"],["foxAccessory","Voor Vonk"]]){
    const gifts=earnedGifts().filter(item=>item.slot===slot);
    if(!gifts.length)continue;
    setting(list,label,"",options([["","Geen"],...gifts.map(item=>[item.id,item.label])],data.gear[slot]??"",id=>{
      data.gear[slot]=id;save();Scene.equip(sceneGear());
    }));
  }
  body.append(el("h3","Verzameling"));
  if(!data.rewards.length)appendText(body,"De eerste krachten liggen in het bevroren dorp.");
  const grid=el("div",undefined,"chips");
  for(const reward of data.rewards)grid.append(el("span","✦ "+reward,"chip"));
  body.append(grid);
  if(available(bonus))body.append(button("Speel de verborgen toegift",()=>brief(bonus)));
}

function audioUnlock() {
  if(!data.settings.music&&!data.settings.sfx)return;
  try {
    if(!audioContext)audioContext=new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==="suspended")audioContext.resume().catch(()=>{});
  }catch{ /* Rhythm also has a visual pulse. */ }
}
function typingErrorSound() {
  tone(153,.12,"triangle",.085,true);
}
function tone(hz,len,type,gain,sound=false,offset=0) {
  if(!audioContext||audioContext.state!=="running"||!(sound?data.settings.sfx:data.settings.music))return;
  const time=audioContext.currentTime+offset;
  const osc=audioContext.createOscillator(), envelope=audioContext.createGain();
  osc.type=type;osc.frequency.value=hz;
  envelope.gain.setValueAtTime(.0001,time);
  envelope.gain.exponentialRampToValueAtTime(gain,time+.018);
  envelope.gain.exponentialRampToValueAtTime(.0001,time+len);
  osc.connect(envelope);envelope.connect(audioContext.destination);osc.start(time);osc.stop(time+len+.01);
}
function updateSoundButton() {
  const button=$("#sound"), label=data.settings.music?"Muziek uitzetten":"Muziek aanzetten";
  button.ariaLabel=label;button.title=label;button.setAttribute("aria-pressed",data.settings.music);
  button.classList.toggle("sound-on",data.settings.music);
}
function musicTick() {
  if(document.hidden||$("#dialog").open){nextBeat=0;Scene.beat(0);return;}
  const now=performance.now();
  if(!nextBeat||now-nextBeat>1800)nextBeat=now;
  if(now>=nextBeat){
    const world=stage?.world??area();
    const bpmIntervals=[550,635,640,490,505];
    downbeat=beatMode()?(data.settings.difficulty==="calm"?700:data.settings.difficulty==="plus"&&paceReady()?465:560):bpmIntervals[world];
    beatStart=nextBeat;nextBeat+=downbeat;
    // Original motifs: festive bell swing, airy winter pop, then a straight festival pulse.
    const chords=[[48,57,53,55],[45,53,48,55],[50,46,53,48],[48,55,57,53],[53,48,55,57]];
    const chord=chords[world][Math.floor(beatIndex/4)%4];
    const notes=world===2?[12,15,19,15,24,19,15,12]:[12,19,16,24,17,12,21,24,19,14,22,17,15,19,14,24];
    const hz=note=>440*Math.pow(2,(note-69)/12);
    tone(hz(chord),.35,"sine",.11);
    tone(hz(chord+notes[beatIndex%notes.length]),.31,"triangle",.047);
    tone(hz(chord+notes[(beatIndex+7)%notes.length]+12),.23,"sine",.027,false,downbeat*(world===0?.00064:.0005));
    if(world>=3)tone(beatIndex%2===0?94:172,.10,"triangle",.06);
    if(beatIndex%4===0) tone(beatMode()?185:81,.15,"sine",.095);
    beatIndex++;
  }
  const pulse=beatMode() ? Math.max(0,1-(now-beatStart)/downbeat) : 0;
  Scene.beat(pulse);
  if(beatMode())$("#beat-cue").style.setProperty("--pulse", data.settings.animations?pulse:Number(pulse>.7));
}

$("#launch").addEventListener("click",()=>brief(current()));
$("#daily-gift").addEventListener("click",dailyPanel);
$("#retry-save").addEventListener("click",()=>Persistence.flush(activeProfile));
window.addEventListener("frostfire-save",event=>{if(event.detail===activeProfile)renderSaveStatus();});
window.addEventListener("frostfire-daily",event=>{if(event.detail===activeProfile)renderGiftButton();});
window.addEventListener("online",()=>{for(const id of Persistence.profiles.keys())Persistence.flush(id);});
$("#pause").addEventListener("click",pause);
$("#ending-next").addEventListener("click",showEndingResult);
$("#hint-toggle").addEventListener("click",()=>{
  if(!run)return;
  run.manualHint=!hintEnabled();
  renderCoach();
  $("#hint-toggle").blur();
  if(!run.replay)save();
});
$("#sound").addEventListener("click",()=>{
  data.settings.music=!data.settings.music;audioUnlock();updateSoundButton();save();
});
$("#close").addEventListener("click",hidePanel);
$("#dialog").addEventListener("cancel",event=>{event.preventDefault();hidePanel();});
for(const nav of document.querySelectorAll("[data-nav]"))nav.addEventListener("click",()=>{
  const action=nav.dataset.nav;
  audioUnlock();
  if(action==="home"){if(run)pause();else if(endingResult)showEndingResult();else{hidePanel();window.scrollTo({top:0,behavior:"instant"});}}
  else ({map:mapPanel,tempo:Tempo.open,stats:records,settings,gear:gearPanel,players:playersPanel}[action])();
});
window.addEventListener("keydown",input);
window.addEventListener("keyup",event=>pressedShifts.delete(event.code));
window.addEventListener("blur",()=>{if(run&&!$("#dialog").open)pause();});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&run&&!$("#dialog").open)pause();});
window.addEventListener("pagehide",()=>{
  if(run&&!run.replay){pauseClock();save();}
});
async function boot() {
  try {
    const selected=await Persistence.refresh();
    if(selected){
      activeProfile=selected;
      data=normalizeProfile(Persistence.profiles.get(selected).record);
    }
    home();
    renderSaveStatus();
    $("#game-shell").inert=false;
    setInterval(musicTick,28);
  }catch(error){
    $("#save-status").textContent="● "+error.message+" Herlaad om opnieuw te proberen.";
  }
}
boot();
