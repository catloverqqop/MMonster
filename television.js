import * as THREE from './vendor/three.module.js';

export function addTelevisionControls(tv,screen,texture,gameImages,{iron,darkMetal,paleMetal}) {
  tv.userData.tv=true;
  const gameTextures=gameImages.map(image=>{
    const gameTexture=new THREE.Texture(image);
    gameTexture.colorSpace=THREE.SRGBColorSpace;
    gameTexture.needsUpdate=true;
    return gameTexture;
  });
  const uniforms={power:{value:0},time:{value:0},source:{value:texture},sourceAspect:{value:1},imageFlipX:{value:0},channel:{value:0}};
  screen.userData.tvScreen=true;
  screen.material=new THREE.ShaderMaterial({uniforms,toneMapped:false,
    vertexShader:`varying vec2 crtUv;void main(){crtUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 crtUv;uniform float power,time,channel,sourceAspect,imageFlipX;uniform sampler2D source;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 uv=crtUv;float tick=time*7.;float stepTime=floor(tick);
        vec2 cells=floor(uv*vec2(270.,190.));
        float n=mix(hash(cells+stepTime+channel*41.),hash(cells+stepTime+1.+channel*41.),smoothstep(0.,1.,fract(tick)));
        float scan=.78+.22*sin(uv.y*610.);
        float band=exp(-pow((uv.y-fract(time*.065+channel*.17))/.055,2.));
        float vignette=1.-.65*pow(length((uv-.5)*1.35),2.);
        vec2 imageUv=uv;float screenAspect=1.04/.72;
        if(sourceAspect>screenAspect)imageUv.x=(uv.x-.5)*(screenAspect/sourceAspect)+.5;
        else imageUv.y=(uv.y-.5)*(sourceAspect/screenAspect)+.5;
        imageUv.x=mix(imageUv.x,1.-imageUv.x,imageFlipX);
        vec3 original=texture2D(source,imageUv).rgb;
        vec3 live=(original*(.83+n*.08)+vec3(.008,.025,.031)*(.25+n*.45)+band*vec3(.02,.05,.06))*scan*vignette;
        float opening=1.-smoothstep(max(.003,power*.55)-.012,max(.004,power*.55),abs(uv.y-.5));
        vec3 off=vec3(.003,.009,.010)+original*.022;
        gl_FragColor=vec4(mix(off,live,opening*power),1.);
        #include <colorspace_fragment>
      }`
  });
  const make=(geometry,mat,name,x,y,z,parent=tv)=>{const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;};
  const dialGroups=[];
  for(const [index,y] of [-.11,-.40].entries()){
    const dial=new THREE.Group();dial.name='ridged tuning dial';dial.position.set(.57,y,.61);dial.userData.tvDial=index;tv.add(dial);dialGroups.push(dial);
    const base=make(new THREE.CylinderGeometry(.103,.111,.065,24),darkMetal,'recessed dial socket',0,0,-.01,dial);base.rotation.x=Math.PI/2;
    make(new THREE.TorusGeometry(.096,.009,6,32),paleMetal,'worn metal dial ring',0,0,.028,dial);
    const knob=make(new THREE.CylinderGeometry(.076,.082,.059,24),iron,'raised dial face',0,0,.046,dial);knob.rotation.x=Math.PI/2;
    for(let j=0;j<22;j++){
      const a=j/22*Math.PI*2;
      const tooth=make(new THREE.BoxGeometry(.010,.022,.025),paleMetal,'knurled dial rim',Math.cos(a)*.078,Math.sin(a)*.078,.063,dial);tooth.rotation.z=a-Math.PI/2;
    }
    const grip=make(new THREE.BoxGeometry(.029,.115,.036),darkMetal,'raised dial finger grip',0,0,.088,dial);grip.rotation.z=index?-.37:.23;
    make(new THREE.BoxGeometry(.012,.027,.006),paleMetal,'dial index pointer',0,.052,.109,dial);
    make(new THREE.SphereGeometry(.011,8,6),paleMetal,'dial spindle screw',0,0,.111,dial);
  }
  const powerButton=make(new THREE.BoxGeometry(.13,.065,.052),iron,'TV power switch',.57,-.732,.635);powerButton.userData.tvPower=true;
  make(new THREE.BoxGeometry(.007,.026,.004),paleMetal,'power switch mark',.57,-.732,.664).userData.tvPower=true;
  const ledMat=new THREE.MeshBasicMaterial({color:'#342f24',toneMapped:false});
  const led=make(new THREE.SphereGeometry(.018,10,8),ledMat,'power indicator',.43,-.731,.64);led.castShadow=false;
  const glow=new THREE.PointLight('#75c3d9',0,3.6,2);glow.position.set(-.19,-.30,.85);tv.add(glow);
  const state={on:false,power:0,channel:0,image:-1};let elapsed=0;
  const setPower=on=>{state.on=on;};
  const setImage=index=>{
    const image=gameTextures[index];
    if(!image)throw new RangeError(`Unknown TV image index: ${index}`);
    uniforms.source.value=image;uniforms.sourceAspect.value=image.image.naturalWidth/image.image.naturalHeight;uniforms.imageFlipX.value=1;state.image=index;
  };
  const advanceImage=()=>{
    const next=(state.image+1)%gameTextures.length;
    setImage(next);return next;
  };
  const turnDial=index=>{state.channel++;uniforms.channel.value=state.channel;};
  const update=(dt,reduced)=>{
    elapsed+=dt;const target=state.on?1:0,previous=state.power;
    state.power=reduced?target:THREE.MathUtils.damp(state.power,target,4.8,dt);
    if(Math.abs(state.power-target)<.002)state.power=target;
    uniforms.power.value=state.power;uniforms.time.value=reduced?0:elapsed;
    glow.intensity=state.power*1.8;ledMat.color.set(state.on?'#7aa789':'#342f24');
    return {moving:previous!==state.power||(!reduced&&state.power>0),settled:previous!==state.power&&state.power===target};
  };
  return {state,setPower,setImage,advanceImage,turnDial,update};
}
