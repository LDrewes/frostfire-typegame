"use strict";

const Tempo = (() => {
  const pending = new Map();
  const selectedLevels = new Map();
  const lastPassages = new Map();
  const date = new Intl.DateTimeFormat("nl-NL",{dateStyle:"short",timeStyle:"medium"});
  const decimal = new Intl.NumberFormat("nl-NL",{maximumFractionDigits:1});
  const seconds = new Intl.NumberFormat("nl-NL",{minimumFractionDigits:2,maximumFractionDigits:2});
  const duration = ms => seconds.format(ms/1000)+" s";
  const visible = view => view.isConnected && $("#dialog").open;

  function open() {
    audioUnlock();
    const body = panel("Tempochallenge","BONUSLEVEL · DIRECT SPEELBAAR");
    const view = el("div",undefined,"tempo-view");
    body.append(view);
    if (pending.has(activeProfile)) submit(view,pending.get(activeProfile));
    else overview(view,activeProfile,selectedLevels.get(activeProfile) ?? "normal");
  }

  async function overview(view,id,level,result) {
    view.replaceChildren();
    if (result) {
      view.append(el("h3","Poging opgeslagen"),statGrid([
        [decimal.format(result.wpm),"Woorden per minuut"],
        [decimal.format(result.accuracy)+"%","Nauwkeurigheid"],
        [duration(result.durationMs),"Finishtijd"]
      ]),el("p",result.title+" · "+date.format(new Date(result.completedAt))));
    }
    const status = el("p","Scorebord en voortgang laden…");
    status.setAttribute("role","status");
    view.append(status);
    let scores;
    try {
      scores = await Persistence.tempo(id,level);
    } catch (error) {
      if (!visible(view)) return;
      status.textContent = error.message;
      view.append(button("Opnieuw laden",()=>overview(view,id,level,result)));
      return;
    }
    if (!visible(view)) return;
    status.remove();
    if (!result) {
      appendText(view,"Typ bij elke poging een ander winterverhaal. Kies een niveau om vergelijkbare teksten te oefenen.");
    }
    const levelInfo = scores.levels.find(choice=>choice.id===level);
    const levelSelect = options(scores.levels.map(choice=>[choice.id,choice.label]),level,choice=>{
      selectedLevels.set(id,choice);
      overview(view,id,choice);
    });
    const levelLabel = el("label","Moeilijkheidsgraad");
    const levelHelp = el("small",levelInfo.description);
    levelSelect.id = "tempo-level";
    levelHelp.id = "tempo-level-help";
    levelLabel.htmlFor = levelSelect.id;
    levelSelect.setAttribute("aria-describedby",levelHelp.id);
    const controls = el("div",undefined,"tempo-level");
    controls.append(levelLabel,levelSelect,levelHelp);
    view.append(controls);

    function start() {
      if (!visible(view)) return;
      const key = id+":"+level;
      const previous = lastPassages.get(key) ?? scores.history[0]?.passageId;
      const index = scores.passages.findIndex(passage=>passage.id===previous);
      const passage = scores.passages[(index+1)%scores.passages.length];
      lastPassages.set(key,passage.id);
      play(view,id,passage);
    }

    const actions = el("div",undefined,"dialog-actions");
    const launch = button(result?"Speel opnieuw":"Begin de challenge",()=>{
      audioUnlock();
      if (data.gear.name) {
        start();
        return;
      }
      actions.replaceChildren();
      addNameForm(actions,"Begin de challenge",async name=>{
        setPlayerName(name);
        if (!(await Persistence.flush(id))) return Persistence.profiles.get(id).error;
        start();
        return "";
      },true);
    },"primary");
    actions.append(launch);
    view.append(actions);
    levelSelect.focus({preventScroll:true});

    view.append(el("h3","Scorebord · "+levelInfo.label));
    if (scores.leaderboard.length) {
      appendText(view,"De 10 beste spelers op woorden per minuut. Bij gelijk tempo beslist de nauwkeurigheid.");
      view.append(scoreTable(
        ["#","Speler","WPM","Nauwkeurigheid","Datum en tijd"],
        scores.leaderboard.map((row,index)=>[
          index+1,row.name+(row.own?" (jij)":""),decimal.format(row.wpm),
          decimal.format(row.accuracy)+"%",date.format(new Date(row.completedAt))
        ]),
        "Scorebord"
      ));
    } else appendText(view,"Er staan nog geen pogingen op het scorebord.");

    view.append(el("h3","Jouw voortgang"));
    if (!scores.history.length) {
      appendText(view,"Zodra je de tekst hebt uitgetypt, verschijnt hier je eerste meting.");
      return;
    }
    const recent = scores.history.slice(0,10).reverse();
    appendText(view,"Laatste "+recent.length+(recent.length===1?" poging":" pogingen")+" · van oud naar nieuw");
    const charts = el("div",undefined,"tempo-charts");
    charts.append(
      chart(recent,"Typesnelheid (WPM)",row=>row.wpm,Math.max(...recent.map(row=>row.wpm))),
      chart(recent,"Nauwkeurigheid (%)",row=>row.accuracy,100)
    );
    view.append(charts);
    const history = el("details",undefined,"tempo-history");
    history.append(el("summary","Alle pogingen ("+scores.history.length+")"),scoreTable(
      ["Datum en tijd","Verhaal","Finishtijd","WPM","Nauwkeurigheid"],
      scores.history.map(row=>[
        date.format(new Date(row.completedAt)),row.title,duration(row.durationMs),
        decimal.format(row.wpm),decimal.format(row.accuracy)+"%"
      ]),
      "Jouw pogingen"
    ));
    view.append(history);
  }

  function scoreTable(headers,rows,label) {
    const wrapper = el("div",undefined,"tempo-table");
    wrapper.tabIndex = 0;
    wrapper.setAttribute("role","region");
    wrapper.setAttribute("aria-label",label);
    const table = el("table");
    const head = table.createTHead().insertRow();
    for (const header of headers) {
      const cell = el("th",header);
      cell.scope = "col";
      head.append(cell);
    }
    const body = table.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      for (const value of values) row.append(el("td",value));
    }
    wrapper.append(table);
    return wrapper;
  }

  function chart(rows,label,value,max) {
    const figure = el("figure",undefined,"tempo-chart");
    figure.append(el("figcaption",label));
    const bars = el("ol",undefined,"tempo-bars");
    for (const row of rows) {
      const reading = decimal.format(value(row));
      const item = el("li");
      item.title = date.format(new Date(row.completedAt))+" · "+reading;
      const bar = el("span",undefined,"tempo-bar");
      bar.style.setProperty("--height",value(row)/max*100+"%");
      bar.setAttribute("aria-hidden","true");
      const measure = el("span",reading);
      item.append(bar,measure);
      bars.append(item);
    }
    figure.append(bars);
    return figure;
  }

  function play(view,id,passage) {
    view.replaceChildren(el("h3",passage.title));
    const help = el("p","De klok start bij je eerste teken. Typ de tekst exact over; probeer een verkeerd teken opnieuw.");
    help.id = "tempo-help";
    const completed = el("span",undefined,"tempo-completed");
    const current = el("mark");
    const remaining = el("span");
    const prompt = el("p",undefined,"tempo-prompt");
    prompt.id = "tempo-prompt";
    prompt.append(completed,current,remaining);
    const label = el("label","Typ het verhaal");
    label.htmlFor = "tempo-input";
    const field = el("textarea",undefined,"tempo-input");
    field.id = "tempo-input";
    field.rows = 3;
    field.spellcheck = false;
    field.autocomplete = "off";
    field.setAttribute("autocorrect","off");
    field.setAttribute("autocapitalize","off");
    field.setAttribute("aria-describedby","tempo-help tempo-prompt");
    const progress = el("progress");
    progress.max = passage.text.length;
    progress.setAttribute("aria-label","Getypte tekens");
    const clock = el("span",duration(0));
    const feedback = el("span","");
    feedback.setAttribute("role","status");
    const hud = el("div",undefined,"tempo-hud");
    hud.append(progress,clock);
    view.append(help,prompt,label,field,hud,feedback,button("Stop poging",open));

    let accepted = "";
    let errors = 0;
    let started;
    let timer;
    const updatePrompt = () => {
      completed.textContent = accepted;
      current.textContent = passage.text[accepted.length];
      remaining.textContent = passage.text.slice(accepted.length+1);
      progress.value = accepted.length;
    };
    updatePrompt();
    for (const event of ["paste","drop"]) field.addEventListener(event,event=>{
      event.preventDefault();
      feedback.textContent = "Typ het verhaal zelf; plakken is uitgeschakeld.";
    });

    field.addEventListener("input",event=>{
      if (event.isComposing) return;
      const now = performance.now();
      const previous = accepted;
      if (field.value.startsWith(previous) && field.value.length > previous.length) {
        if (started === undefined) {
          started = now;
          timer = setInterval(()=>{
            if (!visible(view) || !field.isConnected) clearInterval(timer);
            else clock.textContent = duration(performance.now()-started);
          },100);
        }
        const previousErrors = errors;
        for (const character of field.value.slice(previous.length)) {
          if (character === passage.text[accepted.length]) accepted += character;
          else errors++;
        }
        if (errors > previousErrors) typingErrorSound();
        feedback.textContent = errors ? "Aantal fouten: "+errors : "";
      }
      if (field.value !== accepted) field.value = accepted;
      field.setSelectionRange(accepted.length,accepted.length);
      if (accepted === passage.text) {
        clearInterval(timer);
        const attempt = {
          id, passageId:passage.id, text:accepted, errors,
          attemptId:Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,"0")).join(""),
          durationMs:Math.max(1,Math.round(now-started))
        };
        pending.set(id,attempt);
        submit(view,attempt);
        return;
      }
      updatePrompt();
    });
    field.focus();
  }

  async function submit(view,attempt) {
    const status = el("p","Poging opslaan…");
    status.setAttribute("role","status");
    view.replaceChildren(status);
    let result;
    try {
      if (!(await Persistence.flush(attempt.id))) throw new Error(Persistence.profiles.get(attempt.id).error);
      result = await Persistence.saveTempo(attempt);
    } catch (error) {
      if (!visible(view)) return;
      status.textContent = "Poging niet opgeslagen: "+error.message;
      view.append(button("Opnieuw opslaan",()=>submit(view,attempt),"primary"));
      return;
    }
    if (pending.get(attempt.id) === attempt) pending.delete(attempt.id);
    if (visible(view)) overview(view,attempt.id,result.level,result);
  }

  return {open};
})();
