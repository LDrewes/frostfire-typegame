"use strict";

const Staging = (() => {
  // A beat connects the briefing, the on-screen prop and the action caused by typing.
  // Scenes with more than one beat switch at sequence boundaries, not in mid-word.
  const scenes = {
    "Vuur en ijs": {
      beats:[["shades","magic","Verjaag de ijsschimmen: F werpt vuur, J werpt ijs"]],
      ending:["gate","Het pad naar de brug is vrij","De laatste ijsschim smelt. Achter de poort ziet Vonk de losgesneden brug.","#ffbc86"]
    },
    "Een sprong over de kloof": {
      beats:[["bridge","hurdles","Spring van plank naar plank over de kloof"],["guardian","boss","Breek het ijs rond de Brugwacht"]],
      ending:["bridge","Jara opent de oversteek","De losse planken schuiven terug op hun plek. Jara gaat de kinderslee halen.","#8bf7ed"]
    },
    "Vonken in de sneeuw": {
      beats:[["wisp","sprint","Haal het dwaallicht in voordat het de kaart meeneemt"]],
      ending:["map","De kaart dwarrelt terug","Het dwaallicht laat de kaart vallen. Noa ziet de oude route naar de smidse.","#ffd98f"]
    },
    "Het slot van de smid": {
      beats:[["forge","door","Laat de runen in Fens werkplaats oplichten"]],
      ending:["forge","De smidse geeft haar sleutel prijs","Tussen twee bakstenen verschijnt een deur. Fen haalt de sleutel uit de oven.","#ffb588"]
    },
    "Onder vuur": {
      beats:[["avalanche","shield","Vang de vallende ijsscherven op terwijl de dorpelingen oversteken"]],
      ending:["forge","Iedereen is binnen","De laatste dorpelingen glippen naar binnen. Fen trekt de deur achter hen dicht.","#f9cf9c", "close"]
    },
    "De paleismuur": {
      beats:[["tower","high","Bouw een foutloze reeks op en spring naar de bel"]],
      ending:["tower","De paleisbel klinkt","De bel schommelt. Achter de muur ontwaakt de IJswachter.","#ffd590"]
    },
    "De IJswachter": {
      beats:[["guardian","boss","Raak de lichtgevende plekken op het pantser van de IJswachter"]],
      ending:["star","De wachter bevrijdt de kerstster","De ijsbol breekt. De ster wijst met haar licht het paarse spoor naar het bos aan.","#fff1ad"]
    },
    "Sporen van licht": {
      beats:[["trees","door","Ontsteek de runen op de bomen en zoek de lichtgolf"]],
      ending:["trees","Het bos onthult een pad","De bomen lichten één voor één op. Lia ziet waar de lichtgolf de rivier oversteekt.","#9bffd5"]
    },
    "De bevroren rivier": {
      beats:[["river","long","Neem een foutloze aanloop naar de overkant"]],
      ending:["river","Een landing aan de overkant","Je landt veilig net voordat de derde toon uitsterft en de ijsplaat wegzakt.","#b9f4ff"]
    },
    "Het geheim van de dennen": {
      beats:[["choir","rhythm","Laat Bas en zijn broers de runen meezingen"]],
      ending:["choir","Het dennenkoor zingt het wachtwoord","Bas valt een tel te laat in. Toch opent het bospad zich precies op de laatste noot.","#c1f597"]
    },
    "Boodschappers in de mist": {
      beats:[["torch","relay","Geef de lichtfakkel door bij elke afgemaakte reeks"]],
      ending:["torch","Lia steekt de wachtlamp aan","De laatste bosloper brengt het licht naar de wachtpost. De mist trekt open.","#ffe2a1"]
    },
    "De lange lichtweg": {
      beats:[["mist","distance","Houd een gelijkmatig ritme en laat de mist zakken"]],
      ending:["mist","De lichtweg komt bloot te liggen","De mist zakt tussen de bomen weg. Aan het einde staat de lessenaar van de dirigent.","#a0f1d9"]
    },
    "De Schaduwdirigent": {
      beats:[["conductor","boss","Doorbreek het ritme dat de lege mantel laat bewegen"]],
      ending:["map","Onder de mantel ligt een kaart","De mantel valt bij de lessenaar neer. De kaart wijst naar de diensttunnel onder het ijs.","#ddb8ff"]
    },
    "Kristallawine": {
      beats:[["fan","shield","Houd je schild tussen de ventilator, de kristallen en Vonk"]],
      ending:["fan","De kristallen vallen stil","Echo trekt de rem over. De bladen staan stil en Vonk komt achter je laars vandaan.","#bdc9ff"]
    },
    "De echokamer": {
      beats:[["echo","rhythm","Laat de eerste slag door het slot van de echokamer reizen"]],
      ending:["gate","De echodeur geeft mee","De laatste geluidsgolf bereikt het slot. De deur opent en daarachter loopt de schacht omhoog.","#a9d8ff"]
    },
    "De schacht": {
      beats:[["shaft","high","Verleng je foutloze aanloop en spring naar de bevroren sleutel"]],
      ending:["key","Onder het ijs staan twee letters","De sleutel komt los. In het ijs eronder staan de initialen R.V.","#d2bfff"]
    },
    "Over de breuklijn": {
      beats:[["crevasse","hurdles","Spring bij elke reeks naar de volgende springsteen"]],
      ending:["crevasse","De laatste springsteen houdt stand","Je springt van de plaat terwijl hij achter je scheurt. Echo wijst naar de machine.","#a9dcff"]
    },
    "De laatste fusee": {
      beats:[["fuse","relay","Geef de lichtzekering door zonder de ijswand te raken"]],
      ending:["fuse","De kern krijgt weer licht","De lichtzekering schuift in de kern. Onder de ijsmantel licht het bedieningspaneel op.","#c6fb9d"]
    },
    "De Gletsjerreus": {
      beats:[["engine","boss","Maak de platen rond het bedieningspaneel los"]],
      ending:["engine","Echo vindt de opname","De ijsplaten vallen weg. Op het scherm verschijnt Riv, de oud-kampioen die de machine aanzette.","#f0a8ef"]
    },
    "Team op de baan": {
      beats:[["torch","relay","Open de wisselzone met de wachtwoorden van je team"]],
      ending:["torch","Het stokje bereikt Sam","Sam krijgt het stokje in handen. Voor het eerst staat de hele ploeg op de baan.","#ffd693"]
    },
    "Het startsein": {
      beats:[["score","sprint","Zet de namen van de lopers op het startbord","player"]],
      ending:["score","De namen lichten op","Fien leest de namen voor. Het startlicht springt op groen.","#9ffac8","player"]
    },
    "De scoretafel": {
      beats:[["score","door","Stel de vragen en startseinen van Fien precies goed in"]],
      ending:["score","Het startsein staat er weer","Het bord knippert nog één keer. Dan staat er duidelijk: Start!","#ffd98e","START!"]
    },
    "Een bericht van Riv": {
      beats:[["score","shield","Houd de lichtkranten tegen en herstel het bericht van Riv"]],
      ending:["score","Het stadion leest Rivs bericht","De ruis verdwijnt. Nu hoort Sam wat Riv op de tribune probeerde te zeggen.","#f8bce6","RIV:"]
    },
    "Baan een en twee": {
      beats:[["score","sprint","Zet de nummerlampen boven baan 1 en 2 aan"]],
      ending:["score","Twee banen zijn klaar voor de start","De baanlampen springen aan. De eerste lopers trekken de bocht in, ieder op hun eigen baan.","#a6f7ce","1 · 2"]
    },
    "De dubbele polsstok": {
      beats:[["bar","high","Zet de spronghoogte vast en breng Sam over de lat"]],
      ending:["bar","De lat blijft liggen","Sam landt. De jury ziet de juiste hoogte op het bord en knikt.","#ffd59c"]
    },
    "Twee wisselzones": {
      beats:[["torch","relay","Geef het stokje door in wisselzones 5 en 6"]],
      ending:["torch","Het team neemt beide zones over","Het oude lint van Rivs ploeg wappert mee met het stokje over de lijn.","#ffbde0"]
    },
    "Het avondklassement": {
      beats:[["score","distance","Houd je ritme vast terwijl het bord de rondes telt"]],
      ending:["score","De telling is terug","De nummerlampen tonen de laatste rondes. Fien kan haar receptenboek weer dichtdoen.","#a9ebff","7 · 8"]
    },
    "De laatste rondetijd": {
      beats:[["pit","long","Typ de laatste cijfers en neem een foutloze aanloop"]],
      ending:["score","De jury slaat je aanloop op","Je landt in de springbak. Op het scorebord verandert Vonks nul in jouw echte rondetijd.","#ffcfad","9 · 0"]
    },
    "De nachtwedstrijd": {
      beats:[["score","door","Herstel het scorebord en roep alle teams naar de start"],["score","sprint","Laat alle ploegen tegelijk vertrekken"]],
      ending:["score","Riv staat weer aan de start","Alle banen lichten tegelijk op. Voor het eerst loopt ook Riv weer mee.","#ffc0e4","ALLE TEAMS"]
    },
    "De lichtparade": {
      beats:[["lights","door","Ontsteek de lampjes van de markt tot het podium"]],
      ending:["lights","Het plein licht op","Rivs rode fakkel bereikt het podium. Daarboven springen de slingers één voor één aan.","#ffd7a3"]
    },
    "De beat van de winter": {
      beats:[["organ","rhythm","Speel de lichtstroken van het festivalorkest"]],
      ending:["organ","Het plein danst mee","Op de laatste maat kleurt het orgel de sneeuw. Zelfs Bas staat mee te wiegen.","#f9b9ee"]
    },
    "Estafette van licht": {
      beats:[["torch","relay","Geef de vier vonken door naar de machine"]],
      ending:["heart","Riv vangt de laatste vonk","Riv neemt de fakkel over. Met alle vier de vonken doorbreekt ze het slot van de machine.","#ffd68e"]
    },
    "Het laatste vuur": {
      beats:[["engine","boss","Breek het pantser rond het Winterhart"],["heart","shield","Vang het Winterhart op met je schild"],["lights","rhythm","Breng het Winterhart naar het podium en ontsteek het plein"]],
      ending:["heart","Het Winterhart klopt weer","Jij en Riv tillen het hart op. Het antwoordt met duizend lichtjes boven het eerste feest dat jullie samen openen.","#ffe1a3","celebrate"]
    },
    "Toegift op het dak": {
      beats:[["organ","rhythm","Volg de lichtjes op Vonks geheime dakterras"]],
      ending:["lights","Een laatste applaus op het dak","De lichtjes dansen over de dakrand. De duiven houden nét lang genoeg hun snavel dicht.","#edbfff"]
    }
  };

  function cue(item,wave,total) {
    const beats=scenes[item.title].beats;
    const index=Math.min(beats.length-1,Math.floor(wave*beats.length/total));
    const [prop,action,goal,detail]=beats[index];
    return {prop,action,goal,detail,first:Math.ceil(index*total/beats.length),last:Math.ceil((index+1)*total/beats.length)};
  }

  return {cue,ending:item=>scenes[item.title].ending};
})();
