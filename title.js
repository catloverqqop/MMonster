export function createTitle(onEnter){
 const panel=document.getElementById('title-screen'),effect=document.getElementById('title-effect');
 const monster=document.getElementById('monster-title'),entrance=document.getElementById('entrance');
 const state={entered:false};
 let timer=0,noiseFrame=0,active=false;
 const ctx=effect.getContext('2d');effect.width=260;effect.height=180;
 function clear(){clearTimeout(timer);cancelAnimationFrame(noiseFrame);active=false;effect.hidden=true;effect.style.transition="none";effect.style.opacity="1";delete panel.dataset.phase;delete panel.dataset.effect;ctx.clearRect(0,0,260,180);}
 function noise(){if(!active)return;const data=ctx.createImageData(260,180);for(let i=0;i<data.data.length;i+=4){const value=Math.random()*140;data.data[i]=value*.67;data.data[i+1]=value;data.data[i+2]=value*.96;data.data[i+3]=140+Math.random()*70;}ctx.putImageData(data,0,0);noiseFrame=requestAnimationFrame(noise);}
 function blackout(){
  ctx.fillStyle='#000';ctx.fillRect(0,0,260,180);
  const steps=[[150,1],[220,0],[180,1],[260,0],[240,1],[180,0],[1400,1]];
  let index=0;
  function next(){
   if(!active)return;
   if(index<steps.length){
    const [duration,opacity]=steps[index++];
    panel.dataset.phase=index===steps.length?'outage':'flicker';
    effect.style.opacity=String(opacity);timer=setTimeout(next,duration);
   }else{
    panel.dataset.phase='restoring';effect.style.transition='opacity 450ms ease-out';effect.style.opacity='0';timer=setTimeout(clear,450);
   }
  }
  next();
 }
 monster.addEventListener('click',()=>{
  if(active||state.entered)return;active=true;effect.hidden=false;
  const kind=Math.random()<.5?'blackout':'noise';panel.dataset.effect=kind;panel.dataset.lastEffect=kind;
  if(kind==='blackout')blackout();else {noise();timer=setTimeout(clear,1100);}
 });
 entrance.addEventListener('click',()=>{
  if(state.entered)return;clear();state.entered=true;panel.inert=true;
  document.body.classList.add('entered');onEnter();
  setTimeout(()=>{panel.hidden=true;document.getElementById('panorama').focus({preventScroll:true});},650);
 });
 return state;
}
