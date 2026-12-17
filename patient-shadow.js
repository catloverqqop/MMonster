import * as THREE from './vendor/three.module.js';

// Only the head emerges from behind the far ward's half-open door.
export function addPatientShadow(scene){
  const monster=new THREE.Group();monster.name='patient peeking behind the open door';monster.position.set(.02,.58,15.65);monster.visible=false;scene.add(monster);
  const face=new THREE.Mesh(new THREE.SphereGeometry(.24,24,18),new THREE.MeshBasicMaterial({color:'#010203',toneMapped:false}));
  face.scale.set(.79,1.38,.67);face.rotation.z=-.13;monster.add(face);
  const jaw=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),face.material);jaw.scale.set(.65,1.5,.8);jaw.position.set(-.035,-.24,-.015);monster.add(jaw);
  const eyeMaterial=new THREE.MeshBasicMaterial({color:'#edf0e7',toneMapped:false});
  for(const side of [-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),eyeMaterial);eye.position.set(side*.071,side<0?.052:.018,-.153);eye.scale.set(side<0?.60:.78,side<0?1.35:.92,.35);eye.rotation.z=side*.13;monster.add(eye);
  }
  // Knuckled, unnaturally long fingers curl over the door's free edge.
  const skin=new THREE.MeshBasicMaterial({color:'#010203',toneMapped:false});
  const nail=skin;
  const hand=new THREE.Group();hand.position.set(-.22,-.28,-.43);monster.add(hand);
  const palm=new THREE.Mesh(new THREE.SphereGeometry(.07,12,10),skin);palm.scale.set(.72,1.65,.42);hand.add(palm);
  function bone(parent,a,b,r1,r2,mat){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
    const segment=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,delta.length(),7),mat);
    segment.position.copy(av).add(bv).multiplyScalar(.5);segment.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());parent.add(segment);
  }
  for(let i=0;i<4;i++){
    const y=.10-i*.065,length=[.24,.32,.30,.22][i];
    const points=[[.015,y,.02],[-length*.48,y+.012,-.10],[-length,y-.025,-.22],[-length-.025,y-.105,-.24]];
    for(let j=0;j<3;j++)bone(hand,points[j],points[j+1],.019-j*.003,.016-j*.003,skin);
    for(const point of points.slice(1,3)){const knuckle=new THREE.Mesh(new THREE.SphereGeometry(.021,8,6),skin);knuckle.position.set(...point);hand.add(knuckle);}
    const tip=points[3];bone(hand,tip,[tip[0]-.012,tip[1]-.052,tip[2]-.018],.011,.001,nail);
  }
  bone(hand,[.035,-.08,.015],[.09,-.19,-.045],.027,.019,skin);
  bone(hand,[.09,-.19,-.045],[.015,-.24,-.13],.019,.006,skin);
  const state={visible:false,phase:'hidden'};let started=null;
  function hide(){started=null;state.visible=false;state.phase='hidden';monster.visible=false;monster.position.x=.02;}
  function show(){started=performance.now();state.visible=true;state.phase='appearing';monster.visible=true;}
  const smooth=x=>x*x*(3-2*x);
  function update(){
    if(started===null)return false;
    const t=(performance.now()-started)/1000;
    const amount=t<.3?smooth(t/.3):1;
    state.phase=t<.3?'appearing':'holding';
    monster.position.x=.02+amount*.63;
    monster.rotation.z=-amount*.14;
    if(t>=.3){started=null;return false;}
    return true;
  }
  return {show,hide,update,state};
}
