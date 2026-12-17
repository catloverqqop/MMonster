import * as THREE from './vendor/three.module.js';

// Distant exterior geometry seen through the real opening in the hospital wall.
export function addNightSky(scene) {
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(24,18),new THREE.ShaderMaterial({
    side:THREE.DoubleSide,depthWrite:true,toneMapped:false,fog:false,
    uniforms:{zenith:{value:new THREE.Color('#07152e')},horizon:{value:new THREE.Color('#31527e')}},
    vertexShader:`varying vec2 skyUv; void main(){skyUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`
      varying vec2 skyUv;uniform vec3 zenith;uniform vec3 horizon;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec2 uv=skyUv;
        vec3 col=mix(horizon,zenith,smoothstep(.03,.91,uv.y));
        float cloud=noise(uv*vec2(9.,34.))*.55+noise(uv*vec2(21.,71.))*.28+noise(uv*vec2(49.,130.))*.17;
        float wisps=smoothstep(.47,.78,cloud)*(1.-smoothstep(.42,.92,uv.y));
        col=mix(col,horizon*.62,wisps*.60);
        float pigment=hash(floor(uv*vec2(1200.,900.)));
        col*=.88+pigment*.22;
        vec2 cell=floor(uv*vec2(125.,95.)),point=fract(uv*vec2(125.,95.));
        float star=step(.985,hash(cell))*(1.-smoothstep(0.,.12,length(point-.5)));
        col+=vec3(.42,.53,.69)*star*smoothstep(.25,.7,uv.y);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.name='blue predawn sky beyond window';sky.rotation.y=-Math.PI/2;sky.position.set(12.5,2,8);scene.add(sky);

  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#b3c7d2';ctx.fillRect(0,0,256,128);
  let seed=3187;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<60;i++){
    const x=random()*256,y=random()*128,r=2+random()*14;
    ctx.fillStyle=`rgba(39,68,95,${.07+random()*.18})`;ctx.beginPath();ctx.ellipse(x,y,r,r*.7,random(),0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(218,230,231,.16)';ctx.lineWidth=.7;ctx.stroke();
  }
  for(let i=0;i<8500;i++){
    ctx.fillStyle=random()>.5?'rgba(40,63,87,.20)':'rgba(218,230,235,.20)';ctx.fillRect(random()*256,random()*128,1,1);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.NearestFilter;
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.42,32,24),new THREE.MeshBasicMaterial({map,toneMapped:false,fog:false}));
  moon.name='textured pale blue moon';moon.position.set(12,2.3,3.65);moon.rotation.y=.7;scene.add(moon);
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false,
    vertexShader:`varying vec2 haloUv;void main(){haloUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 haloUv;void main(){float r=length(haloUv-.5)*2.;float a=pow(max(0.,1.-r),3.)*.16;gl_FragColor=vec4(.19,.34,.55,a);}`
  }));
  halo.name='subtle moon haze';halo.position.copy(moon.position);halo.position.x+=.03;halo.lookAt(0,0,0);scene.add(halo);
  return {sky,moon};
}
