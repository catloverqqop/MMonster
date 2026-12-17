import * as THREE from './vendor/three.module.js';
import { buildHospital } from './world.js';
import { createCredits } from './story.js';
import { createTitle } from './title.js';
import { createMusicPlayer } from './music.js';

const canvas=document.getElementById('panorama');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Set(), raycaster=new THREE.Raycaster(), ndc=new THREE.Vector2();
const gateDialogue=document.getElementById('gate-dialogue'),gateDialoguePoint=new THREE.Vector3();
const medicineTooltip=document.getElementById('medicine-tooltip');
const gateDialogueForm=document.getElementById('gate-dialogue-form');
const gateDialogueInput=document.getElementById('gate-dialogue-input');
const exitPrompt=document.getElementById('exit-prompt');
const exitCountdownText=document.getElementById('exit-countdown');
const exitStayButton=document.getElementById('exit-stay');
const gateDialogueText=gateDialogue.textContent;
const gateNotesStorageKey='monster-gate-conversations-v1';
const gateSessionStorageKey='monster-gate-current-v1';
const gateNotesResetKey='monster-gate-notes-reset-v1';
const prescriptionChoice=document.getElementById('prescription-choice');
const prescriptionMedicine=document.getElementById('prescription-medicine');
const medicineHandoff=document.getElementById('medicine-handoff');
function getOllamaBaseUrl(){
  let host='';
  try{host=localStorage.getItem('monster-ollama-host-v1')||'';}catch(error){console.warn('Ollama 연결 주소를 불러오지 못했습니다:',error);}
  if(!host){
    const currentHost=window.location.hostname;
    host=(currentHost==='localhost'||currentHost==='127.0.0.1')?'127.0.0.1':currentHost;
  }
  host=host.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
  return host?`http://${host}:11434`:'http://127.0.0.1:11434';
}
let renderer,world,camera,ready=false,yaw=0,pitch=0,fov=70;
let pointer=null,startX=0,startY=0,lastX=0,lastY=0,lastPointerTime=0,moved=0;
let edgeX=0,edgeY=0,velocityX=0,velocityY=0,dragVX=0,dragVY=0;
let frameId=0,lastFrame=0,dirty=true,transition=false,hovered=null;
let tvFocused=false,focusBlend=0,returnView=null;
let focused=null,focusKind="tv",queuedFocus=null;
let tvOffTimer=null,tvOffPending=false,effectStarted=false;
let exitCountdownTimer=null,exitCountdown=10;
let gateDialoguePending=false;
let gateDialogueEraseTimer=null;
let gateDialogueTypeTimer=null,gateDialogueRequest=null,gateDialogueMode='intro';
let gateDialogueStartedAt=null,gateDialogueCreatureIndex=0;
let gateDialogueConversation=[],gateSession=null,selectedMedicine=null,pendingMedicine=null;
const creatureProfiles=[
  {id:'ache',opening:'네가 먼저 말을 걸었으니 들어보지. 용건부터 말해.',persona:'말수가 적고 날카로운 성격이다. 아픈 곳에 관한 질문에는 짧고 예민하게 반응한다.',clue:'머리와 관절, 몸 곳곳에 통증이 이어진다는 단서를 대화 중 자연스럽게 조금씩 흘린다.',deflection:'그런 답을 듣자고 물었어? 머리가 계속 아파.',positive:'통증이 조금 가라앉는다. 괴물은 경계하던 눈빛을 거두고 숨을 고른다.',negative:'괴물이 약을 밀쳐낸다. “아니야… 통증이 더 심해졌어.” 목소리에 날이 선다.'},
  {id:'fever',opening:'여기까지 온 이유를 말해 봐. 네 이야기를 듣고 있어.',persona:'불안하고 횡설수설하며 체온이 오르는 듯한 감각과 오한을 걱정한다. 문장 사이에 침묵이 있다.',clue:'이마가 뜨겁고 몸이 떨리며 갈증이 난다는 단서를 질문에 따라 조금씩 흘린다.',deflection:'모르겠어… 이마가 너무 뜨거워. 손 좀 치워.',positive:'몸의 떨림이 줄고 체온이 안정되는 듯하다. “이제 조금 나아진 것 같아.”',negative:'괴물이 몸을 움츠린다. “열이 더 오른 것 같아.” 창백한 얼굴이 굳는다.'},
  {id:'sleep',opening:'무엇을 묻고 싶은 거야? 천천히 말해.',persona:'몹시 지쳐 있고 몽롱하다. 말이 느리고 생각을 자주 놓친다.',clue:'며칠째 잠들지 못하고 주변의 작은 소리에도 긴장하며 밤이 길게 느껴진다는 단서를 흘린다.',deflection:'그 얘긴 그만… 며칠째 잠들지 못했어.',positive:'괴물의 굳은 어깨가 풀리고 눈꺼풀이 천천히 내려온다. “잠깐만… 눈을 감아도 될까.”',negative:'괴물은 고개를 젓는다. “정신이 더 흐려졌어… 이건 싫어.”'},
  {id:'mood',opening:'무슨 말을 하려는지 듣고 싶어. 숨기지 말고 말해.',persona:'감정을 드러내지 않으려 하지만 깊은 무기력과 자기비난이 배어 있다. 가끔 쓸쓸한 농담을 한다.',clue:'오래 이어진 가라앉은 기분과 흥미 상실, 스스로를 탓하는 마음을 단편적으로 드러낸다.',deflection:'그 답을 알아도 달라질까. 아무것도 손에 잡히지 않아.',positive:'괴물의 시선이 조금 누그러진다. “내가 말하는 걸… 들어준 건 처음이야.”',negative:'괴물은 시선을 떨군다. “아무것도 달라지지 않아.”'},
  {id:'allergy',opening:'궁금한 게 있으면 먼저 말해. 나도 생각해 볼게.',persona:'주변을 경계하고 말수를 아낀다. 피부 자극에 관한 이야기를 피하려 한다.',clue:'피부와 눈이 가렵고 먼지에 민감하다는 단서를 질문에 따라 조금씩 드러낸다.',deflection:'사소한 질문 말고, 내가 무엇에 예민한지 네가 먼저 알아봐.',positive:'피부와 눈의 자극이 줄어든 듯하다. 괴물은 굳은 표정을 풀고 시선을 맞춘다.',negative:'괴물이 약을 밀어낸다. “피부가 더 불편해졌어.”'},
  {id:'stomach',opening:'무슨 일로 온 거야? 네 말부터 들어볼게.',persona:'낯을 가리고 방어적이다. 자신의 상태를 쉽게 털어놓지 않는다.',clue:'식사 뒤 속이 더부룩하고 메스꺼운 상태가 이어진다는 단서를 조금씩 드러낸다.',deflection:'질문을 바꿔. 지금은 네 말투가 마음에 들지 않아.',positive:'복부의 불편감이 줄어든 듯하다. 괴물은 자세를 바로 하고 차분해진다.',negative:'괴물이 약을 밀어낸다. “속이 더 불편해졌어.”'},
  {id:'cough',opening:'네가 하고 싶은 말을 해. 지금은 듣고 있을게.',persona:'낮고 쉰 목소리로 말하며 대화를 조심스럽게 이어간다.',clue:'목이 건조하고 기침이 계속된다는 단서를 맥락에 맞춰 조금씩 흘린다.',deflection:'네가 궁금한 걸 먼저 설명해. 나는 아직 대답할 생각이 없어.',positive:'목의 자극이 줄고 기침이 잦아든다. 괴물은 한결 편안한 표정을 짓는다.',negative:'괴물이 약을 밀어낸다. “목이 더 불편해졌어.”'}
];
const gateDialogueSystemPrompt='너는 폐병원 철창 안쪽에 갇힌 고유한 인격의 괴물이다. 한국어로 짧게 말하고, 지정된 성격과 기억을 대화 내내 유지한다. 첫 답변에서는 증상이나 단서를 언급하지 않는다. 이후에도 증상 단서를 한꺼번에 설명하지 말고 질문과 맥락에 맞춰 자연스럽게 나눠 말한다. 의성어·의태어, 소리를 흉내 내는 말, 반복 효과음은 쓰지 않는다. 약 이름이나 종류, 진단명, 정답을 말하거나 처방을 권하지 않는다. 자신이 AI나 모델이라고 말하지 않는다. 현실의 의료 조언 대신 이 게임의 허구적인 괴물 역할을 유지한다.';
const credits=createCredits(()=>leaveTV());
const music=createMusicPlayer();
const title=createTitle(()=>{music.start();resetInput();dirty=true;schedule();});
const tvAim=new THREE.Vector3(),tvEye=new THREE.Vector3(),roomLook=new THREE.Vector3();
const names=['철창','창문','뒤쪽 방과 출구','책상','TV','의료 트롤리'];

