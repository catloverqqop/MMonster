import * as THREE from './vendor/three.module.js';

// Surface drawings, not photographs of whole objects. The original illustrations
// contribute their irregular ink marks; everything is mapped to solid geometry.
export function createSurfaces(images) {
  const SIZE = 512;
  let seed = 0x51A7CA;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const canvas = (w=SIZE,h=SIZE) => {
    const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
  };
  function map(c) {
    // Dry pigment breaks into clusters rather than a smooth, plastic surface.
    const ctx=c.getContext('2d',{willReadFrequently:true}),pixels=ctx.getImageData(0,0,c.width,c.height);
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const cellX=Math.floor(x),cellY=Math.floor(y);
      const n=Math.sin(cellX*127.1+cellY*311.7)*43758.5453,r=n-Math.floor(n);
      const factor=r<.13?.34:r<.35?.76:r>.78?1.18:1;
      const i=(y*c.width+x)*4;
      for(let channel=0;channel<3;channel++)pixels.data[i+channel]*=factor;
    }
    ctx.putImageData(pixels,0,0);
    const t=new THREE.CanvasTexture(c);
    t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.NearestFilter;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.anisotropy=4;
    return t;
  }
  function stroke(ctx,points,color,width=1) {
    ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.5,width*1.65);ctx.lineJoin="bevel";ctx.lineCap="butt";ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  }
  function brokenLine(ctx,x0,y0,x1,y1,color,width=1,jitter=3.1) {
    const len=Math.hypot(x1-x0,y1-y0), steps=Math.max(2,Math.ceil(len/4));
    let pts=[];
    for(let i=0;i<=steps;i++){
      const t=i/steps;pts.push([x0+(x1-x0)*t+(random()-.5)*jitter,y0+(y1-y0)*t+(random()-.5)*jitter]);
      if(random()<.10||i===steps){if(pts.length>1)stroke(ctx,pts,color,width);pts=[];}
    }
  }
  function grain(ctx,count=16000,alpha=.18) {
    // Dry pigment breaks against black paper: real dark holes, not soft noise.
    // Mark clusters are 1–3 pixels wide so the crayon texture survives mipmaps.
    const cuts=Math.round(count*2.7);
    for(let i=0;i<cuts;i++){
      ctx.fillStyle=random()>.09?'#010709':'#184e50';
      const w=random()>.64?2:1,h=random()>.72?3:1;
      ctx.fillRect(Math.floor(random()*SIZE),Math.floor(random()*SIZE),w,h);
    }
    const data=ctx.getImageData(0,0,SIZE,SIZE);
    for(let i=0;i<data.data.length;i+=4){
      const g=data.data[i+1],b=data.data[i+2];
      // Reserve broad black gaps and compress pigment into a limited ink range.
      if(g<26){data.data[i]=Math.min(4,data.data[i]);data.data[i+1]=Math.round(g*.45);data.data[i+2]=Math.round(b*.5);}
      else if(g>47){data.data[i]=Math.min(36,data.data[i]);data.data[i+1]=Math.min(119,g*1.10);data.data[i+2]=Math.min(120,b*1.10);}
    }
    ctx.putImageData(data,0,0);
  }
  function stains(ctx,count=30) {
    for(let i=0;i<count;i++) {
      const x=random()*SIZE,y=random()*SIZE,r=8+random()*45;
      ctx.fillStyle=`rgba(0,5,8,${.08+random()*.15})`;
      ctx.beginPath();
      for(let j=0;j<15;j++){
        const a=j/15*Math.PI*2,rr=r*(.6+random()*.5);
        const p=[x+Math.cos(a)*rr,y+Math.sin(a)*rr];j?ctx.lineTo(...p):ctx.moveTo(...p);
      }
      ctx.closePath();ctx.fill();
      for(let k=0;k<8;k++)brokenLine(ctx,x+(random()-.5)*r,y,x+(random()-.5)*r,y+r*(1+random()),'rgba(0,7,10,.2)',1);
    }
  }
  // This extracts only local pigment/mark-making, preserving the source's grain.
  function inkSample(ctx,id,crop,opacity=.78) {
    const c=canvas(),ct=c.getContext('2d',{willReadFrequently:true}),im=images[id];
    ct.drawImage(im,crop[0]*im.width,crop[1]*im.height,crop[2]*im.width,crop[3]*im.height,0,0,SIZE,SIZE);
    const data=ct.getImageData(0,0,SIZE,SIZE);
    for(let i=0;i<data.data.length;i+=4){
      const l=Math.max(data.data[i+1],data.data[i+2]);
      data.data[i]=21;data.data[i+1]=108;data.data[i+2]=106;
      data.data[i+3]=l<14?0:Math.min(255,(l-10)*5.8);
    }
    ct.putImageData(data,0,0);ctx.globalAlpha=opacity;ctx.drawImage(c,0,0);ctx.globalAlpha=1;
  }
  function tiles(isFloor=false) {
    seed=isFloor?85391:1587;
    const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#031012';ctx.fillRect(0,0,SIZE,SIZE);
    const n=4,cell=SIZE/n;
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      const x=col*cell,y=row*cell,k=(random()-.5)*9;
      ctx.fillStyle=`rgb(${Math.round(5+k*.15)},${Math.round((isFloor?17:20)+k)},${Math.round((isFloor?20:23)+k)})`;
      ctx.fillRect(x+3,y+3,cell-6,cell-6);
      // Uneven hand-drawn grout edges and chipped corner accents.
      brokenLine(ctx,x+3,y+4,x+cell-4,y+4,'#2d6461',1.4);
      brokenLine(ctx,x+5,y+4,x+5,y+cell-4,'#254f51',1.2);
      brokenLine(ctx,x+4,y+cell-3,x+cell-3,y+cell-3,'#01090c',2);
      brokenLine(ctx,x+cell-3,y+4,x+cell-3,y+cell-4,'#010a0d',2);
      for(let i=0;i<100;i++){
        const xx=x+6+random()*(cell-12),yy=y+5+random()*(cell-10),l=5+random()*40;
        brokenLine(ctx,xx,yy,xx+(isFloor?l*.6:2+random()*3),Math.min(y+cell-5,yy+l),'rgba(43,107,103,.80)',1.35,4.0);
      }
      // A few branching cracks; no perfect checkerboard pattern.
      if(random()>.60){
        const xx=x+20+random()*70, yy=y+10;
        const pts=[[xx,yy],[xx-7,yy+22],[xx+3,yy+38],[xx-10,yy+61],[xx-6,yy+88]];
        stroke(ctx,pts,'#020c10',2.5);stroke(ctx,pts.map(p=>[p[0]+1.4,p[1]]),'rgba(54,111,105,.48)',.7);
        stroke(ctx,[pts[2],[xx+22,yy+48],[xx+29,yy+65]],'#020d10',1.3);
      }
      for(let i=0;i<9;i++){
        const xx=x+6+random()*110, yy=y+5+random()*110;
        brokenLine(ctx,xx,yy,xx+3+random()*8,yy+1,'rgba(71,131,122,.52)',1.1);
      }
    }
    inkSample(ctx,4,[.664,.12,.191,.66],isFloor?.74:.83);
    stains(ctx,isFloor?46:22);grain(ctx,22000,.22);
    // Grout cuts through the pigment instead of disappearing under the grain.
    for(let i=0;i<=n;i++){
      const t=i*cell;
      stroke(ctx,[[t,0],[t,SIZE]],'#020a0c',6);
      stroke(ctx,[[0,t],[SIZE,t]],'#020a0c',6);
      brokenLine(ctx,t+4,0,t+4,SIZE,'rgba(49,100,96,.65)',1.8,2.8);
      brokenLine(ctx,0,t+4,SIZE,t+4,'rgba(49,100,96,.65)',1.8,2.8);
    }
    return map(c);
  }
  function metal() {
    seed=60391;const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#051315';ctx.fillRect(0,0,SIZE,SIZE);
    inkSample(ctx,0,[.025,.08,.060,.76],.85);
    for(let i=0;i<520;i++) {
      const x=random()*SIZE,y=random()*SIZE,l=3+random()*55;
      brokenLine(ctx,x,y,x+(random()-.5)*9,y+l,random()>.08?'rgba(36,104,102,.82)':'rgba(16,68,113,.78)',.5+random(),2.6);
    }
    // Flaked paint edges and black pitting leave visible granular iron.
    for(let i=0;i<160;i++) {
      const x=random()*SIZE,y=random()*SIZE,w=1+random()*6;
      ctx.fillStyle='#020b0e';ctx.fillRect(x,y,w,2+random()*13);
      brokenLine(ctx,x-1,y,x-1,y+7,'rgba(77,137,125,.5)',.7);
    }
    stains(ctx,15);grain(ctx,25000,.28);return map(c);
  }
  function wood() {
    seed=93942;const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#061416';ctx.fillRect(0,0,SIZE,SIZE);
    inkSample(ctx,2,[.29,.37,.20,.07],.80);
    for(let i=0;i<270;i++) {
      const y=random()*SIZE,x=random()*SIZE;
      brokenLine(ctx,x,y,x+10+random()*100,y+(random()-.5)*6,random()>.3?'rgba(41,108,101,.82)':'rgba(0,10,12,.75)',.8+random()*.8,2.2);
    }
    for(const y of [7,505]){brokenLine(ctx,0,y,SIZE,y,'#3c8177',1.5,2.5);brokenLine(ctx,0,y+3,SIZE,y+3,'#010b0e',1.8,2);}
    for(let i=0;i<45;i++){
      const x=random()*SIZE,y=random()*SIZE;
      brokenLine(ctx,x,y,x+15+random()*35,y-15-random()*35,'rgba(46,116,108,.72)',1.2,2);
    }
    stains(ctx,24);grain(ctx,18000,.26);return map(c);
  }
  function paper() {
    seed=83723;const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#315756';ctx.fillRect(0,0,SIZE,SIZE);
    stains(ctx,20);
    ctx.strokeStyle='#15383d';ctx.lineWidth=4;ctx.strokeRect(19,19,474,474);
    for(let y=66;y<460;y+=24){
      for(let x=35;x<470;x+=25+random()*35){
        brokenLine(ctx,x,y,Math.min(472,x+15+random()*45),y,'rgba(2,22,28,.8)',2.5,5);
      }
    }
    ctx.fillStyle='#16373a';ctx.fillRect(31,32,155,14);ctx.fillRect(370,32,108,10);
    grain(ctx,18000,.18);return map(c);
  }
  function fabric() {
    seed=22832;const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#071b1e';ctx.fillRect(0,0,SIZE,SIZE);
    for(let x=0;x<SIZE;x+=3)brokenLine(ctx,x,0,x+Math.sin(x*.08)*3,SIZE,'rgba(40,103,102,.64)',.8,2);
    for(let y=0;y<SIZE;y+=5)brokenLine(ctx,0,y,SIZE,y,'rgba(37,92,96,.58)',.7,1.7);
    for(let x=0;x<SIZE;x+=64){
      ctx.fillStyle='rgba(0,7,11,.35)';ctx.fillRect(x,0,12,SIZE);
      brokenLine(ctx,x+15,0,x+15,SIZE,'rgba(65,124,116,.5)',1.5);
    }
    inkSample(ctx,0,[.21,.20,.12,.38],.72);stains(ctx,18);grain(ctx,24000,.26);return map(c);
  }
  function ceiling() {
    seed=22953;const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#041013';ctx.fillRect(0,0,SIZE,SIZE);
    inkSample(ctx,0,[.10,.04,.63,.05],.70);
    for(let i=0;i<680;i++){
      const x=random()*SIZE,y=random()*SIZE;
      brokenLine(ctx,x,y,x+random()*19,y+random()*24,'rgba(32,83,89,.70)',1,3);
    }
    stains(ctx,36);grain(ctx,18000,.2);return map(c);
  }
  function patch(id,crop,width=512,height=512) {
    const c=canvas(width,height),ctx=c.getContext('2d'),im=images[id];
    ctx.drawImage(im,crop[0]*im.width,crop[1]*im.height,crop[2]*im.width,crop[3]*im.height,0,0,width,height);
    return map(c);
  }
  function screen() {
    const tex=patch(3,[.57,.20,.135,.225],512,384),ctx=tex.image.getContext('2d');
    ctx.globalCompositeOperation='screen';ctx.fillStyle='rgba(5,39,54,.50)';ctx.fillRect(0,0,512,384);
    ctx.globalCompositeOperation='source-over';
    for(let y=0;y<384;y+=5){ctx.fillStyle='rgba(0,5,12,.5)';ctx.fillRect(0,y,512,2);}
    tex.needsUpdate=true;return tex;
  }
  function glass() {
    seed=29048;const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#05171d';ctx.fillRect(0,0,SIZE,SIZE);
    inkSample(ctx,1,[.34,.16,.12,.18],.70);
    for(let i=0;i<260;i++){
      const x=random()*SIZE,y=random()*SIZE;
      brokenLine(ctx,x,y,x+1+random()*3,y+random()*35,'rgba(34,89,99,.64)',.7,1.5);
    }
    for(let i=0;i<9;i++){
      const x=random()*SIZE,y=random()*SIZE;
      stroke(ctx,[[x,y],[x+8,y+29],[x+6,y+71],[x+18,y+95]],'rgba(63,118,126,.3)',1);
    }
    grain(ctx,16000,.18);return map(c);
  }
  function candleWax() {
    seed=72491;const c=canvas(),ctx=c.getContext('2d');
    ctx.fillStyle='#324945';ctx.fillRect(0,0,SIZE,SIZE);
    // Smoked, weathered wax: long hand-drawn drips over the same source pigment.
    inkSample(ctx,0,[.025,.08,.060,.76],.18);
    for(let i=0;i<230;i++){
      const x=random()*SIZE,y=random()*SIZE,l=12+random()*100;
      brokenLine(ctx,x,y,x+(random()-.5)*10,y+l,random()>.5?'rgba(114,140,122,.56)':'rgba(6,24,25,.60)',.6+random()*.7,2.8);
    }
    for(let i=0;i<140;i++){
      const x=random()*SIZE,y=random()*SIZE;
      brokenLine(ctx,x,y,x+8+random()*25,y+14+random()*28,'rgba(19,46,44,.65)',.7,3.4);
    }
    stains(ctx,12);grain(ctx,9000,.18);return map(c);
  }
  function candleFlame() {
    seed=14639;const c=canvas(),ctx=c.getContext('2d');
    ctx.fillStyle='#bc995c';ctx.fillRect(0,0,SIZE,SIZE);
    for(let i=0;i<190;i++){
      const x=random()*SIZE,y=random()*SIZE;
      brokenLine(ctx,x,y,x+(random()-.5)*18,y+10+random()*100,random()>.4?'rgba(65,66,43,.65)':'rgba(213,184,113,.62)',.8,3);
    }
    for(let i=0;i<17000;i++){
      ctx.fillStyle=random()>.38?'rgba(33,45,35,.48)':'rgba(214,188,126,.45)';
      ctx.fillRect(random()*SIZE,random()*SIZE,1+random()*2,1+random()*2);
    }
    return map(c);
  }
  return {wall:tiles(),floor:tiles(true),ceiling:ceiling(),iron:metal(),wood:wood(),paper:paper(),fabric:fabric(),screen:screen(),glass:glass(),wax:candleWax(),flame:candleFlame(),patch};
}
