// Editable presentation copy for the window scene.
export const creditsCopy={
  window:{subtitle:'MADE BY CODEX.',paragraphs:[
    '이 웹사이트는 스크롤로 정보를 읽는 방식에서 벗어나, 게임 속 공간을 직접 둘러보며 작품을 알아가는 체험형 게임 소개 사이트입니다.',
    'MONSTER는 폐병원에서 괴물과 대화하고, 그들의 증상을 기록하며 알맞은 약을 처방하는 게임입니다.',
    '화면을 드래그 해 병원을 둘러보고, 사물을 눌러 숨겨진 인터랙션을 발견해 보세요. 짧은 탐색을 통해 MONSTER의 분위기를 미리 체험해볼 수 있습니다.'
  ]}
};
export function createCredits(onClose){
  const layer=document.getElementById('credits'),roll=layer.querySelector('.credits-roll');
  let holdTimer=null,autoFrame=0,previous=0,pointerId=null,startX=0,startY=0,holding=false,pressedAt=0,initialScroll=0,moved=false;
  function stopHold(){clearTimeout(holdTimer);holdTimer=null;cancelAnimationFrame(autoFrame);autoFrame=0;previous=0;holding=false;layer.classList.remove('holding');layer.dataset.autoScroll='false';}
  function step(time){
    if(!holding||layer.hidden||document.hidden){stopHold();return;}
    const dt=previous?Math.min(.1,(time-previous)/1000):0;previous=time;
    layer.scrollTop+=dt*42;
    if(layer.scrollTop>=layer.scrollHeight-layer.clientHeight-1){stopHold();return;}
    autoFrame=requestAnimationFrame(step);
  }
  function beginHold(){if(layer.hidden)return;holding=true;layer.classList.add('holding');layer.dataset.autoScroll='true';autoFrame=requestAnimationFrame(step);}
  function stop(){stopHold();pointerId=null;layer.hidden=true;layer.dataset.kind='';document.body.classList.remove('reading-credits');roll.replaceChildren();}
  function start(next){
    stop();const copy=creditsCopy[next];if(!copy)return;
    layer.dataset.kind=next;layer.hidden=false;document.body.classList.add('reading-credits');
    if(copy.title){const heading=document.createElement('h2');heading.textContent=copy.title;roll.append(heading);}
    if(copy.subtitle){const subtitle=document.createElement('p');subtitle.className='credits-subtitle';subtitle.textContent=copy.subtitle;roll.append(subtitle);}
    for(const text of copy.paragraphs){const p=document.createElement('p');p.textContent=text;roll.append(p);}
    if(copy.end){const end=document.createElement('p');end.className='credits-end';end.textContent=copy.end;roll.append(end);}
    layer.scrollTop=0;layer.focus({preventScroll:true});
  }
  layer.addEventListener('pointerdown',event=>{
    if(event.button!==0||pointerId!==null)return;
    stopHold();pointerId=event.pointerId;startX=event.clientX;startY=event.clientY;pressedAt=performance.now();initialScroll=layer.scrollTop;moved=false;
    holdTimer=setTimeout(beginHold,280);
  });
  layer.addEventListener('pointermove',event=>{
    if(event.pointerId===pointerId&&Math.hypot(event.clientX-startX,event.clientY-startY)>8){moved=true;stopHold();}
  });
  const release=event=>{
    if(event.pointerId!==pointerId)return;
    const tap=event.type==='pointerup'&&!moved&&performance.now()-pressedAt<280&&Math.abs(layer.scrollTop-initialScroll)<3&&layer.contains(event.target);
    pointerId=null;stopHold();if(tap)onClose();
  };
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  layer.addEventListener('pointerleave',()=>{pointerId=null;stopHold();});
  layer.addEventListener('contextmenu',event=>event.preventDefault());
  layer.addEventListener('keydown',event=>{if(event.code==='Space'){event.preventDefault();if(!event.repeat)beginHold();}});
  window.addEventListener('keyup',event=>{if(event.code==='Space')stopHold();});
  layer.addEventListener('blur',()=>{pointerId=null;stopHold();});
  window.addEventListener('blur',()=>{pointerId=null;stopHold();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pointerId=null;stopHold();}});
  return {start,stop};
}