function schedule(){if(ready&&!document.hidden&&!frameId)frameId=requestAnimationFrame(frame);}
function focusLens(){return focusKind==='note'?Math.max(48,2*Math.atan(Math.max(.47,.60/camera.aspect)/1.5)*180/Math.PI):48;}
function updateProjection(){
  const lens=THREE.MathUtils.lerp(fov,focusLens(),focusBlend);
  camera.fov=Math.min(lens,2*Math.atan(Math.tan(55*Math.PI/180)/camera.aspect)*180/Math.PI);
  camera.updateProjectionMatrix();
}
function orient(){
  const cp=Math.cos(pitch);roomLook.set(-Math.sin(yaw)*cp,Math.sin(pitch),Math.cos(yaw)*cp);
  if(focusBlend>0){
    const config={tv:['television',[-.05,-.32,.62],.72,.94],trolley:['trolley',[0,.92,0],1.15,.95],note:['desk',[-.18,-.29,.22],.47,.60],gate:['gate',[0,.15,3.5],1.1,1.6],window:['window',[0,.1,0],1.2,1.4],exit:['exit door',[0,.35,.12],1.6,2.1]}[focusKind];
    const object=world.objects[config[0]];object.updateWorldMatrix(true,false);
    tvAim.copy(new THREE.Vector3(...config[1]).applyMatrix4(object.matrixWorld));
    const normal=new THREE.Vector3(...(focusKind==='note'?[0,1,.12]:focusKind==='gate'?[0,0,-1]:focusKind==='trolley'?[0,.28,1]:[0,0,1])).transformDirection(object.matrixWorld);
    const distance=Math.max(config[2],config[3]/camera.aspect)/Math.tan(focusLens()*Math.PI/360);
    tvEye.copy(tvAim).addScaledVector(normal,distance);
    camera.position.copy(tvEye).multiplyScalar(focusBlend);
    camera.lookAt(roomLook.multiplyScalar(tvAim.length()).lerp(tvAim,focusBlend));
  }else {camera.position.set(0,0,0);camera.lookAt(roomLook);}
  updateProjection();camera.updateMatrixWorld();
}
function resetGateDataForPageLoad(){
  try{
    if(localStorage.getItem(gateNotesResetKey)!=='done'){
      localStorage.removeItem(gateNotesStorageKey);
      localStorage.setItem(gateNotesResetKey,'done');
    }
    localStorage.removeItem(gateSessionStorageKey);
    return true;
  }catch(error){
    console.error('페이지를 불러올 때 괴물 대화를 초기화하지 못했습니다:',error);
    const message='괴물 대화를 초기화하지 못했습니다. 브라우저 저장공간을 확인해 주세요.';
    document.getElementById('error').textContent=message;
    document.getElementById('lighting-status').textContent=message;
    return false;
  }
}
function storeGateSession(){
  if(!gateSession)return;
  gateSession.messages=gateDialogueConversation;
  gateSession.startedAt=gateDialogueStartedAt;
  gateSession.draft=gateDialogueInput.value;
  try{localStorage.setItem(gateSessionStorageKey,JSON.stringify(gateSession));}
  catch(error){
    console.error('괴물 대화 진행 상태를 저장하지 못했습니다:',error);
    document.getElementById('lighting-status').textContent='현재 대화 진행 상태를 브라우저에 저장하지 못했습니다.';
  }
}
function beginGateSession(){
  if(gateSession)return;
  try{
    const stored=localStorage.getItem(gateSessionStorageKey);
    if(stored!==null){
      const session=JSON.parse(stored);
      const profile=session&&creatureProfiles.find(item=>item.id===session.profileId);
      if(!session||!profile||!Number.isInteger(session.creatureIndex)||!Array.isArray(session.messages)||
        session.messages.some(message=>!message||!['user','assistant'].includes(message.role)||typeof message.content!=='string')||
        !Array.isArray(session.extraTurns)||session.extraTurns.some(turn=>!turn||typeof turn.user!=='string'||typeof turn.monster!=='string')
      )throw new Error('Stored active monster conversation has an invalid format');
      gateSession=session;gateDialogueConversation=session.messages;
      gateDialogueStartedAt=session.startedAt;gateDialogueCreatureIndex=session.creatureIndex;
      gateDialogueMode=session.treated?'response':session.messages.at(-1)?.role==='assistant'?'response':session.messages.length?'input':'intro';
      gateDialogueInput.value=session.draft??'';
      gateDialogueInput.disabled=gateDialogueMode!=='input';
      gateDialogue.textContent=session.treated?session.extraTurns.at(-1)?.monster??gateDialogueText:session.messages.at(-1)?.content??gateDialogueText;
      gateDialogueForm.hidden=gateDialogueMode!=='input';
      return;
    }
  }catch(error){
    console.error('이어지는 괴물 대화를 불러오지 못했습니다:',error);
    document.getElementById('lighting-status').textContent='저장된 현재 대화를 불러오지 못했습니다. 새 괴물과 대화를 시작합니다.';
  }
  const profile=creatureProfiles[Math.floor(Math.random()*creatureProfiles.length)];
  gateDialogueConversation=[];
  gateDialogueStartedAt=null;
  gateDialogueCreatureIndex=world.objects.notePages.total+1;
  gateSession={creatureIndex:gateDialogueCreatureIndex,profileId:profile.id,messages:[],extraTurns:[],treated:false,startedAt:null};
  gateDialogueMode='intro';gateDialogueInput.value='';gateDialogueInput.disabled=false;
  gateDialogue.textContent=gateDialogueText;
  gateDialogueForm.hidden=false;
  storeGateSession();
}
function resetGateDialogue(){
  clearInterval(gateDialogueEraseTimer);gateDialogueEraseTimer=null;
  clearTimeout(gateDialogueTypeTimer);gateDialogueTypeTimer=null;
  medicineHandoff.hidden=true;medicineHandoff.classList.remove('is-wrong');
  prescriptionChoice.hidden=true;selectedMedicine=null;
  gateDialogueRequest?.abort();gateDialogueRequest=null;
  gateDialogueConversation.length=0;gateDialogueMode='intro';gateDialogueStartedAt=null;
  gateDialogueCreatureIndex=0;gateSession=null;pendingMedicine=null;
  try{localStorage.removeItem(gateSessionStorageKey);}
  catch(error){
    console.error('완료한 괴물 대화 상태를 초기화하지 못했습니다:',error);
    document.getElementById('lighting-status').textContent='괴물 대화 상태를 브라우저에서 초기화하지 못했습니다.';
  }
  gateDialogueInput.value='';
  gateDialogueInput.disabled=false;
  gateDialogueForm.hidden=true;
  if(document.activeElement===gateDialogueInput)gateDialogueInput.blur();
  gateDialogue.classList.remove('has-caret','is-thinking');
  gateDialogue.textContent=gateDialogueText;gateDialogue.hidden=true;
}
function eraseGateDialogue(){
  if(!['intro','response'].includes(gateDialogueMode)||gateDialogue.hidden||!gateDialogue.textContent||gateDialogueEraseTimer!==null)return;
  gateDialogueMode='erasing';
  gateDialogue.classList.add('has-caret');
  if(reduce.matches){
    finishGateDialogueErase();return;
  }
  const characters=Array.from(gateDialogue.textContent);
  gateDialogueEraseTimer=setInterval(()=>{
    characters.pop();gateDialogue.textContent=characters.join('');
    if(!characters.length)finishGateDialogueErase();
  },45);
}
function finishGateDialogueErase(){
  clearInterval(gateDialogueEraseTimer);gateDialogueEraseTimer=null;
  gateDialogue.textContent='';
  gateDialogueMode='input';gateDialogueInput.disabled=false;
  gateDialogueForm.hidden=false;
  gateDialogueInput.focus({preventScroll:true});
}
function typeGateDialogue(text){
  gateDialogueMode='speaking';gateDialogue.classList.add('has-caret');
  const characters=Array.from(text);let index=0;
  const step=()=>{
    if(gateDialogueMode!=='speaking')return;
    if(index>=characters.length){
      gateDialogueMode='response';gateDialogueInput.disabled=true;
      gateDialogue.classList.remove('is-thinking');
      if(gateSession?.treated&&queuedFocus)leaveTV(true);
      return;
    }
    gateDialogue.textContent+=characters[index++];
    gateDialogueTypeTimer=setTimeout(step,reduce.matches?0:42);
  };
  step();
}
async function submitGateDialogue(){
  if(gateDialogueMode!=='input'||gateDialogueInput.disabled)return;
  const prompt=gateDialogueInput.value.trim();
  if(!prompt)return;
  const profile=creatureProfiles.find(item=>item.id===gateSession?.profileId);
  if(!gateSession||!profile){
    console.error('Monster conversation profile is unavailable');
    document.getElementById('lighting-status').textContent='괴물의 대화 정보를 불러오지 못했습니다. 철창을 나갔다가 다시 들어와 주세요.';
    return;
  }
  gateDialogueStartedAt??=new Date().toISOString();
  gateDialogueConversation.push({role:'user',content:prompt});
  gateDialogueInput.value='';gateDialogueInput.disabled=true;
  gateDialogueForm.hidden=true;
  storeGateSession();
  if(!gateDialogueConversation.some(message=>message.role==='assistant')){
    const answer=profile.opening;
    gateDialogueConversation.push({role:'assistant',content:answer});
    storeGateSession();saveGateConversation();
    gateDialogue.textContent='';
    document.getElementById('lighting-status').textContent='괴물이 답했습니다. 말풍선을 클릭하면 다음 말을 입력할 수 있습니다.';
    typeGateDialogue(answer);
    return;
  }
  gateDialogueMode='thinking';gateDialogue.textContent='…';
  gateDialogue.classList.add('has-caret','is-thinking');
  document.getElementById('lighting-status').textContent='로컬 AI가 답변을 생각하고 있습니다.';
  const controller=new AbortController();
  gateDialogueRequest=controller;
  let timedOut=false;
  const timeout=setTimeout(()=>{timedOut=true;controller.abort();},20000);
  try{
    const ollamaBaseUrl=getOllamaBaseUrl();
    const response=await fetch(`${ollamaBaseUrl}/api/chat`,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      signal:controller.signal,
      body:JSON.stringify({
        model:'qwen3:14b',
        messages:[{role:'system',content:`${gateDialogueSystemPrompt}\n이번 상대는 ${gateDialogueCreatureIndex}번째 괴물이다. 다른 회차와 기억이나 상태를 공유하지 않는다.\n이 괴물의 인격: ${profile.persona}\n이 괴물이 가진 증상 단서: ${profile.clue}\n현재까지의 내용을 기억하고, 같은 인물의 말투와 증상을 이어간다.`},...gateDialogueConversation.slice(-12)],
        stream:false,
        think:false,
        options:{temperature:.8,num_predict:96}
      })
    });
    if(controller.signal.aborted)return;
    if(!response.ok)throw new Error(`Ollama returned HTTP ${response.status}`);
    const result=await response.json(),generated=result.message?.content?.trim();
    if(controller.signal.aborted)return;
    if(!generated)throw new Error('Ollama returned an empty reply');
    const protectedReply=/(진통제|해열제|수면제|항우울제|항히스타민제|소화제|기침약|불면증|우울증|편두통|정답|진단|처방|복용|먹어야|필요한 약|추천)/;
    const soundEffect=/(쿵|두근(?:두근)?|욱신(?:욱신)?|덜컥|철컥|훌쩍|킥킥|하하|흐흐|히히|쿨쿨|똑똑|꿀꺽|흠칫|움찔|깜짝|와르르|주르륵)/;
    const answer=protectedReply.test(generated)||soundEffect.test(generated)?profile.deflection:generated;
    gateDialogueConversation.push({role:'assistant',content:answer});
    storeGateSession();saveGateConversation();
    if(gateDialogueRequest===controller)gateDialogueRequest=null;
    clearTimeout(timeout);
    gateDialogue.textContent='';
    document.getElementById('lighting-status').textContent='답변이 도착했습니다. 말풍선을 클릭하면 다음 말을 입력할 수 있습니다.';
    typeGateDialogue(answer);
  }catch(error){
    clearTimeout(timeout);
    if(controller.signal.aborted&&!timedOut)return;
    console.error('로컬 AI 대화 요청 실패:',error);
    if(gateDialogueRequest===controller)gateDialogueRequest=null;
    const answer=profile.deflection;
    gateDialogueConversation.push({role:'assistant',content:answer});
    storeGateSession();saveGateConversation();
    gateDialogue.textContent='';
    gateDialogue.classList.remove('is-thinking');
    document.getElementById('lighting-status').textContent='로컬 AI 연결에 실패했습니다. 기본 대화로 진행합니다.';
    typeGateDialogue(answer);
  }
}
function placeGateDialogue(){
  const rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
  const margin=Math.max(width*.20,Math.min(420,width*.74)/2+12);
  let visiblePoint=false;
  for(let attempt=0;attempt<80;attempt++){
    gateDialoguePoint.set((Math.random()-.5)*4.4,-1.62,7.5+Math.random()*7);
    const projected=gateDialoguePoint.clone().project(camera);
    const x=(projected.x*.5+.5)*width,y=(-projected.y*.5+.5)*height;
    if(projected.z>-1&&projected.z<1&&x>margin&&x<width-margin&&y>height*.58&&y<height*.93){visiblePoint=true;break;}
  }
  if(!visiblePoint)gateDialoguePoint.set(0,-1.62,10);
  const projected=gateDialoguePoint.clone().project(camera);
  gateDialogue.style.left=`${rect.left+(projected.x*.5+.5)*width}px`;
  gateDialogue.style.top=`${rect.top+(-projected.y*.5+.5)*height}px`;
  if(gateDialogueMode==='intro')gateDialogue.textContent=gateDialogueText;
  else if(gateDialogueMode==='input')gateDialogue.textContent=gateDialogueInput.value;
  gateDialogue.hidden=false;
  gateDialoguePending=false;
}
function updateGateDialoguePosition(){
  const rect=canvas.getBoundingClientRect(),projected=gateDialoguePoint.clone().project(camera);
  gateDialogue.style.left=`${rect.left+(projected.x*.5+.5)*rect.width}px`;
  gateDialogue.style.top=`${rect.top+(-projected.y*.5+.5)*rect.height}px`;
}
function loadGateConversations(){
  try{
    const stored=localStorage.getItem(gateNotesStorageKey);
    if(stored===null)return [];
    const records=JSON.parse(stored);
    if(!Array.isArray(records)||records.some(record=>
      !record||typeof record.startedAt!=='string'||!Array.isArray(record.turns)||
      record.turns.some(turn=>!turn||typeof turn.user!=='string'||typeof turn.monster!=='string')
    ))throw new Error('Stored monster conversation records have an invalid format');
    return records;
  }catch(error){
    console.error('괴물 대화 기록을 불러오지 못했습니다:',error);
    document.getElementById('lighting-status').textContent='저장된 괴물 대화 기록을 불러오지 못했습니다.';
    return [];
  }
}
function saveGateConversation(){
  if(!gateSession)return;
  const turns=[];
  for(let index=0;index+1<gateDialogueConversation.length;index+=2){
    const user=gateDialogueConversation[index],monster=gateDialogueConversation[index+1];
    if(user.role==='user'&&monster.role==='assistant')turns.push({user:user.content,monster:monster.content});
  }
  turns.push(...gateSession.extraTurns);
  if(!turns.length)return;
  const record={creatureIndex:gateSession.creatureIndex,startedAt:gateDialogueStartedAt??new Date().toISOString(),turns};
  world.objects.notePages.upsertConversation(record);
  try{
    localStorage.setItem(gateNotesStorageKey,JSON.stringify(world.objects.notePages.records));
  }catch(error){
    console.error('괴물 대화 기록을 저장하지 못했습니다:',error);
    document.getElementById('lighting-status').textContent='대화는 노트에 표시했지만 브라우저에 저장하지 못했습니다.';
  }
}
function chooseMedicine(name){
  if(!gateSession||gateSession.treated)return;
  selectedMedicine=name;
  prescriptionMedicine.textContent=name;
  prescriptionChoice.hidden=false;
  prescriptionChoice.querySelector('[data-prescription="give"]').focus({preventScroll:true});
}
function beginMedicineHandoff(){
  const medicine=selectedMedicine;
  if(!medicine||!gateSession||gateSession.treated)return;
  if(gateDialogueRequest||['thinking','speaking','erasing'].includes(gateDialogueMode)){
    document.getElementById('lighting-status').textContent='괴물의 말을 끝까지 듣고 난 뒤 약을 건넬 수 있습니다.';
    return;
  }
  selectedMedicine=null;
  prescriptionChoice.hidden=true;
  pendingMedicine=medicine;
  if(focused!=='gate')focusObject('gate');
  else startMedicineHandoff();
}
function startMedicineHandoff(){
  if(!pendingMedicine||!gateSession||focused!=='gate')return;
  const name=pendingMedicine;
  const profile=creatureProfiles.find(item=>item.id===gateSession.profileId);
  if(!profile){
    pendingMedicine=null;
    console.error('Monster treatment profile is unavailable');
    document.getElementById('lighting-status').textContent='괴물의 처방 정보를 불러오지 못했습니다.';
    return;
  }
  pendingMedicine=null;
  const target={진통제:'ache',해열제:'fever',수면제:'sleep',항우울제:'mood',항히스타민제:'allergy',소화제:'stomach',기침약:'cough'}[name];
  const correct=profile.id===target;
  medicineHandoff.classList.remove('is-wrong');
  if(!correct){
    void medicineHandoff.offsetWidth;
    medicineHandoff.hidden=false;
    medicineHandoff.classList.add('is-wrong');
  }else{
    medicineHandoff.hidden=true;
  }
  const reaction=correct?profile.positive:profile.negative;
  gateSession.extraTurns.push({user:`약을 처방했다: ${name}.`,monster:reaction});
  gateSession.treated=true;
  gateDialogueInput.disabled=true;
  gateDialogue.textContent='';
  gateDialogue.hidden=false;
  storeGateSession();saveGateConversation();
  document.getElementById('lighting-status').textContent=correct?'괴물이 약에 긍정적으로 반응합니다.':'괴물이 약을 거부하며 화면에 금이 갑니다.';
  typeGateDialogue(reaction);
  dirty=true;schedule();
}
function startExitSequence(){
  if(exitCountdownTimer!==null)return;
  exitCountdown=10;
  exitCountdownText.textContent='10초 뒤 이동합니다.';
  exitPrompt.hidden=false;
  exitStayButton.focus({preventScroll:true});
  exitCountdownTimer=setInterval(()=>{
    exitCountdown-=1;
    if(exitCountdown===0){
      clearInterval(exitCountdownTimer);exitCountdownTimer=null;
      window.location.assign('https://store.steampowered.com');
      return;
    }
    exitCountdownText.textContent=`${exitCountdown}초 뒤 이동합니다.`;
  },1000);
}
function focusObject(kind){
  if(!ready||!title.entered)return;
  if(focused===kind){leaveTV();return;}
  if(focusBlend>0){queuedFocus=kind;leaveTV(true);return;}
  effectStarted=false;credits.stop();world.patientShadow.hide();
  queuedFocus=null;focusKind=focused=kind;tvFocused=kind==='tv';
  if(kind==='gate'){beginGateSession();gateDialoguePending=true;}
  else {gateDialogue.hidden=true;gateDialoguePending=false;}
  returnView??={yaw,pitch,fov};resetInput();
  if(tvFocused){clearTimeout(tvOffTimer);tvOffTimer=null;tvOffPending=false;world.television.setImage(0);world.television.setPower(true);}
  world.setWindowOpen(kind==='window');
  document.getElementById('lighting-status').textContent=tvFocused?'TV 장면 1 / 4. 화면을 클릭하면 다음 장면으로 넘어갑니다. 화면 밖을 클릭하거나 Escape로 병원으로 돌아갑니다.':({tv:'TV',trolley:'의료 트롤리',note:'노트',gate:'철창 안쪽',window:'창문',exit:'출구'})[kind]+(kind==='window'?' 소개. 직접 스크롤하거나 길게 눌러 읽습니다. 짧게 클릭하거나 Escape로 돌아갑니다.':kind==='exit'?' 클로즈업. 10초 뒤 Steam 상점으로 이동합니다.':' 클로즈업. 화면을 누르거나 Escape 키로 돌아갑니다.');
  dirty=true;schedule();
}
function focusTV(){focusObject('tv');}
function leaveTV(keepQueue=false){
  if(!keepQueue)queuedFocus=null;
  if(gateSession?.treated&&gateDialogueMode==='speaking')return;
  if(!focused)return;
  if(focused==='exit'){
    clearInterval(exitCountdownTimer);exitCountdownTimer=null;exitPrompt.hidden=true;
  }
  if(focused==='gate'){
    saveGateConversation();storeGateSession();gateDialogue.hidden=true;
    if(document.activeElement===gateDialogueInput)gateDialogueInput.blur();
    if(gateSession?.treated)resetGateDialogue();
  }
  gateDialoguePending=false;prescriptionChoice.hidden=true;selectedMedicine=null;medicineTooltip.hidden=true;
  credits.stop();world.patientShadow.hide();effectStarted=false;
  if(tvFocused)tvOffPending=true;
  focused=null;tvFocused=false;world.setWindowOpen(false);resetInput();
  if(returnView){({yaw,pitch,fov}=returnView);if(!keepQueue)returnView=null;}
  document.getElementById('lighting-status').textContent='방 시점으로 돌아갑니다.';dirty=true;schedule();
}
medicineHandoff.addEventListener('animationend',event=>{
  if(event.target.matches('.screen-cracks')){
    medicineHandoff.hidden=true;
    medicineHandoff.classList.remove('is-wrong');
  }
});
gateDialogue.addEventListener('click',()=>{
  if(gateSession?.treated)return;
  if(gateDialogueMode==='intro'||gateDialogueMode==='response')eraseGateDialogue();
  else if(gateDialogueMode==='input')gateDialogueInput.focus({preventScroll:true});
});
gateDialogueForm.addEventListener('submit',event=>{
  event.preventDefault();
  void submitGateDialogue();
});
gateDialogueInput.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing){
    event.preventDefault();
    event.stopPropagation();
    void submitGateDialogue();
  }
});
gateDialogueInput.addEventListener('input',()=>{
  if(gateDialogueMode==='input'){gateDialogue.textContent=gateDialogueInput.value;storeGateSession();}
});
prescriptionChoice.addEventListener('click',event=>{
  const action=event.target.closest('[data-prescription]')?.dataset.prescription;
  if(action==='give')beginMedicineHandoff();
  else if(action==='cancel'){prescriptionChoice.hidden=true;selectedMedicine=null;}
});
exitStayButton.addEventListener('click',()=>{
  leaveTV();
  canvas.focus({preventScroll:true});
});
function resize(){
  if(!renderer)return;
  const rect=canvas.getBoundingClientRect(),scale=Math.min(1,1280/rect.width,850/rect.height);
  renderer.setSize(Math.round(rect.width*scale),Math.round(rect.height*scale),false);
  camera.aspect=rect.width/rect.height;updateProjection();
  camera.updateProjectionMatrix();
  if(focused==='gate'&&!gateDialogue.hidden){
    gateDialoguePending=true;gateDialogue.hidden=true;
  }
  dirty=true;schedule();
}
function updateDiagnostics(){
  canvas.dataset.renderer='three-webgl';canvas.dataset.yaw=(wrap(yaw)*180/Math.PI).toFixed(2);canvas.dataset.pitch=(pitch*180/Math.PI).toFixed(2);
  canvas.dataset.face=names[Math.floor((wrap(yaw)+Math.PI/6)/(Math.PI/3))%6];
  canvas.dataset.litCandles=String(world.candles.filter(c=>c.on).length);
  canvas.dataset.candles=JSON.stringify(world.candles.map(c=>{
    const p=c.body.getWorldPosition(new THREE.Vector3()).project(camera);
    return {index:c.index,on:c.on,power:Number(c.power.toFixed(3)),x:Math.round((p.x*.5+.5)*canvas.clientWidth),y:Math.round((-.5*p.y+.5)*canvas.clientHeight),inView:p.z>-1&&p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1};
  }));
  canvas.dataset.meshes=String(renderer.info.render.calls);canvas.dataset.view=focused||'room';canvas.dataset.tvPower=String(world.television.state.on);canvas.dataset.focus=focusBlend.toFixed(3);canvas.dataset.patientVisible=String(world.patientShadow.state.visible);canvas.dataset.patientPhase=world.patientShadow.state.phase;canvas.dataset.notePage=String(world.objects.notePages.page);
}
function frame(time){
  frameId=0;const dt=Math.min(.04,(time-(lastFrame||time-16))/1000);lastFrame=time;
  if(!title.entered&&!reduce.matches){yaw=wrap(yaw+dt*.07);dirty=true;}
  const focusTarget=focused?1:0;
  const focusMoving=focusBlend!==focusTarget;
  if(focusMoving){focusBlend=reduce.matches?focusTarget:THREE.MathUtils.damp(focusBlend,focusTarget,5,dt);if(Math.abs(focusBlend-focusTarget)<.001)focusBlend=focusTarget;dirty=true;}
  if(focused&&focusBlend===1&&!effectStarted){
    effectStarted=true;
    if(focused==='window')credits.start(focused);
    if(focused==='gate')world.patientShadow.show();
    if(focused==='exit')startExitSequence();
  }
  if(focused==='gate'&&focusBlend===1&&pendingMedicine)startMedicineHandoff();
  if(!focused&&focusBlend===0&&queuedFocus){const next=queuedFocus;queuedFocus=null;focusObject(next);}
  if(tvOffPending&&!tvFocused&&focusBlend===0){
    tvOffPending=false;
    tvOffTimer=setTimeout(()=>{
      tvOffTimer=null;if(tvFocused)return;
      world.television.setPower(false);
      document.getElementById('lighting-status').textContent='TV 꺼짐';dirty=true;schedule();
    },2000);
  }
  if(title.entered&&pointer===null&&!focused&&focusBlend===0){
    const vx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
    const vy=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0);
    const dx=(vx*1.1+edgeX*.28+velocityX)*dt,dy=(vy*.85+edgeY*.20+velocityY)*dt;
    if(Math.abs(dx)+Math.abs(dy)>.000001){yaw=wrap(yaw+dx);pitch=clamp(pitch+dy,-Math.PI/2+.001,Math.PI/2-.001);dirty=true;}
    velocityX*=Math.exp(-dt*8);velocityY*=Math.exp(-dt*8);
    if(Math.abs(velocityX)<.001)velocityX=0;if(Math.abs(velocityY)<.001)velocityY=0;
  }
  const wasTransition=transition;transition=world.update(dt,reduce.matches);
  if(dirty||transition||wasTransition){
    orient();
    if(gateDialoguePending&&focused==='gate'&&focusBlend===1)placeGateDialogue();
    else if(!gateDialogue.hidden&&focused==='gate')updateGateDialoguePosition();
    renderer.render(world.scene,camera);updateDiagnostics();dirty=false;
  }
  if((!title.entered&&!reduce.matches)||focusBlend!==(focused?1:0)||transition||keys.size||edgeX||edgeY||velocityX||velocityY)schedule();else lastFrame=0;
}
function resetInput(){keys.clear();edgeX=edgeY=velocityX=velocityY=0;pointer=null;canvas.classList.remove('dragging');}
function visible(object){while(object){if(!object.visible)return false;object=object.parent;}return true;}
function showMedicineTooltip(name,x,y){
  if(!name){medicineTooltip.hidden=true;return;}
  const bounds=document.getElementById('room').getBoundingClientRect();
  medicineTooltip.textContent=name;
  medicineTooltip.style.left=`${x-bounds.left}px`;
  medicineTooltip.style.top=`${y-bounds.top-8}px`;
  medicineTooltip.hidden=false;
}
function actionAt(x,y){
  const rect=canvas.getBoundingClientRect();ndc.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
  raycaster.setFromCamera(ndc,camera);
  const hits=raycaster.intersectObjects(world.scene.children,true).filter(hit=>hit.object.isMesh&&visible(hit.object));
  if(!hits.length)return null;
  let obj=hits[0].object;
  while(obj){if(obj.userData.medicineName)return {kind:'medicine',name:obj.userData.medicineName};if(Number.isInteger(obj.userData.candleIndex))return {kind:'candle',index:obj.userData.candleIndex};if(obj.userData.tvPower)return {kind:'power'};if(Number.isInteger(obj.userData.tvDial))return {kind:'dial',index:obj.userData.tvDial};if(obj.userData.tvScreen)return {kind:'tv-screen'};if(obj.userData.tv)return {kind:'tv'};if(obj.userData.focusTarget)return {kind:'focus',target:obj.userData.focusTarget};obj=obj.parent;}
  return null;
}
function toggle(index){
  const on=world.toggleCandle(index);if(on===undefined)return;
  document.getElementById('lighting-status').textContent=`촛불 ${index+1} ${on?'켜짐':'꺼짐'}`;
  transition=true;dirty=true;schedule();
}
canvas.addEventListener('pointerdown',e=>{
  if(!ready||!title.entered||pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
  medicineTooltip.hidden=true;
  pointer=e.pointerId;startX=lastX=e.clientX;startY=lastY=e.clientY;moved=0;
  edgeX=edgeY=velocityX=velocityY=dragVX=dragVY=0;lastPointerTime=performance.now();
  document.body.classList.remove('keyboard');canvas.setPointerCapture(pointer);
});
canvas.addEventListener('pointermove',e=>{
  if(!ready||!title.entered)return;
  if(pointer!==null){
    if(pointer!==e.pointerId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    moved=Math.max(moved,Math.hypot(e.clientX-startX,e.clientY-startY));
    if(moved>5&&!focused&&focusBlend===0){
      canvas.classList.add('dragging');canvas.style.cursor='grabbing';
      const sx=Math.PI/canvas.clientWidth,sy=Math.PI*.7/canvas.clientHeight;
      const now=performance.now(),dt=Math.max(.008,(now-lastPointerTime)/1000);
      dragVX=clamp(-dx*sx/dt,-3,3);dragVY=clamp(dy*sy/dt,-2,2);lastPointerTime=now;
      yaw=wrap(yaw-dx*sx);pitch=clamp(pitch+dy*sy,-Math.PI/2+.001,Math.PI/2-.001);dirty=true;schedule();
    }
  }else if(e.pointerType==='mouse'){
    hovered=actionAt(e.clientX,e.clientY);canvas.style.cursor=focused||hovered!==null?'pointer':'grab';
    showMedicineTooltip(focused==='trolley'&&hovered?.kind==='medicine'?hovered.name:null,e.clientX,e.clientY);
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,zx=Math.min(80,r.width*.08),zy=Math.min(60,r.height*.07);
    edgeX=x<zx?-(1-x/zx):x>r.width-zx?(x-r.width+zx)/zx:0;
    edgeY=y<zy?1-y/zy:y>r.height-zy?-(y-r.height+zy)/zy:0;
    if(hovered!==null||focused||focusBlend>0)edgeX=edgeY=0;schedule();
  }
});
function release(e){
  if(pointer!==e.pointerId)return;
  const click=e.type==='pointerup'&&moved<=5;
  pointer=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  canvas.classList.remove('dragging');canvas.style.cursor='grab';edgeX=edgeY=0;
  if(click){
    const action=actionAt(e.clientX,e.clientY);
    if(focused){
      if(focused==='trolley'&&action?.kind==='medicine')chooseMedicine(action.name);
      else if(tvFocused&&action?.kind==='power')world.television.setPower(!world.television.state.on);
      else if(tvFocused&&action?.kind==='dial')world.television.turnDial(action.index);
      else if(tvFocused&&action?.kind==='tv-screen'){
        const next=world.television.advanceImage();
        document.getElementById('lighting-status').textContent=`TV 장면 ${next+1} / 4. 화면을 클릭하면 다음 장면으로 넘어갑니다.`;
      }
      else if(focused==='note'&&action?.kind==='focus'&&action.target==='note'){
        if(world.objects.notePages.next()){
          document.getElementById('lighting-status').textContent=`괴물 대화 기록 ${world.objects.notePages.page} / ${world.objects.notePages.total}`;
        }
      }
      else leaveTV();
      dirty=true;
    }else if(focusBlend===0){
      if(action?.kind==='candle')toggle(action.index);
      else if(action?.kind==='focus')focusObject(action.target);
      else if(action&&action.kind!=='medicine')focusTV();
    }
  }
  else if(!focused&&focusBlend===0&&e.type==='pointerup'&&!reduce.matches&&performance.now()-lastPointerTime<80){velocityX=dragVX*.25;velocityY=dragVY*.25;}
  schedule();
}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
canvas.addEventListener('lostpointercapture',()=>{pointer=null;canvas.classList.remove('dragging');});
canvas.addEventListener('pointerleave',()=>{edgeX=edgeY=0;hovered=null;medicineTooltip.hidden=true;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{
  if(!ready||!title.entered||e.ctrlKey)return;e.preventDefault();if(focused||focusBlend>0)return;const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientWidth:1;
  yaw=wrap(yaw+e.deltaX*unit*.0025);fov=clamp(fov+e.deltaY*unit*.035,42,92);velocityX=velocityY=edgeX=edgeY=0;resize();
},{passive:false});
window.addEventListener('keydown',e=>{
  if(!ready||!title.entered)return;
  document.body.classList.add('keyboard');
  if(!prescriptionChoice.hidden&&e.key==='Escape'){e.preventDefault();prescriptionChoice.hidden=true;selectedMedicine=null;return;}
  if(document.activeElement===gateDialogueInput){
    if(e.key==='Escape'){e.preventDefault();leaveTV();return;}
    if(e.key==='Enter'){e.preventDefault();void submitGateDialogue();return;}
    return;
  }
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape'){e.preventDefault();leaveTV();return;}
  if(e.key.toLowerCase()==='t'&&!e.repeat){e.preventDefault();if(focused==='tv')leaveTV();else focusTV();return;}
  if(tvFocused&&e.key==='Enter'&&!e.repeat&&!e.target.closest('button')){e.preventDefault();world.television.setPower(!world.television.state.on);dirty=true;schedule();return;}
  if(!focused&&focusBlend===0&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();keys.add(e.key);schedule();}
  if(e.key==='Home'){e.preventDefault();if(gateSession?.treated&&gateDialogueMode==='speaking')return;leaveTV();focused=null;tvFocused=false;queuedFocus=null;focusBlend=0;returnView=null;yaw=pitch=0;fov=70;resetInput();resize();}
  if(['1','2','3'].includes(e.key)&&!e.repeat){e.preventDefault();toggle(Number(e.key)-1);}
});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{resetInput();if(!document.hidden){dirty=true;schedule();}});
window.addEventListener('resize',resize);
reduce.addEventListener('change',()=>{dirty=true;schedule();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;document.getElementById('error').textContent='화면 연결 복구 중';});
canvas.addEventListener('webglcontextrestored',()=>location.reload());

async function init(){
  try{
    await document.fonts.load('16px "Hospital Pixel"');
    const loadImage=src=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error(src));image.src=src;
    });
    const [images,gameImages]=await Promise.all([
      Promise.all(['gate','window','desk','tv','mirror'].map(name=>loadImage(`assets/${name}.png`))),
      Promise.all([1,3,4,2].map(index=>loadImage(`assets/game/${index}.png`)))
    ]);
    renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});
    renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    world=buildHospital(images,gameImages);
    if(!resetGateDataForPageLoad())return;
    world.objects.notePages.setRecords(loadGateConversations());
    camera=new THREE.PerspectiveCamera(70,1,.045,35);
    camera.position.set(0,0,0);ready=true;resize();orient();renderer.render(world.scene,camera);document.body.classList.add('ready');schedule();
  }catch(error){console.error(error);document.getElementById('error').textContent='3D 화면을 불러오지 못했습니다. 페이지를 새로고침해 주세요.';}
}
init();
