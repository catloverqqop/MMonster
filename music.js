const startSeconds=18;

export function createMusicPlayer(){
  const audio=document.getElementById('background-music');
  const toggle=document.getElementById('audio-toggle');
  const status=document.getElementById('music-status');
  let soundEnabled=false,startOffsetApplied=false;

  function updateToggle(){
    toggle.setAttribute('aria-pressed',String(soundEnabled));
    toggle.setAttribute('aria-label',soundEnabled?'음악 음소거':'음악 켜기');
  }
  function applyStartOffset(){
    if(startOffsetApplied||audio.readyState<1)return;
    audio.currentTime=Math.min(startSeconds,Number.isFinite(audio.duration)?audio.duration:startSeconds);
    startOffsetApplied=true;
  }
  function handlePlaybackError(error){
    soundEnabled=false;
    audio.muted=true;
    updateToggle();
    if(error?.name==='NotAllowedError'){
      status.textContent='브라우저가 재생을 막았습니다. 오디오 버튼을 다시 눌러 주세요.';
      return;
    }
    console.error('배경 음원을 재생하지 못했습니다:',error);
    status.textContent='배경 음원을 재생하지 못했습니다. 파일을 확인해 주세요.';
  }
  function setSoundEnabled(enabled){
    soundEnabled=enabled;
    audio.muted=!soundEnabled;
    updateToggle();
    if(!soundEnabled){
      status.textContent='음악을 음소거했습니다.';
      return;
    }
    applyStartOffset();
    audio.play().then(()=>{
      status.textContent='음악을 재생합니다.';
    }).catch(handlePlaybackError);
  }

  audio.addEventListener('loadedmetadata',()=>{
    if(soundEnabled)applyStartOffset();
  });
  audio.addEventListener('error',()=>{
    toggle.disabled=true;
    status.textContent='배경 음원을 불러오지 못했습니다. 파일 경로를 확인해 주세요.';
    console.error('배경 음원 파일을 불러오지 못했습니다.');
  });
  toggle.addEventListener('click',()=>setSoundEnabled(!soundEnabled));
  updateToggle();

  return {start:()=>setSoundEnabled(true)};
}
