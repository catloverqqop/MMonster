import * as THREE from './vendor/three.module.js';

// Small, separately modelled evidence of use: hardware, paper, cloth and wiring.
export function addDetails({scene,objects,images,materials:m,box,cylinder,segment}) {
  const details=new THREE.Group();details.name='wear and hospital details';scene.add(details);
  let seed=1948;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  function cable(parent,points,radius=.012,mat=m.darkMetal){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,36,radius,5,false),mat);
    mesh.name='sagging cable';mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  function crop(id,rect){
    const c=document.createElement('canvas');c.width=256;c.height=384;
    const ctx=c.getContext('2d'),im=images[id];
    ctx.drawImage(im,rect[0]*im.width,rect[1]*im.height,rect[2]*im.width,rect[3]*im.height,0,0,c.width,c.height);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.NearestFilter;
    return new THREE.MeshStandardMaterial({map,color:'#c4e2dc',emissive:'#246b6e',emissiveMap:map,emissiveIntensity:.18,roughness:1,side:THREE.DoubleSide});
  }
  for(const z of [-5.88,5.84])box(details,'chipped wall skirting',[9.38,.16,.09],[0,-1.59,z],m.darkMetal);
  for(const x of [-4.72,4.72]){
    box(details,'wall base rail',[.10,.16,x<0?11.7:5.7],[x,-1.59,x<0?0:3],m.darkMetal);
    box(details,'old wall conduit',[.045,.045,11.6],[x,1.70,0],m.iron);
    for(const z of [-5,-2,1,4])box(details,'pipe clamp',[.09,.16,.045],[x,1.7,z],m.paleMetal);
  }
  for(const z of [-4.8,.6,5.6]){
    box(details,'ceiling support rib',[9.6,.15,.18],[0,2.0,z],m.darkMetal);
    cable(details,[[-4.5,1.94,z],[-2,1.64,z+.05],[.4,1.80,z-.04],[2.1,1.58,z+.08],[4.5,1.94,z]],.018);
  }
  const trolley=new THREE.Group();trolley.name='medical supply trolley';trolley.userData.focusTarget='trolley';
  trolley.position.set(-4.27,-1.7,2.85);trolley.rotation.y=Math.PI/2;details.add(trolley);objects.trolley=trolley;
  const cartSteel=m.paleMetal.clone();cartSteel.color.set('#65746e');cartSteel.metalness=.28;cartSteel.roughness=.88;
  const cartBlue=new THREE.MeshStandardMaterial({color:'#1a4650',metalness:.08,roughness:.9});
  const cartRubber=new THREE.MeshStandardMaterial({color:'#141b19',roughness:.96});
  const cartRed=new THREE.MeshStandardMaterial({color:'#512d2d',roughness:.92});
  const cartPack=new THREE.MeshStandardMaterial({color:'#74766b',roughness:.96});
  const cartLabel=m.paper.clone();cartLabel.color.set('#877d67');
  const cartInk=new THREE.MeshStandardMaterial({color:'#39372f',roughness:1});
  const cartRust=new THREE.MeshStandardMaterial({color:'#5f3d2d',metalness:.02,roughness:.98});
  const cartRustLight=new THREE.MeshStandardMaterial({color:'#75503a',metalness:.02,roughness:.98});
  for(const [index,y] of [1.48,.90,.32].entries()){
    const surface=index===0?cartBlue:cartSteel;
    box(trolley,'trolley shelf',[1.32,.055,.82],[0,y,0],surface);
    box(trolley,'trolley shelf front lip',[1.32,.045,.045],[0,y+.045,.388],cartSteel);
    box(trolley,'trolley shelf rear lip',[1.32,.045,.045],[0,y+.045,-.388],cartSteel);
    for(const x of [-.638,.638])box(trolley,'trolley shelf side lip',[.045,.045,.73],[x,y+.045,0],cartSteel);
  }
  for(const x of [-.60,.60])for(const z of [-.36,.36]){
    segment(trolley,[x,.28,z],[x,1.58,z],.024,cartSteel);
    for(const y of [.40,.98])cylinder(trolley,'blue trolley corner collar',.052,.052,.09,[x,y,z],cartBlue,8);
    cylinder(trolley,'caster swivel mount',.055,.055,.10,[x,.22,z],cartSteel,8);
    const wheel=new THREE.Mesh(new THREE.TorusGeometry(.105,.026,6,12),cartRubber);
    wheel.name='trolley caster wheel';wheel.position.set(x,.12,z);wheel.castShadow=wheel.receiveShadow=true;trolley.add(wheel);
    cylinder(trolley,'caster hub',.033,.033,.035,[x,.12,z],cartSteel,8).rotation.x=Math.PI/2;
  }
  for(const [x,z,y] of [[-.60,-.36,.64],[-.60,.36,1.25],[.60,-.36,1.30],[.60,.36,.61]]){
    cylinder(trolley,'rusted trolley frame joint',.029,.029,.10,[x,y,z],cartRust,8);
  }
  for(const [x,y,width] of [[-.39,1.514,.16],[.42,.934,.12],[-.47,.354,.10]]){
    box(trolley,'rust along shelf edge',[width,.012,.009],[x,y,.414],cartRustLight);
  }
  for(const x of [-.60,.60])segment(trolley,[x,1.48,-.36],[x,1.92,-.42],.027,cartSteel);
  segment(trolley,[-.60,1.92,-.42],[.60,1.92,-.42],.027,cartSteel);
  for(const [x,color,name] of [
    [-.51,'#413c2e','진통제'],[-.34,'#44332e','해열제'],[-.17,'#57523c','항우울제'],
    [0,'#484136','수면제'],[.17,'#4b4335','항히스타민제'],[.34,'#3b463b','소화제'],[.51,'#514136','기침약']
  ]){
    const bottleMat=new THREE.MeshStandardMaterial({color,roughness:.9});
    const bottle=cylinder(trolley,'medicine bottle',.048,.057,.18,[x,1.60,-.18],bottleMat,8);
    bottle.userData.medicineName=name;
    cylinder(trolley,'rusted medicine bottle cap',.035,.035,.035,[x,1.708,-.18],cartRust,8).userData.medicineName=name;
    box(trolley,'yellowed medicine label',[.056,.064,.006],[x,1.60,-.117],cartLabel).userData.medicineName=name;
    box(trolley,'faded medicine label print',[.032,.006,.003],[x,1.612,-.112],cartInk);
    box(trolley,'stained medicine label',[.016,.008,.003],[x-.012,1.584,-.112],cartRustLight);
  }
  cylinder(trolley,'instrument cup',.095,.082,.19,[.48,1.60,.20],cartSteel,10);
  for(const x of [.44,.49,.54])segment(trolley,[x,1.69,.20],[x,1.91,.20],.009,cartSteel);
  const dish=new THREE.Mesh(new THREE.CylinderGeometry(.16,.105,.035,14),cartSteel);
  dish.name='metal instrument dish';dish.position.set(.20,1.53,.16);dish.castShadow=dish.receiveShadow=true;trolley.add(dish);
  for(const [start,end] of [[-.48,.08],[-.35,.27],[-.16,.42]]){
    segment(trolley,[start,1.535,.23],[end,1.535,.23],.009,cartSteel);
    cylinder(trolley,'instrument hinge',.023,.023,.018,[(start+end)/2,1.54,.23],cartSteel,8);
  }
  for(const x of [-.39,-.04,.31]){
    box(trolley,'packed medical supply',[.27,.045,.27],[x,.945,.02],cartPack);
    box(trolley,'medical packet label',[.12,.008,.075],[x,.972,.02],cartLabel);
    box(trolley,'oxidized packet seal',[.045,.009,.025],[x+.098,.973,.12],cartRust);
  }
  const stethoscope=new THREE.Mesh(new THREE.TorusGeometry(.135,.012,6,16),cartRubber);
  stethoscope.name='stethoscope';stethoscope.rotation.x=Math.PI/2;stethoscope.position.set(.38,.982,-.16);trolley.add(stethoscope);
  segment(trolley,[.48,.98,-.16],[.52,.98,.05],.012,cartRubber);
  cylinder(trolley,'stethoscope bell',.038,.038,.025,[.52,.98,.05],cartSteel,10);
  box(trolley,'red medical sharps container',[.31,.38,.29],[.37,.54,.07],cartRed);
  box(trolley,'sharps container lid',[.33,.045,.31],[.37,.752,.07],cartRed);
  box(trolley,'sharps container label',[.13,.14,.012],[.37,.55,.222],cartLabel);
  for(const x of [-.36,-.01]){
    box(trolley,'sterile instrument pouch',[.28,.04,.26],[x,.36,.02],cartPack);
    box(trolley,'worn sterile pouch seal',[.22,.012,.025],[x,.387,.02],cartRust);
    box(trolley,'yellowed sterile pouch label',[.10,.008,.05],[x,.387,.02],cartLabel);
  }
  // Open book, uneven pages and a rag hanging over the right edge of the desk.
  const desk=objects.desk;
  for(let i=0;i<7;i++){
    const sheet=box(desk,'loose case notes',[.52,.004,.38],[-1.1+rand()*1.7,-.394+i*.006,.22+rand()*.3],m.paper);
    sheet.rotation.y=-.5+rand();
  }
  const noteCanvas=document.createElement('canvas');noteCanvas.width=1024;noteCanvas.height=704;
  const nc=noteCanvas.getContext('2d');
  nc.fillStyle='#929e88';nc.fillRect(0,0,noteCanvas.width,noteCanvas.height);
  for(let i=0;i<24000;i++){nc.fillStyle=rand()>.5?'rgba(24,39,33,.07)':'rgba(220,226,194,.09)';nc.fillRect(rand()*1024,rand()*704,1+rand()*3,1);}
  const noteMap=new THREE.CanvasTexture(noteCanvas);noteMap.colorSpace=THREE.SRGBColorSpace;noteMap.repeat.x=-1;noteMap.offset.x=1;noteMap.anisotropy=4;
  function wrappedConversation(record){
    if(!record)return [];
    nc.font='20px "Hospital Pixel",monospace';
    const lines=[];
    for(const turn of record.turns){
      for(const [speaker,text] of [['나',turn.user],['괴물',turn.monster]]){
        let line=`${speaker} : `,continuation='     ';
        for(const character of Array.from(text)){
          if(line!==continuation&&nc.measureText(line+character).width>420){lines.push(line);line=continuation+character;}
          else line+=character;
        }
        lines.push(line);
      }
    }
    return lines;
  }
  function paintNote(record,index,total,part){
    nc.fillStyle='#929e88';nc.fillRect(0,0,1024,704);
    for(let i=0;i<24000;i++){nc.fillStyle=rand()>.5?'rgba(24,39,33,.07)':'rgba(220,226,194,.09)';nc.fillRect(rand()*1024,rand()*704,1+rand()*3,1);}
    const gutter=nc.createLinearGradient(470,0,554,0);gutter.addColorStop(0,'rgba(12,25,23,0)');gutter.addColorStop(.5,'rgba(12,25,23,.5)');gutter.addColorStop(1,'rgba(12,25,23,0)');nc.fillStyle=gutter;nc.fillRect(470,0,84,704);
    nc.fillStyle='#22382f';nc.font='26px "Hospital Pixel",monospace';
    nc.fillText(record?`MONSTER / ${String(index).padStart(2,'0')}`:'MONSTER / LOG',58,83);
    nc.fillText(record?'DIALOGUE':'NO RECORDS',568,83);
    nc.strokeStyle='rgba(34,56,47,.35)';nc.lineWidth=1;
    for(let y=160;y<620;y+=29){nc.beginPath();nc.moveTo(52,y);nc.lineTo(458,y);nc.moveTo(566,y);nc.lineTo(972,y);nc.stroke();}
    nc.font='18px "Hospital Pixel",monospace';
    if(!record){
      nc.fillText('저장된 괴물 대화가 없습니다.',58,155);
    }else{
      const date=new Date(record.startedAt),weekdays=['일요일','월요일','화요일','수요일','목요일','금요일','토요일'];
      const pad=value=>String(value).padStart(2,'0');
      const dateLine=`${date.getFullYear()}, ${date.getMonth()+1}, ${date.getDate()}, ${weekdays[date.getDay()]} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
      nc.fillText(dateLine,58,126);
      const lines=wrappedConversation(record),linesPerPage=30;
      const visible=lines.slice(part*linesPerPage,(part+1)*linesPerPage);
      nc.font='20px "Hospital Pixel",monospace';
      visible.forEach((line,lineIndex)=>{
        const column=lineIndex<15?0:1,row=lineIndex%15;
        nc.fillText(line,column?570:58,184+row*28);
      });
      const parts=Math.max(1,Math.ceil(lines.length/linesPerPage));
      nc.font='18px "Hospital Pixel",monospace';
      nc.fillText(`기록 ${index} / ${total}`,58,668);
      nc.fillText(parts>1?`다음 쪽 ${part+1} / ${parts}`:'대화 기록',570,668);
    }
    noteMap.needsUpdate=true;
  }
  const noteMat=new THREE.MeshStandardMaterial({map:noteMap,color:'#c0cdb8',roughness:1,side:THREE.DoubleSide,emissive:'#899c84',emissiveMap:noteMap,emissiveIntensity:.40});
  objects.notePages={
    records:[],page:0,part:0,
    get total(){return this.records.length;},
    setRecords(records){this.records=records;this.page=records.length;this.part=0;paintNote(this.records.at(-1),this.page,this.total,this.part);},
    upsertConversation(record){
      let index=this.records.findIndex(item=>item.creatureIndex===record.creatureIndex);
      if(index===-1){this.records.push(record);index=this.records.length-1;}
      else this.records[index]=record;
      this.page=index+1;this.part=0;paintNote(record,this.page,this.total,this.part);
    },
    addConversation(record){this.upsertConversation(record);},
    next(){
      if(!this.total)return false;
      const lines=wrappedConversation(this.records[this.page-1]),parts=Math.max(1,Math.ceil(lines.length/30));
      if(this.part+1<parts)this.part++;
      else {this.page=this.page%this.total+1;this.part=0;}
      paintNote(this.records[this.page-1],this.page,this.total,this.part);return true;
    }
  };
  paintNote(null,0,0,0);
  const bookGeo=new THREE.PlaneGeometry(1.14,.78,40,20),bookP=bookGeo.attributes.position;
  for(let i=0;i<bookP.count;i++){const x=bookP.getX(i),y=bookP.getY(i);bookP.setXYZ(i,x,.025+Math.sin(Math.abs(x)/.57*Math.PI)*.022,-y);}
  bookGeo.computeVertexNormals();const book=new THREE.Mesh(bookGeo,noteMat);book.name='readable open notebook';book.userData.focusTarget='note';book.position.set(-.18,-.31,.22);book.receiveShadow=true;desk.add(book);
  box(desk,'open notebook binding',[1.18,.025,.82],[-.18,-.31,.22],m.darkMetal).userData.focusTarget='note';
  const clothGeo=new THREE.PlaneGeometry(.74,1.12,16,22),clothP=clothGeo.attributes.position;
  for(let i=0;i<clothP.count;i++){
    const u=clothP.getX(i),v=(clothP.getY(i)+.56)/1.12;
    const drop=Math.max(0,v-.43)*1.15;
    clothP.setXYZ(i,1.28+v*.75,-.388-drop,.11+u+Math.sin(v*12+u*28)*.025);
  }
  clothGeo.computeVertexNormals();const cloth=new THREE.Mesh(clothGeo,m.fabric.clone());cloth.material.side=THREE.DoubleSide;cloth.name='draped desk cloth';cloth.castShadow=true;cloth.receiveShadow=true;desk.add(cloth);
  // Actual inset anatomical print extracted from the user's desk drawing.
  const printMat=crop(2,[.239,.123,.064,.190]);
  box(details,'anatomical print frame',[.65,1.13,.055],[-1.68,.69,-5.90],m.wood);
  const print=new THREE.Mesh(new THREE.PlaneGeometry(.56,1.04),printMat);print.name='original anatomical print';print.position.set(-1.68,.69,-5.86);print.rotation.z=-.045;details.add(print);
  for(let i=0;i<3;i++){
    const note=box(details,'pinned wall note',[.29,.4,.012],[-.7+i*.49,.81-i*.18,-5.93],m.paper);note.rotation.z=(i-1)*.12;
    const pin=cylinder(details,'paper tack',.014,.014,.028,[-.7+i*.49,.98-i*.18,-5.91],m.iron,6);pin.rotation.x=Math.PI/2;
  }
  for(let i=0;i<3;i++)box(desk,'stacked ledger',[.32,.06,.51],[-1.1,-.35+i*.062,-.32],i%2?m.paper:m.wood).rotation.y=.12+i*.03;
  cable(desk,[[.95,-.35,-.4],[1.25,-.37,-.55],[1.68,-.5,-.5],[1.80,-1.3,-.4],[1.4,-1.68,-.3]],.015);
  // Bent handles, fasteners and a hanging lock on the gate.
  const gate=objects.gate;
  for(const x of [-3.08,3.08])for(const y of [-1.45,0,1.42]){
    const bolt=cylinder(gate,'gate frame bolt',.044,.044,.04,[x,y,-.14],m.paleMetal,6);bolt.rotation.x=Math.PI/2;
  }
  box(gate,'gate central stile',[.12,3.23,.16],[.18,-.02,0],m.darkMetal);
  const shackle=new THREE.Mesh(new THREE.TorusGeometry(.09,.018,6,16,Math.PI),m.iron);shackle.name='padlock shackle';shackle.position.set(.32,-.39,-.17);gate.add(shackle);
  box(gate,'corroded padlock',[.19,.23,.10],[.32,-.53,-.17],m.iron);
  for(const x of [-2.80,-1.78,-.76,.77,1.79,2.81])for(const y of [-1.25,.35,1.18]){
    cylinder(gate,'flaking bar sleeve',.049,.046,.10+rand()*.13,[x,y,0],m.darkMetal,8);
  }
  // Keep the screen-left corner; the hospital geometry and camera both reverse X.
  const webPoints=[];
  for(const side of [-1]){
    const origin=new THREE.Vector3(side*3.01,1.62,-.09),rays=[];
    for(let k=0;k<8;k++){
      const a=k/7*Math.PI/2;const end=new THREE.Vector3(side*(3.01-Math.cos(a)*1.65),1.62-Math.sin(a)*1.48,-.19-rand()*.12);rays.push(end);
      webPoints.push(origin.clone(),end);
    }
    for(let ring=1;ring<6;ring++)for(let k=0;k<7;k++){
      webPoints.push(origin.clone().lerp(rays[k],ring/6),origin.clone().lerp(rays[k+1],ring/6+.015*(rand()-.5)));
    }
  }
  const web=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(webPoints),new THREE.LineBasicMaterial({color:'#315c61',transparent:true,opacity:.46,depthWrite:false}));web.name='cobweb threads';gate.add(web);
  cable(gate,[[-3.1,1.7,-.14],[-2.6,.96,-.18],[-2.1,.42,-.2],[-1.8,.9,-.2],[-1.3,1.6,-.14]],.014);
  // Long drip stand beside the gate, matching the original silhouette.
  const iv=new THREE.Group();iv.name='front drip stand';iv.position.set(3.55,-1.7,4.5);details.add(iv);
  cylinder(iv,'drip pole',.023,.023,2.85,[0,1.44,0],m.iron,8);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;segment(iv,[0,.12,0],[Math.sin(a)*.37,.04,Math.cos(a)*.37],.022,m.iron);}
  segment(iv,[-.30,2.83,0],[.30,2.83,0],.019,m.iron);
  box(iv,'hanging glass drip bottle',[.16,.36,.10],[.22,2.51,0],m.paleMetal);
  cylinder(iv,'drip bottle cap',.041,.041,.055,[.22,2.30,0],m.iron,8);
  cable(iv,[[.22,2.27,0],[.27,1.9,.03],[.34,1.2,.09],[.65,.53,.13],[.32,.1,.25]],.009,m.paleMetal);
  // Power lead, speaker grille and readable dial ticks on the viewer-facing television.
  const tv=objects.television;
  cable(tv,[[-.6,-.3,-.46],[-.94,-.7,-.5],[-1.12,-1.5,-.2],[-.65,-1.68,.5],[.2,-1.68,.8]],.018);
  for(const y of [-.11,-.40])for(let i=0;i<9;i++){
    const a=i/8*Math.PI*1.5+.25;const tick=box(tv,'tuning dial mark',[.013,.027,.008],[.57+Math.cos(a)*.121,y+Math.sin(a)*.121,.625],m.paleMetal);tick.rotation.z=a-Math.PI/2;
  }
  box(tv,'cabinet drawer',[1.66,.22,.055],[0,-1.12,.58],m.wood);
  box(tv,'cabinet drawer handle',[.39,.035,.08],[0,-1.12,.64],m.iron);
  for(let i=0;i<14;i++){
    const chunk=box(details,'fallen plaster',[.05+rand()*.15,.025+rand()*.045,.06+rand()*.2],[-3+rand()*6,-1.66,-4.7+rand()*8.8],m.wall);chunk.rotation.set(rand()*.2,rand()*6,rand()*.1);
  }
  // A damaged ceiling fitting and an irregular puddle add scale above and below.
  box(details,'dead fluorescent housing',[2.1,.10,.32],[.3,1.99,-1.2],m.darkMetal);
  for(const z of [-1.28,-1.12]){const tube=cylinder(details,'unlit fluorescent tube',.035,.035,1.85,[.3,1.91,z],m.paleMetal,8);tube.rotation.z=Math.PI/2;}
  return details;
}

// One merged, broken ink contour pass for the fixed geometry. Thin lines catch
// edges without glossy plastic highlights or hundreds of extra draw calls.
export function addInkEdges(scene){
  const positions=[],colors=[],color=new THREE.Color();
  scene.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible||mesh.material?.transparent||mesh.material?.isMeshBasicMaterial||mesh.name==='reflective glass'||mesh.name==='convex CRT glass screen')return;
    let dynamic=mesh;while(dynamic){if(dynamic.userData.dynamic)return;dynamic=dynamic.parent;}
    const geo=new THREE.EdgesGeometry(mesh.geometry,28),p=geo.attributes.position;
    const architectural=/architecture|wall|ceiling|floor|ward masonry/.test(mesh.name);
    color.set(architectural?'#164348':'#286268');
    let ancestor=mesh;while(ancestor&&ancestor.name!=='gate')ancestor=ancestor.parent;
    if(ancestor)color.multiplyScalar(.60);
    const v=new THREE.Vector3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);}
    geo.dispose();
  });
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const ink=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.44,depthWrite:false});
  ink.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);\nif(grain<.18)discard;\ndiffuseColor.a*=.58+grain*.42;\n#include <opaque_fragment>`);};
  const lines=new THREE.LineSegments(geometry,ink);lines.name='broken engraved outlines';lines.renderOrder=1;scene.add(lines);return lines;
}
