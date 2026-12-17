import * as THREE from './vendor/three.module.js';
import { Architecture } from './scene.js';
import { createSurfaces } from './surfaces.js';
import { addRearWard } from './rear-ward.js';
import { addDetails, addInkEdges } from './details.js';
import { addNightSky } from './night-sky.js';
import { addTelevisionControls } from './television.js';
import { addPatientShadow } from './patient-shadow.js';

// All furniture below is solid mesh geometry. Original drawings supply cropped surface detail only.
export function buildHospital(images,gameImages) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#020909');
  scene.fog = new THREE.FogExp2('#030d10', .031);
  const objects = {}, candles = [], pickables = [];
  const maps=createSurfaces(images);
  const material=(color,map=null,extra={})=>{
    const mat=new THREE.MeshStandardMaterial({color,map,roughness:1,metalness:0,
      emissive:'#000000',emissiveIntensity:0,...extra});
    if(map)mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        #ifdef USE_MAP
        vec2 inkCell=floor(vMapUv*768.0);
        float inkGrain=fract(sin(dot(inkCell,vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=mix(.72,1.16,smoothstep(.12,.82,inkGrain));
        #endif`);
    };
    return mat;
  };
  const wall=material('#859f9e',maps.wall), floor=material('#77948d',maps.floor), ceiling=material('#768a89',maps.ceiling);
  const iron=material('#bed8d4',maps.iron,{metalness:.12,roughness:.94});
  const wood=material('#c0ddd3',maps.wood);
  const darkMetal=material('#8aaca7',maps.iron,{metalness:.08});
  const paleMetal=material('#b3d6d1',maps.iron,{metalness:.16});
  const paper=material('#9dbab1',maps.paper);
  const fabric=material('#91b5ad',maps.fabric);
  const wax=material('#9eb0a2',maps.wax,{bumpMap:maps.wax,bumpScale:.003});
  const waxGrain= wax.onBeforeCompile;
  wax.onBeforeCompile=shader=>{
    waxGrain(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float waxPeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight*=.10/(.10+waxPeak);
      #include <opaque_fragment>`);
  };
  wax.customProgramCacheKey=()=> 'chalk-wax-highlight-rolloff';
  const burntWax=material('#334642',maps.wax);
  const metalMap=maps.iron,glassMap=maps.glass,tvMap=maps.screen;
  const box=(parent,name,size,position,mat=iron)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);mesh.name=name;mesh.position.set(...position);
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const cylinder=(parent,name,top,bottom,height,position,mat=iron,segments=12)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,height,segments),mat);mesh.name=name;
    mesh.position.set(...position);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const group=(name,position=[0,0,0],rotation=0)=>{
    const g=new THREE.Group();g.name=name;g.position.set(...position);g.rotation.y=rotation;scene.add(g);objects[name]=g;return g;
  };
  const segment=(parent,a,b,radius,mat=iron)=>{
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
    const mesh=cylinder(parent,'metal rod',radius,radius,delta.length(),av.clone().add(bv).multiplyScalar(.5).toArray(),mat,8);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return mesh;
  };
  const signCanvas=document.createElement('canvas');signCanvas.width=256;signCanvas.height=80;
  const signCtx=signCanvas.getContext('2d');signCtx.fillStyle='#12382b';signCtx.fillRect(0,0,256,80);
  signCtx.strokeStyle='#6c997c';signCtx.lineWidth=4;signCtx.strokeRect(3,3,250,74);
  signCtx.fillStyle='#c1d6ad';signCtx.font='54px "Hospital Pixel",monospace';signCtx.textAlign='center';signCtx.textBaseline='middle';signCtx.fillText('EXIT',128,42);
  const signMap=new THREE.CanvasTexture(signCanvas);signMap.colorSpace=THREE.SRGBColorSpace;
  const signMat=new THREE.MeshBasicMaterial({map:signMap});

  // Reuse the rectangular building, with plain texture-bearing walls and a true open second room.
  for(const p of Architecture.planes){
    if(p.material>=13 || (p.axis===2 && p.position===6))continue;
    const mat=p.material===6||p.material===8?floor:p.material===7||p.material===9?ceiling:p.material===16?signMat:p.material===13?darkMetal:p.material===14||p.material===15?iron:wall;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(p.u1-p.u0,p.v1-p.v0),mat.clone());
    mesh.material.side=THREE.DoubleSide;
    if(mesh.material.map){mesh.material.map=mesh.material.map.clone();mesh.material.map.repeat.set((p.u1-p.u0)/3.3,(p.v1-p.v0)/3.3);}
    if(p.axis===0){mesh.rotation.y=-Math.PI/2;mesh.position.set(p.position,(p.v0+p.v1)/2,(p.u0+p.u1)/2);}
    if(p.axis===1){mesh.rotation.x=-Math.PI/2;mesh.position.set((p.u0+p.u1)/2,p.position,(p.v0+p.v1)/2);}
    if(p.axis===2)mesh.position.set((p.u0+p.u1)/2,(p.v0+p.v1)/2,p.position);
    mesh.name=p.material===16?'exit sign':'architecture';mesh.receiveShadow=true;scene.add(mesh);
  }
  const exitDoor=group('exit door',[9.08,-.26,-3],-Math.PI/2);exitDoor.userData.focusTarget='exit';
  box(exitDoor,'thick door leaf',[1.84,2.88,.16],[0,0,0],darkMetal);
  for(const x of [-.97,.97])box(exitDoor,'door frame',[.12,3.02,.30],[x,.03,0],iron);
  box(exitDoor,'door lintel',[2.05,.12,.30],[0,1.49,0],iron);
  box(exitDoor,'door glass inset',[1.14,.72,.035],[0,.73,.10],glassMap?material('#24483e',glassMap):darkMetal);
  for(let i=0;i<7;i++)box(exitDoor,'wired glass strand',[.012,.70,.01],[-.49+i*.16,.73,.125],iron);
  box(exitDoor,'door push bar',[1.44,.085,.12],[0,-.19,.18],paleMetal);
  box(exitDoor,'door kickplate',[1.76,.42,.025],[0,-1.17,.10],iron);
  box(exitDoor,'exit sign housing',[1.34,.44,.16],[0,1.80,.03],darkMetal);
  const exitLabel=new THREE.Mesh(new THREE.PlaneGeometry(1.26,.36),signMat);exitLabel.position.set(0,1.80,.12);exitDoor.add(exitLabel);
  // The gate opens into a second, deep ward rather than a wall directly behind it.
  for(const x of [-3.98,3.98])box(scene,'gate wing wall',[1.64,3.8,.3],[x,.2,6],wall);
  box(scene,'gate header masonry',[6.32,.45,.42],[0,1.88,5.9],wall);
  addRearWard({scene,materials:{wall,floor,ceiling,iron,darkMetal,paleMetal,wood,paper,fabric}});
  // Solid gate, with visible cylindrical bars, depth and a latch.
  const gate=group('gate',[0,0,5.45]);gate.userData.focusTarget='gate';
  const gateHit=new THREE.Mesh(new THREE.PlaneGeometry(6.1,3.3),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));gateHit.position.y=-.05;gateHit.name='gate click area';gate.add(gateHit);
  for(let x=-2.8;x<=2.81;x+=.51)cylinder(gate,'gate bar',.043,.043,3.3,[x,-.05,0],iron,10);
  for(const y of [-1.55,-.5,1.55])box(gate,'gate cross rail',[6.1,.10,.14],[0,y,0],iron);
  for(const x of [-3.08,3.08])box(gate,'gate frame',[.18,3.62,.22],[x,.1,0],darkMetal);
  box(gate,'latch',[.4,.15,.26],[1.5,-.2,-.13],paleMetal);
  box(gate,'latch plate',[.17,.48,.04],[1.35,-.2,-.17],darkMetal);
  // Real desk: tabletop, apron, legs, drawer pedestal, drawer fronts and separate handles.
  const desk=group('desk',[0,0,-4.0]);
  box(desk,'tabletop',[3.65,.16,1.5],[0,-.49,0],wood);
  box(desk,'front apron',[3.3,.22,.10],[0,-.67,.62],darkMetal);
  for(const x of [-1.56,1.56])for(const z of [-.54,.54])box(desk,'desk leg',[.14,1.09,.14],[x,-1.12,z],iron);
  box(desk,'drawer cabinet',[.95,.96,1.2],[1.12,-1.09,0],wood);
  for(let i=0;i<3;i++){
    box(desk,'drawer front',[.88,.27,.08],[1.12,-.77-i*.29,.65],wood);
    box(desk,'drawer pull',[.36,.045,.09],[1.12,-.77-i*.29,.72],iron);
  }
  // Patinated paper uses its own marked, fibrous surface.
  box(desk,'notebook cover',[.66,.055,.48],[-.36,-.38,.05],darkMetal).rotation.y=.18;
  box(desk,'notebook pages',[.61,.03,.44],[-.36,-.34,.05],paper).rotation.y=.18;
  const cup=cylinder(desk,'pencil cup',.11,.10,.23,[-1.15,-.3,-.25],iron);
  for(let i=0;i<4;i++)segment(desk,[-1.2+i*.035,-.3,-.25],[-1.24+i*.06,.05,-.27],.012,darkMetal);
  cylinder(desk,'lamp base',.24,.27,.07,[.95,-.37,-.37],iron);
  segment(desk,[.95,-.34,-.37],[.95,.42,-.37],.035,iron);
  segment(desk,[.95,.42,-.37],[.54,.57,-.25],.035,iron);
  const shade=new THREE.Mesh(new THREE.ConeGeometry(.30,.30,12,1,true),darkMetal);shade.position.set(.53,.43,-.25);desk.add(shade);
  // Volumetric CRT facing the room: deep case, bevel surround, recessed screen, knobs and aerials.
  const tv=group('television',[-3.30,0,-2.65],Math.atan2(3.30,2.65));
  box(tv,'TV cabinet top',[1.95,.13,1.16],[0,-.93,0],wood);
  for(const x of [-.78,.78])box(tv,'TV cabinet leg',[.12,.65,.12],[x,-1.30,0],iron);
  box(tv,'TV cabinet shelf',[1.80,.09,1.0],[0,-1.28,0],wood);
  box(tv,'deep CRT casing',[1.60,1.08,.95],[0,-.32,0],darkMetal);
  box(tv,'screen surround',[1.43,.91,.11],[-.055,-.32,.51],iron);
  const screenMat=material('#9ebdbb',tvMap,{emissive:'#196e93',emissiveMap:tvMap,emissiveIntensity:.85,roughness:1,metalness:0});
  const screenGeometry=new THREE.PlaneGeometry(1.04,.72,20,14);
  const screenPositions=screenGeometry.attributes.position;
  for(let i=0;i<screenPositions.count;i++){
    const x=screenPositions.getX(i),y=screenPositions.getY(i);
    screenPositions.setZ(i,.065*(1-(x/.54)**2)*(1-(y/.39)**2));
  }
  screenGeometry.computeVertexNormals();
  const screen=new THREE.Mesh(screenGeometry,screenMat);screen.name='convex CRT glass screen';screen.position.set(-.19,-.31,.58);tv.add(screen);objects.screen=screen;
  for(const x of [-.76,.76])for(const y of [-.78,.13]){
    const screw=cylinder(tv,'CRT face screw',.021,.021,.018,[x,y,.58],iron,8);screw.rotation.x=Math.PI/2;
  }
  for(let i=0;i<12;i++)box(tv,'side cooling vent',[.014,.36,.025],[.808,-.30,-.33+i*.049],iron);
  for(let i=0;i<4;i++)box(tv,'screen border step',[1.14+i*.035,.014,.015],[-.19,.078+i*.018,.58-i*.01],darkMetal);
  const television=addTelevisionControls(tv,screen,tvMap,gameImages,{iron,darkMetal,paleMetal});
  for(let i=0;i<5;i++)box(tv,'speaker slot',[.22,.018,.015],[.57,-.60+i*.037,.61],darkMetal);
  segment(tv,[-.1,.24,0],[-.67,.96,-.03],.014,iron);segment(tv,[.1,.24,0],[.66,.98,.02],.014,iron);
  // Window is a framed assembly projecting from the wall, with separate glass panes and a sill.
  const windowGroup=group('window',[4.66,.55,3],-Math.PI/2);windowGroup.userData.focusTarget='window';
  const windowFrame=material('#537365',metalMap,{metalness:.5});
  for(const x of [-1.2,1.2])box(windowGroup,'window jamb',[.13,2.35,.23],[x,0,0],windowFrame);
  for(const y of [-1.12,1.12])box(windowGroup,'window rail',[2.52,.13,.23],[0,y,0],windowFrame);
  const glass=material('#87b8d5',null,{transparent:true,opacity:.12,depthWrite:false,roughness:.20,metalness:.1});
  const windowLeaves=[];
  for(const side of [-1,1]){
    const leaf=new THREE.Group();leaf.name='hinged window leaf';leaf.userData.dynamic=true;leaf.position.x=side*1.14;windowGroup.add(leaf);windowLeaves.push({leaf,side});
    const center=-side*.57;
    for(const x of [0,-side*1.14])box(leaf,'casement stile',[.065,2.12,.12],[x,0,.02],windowFrame);
    for(const y of [-1.05,-.35,.37,1.05])box(leaf,'casement crossbar',[1.14,.055,.12],[center,y,.02],windowFrame);
    for(const y of [-.72,0,.73]){
      const pane=box(leaf,'transparent night glass pane',[1.08,.64,.035],[center,y,-.02],glass);pane.castShadow=false;
      const dust=new THREE.Mesh(new THREE.PlaneGeometry(1.08,.64),new THREE.MeshBasicMaterial({map:glassMap,transparent:true,opacity:.10,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
      dust.position.set(center,y,.005);leaf.add(dust);
    }
    box(leaf,'window handle',[.035,.22,.08],[-side*1.02,-.16,.11],paleMetal);
    for(const y of [-.8,.8])cylinder(leaf,'window hinge',.035,.035,.18,[0,y,.01],iron);
  }
  let windowOpen=0,windowTarget=0;
  addNightSky(scene);
  box(windowGroup,'deep window sill',[2.8,.15,.56],[0,-1.23,.12],wood);
  // Scattered objects and pipes also occupy volume instead of being part of a painted panorama.
  const pipes=group('wall pipes');
  for(const z of [4.5,-5.4]){cylinder(pipes,'vertical pipe',.055,.055,3.55,[-4.65,.05,z],iron);segment(pipes,[-4.65,1.68,z],[-3.55,1.68,z],.055,iron);}
  for(let i=0;i<6;i++){
    const p=box(scene,'loose floor paper',[.26,.008,.34],[-1.4+i*.52,-1.684,-3.0+Math.sin(i)*.4],paper);p.rotation.y=i*.73;
  }
  cylinder(scene,'waste bin',.30,.23,.58,[2.60,-1.40,-4.25],darkMetal);

  function candle(index,basePosition,standHeight=0) {
    const g=group('candle '+(index+1),basePosition);
    if(standHeight){
      cylinder(g,'candle stand top',.28,.28,.06,[0,standHeight,0],iron);
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3;segment(g,[Math.sin(a)*.17,.02,Math.cos(a)*.17],[Math.sin(a)*.13,standHeight,Math.cos(a)*.13],.025,iron);
      }
    }
    const y=standHeight+.05;
    cylinder(g,'candle tray',.18,.20,.05,[0,y,0],paleMetal);
    const waxGeometry=new THREE.CylinderGeometry(.095,.115,.44,20,8,true);
    const waxPositions=waxGeometry.attributes.position;
    for(let i=0;i<waxPositions.count;i++){
      const x=waxPositions.getX(i),z=waxPositions.getZ(i),height=waxPositions.getY(i),angle=Math.atan2(z,x);
      const uneven=1+.022*Math.sin(angle*5+index)+.014*Math.sin(angle*11+height*16);
      waxPositions.setXYZ(i,x*uneven,height+(height>.20?.009*Math.sin(angle*3+index):0),z*uneven);
    }
    waxGeometry.computeVertexNormals();
    const body=new THREE.Mesh(waxGeometry,wax);body.name='wax candle';body.position.set(0,y+.245,0);body.castShadow=body.receiveShadow=true;g.add(body);
    const lipGeometry=new THREE.RingGeometry(.047,.097,20,3),lp=lipGeometry.attributes.position;
    for(let i=0;i<lp.count;i++){
      const x=lp.getX(i),v=lp.getY(i),r=Math.hypot(x,v),a=Math.atan2(v,x);
      lp.setXYZ(i,x,.018*(r/.097)+.008*Math.sin(a*3+index),v);
    }
    lipGeometry.computeVertexNormals();const lipMaterial=wax.clone();lipMaterial.side=THREE.DoubleSide;lipMaterial.onBeforeCompile=wax.onBeforeCompile;lipMaterial.customProgramCacheKey=wax.customProgramCacheKey;
    const lip=new THREE.Mesh(lipGeometry,lipMaterial);lip.name='irregular melted wax rim';lip.position.y=y+.447;lip.receiveShadow=true;g.add(lip);
    const pool=cylinder(g,'charred wick hollow',.047,.049,.014,[0,y+.439,0],burntWax,16);
    for(let i=0;i<6;i++){
      const a=i*1.07+index*.27,length=.08+(i%3)*.055,r=.099;
      const path=new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(a)*r,y+.459,Math.cos(a)*r),
        new THREE.Vector3(Math.sin(a+.04)*(r+.008),y+.413,Math.cos(a+.04)*(r+.008)),
        new THREE.Vector3(Math.sin(a+.08)*(r+.009),y+.459-length,Math.cos(a+.08)*(r+.009))]);
      const drip=new THREE.Mesh(new THREE.TubeGeometry(path,10,.010+(i%2)*.003,7,false),wax);drip.name='etched wax drip';drip.castShadow=drip.receiveShadow=true;g.add(drip);
    }
    cylinder(g,'black wick',.009,.009,.055,[0,y+.49,0],darkMetal,6);
    const flame=new THREE.Group();flame.name='grainy ochre candle flame';
    const flameGeometry=new THREE.LatheGeometry([[0,0],[.023,.018],[.035,.045],[.030,.078],[.018,.116],[.010,.151],[.004,.178],[0,.198]].map(p=>new THREE.Vector2(...p)),14);
    const fp=flameGeometry.attributes.position;
    for(let i=0;i<fp.count;i++)fp.setX(i,fp.getX(i)+Math.pow(fp.getY(i)/.198,2)*.017);
    flameGeometry.computeVertexNormals();
    const flameOuter=new THREE.Mesh(flameGeometry,new THREE.MeshBasicMaterial({map:maps.flame,color:'#ead2a5',toneMapped:false}));flameOuter.name='rough amber outer flame';flame.add(flameOuter);
    const core=new THREE.Mesh(flameGeometry,new THREE.MeshBasicMaterial({map:maps.flame,color:'#e0c795',toneMapped:false}));core.name='small muted flame core';core.scale.set(.44,.60,.44);core.position.set(0,.006,-.007);flame.add(core);
    flame.position.set(0,y+.49,0);g.add(flame);flame.visible=false;
    const ember=new THREE.Mesh(new THREE.SphereGeometry(.010,7,5),new THREE.MeshBasicMaterial({map:maps.flame,color:'#b3834d',toneMapped:false}));ember.position.set(0,y+.505,0);g.add(ember);
    const light=new THREE.PointLight('#ffbe79',0,6.2,2);light.position.set(0,y+.67,0);
    light.castShadow=true;light.visible=false;light.shadow.autoUpdate=false;light.shadow.needsUpdate=true;light.shadow.mapSize.set(512,512);light.shadow.camera.near=.06;light.shadow.camera.far=6.2;light.shadow.bias=-.001;light.shadow.normalBias=.025;g.add(light);
    const hit=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.85,10),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));
    hit.position.set(0,y+.36,0);hit.userData.candleIndex=index;g.add(hit);
    g.userData.candleIndex=index;body.userData.candleIndex=index;pickables.push(hit);
    const item={group:g,body,light,flame,ember,hit,on:false,power:0,target:0,index};candles.push(item);return item;
  }
  candle(0,[-.55,-1.7,2.35],.58);
  candle(1,[1.10,-.40,-3.62]);
  candle(2,[-2.80,-1.7,-.82],.64);

  const hemisphere=new THREE.HemisphereLight('#84c8d0','#163234',2.3);scene.add(hemisphere);
  const ambient=new THREE.AmbientLight('#8dbbc0',1.1);scene.add(ambient);
  const windowLight=new THREE.SpotLight('#9abadd',45,17,Math.PI*.32,.65,1.5);
  windowLight.position.set(4.15,1.15,3);windowLight.target.position.set(-1.4,-1.35,.3);scene.add(windowLight.target);
  windowLight.castShadow=true;windowLight.shadow.autoUpdate=false;windowLight.shadow.needsUpdate=true;windowLight.shadow.mapSize.set(1024,1024);windowLight.shadow.bias=-.0008;windowLight.shadow.normalBias=.025;scene.add(windowLight);
  const windowFill=new THREE.PointLight('#638ac6',4.5,8,1.5);windowFill.position.set(3.8,.5,3);scene.add(windowFill);
  const exitGlow=new THREE.PointLight('#79a785',2.2,4,2);exitGlow.position.set(8.7,1.4,-3);scene.add(exitGlow);

  addDetails({scene,objects,images,materials:{wall,floor,ceiling,iron,darkMetal,paleMetal,wood,paper,fabric},box,cylinder,segment});
  const patientShadow=addPatientShadow(scene);
  scene.updateMatrixWorld(true);
  addInkEdges(scene);
  // Mirror the architectural X axis to retain the original clockwise browsing order
  // with a standard, right-handed perspective camera.
  const root=new THREE.Group();root.name='hospital geometry';
  for(const child of [...scene.children])root.add(child);
  root.scale.x=-1;scene.add(root);
  signMap.repeat.x=-1;signMap.offset.x=1;
  let flameTime=0;
  const toggleCandle=index=>{
    const c=candles[index];if(!c)return;c.on=!c.on;c.target=c.on?1:0;c.flame.visible=c.on;return c.on;
  };
  function update(dt,reduced=false){
    let moving=patientShadow.update();
    if(windowOpen!==windowTarget){
      windowOpen=reduced?windowTarget:THREE.MathUtils.damp(windowOpen,windowTarget,3.2,dt);
      if(Math.abs(windowOpen-windowTarget)<.001)windowOpen=windowTarget;
      for(const {leaf,side} of windowLeaves)leaf.rotation.y=side*windowOpen*1.37;
      windowLight.shadow.needsUpdate=true;moving=true;
    }
    const tvUpdate=television.update(dt,reduced);moving ||= tvUpdate.moving;
    flameTime+=dt;
    for(const c of candles){
      const delta=c.target-c.power;
      if(Math.abs(delta)>.002){c.power=reduced?c.target:c.power+delta*(1-Math.exp(-dt*9));moving=true;}
      else c.power=c.target;
      const animate=!reduced&&c.power>.01;
      const t=flameTime+c.index*2.73;
      const sway=animate?Math.sin(t*2.1)*.065+Math.sin(t*3.7)*.021:0;
      const stretch=animate?Math.sin(t*2.7)*.055+Math.sin(t*4.1)*.018:0;
      const shimmer=animate?1+Math.sin(t*2.4)*.032+Math.sin(t*3.9)*.012:1;
      const size=.65+c.power*.35;
      c.flame.rotation.z=sway;c.flame.rotation.x=sway*.35;
      c.flame.scale.set(size*(1-stretch*.35),size*(1+stretch),size);
      c.light.intensity=c.power*28*shimmer;c.light.visible=c.power>.001;c.flame.visible=c.power>.01;
      c.ember.visible=c.power<.1;
      moving ||= animate;
    }
    return moving;
  }
  return {scene,objects,candles,pickables,television,patientShadow,setWindowOpen:open=>{windowTarget=open?1:0;},toggleCandle,update};
}
