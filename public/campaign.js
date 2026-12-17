"use strict";

const Campaign = (() => {
  const worlds = [
    { name:"Het bevroren dorp", lines:["Het bevroren","dorp"], story:"Het Winterhart is gestolen. Volg Vonk door het besneeuwde dorp en ontdek het vuur dat in je vingers schuilt.", end:"Uit het masker van de IJswachter valt een scherf van het Winterhart. Vonk ziet paarse sporen naar het noorderlichtbos." },
    { name:"Het noorderlichtbos", lines:["Het","noorderlichtbos"], story:"Een gekaapt noorderlicht wijst de weg. Vertrouw op het bosorkest, ook al bestaat het voornamelijk uit drie toonvaste dennen.", end:"De Schaduwdirigent blijkt een lege mantel. Op zijn lessenaar ligt een kaart van de ijsgrotten. Iemand stuurde hem aan." },
    { name:"De ijsgrotten", lines:["De ijsgrotten"], story:"Diep onder het ijs bouwt iemand een machine die het festival moet bevriezen. En die iemand heeft jouw startnummer aan de muur hangen.", end:"De machine gaat uit. Een opname flitst aan: oud-kampioen Riv wil het festival stilleggen. De stad heeft haar team jaren geleden laten vallen." },
    { name:"Het winterstadion", lines:["Het","winterstadion"], story:"Vorm een team en kwalificeer je voor de nachtwedstrijd. Als het stadion weer licht geeft, kun je Riv eindelijk spreken.", end:"Je team loopt een ereronde en nodigt ook oud-atleten uit. Riv aarzelt. Dan slaat haar machine op hol: het Winterhart dreigt te breken." },
    { name:"Het grote kerstfestival", lines:["Het grote","kerstfestival"], story:"Riv sluit zich bij je aan. Ontsteek de festivallampen en breng het hart terug vóór de laatste beat uitsterft.", end:"Het Winterhart barst open in duizend ongevaarlijke lichtjes. Riv draagt het eerste licht met je naar het podium. De wedstrijden gaan door. Vonk wint goud in koekjes vangen." }
  ];

  const kinds = {
    magic:["Magie","✦","Vuur & ijs","Raak de ijsschimmen"],
    sprint:["Sprint","ϟ","Versnel","Bouw snelheid op"],
    hurdles:["Hordelopen","⌁","Spring","Voltooi elke reeks om een horde te nemen"],
    long:["Verspringen","↗","Neem een aanloop","Een foutloze reeks geeft een langere sprong"],
    high:["Hoogspringen","⇧","Bouw sprongkracht","Houd een lange foutloze reeks vast"],
    relay:["Estafette","⇄","Geef door","Geef bij elke reeks het stokje door"],
    distance:["Middenafstand","≈","Houd tempo","Typ in een gelijkmatig ritme"],
    door:["Verkenning","◇","Breek het slot","Onthul de doorgang"],
    shield:["Verdediging","⬡","Vorm een schild","Vang de ijsscherven op"],
    rhythm:["Ritme","♫","Volg de beat","Raak de beat; gemiste beats kosten niets"],
    boss:["Eindbaas","♜","Doorbreek het pantser","Raak de zwakke plek in elke fase"]
  };

  const stages = [];
  function mission(world,title,kind,keys,story,reward="",passages=null) {
    const earlier = stages.at(-1)?.pool ?? "";
    const pool = [...new Set((earlier + keys).match(/⇧[LR]|./g))].join("");
    const stage = { id:stages.length,world,title,kind,keys,pool,story,reward,passages };
    stages.push(stage);
  }

  mission(0,"Vuur en ijs","magic","fj","Vonk wijst naar de flakkerende runen. Met F gooi je vuur; met J schiet je ijs. Maak de weg vrij voor jullie eerste reddingsactie.","Vuur- en ijsrunen");
  mission(0,"Een sprong over de kloof","hurdles"," ","De ijsbrug mist een paar planken. Met je duim geef je de springrunen precies genoeg ruimte.","Poollicht-schoenen");
  mission(0,"Vonken in de sneeuw","sprint","dk","Een lichtje met een gestolen kaart vlucht de markt af. Haal het in voor het door de poort glipt.");
  mission(0,"Het slot van de smid","door","sl","De smid bewaart in haar werkplaats een sleutel. Ze is alleen vergeten waar de deur zit.","Geheime smidskist");
  mission(0,"Onder vuur","shield","a;","IJsscherven vallen uit de toren. Bescherm de dorpelingen terwijl ze naar de werkplaats rennen.");
  mission(0,"De paleismuur","high","gh","De poort is dicht. Vonk beweert dat muren gewoon erg ambitieuze horden zijn.");
  mission(0,"De IJswachter","boss","","De wachter van het paleis heeft de kerstster in een ijsbol opgesloten. Raak zijn zwakke plekken met je hele basisrij.","Vonk als reisgenoot");

  mission(1,"Sporen van licht","door","ei","In iedere boom zit een letter verborgen. Vind het eerste pad naar de gekaapte lichtgolf.","Noorderlicht-jas");
  mission(1,"De bevroren rivier","long","ru","Neem een aanloop over de donkere oever. Achter je begint het ijs te zingen.");
  mission(1,"Het geheim van de dennen","rhythm","ty","Drie dennen kennen het wachtwoord. Eén loopt altijd een tel achter; luister naar Vonks lichtsignaal.");
  mission(1,"Boodschappers in de mist","relay","wo","De boslopers dragen je lichtfakkel naar de volgende wachtpost. Geen teamlid hoeft alleen door de mist.");
  mission(1,"De lange lichtweg","distance","qp","De mist trekt weg als je een rustig, gelijkmatig tempo houdt.");
  mission(1,"De Schaduwdirigent","boss","","Doorbreek het ritme van de schaduw. Het bos speelt mee.","Aurora-schild");

  mission(2,"Kristallawine","shield","vm","Een ventilator van ijs slingert kristallen over het pad. Bescherm Vonk, die dapper achter jouw laars staat.");
  mission(2,"De echokamer","rhythm","c,","Luister naar de echo van de machine. Haar dreun vertelt je wanneer de volgende deur openstaat.");
  mission(2,"De schacht","high","x.","Boven de schacht zweeft een sleutel. Breng je sprong op hoogte zonder je concentratie te verliezen.","Kristal-schoenen");
  mission(2,"Over de breuklijn","hurdles","z/","De hele vloer splijt. Pak de springstenen in een reeks, niet in paniek.");
  mission(2,"De laatste fusee","relay","bn","Vonk en de boslopers geven je de lichtzekering aan. Breng haar naar de kern voor het ijs weer aangroeit.");
  mission(2,"De Gletsjerreus","boss","","Trek de ijsmantel los van de machine. Laat alle letters samenwerken.","Kristalhandschoenen");

  mission(3,"Team op de baan","relay","","Luister naar je teamgenoten. Hun Nederlandse wachtwoorden openen de wisselzone.","Estafette-hesje",
    ["ijs vuur sprint team licht vonk","sneeuw baan bocht wissel goud start","loop samen naar de finish"] );
  mission(3,"Het startsein","sprint","⇧L⇧R","Aan de start schrijft de omroeper jullie namen groot. Gebruik steeds de Shift-toets aan de andere kant van de hoofdletter.","",
    ["Vonk en Riv lopen samen","Een hond volgt Sam","Jij en Sam gaan snel","Links staat Fien naast Kia"]);
  mission(3,"De scoretafel","door","!?","Een verraste omroeper is een luide omroeper. Kopieer letterlijk wat er op de scoretafel verschijnt.","",
    ["Klaar? Start! Nog een ronde!","Vonk, ga je mee? Ja!","Klaar? Spring! Hoger!"] );
  mission(3,"Een bericht van Riv","shield",":","Riv houdt de lichtkranten tegen. Ontcijfer haar noodbericht op het scorebord.","",
    ["Riv zegt: wijk uit!","Vonk roept: pas op!","We weten het: Riv is hier."] );
  mission(3,"Baan een en twee","sprint","12","De eerste lopers trekken de baan op. Houd de nummerlampen bij.");
  mission(3,"De dubbele polsstok","high","34","Sla de juiste hoogtes op. De scheidsrechter kijkt mee.");
  mission(3,"Twee wisselzones","relay","56","Het team neemt de vijfde en zesde wisselzone over.");
  mission(3,"Het avondklassement","distance","78","Vonk belooft te stoppen met rondes tellen als jij het overneemt.");
  mission(3,"De laatste rondetijd","long","90","De jury wil de hele reeks getallen zien, inclusief die ene ronde van nul seconden. Vraag het Vonk niet.");
  mission(3,"De nachtwedstrijd","boss","","Het scorebord is zwart. Zet de finale-instructies terug zodat ieder team tegelijk aan de start verschijnt.","Stadionmedaille",
    ["Riv, start op baan 7. Vonk telt af: 3, 2, 1!","Loop 90 meter. Wie haalt de finish?","Vonk, pak 4 vlaggen en tel tot 6."] );

  mission(4,"De lichtparade","door","","Mensen stromen de straat op. Steek de lange snoeren lampjes aan, van de markt tot het podium.","Festival-jas",
    ["De stad licht langzaam op. Riv draagt de rode fakkel, terwijl Vonk de weg naar het plein wijst.","Langs het plein hangen 24 lampen. De eerste is blauw, de laatste lijkt te dansen."] );
  mission(4,"De beat van de winter","rhythm","","Het orkest maakt een geheel nieuw kerstnummer. Jij bedient het lichtorgel.","Verborgen toegift",
    ["Rood en blauw, ijs en vuur. Volg de beat en kleur de nacht.","De beat valt stil. Hoor je de bellen? Daar is de nieuwe maat!","Vonk telt tot 4. Op tel 1 danst het hele plein."] );
  mission(4,"Estafette van licht","relay","","Jij, Riv en de stadionploeg brengen 4 vonken naar de machine.","",
    ["Geef het licht door aan Riv. Zij kent de route over de brug, ook als het hard sneeuwt.","Na 4 wissels is de fakkel terug. Draag haar naar de grote poort en wacht op Vonk."] );
  mission(4,"Het laatste vuur","boss","","De gebroken machine bouwt een kolossale ijsvorm rond het Winterhart. Houd de maat, doorbreek het schild en vang het hart.","Kroon van de Winterspelen",
    ["Riv roept: de kern is open! Vonk, spring naar het blauwe licht en houd het schild hoog.","Nog 10 tellen. Til het Winterhart samen op, draag het naar de top en geef het terug aan de stad.","Het hart klopt weer. De strijd is voorbij! Zet de muziek aan en laat de sneeuw dansen."] );

  const bonus = {id:"bonus",world:4,title:"Toegift op het dak",kind:"rhythm",pool:stages.at(-1).pool,keys:"",
    story:"Vonk heeft een geheim podium gebouwd boven de stad. Tijd voor een toegift!",
    reward:"Sterrenvonk", passages:["De sterren dansen op het dak. Vonk roept: nog een keer!","Tel tot 8 en volg het licht. De stad zingt zachtjes mee."]};

  const zones = [
    ["qaz1","#f4a8c9","linkerpink"], ["wsx2","#e4b7fb","linkerringvinger"], ["edc3","#99caff","linkermiddelvinger"],
    ["rfvtgb45","#8ce6dd","linkerwijsvinger"], ["yhnujm67","#ffa17d","rechterwijsvinger"],
    ["ik,8","#ffd196","rechtermiddelvinger"], ["ol.9","#ede696","rechterringvinger"], ["p;/0","#b1eea5","rechterpink"],
    [" ","#b6d0fb","duim"]
  ];
  const base = {"!":"1","?":"/",":":";"};
  const practiceWords = (
    "af al als as ja jas las kas das kaas sla saai dak lak hak haak haas hal gas hals gal slag glas " +
    "ga dag dal laag gaaf lach lag hagel haast glad slang slaap feest fee feestdag " +
    "ijs dij hij zij stijl eiland die dier drie dit dat de het hier heet heel held leer leeg deel " +
    "licht dicht recht echt ergens erg idee ieder iedereen derde eerste einde reden regen ridder draad raad " +
    "deur duur vuur rust ruit uur wadi wat wie waar weer twee weet wit winter winterdag winterjas water pad " +
    "woud hout ouder trouw goud rood geel goed groen rustig sterk start stadion straat ster sterren sfeer " +
    "woord woorden dorp poort toren route schat sneeuw sneeuwhut sneeuwhaas wolk wolf pool poollicht " +
    "boom bos bron brug brood bord vos voet vet vlam vlot vuurvlieg vinger vriend vreemd vrij vrede veer " +
    "maan man meer mist muts muis melk muziek maat moed mode map masker me mee team adem droom " +
    "club code circus citroen contact actie race coach kokos cacao kerst kerstboom kerstfeest kerstster " +
    "zon zout zomer zebra kruis kruisje kist reus rots natuur avontuur bon bonte bel bellen beker baken " +
    "loop loper vallen springen sprong horde sprint ritme tempo trein treinreis noord nacht noorderlicht " +
    "kloof grot grotten kristal kristallen vonk vonken paleis ijskoud ijzig ijspret slede slee sjaal schoen " +
    "schoenen was want wind zacht snel acht vijf zes zeven negen nul twee twaalf drie vier tien minuut " +
    "schouder vingers duim pink wissel wisselen medaille winnen wedstrijd kampioen kampioenen finale festival"
  ).split(/\s+/);
  function physical(char) {
    const key = base[char] ?? char.toLowerCase();
    const shifted = char !== key;
    const zone = zones.find(([keys]) => keys.includes(key));
    return {key, shifted, shift:zone && (zones.indexOf(zone) < 4 ? "ShiftRight" : "ShiftLeft"), zone};
  }
  function allowed(char,pool) {
    if (char === "!") return pool.includes("!") && pool.includes("⇧R");
    if (char === "?" || char === ":") return pool.includes(char) && pool.includes("⇧L") && pool.includes(base[char]);
    const {key,shifted,shift} = physical(char);
    return pool.includes(key) && (!shifted || pool.includes(shift === "ShiftLeft" ? "⇧L" : "⇧R"));
  }
  function label(key) {
    return {" ":"spatie","⇧L":"linker Shift","⇧R":"rechter Shift"}[key] ?? key.toUpperCase();
  }
  function instructions(char) {
    const {zone,shifted,shift} = physical(char);
    return char === " " ? "spatie met je duim" :
      label(char) + " met je " + zone?.[2] + (shifted ? " en " + (shift === "ShiftLeft" ? "linker" : "rechter") + " Shift" : "");
  }

  function build(stage, data, round, difficulty) {
    const previous = stages[stage.id - 1]?.pool ?? "";
    const available = (stage.pool.match(/⇧[LR]|./g)??[]).filter(key => !key.startsWith("⇧"));
    const fresh = [...stage.keys].filter(key => available.includes(key));
    const letters = available.filter(key => key !== " ");
    const weak = Object.keys(data.keys).filter(key => key !== " " && allowed(key,stage.pool) && data.keys[key].bad > 0)
      .sort((a,b) => errorWeight(data.keys[b]) - errorWeight(data.keys[a])).slice(0,4);
    const pairs = Object.entries(data.pairs).filter(([pair, score]) => score.bad > 0 && [...pair].every(key => allowed(key,stage.pool)))
      .sort((a,b) => errorWeight(b[1]) - errorWeight(a[1])).slice(0,4).map(([pair]) => pair);
    const pick = array => array[Math.floor(Math.random() * array.length)];
    const previousAttempt=data.history?.at(-1);
    const needsBreathingRoom=previousAttempt?.id===stage.id &&
      previousAttempt.good/Math.max(1,previousAttempt.good+previousAttempt.bad)<.95;
    const waveCount = difficulty === "plus" ? 7 : difficulty === "calm" || needsBreathingRoom ? 5 : 6;
    let waves = [];

    if (stage.passages) {
      const arranged = stage.passages.filter(line => [...line].every(key => allowed(key, stage.pool)));
      if (!arranged.length) throw Error("Geen geldige Nederlandstalige opdracht.");
      const count = stage.world === 4 ? 3 : waveCount;
      waves = Array.from({length:count}, (_, index) => {
        const phrase = arranged[(index + round) % arranged.length];
        return weak.length && index % 2 === 1 ?
          arranged.reduce((best,line) => scoreLine(line) > scoreLine(best) ? line : best, phrase) : phrase;
      });
      // Adaptive passage selection must still sample each new key at least twice.
      const needed = stage.keys.includes("⇧") ? ["⇧L","⇧R"] : fresh;
      for (const key of needed) {
        const samples = line => [...line].filter(char=>contains(char,key)).length;
        const line = arranged.find(text=>samples(text)>0);
        if(!line) throw Error("Nieuwe toets ontbreekt in de oefentekst: "+label(key));
        const missing = 2-waves.reduce((total,wave)=>total+samples(wave),0);
        for(let i=0;i<missing;i+=samples(line)) waves.push(line);
      }
      function scoreLine(line) {
        return weak.filter(key => line.includes(key)).length + 2 * pairs.filter(pair => line.includes(pair)).length;
      }
    } else {
      const primary = fresh.filter(key => key !== " ");
      const old = letters.filter(key => previous.includes(key));
      const review = [...old].sort(() => Math.random() - .5);
      const bag = [...letters,...weak,...weak,...primary,...primary];
      if (stage.id === 0 && round === 0 && !data.history?.some(entry=>entry.id===0)) waves = ["f","j","ff","jj","fj","jf","fjf","jfj","ffj","jjf","fjjf","jffj","fjfj","jfjf"];
      else {
        for (let i=0;i<waveCount;i++) {
          const length = stage.id === 0 ? 6 : 8 + Math.floor(stage.world/2);
          const middle = pairs.length && i % 2 === 1 ? pick(pairs) : "";
          let wave = "";
          if (stage.keys === " ") wave = i % 2 ? "fj jj jf" : "f j ff fj";
          else {
            wave = (primary.length ? primary[i % primary.length] + primary[(i+1) % primary.length] : "") + middle;
            while(wave.length < length) {
              if (waves.length && stage.pool.includes(" ") && wave.length % 4 === 3 && !wave.endsWith(" ")) wave += " ";
              else wave += review.shift() ?? pick(bag);
            }
          }
          waves.push(wave.trim());
        }
        // Every accumulated key appears in review missions, and prior keys rotate into new material.
        if (review.length && !primary.length) waves.push(...review.join("").match(/.{1,8}/g));
      }
    }
    if (!stage.passages && stage.world<3 && stage.pool.includes(" ")) {
      const legalWords=[...new Set(practiceWords)].filter(word=>[...word].every(char=>allowed(char,stage.pool)));
      if(legalWords.length>=3){
        const words=[...legalWords].sort((a,b)=>wordWeight(b)-wordWeight(a));
        const bag=words.slice(0,Math.min(words.length,12));
        const original=waves.join("");
        const required=fresh.length?fresh:[...new Set(original)];
        for(let i=1;i<waves.length;i+=2){
          const first=bag.splice(Math.floor(Math.random()*bag.length),1)[0]??pick(legalWords);
          const second=pick(legalWords.filter(word=>word!==first));
          waves[i]=first+" "+second;
        }
        const combined=waves.join("");
        let revision="";
        for(const key of required){
          const minimum=fresh.length?2:1;
          const count=combined.split(key).length-1;
          revision+=key.repeat(Math.max(0,minimum-count));
        }
        if(revision.trim())waves.push(...revision.match(/.{1,9}/g));
        function wordWeight(word){
          return weak.filter(key=>word.includes(key)).length + 2*fresh.filter(key=>word.includes(key)).length;
        }
      }
    }
    if (!waves.length || waves.some(wave => !wave || [...wave].some(char => !allowed(char,stage.pool)))) {
      throw Error("Typeopdracht bevat een toets die nog niet is uitgelegd.");
    }
    return waves;
  }
  function contains(line,key) {
    return [...line].some(char => {
      const info = physical(char);
      if (key === "⇧L" || key === "⇧R") return info.shifted && info.shift === (key === "⇧L" ? "ShiftLeft" : "ShiftRight");
      return char === key || info.key === key;
    });
  }
  function errorWeight(entry) { return entry.bad / Math.max(1,entry.good+entry.bad); }
  return {worlds,kinds,stages,bonus,zones,physical,allowed,label,instructions,build,contains};
})();
