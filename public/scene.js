"use strict";

const Scene = (() => {
  const canvas = document.querySelector("#scene");
  const typingPanel = document.querySelector("#typing-panel");
  const endingCaption = document.querySelector(".ending-caption");
  const ctx = canvas.getContext("2d");
  let w=1,h=1,world=0,stage=null,motion=true,gear={},ratio=0,phase=0,effect=null;
  let chain=0,bloom=null,cue=null,ending=null;
  let sparks=[],run=false,distance=0,last=0,targetDistance=0,beat=0,team=0,ground=0;
  const colors = [["#142c50","#407f99","#71e2ea","#dceffb"],["#10243f","#2a5064","#51ffbe","#c2e9ee"],["#182046","#4a427c","#a194ff","#dcdcff"],["#111b36","#4d538e","#fe9b83","#dfedff"],["#231538","#632c60","#fa80d6","#fff1fe"]];
  const snow = Array.from({length:115}, () => [Math.random(),Math.random(),.45+Math.random()*1.65,Math.random()]);
  const rand = n => {const a=Math.sin(n*127.1+37.3)*43758.5453; return a-Math.floor(a);};
  function path(c, points, fill, stroke, width=1) {
    c.beginPath(); c.moveTo(...points[0]); for(const point of points.slice(1)) c.lineTo(...point);
    c.closePath();
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function line(c,x,y,xx,yy,color,width=1) {
    c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.stroke();
  }
  function circle(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"transparent");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function dog(c,x,y,s,t=0,portrait=false) {
    const item=gear.dogItem;
    const christmas=item?.id==="vonk-christmas-suit";
    const darkFur="#613a2d", fur="#aa6e46", lightFur="#d09a6b";
    const trim="#fff2db";
    c.save();c.translate(x,y);c.scale(s,s);
    if(portrait){
      path(c,[[-18,23],[-16,16],[-10,9],[9,9],[16,15],[19,23]],christmas?item.color:fur);
      if(christmas){
        line(c,-11,13,0,17,trim,4);line(c,0,17,11,13,trim,4);
        circle(c,0,21,1.8,"#ffca73");
      }
    }else{
      const step=Math.sin(t)*4;
      const tail=Math.sin(t*.8)*4;
      path(c,[[-19,-5],[-31,-8],[-40,-14+tail],[-42,-21+tail],[-37,-18+tail],[-37,-23+tail],[-31,-17+tail],[-28,-13],[-18,-13]],darkFur);
      line(c,-20,-2,-18+step,4,fur,5);
      line(c,2,-2,4-step,4,fur,5);
      circle(c,-17+step,4,2.6,lightFur);circle(c,5-step,4,2.6,lightFur);
      path(c,[[-26,-5],[-24,-12],[-17,-16],[-10,-15],[-12,-18],[-3,-15],[8,-15],[13,-7],[7,0],[-4,2],[-9,-1],[-13,2],[-21,0]],fur);
      if(christmas){
        path(c,[[-24,-12],[-17,-16],[-3,-15],[9,-15],[12,-6],[5,0],[-19,0],[-25,-5]],item.color,"#782030");
        line(c,-22,-12,-22,-2,trim,3);
        line(c,-10,-15,-9,0,"#522b2a",3);
        path(c,[[-12,-9],[-6,-9],[-6,-5],[-12,-5]],"#eebb67");
      }else{
        line(c,-20,-11,-16,-13,lightFur,1.5);
        line(c,-17,-8,-12,-11,lightFur,1.5);
      }
      c.translate(8,-13);
    }
    // Broad, uneven ears hang down beside the shaggy muzzle.
    c.beginPath();c.moveTo(-10,-10);
    c.bezierCurveTo(-20,-14,-22,-4,-20,5);
    c.lineTo(-18,10);c.lineTo(-15,8);c.lineTo(-15,11);
    c.quadraticCurveTo(-8,8,-9,-3);
    c.quadraticCurveTo(0,-12,10,-10);
    c.bezierCurveTo(18,-12,22,-4,20,7);
    c.lineTo(17,11);c.lineTo(15,9);c.lineTo(13,11);
    c.quadraticCurveTo(8,8,7,-1);c.closePath();
    c.fillStyle=darkFur;c.fill();
    line(c,-18,-3,-17,4,"#8a5439",2);line(c,17,-2,18,5,"#8a5439",2);
    path(c,[[-14,-5],[-11,-11],[-7,-12],[-10,-16],[-2,-14],[1,-18],[4,-13],[9,-15],[8,-11],[13,-8],[14,0],[17,5],[13,5],[14,9],[9,9],[7,13],[1,14],[-5,13],[-9,10],[-14,10],[-13,6],[-17,5],[-14,0]],fur);
    path(c,[[-10,-4],[-6,-10],[-2,-8],[0,-11],[3,-7],[8,-9],[11,-4],[6,-5],[4,-1],[1,-5],[-2,-2],[-4,-6]],lightFur);
    path(c,[[-11,5],[-6,1],[0,3],[6,1],[11,5],[9,7],[10,10],[6,9],[4,13],[0,12],[-4,13],[-6,10],[-10,10],[-9,7]],"#e2b58b");
    const ink="#292023";
    circle(c,-7,-1.5,2.1,ink);circle(c,7,-1.5,2.1,ink);
    circle(c,-7.5,-2.1,.65,trim);circle(c,6.5,-2.1,.65,trim);
    c.fillStyle=ink;c.beginPath();c.ellipse(0,5,3.8,2.7,0,0,Math.PI*2);c.fill();
    line(c,0,7,0,9,ink,1);line(c,0,9,3,8.5,ink,1);
    if(christmas){
      path(c,[[-12,-11],[-7,-18],[-1,-23],[5,-22],[12,-18],[15,-14],[9,-15],[7,-11]],item.color,"#8b2838");
      line(c,-12,-11,8,-12,trim,4);
      circle(c,15,-15,3.4,trim);
    }else if(item){
      line(c,-9,12,8,13,item.color,4);
      if(item.id==="fox-bell"){
        circle(c,3,16,3.3,item.color);line(c,1.5,16.5,4.5,16.5,darkFur,1);
      }
      if(item.id==="fox-ribbon"){
        path(c,[[-4,13],[-11,9],[-11,17],[-4,14],[3,17],[3,9]],item.color,"#ffe5f1",1);
      }
      if(item.id==="fox-scarf")line(c,6,13,10,19,item.color,4);
    }
    c.restore();
  }

  function fir(x,y,s,color,dressed) {
    path(ctx,[[x,y-s],[x+s*.22,y-s*.48],[x+s*.15,y-s*.48],[x+s*.33,y-s*.22],[x+s*.22,y-s*.22],[x+s*.43,y],[x-s*.43,y],[x-s*.22,y-s*.22],[x-s*.33,y-s*.22],[x-s*.15,y-s*.48],[x-s*.22,y-s*.48]],color);
    if(dressed) for(let i=0;i<6;i++) {
      const by=y-s*(.11+i*.116),bx=x+(rand(i+x*.01)-.5)*(y-by > s*.4 ? s*.25 : s*.58);
      glow(ctx,bx,by,9,i%2?"#ffd08785":"#6cffdc85");circle(ctx,bx,by,1.6,i%2?"#ffe09b":"#a8ffe8");
    }
  }

  function background(t,floor) {
    const [dark,mid,accent,snowColor]=colors[world];
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#080e23");sky.addColorStop(.71,mid);sky.addColorStop(1,dark);
    if(world!==0) {
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      glow(ctx,w*.67,h*.31,h*.68,accent+"52");
      if(world!==2) {
        circle(ctx,w*.75,h*.25,Math.min(w,h)*.07,"#dff4fa");
        for(let band=0;band<3;band++) {
          const g=ctx.createLinearGradient(0,0,0,h*.48);g.addColorStop(0,"transparent");g.addColorStop(.6,accent+"7d");g.addColorStop(1,"transparent");
          const points=[];
          for(let i=0;i<23;i++) points.push([i*w/22,h*(.12+band*.05)+Math.sin(i*.29+band+t*.00032)*h*.085]);
          path(ctx,[...points,...points.toReversed().map(([x,y])=>[x,y+h*.09])],g);
        }
      }
      for(let layer=0;layer<3;layer++){
        const points=[[-100,floor+25]];
        for(let i=-1;i<13;i++) {
          const x=i*(w/9)-(distance*(.07+layer*.08)%(w/9));
          const y=floor*.53+rand(i+layer*55)*floor*.36+layer*h*.053;
          points.push([x,y]);
        }
        points.push([w+120,floor+25]);path(ctx,points,[dark,mid,dark][layer]);
      }
      for(let i=0;i<23;i++) {
        const x=((i*103-distance*.27)%(w+180)+w+180)%(w+180)-90,y=floor-rand(i)*17;
        const s=(.12+rand(i+4)*.26)*h;
        if(world===1) fir(x,y,s,i%2?"#0c2434":"#163b48",i%3===0);
        if(world===2) {
          const top= i%3===0;
          path(ctx,[[x-38,top?0:y],[x-8,top?s:y-s],[x+10,top?s*.75:y-s*.77],[x+33,top?0:y]],i%2?"#665eae":"#3f4384",accent+"65",1);
          line(ctx,x-8,top?s:y-s,x+4,top?0:y,accent+"a1");
        }
        if(world>=3) {
          const hh=world===3?s*.43:s*.67;
          path(ctx,[[x-32,y],[x-32,y-hh],[x,y-hh-(world===4?25:0)],[x+35,y-hh],[x+35,y]],i%2?"#29335b":"#333355");
          for(let j=0;j<4;j++)circle(ctx,x-21+j*14,y-hh+10,2.6,j%2?"#ffd598":accent);
          if(world===3 && i%4===0){
            line(ctx,x,y-hh,x,y-hh-s*.54,"#a4a8d1",3);
            glow(ctx,x,y-hh-s*.54,45,"#e2eeff85");line(ctx,x-9,y-hh-s*.54,x+9,y-hh-s*.54,"#f8f6df",4);
          }
          if(world===4 && i%4===0)fir(x+47,y,s*.74,"#173b4a",true);
        }
      }
    }
    if(!stage&&!ending) return;
    const floorGrad=ctx.createLinearGradient(0,floor,0,h);
    floorGrad.addColorStop(0,snowColor);floorGrad.addColorStop(.035,mid);floorGrad.addColorStop(.64,dark);floorGrad.addColorStop(1,"#0a1427");
    path(ctx,[[0,floor-3],[w,floor-3],[w,h],[0,h]],floorGrad);
    for(let i=0;i<24;i++) {
      const x=((i*105-distance*2)%(w+140)+w+140)%(w+140)-70;
      line(ctx,x,floor+12+(i%5)*7,x+28+rand(i)*35,floor+12+(i%5)*7,accent+"55",1.3);
    }
    if(world===3) for(let lane=0;lane<3;lane++)line(ctx,0,floor+14+lane*16,w,floor+14+lane*16,"#fcc3c165",2);
    if(world===4) for(let i=0;i<13;i++) {
      const x=(i+.5)*w/13;
      const y=floor*.26+Math.sin(i/12*Math.PI)*22;
      circle(ctx,x,y,2,i%2?"#ffd087":accent);glow(ctx,x,y,14,i%2?"#ffd087aa":accent+"aa");
    }
  }

  function athlete(x,y,s,t,action,moving=run) {
    const gait=moving&&motion?Math.sin(t*.013+distance*.09):0;
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    const jacket=gear.giftCoat??(gear.outfit==="festival"?"#d979d5":gear.outfit==="aurora"?"#63e1c4":"#278cab");
    const shoes=gear.shoes==="crystal"?"#bbabff":gear.shoes==="aurora"?"#95ffdb":"#ffa879";
    const skin=gear.skin==="warm"?"#925744":gear.skin==="light"?"#f2cdbd":"#bf8063";
    const hair=gear.skin==="light"?"#573044":"#29283c";
    const lean=moving?6:1, fire=action==="fire";
    ctx.lineJoin="round";
    path(ctx,[[-1,-58],[-25,-55-gait*5],[-39,-42+gait*9],[-21,-42+gait*6],[11,-52]],gear.giftScarf??"#f18b66");
    line(ctx,-3,-28,-10+gait*10,-15,"#263251",9);
    line(ctx,-10+gait*10,-15,-9-gait*16,-3,"#263251",8);
    line(ctx,-12-gait*16,-2,1-gait*16,-2,shoes,6);
    line(ctx,5,-27,11-gait*12,-14,"#19233c",10);
    line(ctx,11-gait*12,-14,8+gait*17,-2,"#293650",8);
    line(ctx,7+gait*17,-2,17+gait*17,-2,shoes,6);
    line(ctx,-8,-51,-18-gait*5,-37,"#1d577a",10);
    path(ctx,[[lean-9,-57],[lean+7,-57],[12,-42],[8,-26],[-12,-28],[-12,-43]],jacket,"#a6d9e7",1);
    line(ctx,lean+1,-53,1,-29,"#c0f1f5",1.3);
    line(ctx,7,-46,action?21:15+gait*8,action?-48:-35,jacket,8);
    circle(ctx,action?24:16+gait*8,action?-48:-34,4,fire?"#ffbb77":"#c7eaf6");
    circle(ctx,lean,-68,12,hair);
    path(ctx,[[lean-7,-69],[lean+9,-74],[lean+14,-66],[lean+11,-61],[lean+1,-59],[lean-6,-63]],skin);
    path(ctx,[[lean-11,-64],[lean-12,-75],[lean-5,-81],[lean+7,-80],[lean+13,-73],[lean+7,-73],[lean,-69],[lean-5,-62]],hair);
    path(ctx,[[lean-8,-74],[lean-13,-67],[lean-21,-62-gait*4],[lean-16,-55-gait*3],[lean-8,-61]],hair);
    line(ctx,lean-9,-74,lean+11,-75,"#79dae5",3);
    circle(ctx,lean+8,-67,1.15,"#182339");
    if(action)glow(ctx,24,-48,22,fire?"#ffab69a8":"#76f4ff96");
    ctx.restore();
  }

  function gem(x,y,r,color) {
    glow(ctx,x,y,r*3.2,color+"77");
    path(ctx,[[x,y-r],[x+r*.75,y],[x,y+r],[x-r*.75,y]],color,"#f0fcff",1.3);
  }

  function flag(x,y,color) {
    line(ctx,x,y,x,y-66,"#d4ebfa",3);
    path(ctx,[[x,y-65],[x+31,y-55],[x,y-44]],color);
  }

  function lantern(x,y,r,color) {
    glow(ctx,x,y,r*4,color+"77");
    ctx.fillStyle=color;ctx.fillRect(x-r,y-r,r*2,r*2);
    line(ctx,x-r,y-r,x+r,y-r,"#203551",2);
  }

  const props = {
    shades(v,t,color){
      for(let i=0;i<3;i++){
        const x=(i-1)*35, y=-25-i%2*13+Math.sin(t*.005+i)*4;
        if(v>=(i+1)/3&&v<1)continue;
        ctx.globalAlpha=1-v*.65;
        glow(ctx,x,y,40,color+"78");
        path(ctx,[[x-15,y+19],[x-17,y-5],[x,y-37],[x+17,y-5],[x+12,y+15],[x+2,y+11]],"#467c9c","#b7e9fd",1.5);
        line(ctx,x-8,y-7,x+7,y-7,"#ffdfcf",2);
      }
    },
    bridge(v,t,color){
      props.crevasse(v,t,color);
      for(let i=0;i<7;i++){
        const x=(i-3)*20;
        const y=-6-(1-v)*Math.max(0,40-12*Math.abs(i-3))*Math.sin(i*1.6+t*.002);
        path(ctx,[[x-11,y],[x+8,y],[x+14,y+9],[x-6,y+9]],i/7<v?"#bbd9e3":"#7e756f",color,1);
      }
    },
    wisp(v,t,color){
      const x=35*(1-v)+15*Math.sin(t*.004),y=-51+Math.sin(t*.008)*10;
      gem(x,y,11,color);
      path(ctx,[[x-21,y+15],[x+3,y+10],[x+8,y+28],[x-14,y+33]],"#e8cfaa","#9b6e74",1);
      line(ctx,x-10,y+23,x-3,y+16,"#956575",1);
    },
    map(v,t,color){
      const y=-78+45*v;
      glow(ctx,0,y,56,color+"80");
      path(ctx,[[-36,y-14],[-16,y-20],[10,y-9],[36,y-15],[36,y+18],[10,y+24],[-16,y+13],[-36,y+22]],"#f4dcb3","#b38281",2);
      line(ctx,-24,y+10,-12,y-8,"#a16d8e",2);
      line(ctx,-12,y-8,19,y+10,"#a16d8e",2);
      gem(21,y+3,4,"#bc7399");
    },
    forge(v,t,color,detail){props.gate(detail==="close"?1-v:v,t,color,"forge");},
    gate(v,t,color,detail){
      const warm=detail==="forge", light=warm?"#ffbb7d":color;
      path(ctx,[[-50,0],[-50,-63],[-30,-93],[0,-108],[31,-93],[50,-63],[50,0]],warm?"#4d303b":"#1c3554",light,3);
      glow(ctx,0,-45,60,light+"85");
      for(const side of [-1,1]){
        const x=side*v*35;
        path(ctx,[[x,0],[x,-85],[x+side*22,-79],[x+side*32,-60],[x+side*32,0]],warm?"#744a43":"#32567a",light,1.5);
      }
      if(v<.7)gem(0,-46,8+v*5,light);
      else if(warm)props.key(v,t,light);
    },
    avalanche(v,t,color){
      for(let i=0;i<4;i++){
        const y=-12-((t*.12+i*37)%140);
        gem(-38+i*22,y,6+i,color);
      }
      lantern(54,-40,7,"#ffd49a");
    },
    tower(v,t,color){
      path(ctx,[[-38,0],[-38,-115],[38,-115],[38,0]],"#33435c","#a7d5e9",2);
      for(let i=-1;i<=1;i++)line(ctx,i*28,-118,i*28,-105,"#f5f2ff",9);
      const x=v*14*Math.sin(t*.01);
      line(ctx,0,-112,x,-90,"#d9b786",3);
      path(ctx,[[x-12,-77],[x-8,-94],[x+8,-94],[x+12,-77]],color,"#ffefd2",2);
      glow(ctx,x,-83,30,color+"83");
    },
    bar(v,t,color){
      for(const x of [-35,35]) line(ctx,x,0,x,-110,"#bbdbea",3);
      line(ctx,-35,-42-v*36,35,-42-v*36,color,5);
      line(ctx,-25,-42-v*36,-12,-42-v*36,"#fcadc5",5);
      line(ctx,12,-42-v*36,25,-42-v*36,"#fcadc5",5);
    },
    guardian(v,t,color){props.enemy(v,t,color,false);},
    conductor(v,t,color){
      props.enemy(v,t,color,true);
      line(ctx,-27,-37,-61,-74+v*45,color,3);
      line(ctx,27,-37,60,-74+v*45,color,3);
      props.echo(v,t,color);
    },
    enemy(v,t,color,cloak){
      const lift=Math.sin(t*.005)*4-v*15;
      ctx.save();ctx.translate(0,lift+v*v*30);
      glow(ctx,0,-47,62,color+"85");
      path(ctx,[[-40,-9],[-46,-40],[-24,-71],[-17,-101],[0,-80],[17,-101],[24,-71],[46,-40],[37,-11],[13,-16],[0,0],[-13,-16]],cloak?"#594173":"#3a719a",color,2);
      path(ctx,[[-25,-52],[-9,-63],[0,-34],[-15,-25]],"#b5dcf2");
      path(ctx,[[25,-52],[9,-63],[0,-34],[15,-25]],"#8175b9");
      line(ctx,-17,-57,-8,-51,"#fff1c8",3);line(ctx,8,-51,17,-57,"#fff1c8",3);
      gem(0,-40,8+v*5,color);
      ctx.restore();
    },
    star(v,t,color){
      const y=-30-v*77;
      glow(ctx,0,y,76,color+"c0");
      const points=Array.from({length:10},(_,i)=>{
        const angle=i*Math.PI/5-Math.PI/2, radius=i%2?10:29;
        return [Math.cos(angle)*radius,y+Math.sin(angle)*radius];
      });
      path(ctx,points,color,"#fffaf1",2);
    },
    trees(v,t,color){
      for(let i=0;i<3;i++){
        const x=(i-1)*42, y=-96-(i%2)*18;
        path(ctx,[[x,y],[x-14,y+29],[x-8,y+28],[x-23,y+60],[x-14,y+56],[x-30,-6],[x+30,-6],[x+15,y+56],[x+23,y+60],[x+8,y+28],[x+14,y+29]],"#204d56","#489d9b",2);
        if(v+.18>i*.32)gem(x,-40,7,color);
      }
    },
    choir(v,t,color){
      props.trees(v,t,color);
      for(let i=0;i<3;i++){
        if(v+.25<i*.32)continue;
        const x=(i-1)*42,y=-65+Math.sin(t*.006+i)*5;
        circle(ctx,x-5,y,2,"#f0ffdc");circle(ctx,x+5,y,2,"#f0ffdc");
        const mouth=2+2*Math.abs(Math.sin(t*.01+i));
        circle(ctx,x,y+7,mouth,color);
      }
    },
    river(v,t,color){
      props.crevasse(v,t,color);
      for(let i=0;i<4;i++)line(ctx,-64+i*16,9+i*3,45+i*9,8+i*3,color+"99",1.4);
    },
    pit(v,t,color){
      path(ctx,[[-64,-8],[59,-8],[72,17],[-52,17]],"#ad8976",color,2);
      for(let i=0;i<4;i++)line(ctx,-55+i*26,1,-45+i*26,12,"#e8c1a6",1);
    },
    crevasse(v,t,color){
      path(ctx,[[-82,-1],[-69,5],[-44,0],[-28,8],[4,-2],[24,3],[57,-1],[83,2],[60,26],[28,21],[14,34],[-25,27],[-52,13]],"#203a5d",color,1.5);
      for(let i=0;i<3;i++){
        const x=(i-1)*39, y=8+Math.sin(t*.003+i)*(1-v)*3;
        path(ctx,[[x-12,y],[x+9,y-4],[x+18,y+4],[x-9,y+8]],"#b3d2e7",color,1);
      }
    },
    mist(v,t,color){
      for(let i=0;i<5;i++){
        const xx=(i-2)*27+Math.sin(t*.0018+i)*15;
        glow(ctx,xx,-18-i%2*18,53,color+Math.round(110-95*v).toString(16).padStart(2,"0"));
      }
      lantern(40,-13,4,"#ffd89c");
    },
    torch(v,t,color){
      flag(25,1,"#d8a4c4");
      const x=-86+110*v, y=-56-Math.sin(v*Math.PI)*24;
      line(ctx,x,y+6,x-12,y+31,"#cd9c83",6);
      gem(x,y,12,color);
      glow(ctx,25,-65,38,color+"73");
    },
    fan(v,t,color){
      ctx.save();ctx.translate(0,-55);
      circle(ctx,0,0,43,"#1d334c");
      for(let i=0;i<4;i++){
        ctx.save();ctx.rotate(i*Math.PI/2+(ending?8*v:t*.008));
        path(ctx,[[3,-3],[8,-35],[26,-26],[20,-13]],"#7ab6ce",color,1);
        ctx.restore();
      }
      gem(0,0,6,color);ctx.restore();
      if(v<.9)props.avalanche(v,t,color);
    },
    echo(v,t,color){
      for(let i=0;i<3;i++){
        const r=10+i*12+v*12;
        ctx.beginPath();ctx.arc(0,-49,r,Math.PI*.7,Math.PI*1.3);
        ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
        ctx.beginPath();ctx.arc(0,-49,r,-Math.PI*.3,Math.PI*.3);ctx.stroke();
      }
      gem(0,-49,7,color);
    },
    shaft(v,t,color){
      for(const x of [-40,40]) line(ctx,x,-2,x,-125,"#6b8ebd",9);
      for(let i=1;i<=3;i++)line(ctx,-41,-i*34,42,-i*34,"#92a7d5",3);
      props.key(v,t,color);
    },
    key(v,t,color){
      const y=-103+v*42,x=-11+v*24;
      glow(ctx,x,y,46,color+"88");
      ctx.strokeStyle=color;ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke();
      line(ctx,x+8,y,x+35,y,color,4);
      line(ctx,x+26,y,x+26,y+8,color,3);
      line(ctx,x+34,y,x+34,y+10,color,3);
    },
    fuse(v,t,color){
      path(ctx,[[15,0],[15,-70],[58,-70],[58,0]],"#352e53",color,2);
      gem(-79+111*v,-39,12,color);
      lantern(43,-54,5,color);
    },
    engine(v,t,color){
      path(ctx,[[-45,0],[-52,-58],[-33,-97],[33,-97],[52,-58],[45,0]],"#3b315b",color,2);
      gem(0,-54,25,color);
      for(const side of [-1,1]){
        const x=side*v*44;
        path(ctx,[[x+side*9,-19],[x+side*5,-69],[x+side*22,-90],[x+side*43,-50]],"#6d83aa","#c6e7ff",1.5);
      }
      if(v>.72)lantern(0,-51,8,"#d4f7f4");
    },
    score(v,t,color,detail){
      line(ctx,-42,0,-42,-80,"#86add5",4);line(ctx,42,0,42,-80,"#86add5",4);
      path(ctx,[[-65,-49],[-65,-103],[65,-103],[65,-49]],"#141c35",color,2);
      ctx.font="800 15px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillStyle=v>.28?color:"#8c9fb7";
      const message=detail==="player"?gear.name||"START":detail??"KLAAR";
      ctx.fillText(v>.75?message:v>.28?"●  ●  ·":"—   —   —",0,-76,115);
      for(let i=0;i<3;i++)if(v+i*.1>.56)lantern((i-1)*42,-30,4,color);
    },
    lights(v,t,color){
      for(const x of [-85,85])line(ctx,x,0,x,-109,"#8395be",4);
      let prev=[-85,-108];
      for(let i=0;i<=10;i++){
        const x=-85+i*17,y=-108+22*Math.sin(i*Math.PI/10);
        line(ctx,...prev,x,y,"#a386b8",1.5);prev=[x,y];
        lantern(x,y,3.3,v+.12>i/10?(i%2?color:"#f9a2c9"):"#6d6594");
      }
    },
    organ(v,t,color){
      for(let i=0;i<7;i++){
        const x=(i-3)*14,y=-38-8*i;
        path(ctx,[[x-6,-7],[x-6,y],[x+6,y-3],[x+6,-7]],"#56456e",color,1.5);
        if(v+.13>i/7)lantern(x,y-2,3,color);
      }
      line(ctx,-55,-6,57,-6,"#b8a4dc",7);
    },
    heart(v,t,color,detail){
      if(detail==="celebrate")props.lights(v,t,color);
      const y=-32-v*80, k=1+Math.sin(t*.008)*.08;
      glow(ctx,0,y,86,color+"a0");
      path(ctx,[[0,y+23*k],[-25*k,y-2],[-21*k,y-18*k],[-9*k,y-23*k],[0,y-15*k],[9*k,y-23*k],[21*k,y-18*k],[25*k,y-2]],color,"#fff0fd",2.4);
      for(let i=0;i<6;i++)if(v>.35){
        const a=i*Math.PI/3+t*.0015;
        circle(ctx,Math.cos(a)*(30+38*v),y+Math.sin(a)*(30+32*v),2.7,"#fff2d6");
      }
    }
  };

  function drawProp(name,x,y,s,progress,t,color,detail) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    props[name](progress,t,color,detail);
    ctx.restore();
  }

  function pulse(kind,success,value=0) {
    if(!success){effect={kind:"miss",at:performance.now()};return;}
    targetDistance+=kind==="sprint"?15+Math.min(14,value):8;
    effect={kind,at:performance.now(),power:value};
    if(kind==="relay")team++;
    if(motion)for(let i=0;i<(kind==="fire"||kind==="ice"?13:9);i++) sparks.push({
      x:w*(.36+Math.min(.11,ratio*.10)),y:ground-30,vx:50+Math.random()*260,vy:(Math.random()-.5)*150,
      life:.27+Math.random()*.38,color:kind==="fire"?"#ffa76a":kind==="relay"?"#ffd88f":"#8cf8f5"
    });
    if(sparks.length>145)sparks.splice(0,sparks.length-145);
  }

  function comboPulse(count) {
    if(motion) bloom={at:performance.now(),color:count>=20?"#ffc4ff":count>=10?"#ffbd79":"#89f5ee"};
  }

  function bystander(x,y,s,color) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    path(ctx,[[-10,0],[-13,-30],[-7,-43],[7,-43],[13,-30],[10,0]],color,"#d4e4ee",1);
    circle(ctx,0,-49,8,"#dba898");
    path(ctx,[[-10,-49],[-6,-58],[7,-57],[11,-48]],color);
    line(ctx,-7,-37,8,-39,"#ffd6a4",3);
    ctx.restore();
  }

  function endingPicture(t,floor) {
    const [prop,,,color,detail]=Staging.ending(ending.item);
    const time=motion?Math.min(1,Math.max(0,(t-ending.at)/2700)):1;
    const reveal=1-Math.pow(1-time,3);
    const scale=Math.min(1.7,Math.max(.85,h/315));
    const target=w*.67;
    const walk=["bridge","river","crevasse"].includes(prop);
    const actorX=w*(.32+reveal*(walk?.5:.12));
    const actorY=floor-(walk&&motion?Math.sin(time*Math.PI)*68:0);
    glow(ctx,target,floor-72*scale,95+reveal*40,color+"88");
    if(prop==="map") drawProp(ending.item.title==="De Schaduwdirigent"?"conductor":"wisp",target+43*scale,floor,scale*.65,1-reveal,motion?t:0,color);
    if(prop==="star")drawProp("guardian",target+43*scale,floor,scale*.65,1-reveal,motion?t:0,color);
    drawProp(prop,target,floor,scale,reveal,motion?t:0,color,detail);
    if(detail==="celebrate"||prop==="lights"||prop==="score"||detail==="close"){
      for(let i=0;i<4;i++)bystander(w*(.48+i*.082)+22*reveal,floor-3,scale*.65,["#3d6996","#875275","#3b807b","#a07056"][i]);
    }
    if(ending.item.title==="Het laatste vuur")bystander(target+55*scale,floor,scale,"#a35794");
    dog(ctx,actorX-45*scale,actorY-4,scale*.82,motion?t*.012:0);
    athlete(actorX,actorY,scale,t,prop==="heart"&&reveal>.55?"ice":undefined,time<.88);
    if(motion&&time>.12&&time<1)for(let i=0;i<16;i++){
      const a=i*Math.PI/8, r=(20+rand(i)*60)*reveal;
      ctx.globalAlpha=(1-time)*.8;
      circle(ctx,target+Math.cos(a)*r*1.7,floor-58*scale+Math.sin(a)*r,2+rand(i+9)*2,color);
    }
    ctx.globalAlpha=1;
  }

  function draw(t) {
    requestAnimationFrame(draw);
    const box=canvas.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(box.width*dpr)||canvas.height!==Math.round(box.height*dpr)){
      canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);
    }
    if(!box.width||!box.height)return;
    w=box.width;h=box.height;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const dt=Math.min(.04,(t-last)/1000||.016);last=t;
    if(run&&motion){targetDistance+=dt*9;distance+=(targetDistance-distance)*Math.min(1,dt*7);}
    const overlay=ending?endingCaption:stage?typingPanel:null;
    const floor=overlay ? Math.min(h*.66,overlay.getBoundingClientRect().top-box.top-8) : h*.60;
    ground=floor;
    const age=effect?(t-effect.at)/1000:10;
    const intensive=age<.35&&effect?.kind==="boss"&&motion;
    ctx.save();
    if(intensive)ctx.translate(Math.sin(age*100)*3,0);
    background(motion?t:0,floor);
    if(ending)endingPicture(t,floor);
    if(stage&&cue){
      const bouncing=["hurdles","long","high"].includes(effect?.kind)&&age<.65;
      const height=bouncing?(effect.kind==="high"?58:effect.kind==="long"?39:29)+Math.min(18,effect.power||0):0;
      const y=floor-(motion&&bouncing?Math.sin(age/.65*Math.PI)*height:0);
      const x=w*(.36+Math.min(.11,ratio*.10)),s=Math.min(1.37,Math.max(.78,h/390));
      const target=w*(.77-(motion?(phase%3)*.035:0));
      glow(ctx,x,floor,53,"#7ab3df59");
      const {prop,action}=cue;
      const color=colors[world][2];
      drawProp(prop,target,floor,s,Math.min(.88,cue.progress),motion?t:0,color,cue.detail);
      if(action==="relay"||action==="shield"&&["avalanche","fan"].includes(prop)){
        for(let i=0;i<3;i++)bystander(w*(.57+i*.065)+Math.min(.13,ratio*.13)*w,floor-4,s*.68,["#4d7893","#685389","#429890"][i]);
      }
      dog(ctx,x-48*s,floor-4,s*.82,motion?t*.013:0);
      if(stage.kind==="relay"&&team>0) athlete(x-91*s,floor,s*.82,t,undefined);
      if(action==="boss"||action==="magic"){
        const bar=s*72;
        const yy=floor-s*(action==="boss"?115:99);
        ctx.fillStyle="#10192a";ctx.fillRect(target-bar/2,yy,bar,5);
        ctx.fillStyle="#f1a4d5";ctx.fillRect(target-bar/2,yy,bar*(1-cue.progress),5);
      }
      const active=age<.27?effect?.kind:null;
      if(chain>=5) {
        glow(ctx,x,y-34*s,chain>=20?72:55,chain>=20?"#c565e774":chain>=10?"#ff9b586e":"#5ce5ef66");
      }
      athlete(x,y,s,t,active && active!=="miss" ? active : null);
      if(bloom&&motion) {
        const elapsed=Math.max(0,(t-bloom.at)/650);
        if(elapsed>=1) bloom=null;
        else {
          ctx.save();
          ctx.globalAlpha=(1-elapsed)*.9;
          ctx.strokeStyle=bloom.color;
          ctx.lineWidth=3;
          ctx.beginPath();
          ctx.arc(x,y-38*s,(24+58*elapsed)*s,0,Math.PI*2);
          ctx.stroke();
          for(let i=0;i<10;i++){
            const angle=i*Math.PI/5;
            const radius=(35+63*elapsed)*s;
            circle(ctx,x+Math.cos(angle)*radius,y-38*s+Math.sin(angle)*radius,2.7*(1-elapsed),bloom.color);
          }
          ctx.restore();
        }
      }
      if(age<.4&&["fire","ice","boss","magic"].includes(effect?.kind)) {
        const reach=motion?Math.min(1,age*4):.56;
        glow(ctx,x+(target-x)*reach,y-45*s,31,effect.kind==="fire"?"#ff8e4ed0":"#7efcffbf");
        line(ctx,x+17,y-47*s,x+(target-x)*reach,y-48*s,effect.kind==="fire"?"#ffc887":"#b6ffff",2);
      }
      if(age<.55&&effect?.kind==="shield"){
        ctx.beginPath();ctx.arc(x+5,y-37*s,44*s,0,Math.PI*2);ctx.strokeStyle="#8ffcf8";ctx.lineWidth=3;ctx.stroke();
      }
      if(age<.4&&["door","rhythm","distance"].includes(effect?.kind)){
        glow(ctx,target,floor-s*45,60*(1-age)+12,color+"99");
        line(ctx,x+17,y-47*s,target,floor-s*45,color,1.3);
      }
      if(beat>0&&action==="rhythm"){
        ctx.beginPath();ctx.arc(target,floor-s*71,(14+beat*23)*s,0,Math.PI*2);ctx.strokeStyle="#f7baff";ctx.lineWidth=2;ctx.stroke();
      }
    }
    ctx.restore();
    for(const [x,y,r,speed] of snow){
      const yy=(y*h+(motion?t*(.008+speed*.029):0))%h;
      const xx=((x*w+(motion?t*(.007+speed*.015):0))%w+w)%w;
      circle(ctx,xx,yy,r,speed>.7?"#e4faffab":"#b2ddfb48");
    }
    for(const spark of sparks){spark.x+=spark.vx*dt;spark.y+=spark.vy*dt;spark.life-=dt;if(spark.life>0)circle(ctx,spark.x,spark.y,Math.min(2,spark.life*6),spark.color);}
    sparks=sparks.filter(p=>p.life>0);
  }
  const portrait=document.querySelector("#dog-portrait").getContext("2d");
  function showPortrait(){
    portrait.clearRect(0,0,56,56);
    dog(portrait,28,28,1.15,0,true);
  }
  showPortrait();
  requestAnimationFrame(draw);
  return {
    equip(outfit){gear=outfit;showPortrait();},
    show(index,settings,outfit){world=index;motion=settings.animations;gear=outfit;stage=null;ending=null;run=false;sparks=[];showPortrait();},
    start(next,settings,outfit){stage=next;ending=null;world=next.world;motion=settings.animations;gear=outfit;targetDistance=0;distance=0;ratio=0;phase=0;team=0;effect=null;chain=0;bloom=null;sparks=[];run=true;},
    end(item,settings,outfit){stage=null;ending={item,at:performance.now()};world=item.world;motion=settings.animations;gear=outfit;effect=null;run=false;sparks=[];},
    progress(nextRatio,nextPhase,nextChain,nextCue){ratio=nextRatio;phase=nextPhase;chain=nextChain;cue=nextCue;if(chain===0)bloom=null;},
    pulse,comboPulse,paused(value){run=!value&&!!stage;},beat(value){beat=value;}
  };
})();
