"use strict";

const Minigames = (() => {
  const games = [
    {type:"snow",title:"Sneeuwvangst",goal:"Vang de kristalvlok. Druk op de toets onder ❄ en ontwijk de donkere sneeuwballen."},
    {type:"post",title:"Pakjespost",goal:"Bezorg het pakje bij het huis met hetzelfde symbool. Druk op de toets onder dat huis."},
    {type:"bells",title:"Bellengeheugen",goal:"Onthoud de toetsen op de bellen van links naar rechts. Verberg het rijtje als je klaar bent en speel de melodie terug."}
  ];
  const marks=["◆","●","▲"];
  const bellNotes=[392,494,587];

  function shuffle(values) {
    const list=[...values];
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }

  function create(item) {
    const definition=games[item.id==="bonus"?2:item.id%games.length];
    const keys=[...new Set(item.pool)].filter(key=>key!==" " && !Campaign.physical(key).shifted && Campaign.allowed(key,item.pool));
    const newKeys=new Set(item.keys);
    const selected=shuffle(keys.filter(key=>newKeys.has(key))).slice(0,2);
    const pads=shuffle([...selected,...shuffle(keys.filter(key=>!selected.includes(key))).slice(0,3-selected.length)]);
    const turns=Array.from({length:definition.type==="bells"?Math.min(5,3+item.world):6}, (_, i)=>{
      const lanes=definition.type==="bells"?pads:shuffle(pads);
      const target=i===0&&selected.length?selected[0]:lanes[Math.floor(Math.random()*lanes.length)];
      const stamps=shuffle(marks).slice(0,lanes.length);
      return {lanes,target,stamps};
    });
    return {definition,turns,pads,step:0,mistakes:0,hints:0,preview:definition.type==="bells"};
  }

  return {create,bellNotes};
})();
