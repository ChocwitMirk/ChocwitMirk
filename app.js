 'use strict';
/* Chocwit Mirk Studios cartridge launcher — stable iframe across rotation. */
const catalog = Object.freeze({
  moonies:{title:"Moonie's Fun Farm",url:'games/moonies-fun-farm/index.html',art:'assets/moonies.webp'},
  fish:{title:'Fish Is Fish',url:'games/fish-is-fish/index.html',art:'assets/fish.webp'},
  color:{title:'Color It Alive',url:(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))?'games/color-it-alive/play.html':'games/color-it-alive/index.html'},
  museum:{title:'The Museum',url:'games/the-museum/index.html'}
});
const $ = id=>document.getElementById(id);
const desktop=$('desktopScreen'),mobile=$('mobileScreen'),status=$('status'),fullscreenBtn=$('fullscreenBtn'),ejectBtn=$('ejectBtn'),newTabBtn=$('newTabBtn');
// Keep the mobile TV selected across phone rotation, even when landscape width exceeds 800px.
// This matches the CSS mobile media rule and leaves desktop pointer devices untouched.
const mq=window.matchMedia('(max-width: 800px), (hover: none) and (pointer: coarse)');
const gameFrame=document.createElement('iframe');
gameFrame.id='gameFrame';gameFrame.title='Chocwit Mirk selected game';gameFrame.allow='fullscreen; autoplay; gamepad';gameFrame.setAttribute('allowfullscreen','');gameFrame.setAttribute('loading','eager');
gameFrame.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;background:#090719;display:block;';
let current=null,seq=0,bootTimeout=null,toastTimeout=null;
const activeScreen=()=>mq.matches?mobile:desktop;
const activeContent=()=>mq.matches?$('mobileContent'):$('desktopContent');
const usesDirectPlay=()=>document.documentElement.classList.contains('direct-arcade')||
  (mq.matches&&!(document.fullscreenEnabled||document.webkitFullscreenEnabled));
function setStatus(message){status.textContent=message}
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),2800)}
function setButtons(enabled){fullscreenBtn.disabled=!enabled;ejectBtn.disabled=!enabled;newTabBtn.disabled=!enabled;document.querySelectorAll('[data-game]').forEach(b=>b.classList.toggle('selected',enabled&&b.dataset.game===current));document.querySelector('.power-dot').classList.toggle('on',enabled)}
function blankFrame(){gameFrame.removeAttribute('src');gameFrame.remove();for(const id of ['desktopContent','mobileContent']){$(id).querySelector('.idle').hidden=false}}
function animateCartridge(gameId,source){if(!catalog[gameId].art||matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();const mobileMode=mq.matches;const destination=mobileMode?document.querySelector('.mobile-console'):$('consoleHit');const start=source?.getBoundingClientRect(),end=destination?.getBoundingClientRect();if(!start||!end)return Promise.resolve();const ghost=document.createElement('img');ghost.src=catalog[gameId].art;ghost.alt='';ghost.className='flying-cartridge';const w=Math.min(mobileMode?110:125,Math.max(start.width*.55,75));ghost.style.cssText=`position:fixed;z-index:100;pointer-events:none;object-fit:contain;width:${w}px;height:${w*.65}px;left:${start.left+start.width/2-w/2}px;top:${start.top+start.height/2-w*.32}px;filter:drop-shadow(0 0 12px #ffaaff);`;document.body.append(ghost);document.body.classList.add('inserting');const tx=end.left+end.width*(mobileMode?.47:.46)-(start.left+start.width/2);const ty=end.top+end.height*.2-(start.top+start.height/2);const animation=ghost.animate([{transform:'translate(0,0) scale(1) rotate(-6deg)',opacity:1},{transform:`translate(${tx}px,${ty-20}px) scale(.68) rotate(1deg)`,opacity:1,offset:.72},{transform:`translate(${tx}px,${ty}px) scale(.55)`,opacity:0}],{duration:650,easing:'ease-in-out',fill:'forwards'});return animation.finished.catch(()=>{}).then(()=>{ghost.remove();document.body.classList.remove('inserting')})}
function prepareGame(gameId){
  if(gameId!=='moonies')return;
  // Reset the retired animal-model option before the same-origin game reads it.
  try{localStorage.setItem('moonie-animals','classic')}catch{}
}
async function selectGame(gameId,source){if(!Object.hasOwn(catalog,gameId))return;if(usesDirectPlay()){openGame(gameId);return;}prepareGame(gameId);const token=++seq;clearTimeout(bootTimeout);current=gameId;const g=catalog[gameId];setButtons(true);blankFrame();setStatus('INSERTING '+g.title.toUpperCase()+'…');document.querySelectorAll('.tv-screen').forEach(s=>s.classList.remove('booting'));await animateCartridge(gameId,source);if(token!==seq)return;const screen=activeScreen();screen.classList.add('booting');setStatus('BOOTING '+g.title.toUpperCase()+'…');bootTimeout=setTimeout(()=>{if(token!==seq)return;activeContent().querySelector('.idle').hidden=true;activeContent().append(gameFrame);gameFrame.src=g.url;screen.classList.remove('booting');setStatus('NOW PLAYING · '+g.title.toUpperCase());},720)}
function eject(){seq++;clearTimeout(bootTimeout);current=null;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});blankFrame();document.querySelectorAll('.tv-screen').forEach(s=>s.classList.remove('booting'));document.body.classList.remove('inserting');setButtons(false);setStatus('CARTRIDGE EJECTED · SELECT A GAME');toast('Cartridge ejected')}
function updateFullscreenSize(){
  // Re-read the current viewport after rotation. Avoid touching the iframe node or its src.
  const h=window.visualViewport?.height||window.innerHeight;
  if(Number.isFinite(h)&&h>0)document.documentElement.style.setProperty('--arcade-fs-height',`${Math.round(h)}px`);
}
// Never reparent a live iframe. append() to a different container reloads its
// browsing context and destroys game state on many mobile browsers.
// On phones the CSS keeps the mobile scene active across orientation changes.
function syncGameLocation(){
  if(!current||!gameFrame.isConnected)return;
  // Deliberately do not move, detach, or replace gameFrame here.
  // A change in viewport size is handled by CSS and the game itself.
}
async function fullscreen(){
  if(!current)return toast('Select a game first');
  if(usesDirectPlay()){openGame();return;}
  const inFullscreen=document.fullscreenElement||document.webkitFullscreenElement;
  try{
    if(inFullscreen){if(document.exitFullscreen)await document.exitFullscreen();else if(document.webkitExitFullscreen)document.webkitExitFullscreen();return}
    // The iframe must already be attached; allow game boot to finish if clicked immediately after inserting.
    if(!gameFrame.isConnected)return toast('Game is still loading — try fullscreen again');
    const screen=gameFrame.closest('.tv-screen')||activeScreen();
    updateFullscreenSize();
    if(typeof screen.requestFullscreen==='function'){
      await screen.requestFullscreen({navigationUI:'hide'});
    }else if(typeof screen.webkitRequestFullscreen==='function'){
      screen.webkitRequestFullscreen();
    }else throw new Error('Fullscreen unsupported');
    updateFullscreenSize();
  }catch(err){
    if(mq.matches){openGame();return;}
    toast('Fullscreen unavailable — use Open Game');
  }
}
function openGame(gameId=current){
  if(!gameId||!Object.hasOwn(catalog,gameId))return;
  prepareGame(gameId);
  window.location.assign(catalog[gameId].url);
}
const bookPlayer = $('bookPlayer');
const bookPlayerScreen = $('bookPlayerScreen');
const bookGameFrame = $('bookGameFrame');

function launchBook(gameId, requestFullscreen) {
  if (!Object.hasOwn(catalog, gameId) || bookPlayer.open) return;
  const game = catalog[gameId];
  if (location.protocol === 'file:' && gameId === 'moonies') {
    window.location.assign(new URL(game.url, 'https://chocwitmirkgames.com/'));
    return;
  }
  if (document.documentElement.classList.contains('direct-arcade')) {
    openGame(gameId);
    return;
  }
  prepareGame(gameId);
  if (current) eject();
  $('bookPlayerTitle').textContent = game.title;
  bookGameFrame.title = game.title;
  bookGameFrame.src = game.url;
  bookPlayer.showModal();
  if (requestFullscreen && document.fullscreenEnabled && bookPlayerScreen.requestFullscreen) {
    // Ask during the original click so the browser can honor user activation.
    bookPlayerScreen.requestFullscreen({navigationUI:'hide'}).catch(() => {});
  }
}

$('closeBookPlayer').addEventListener('click', () => bookPlayer.close());
bookPlayer.addEventListener('close', () => {
  if (bookPlayer.open) return;
  if (bookPlayerScreen.contains(document.fullscreenElement)) document.exitFullscreen().catch(() => {});
  bookGameFrame.removeAttribute('src');
});

document.querySelectorAll('[data-game]').forEach(button => button.addEventListener('click', () => {
  if (button.classList.contains('book-cover')) {
    launchBook(button.dataset.game, true);
    return;
  }
  selectGame(button.dataset.game, button);
}));
$('consoleHit').addEventListener('click',()=>current?eject():toast('Choose a cartridge below'));
$('desktopFullscreen').addEventListener('click',fullscreen);fullscreenBtn.addEventListener('click',fullscreen);ejectBtn.addEventListener('click',eject);newTabBtn.addEventListener('click',()=>openGame());
$('helpBtn').addEventListener('click',()=>$('helpDialog').showModal());$('closeHelp').addEventListener('click',()=>$('helpDialog').close());$('year').textContent=new Date().getFullYear();
document.addEventListener('keydown',event=>{const t=event.target;if(t?.matches('input, textarea, select')||document.querySelector('dialog[open]'))return;const keys=Object.keys(catalog);if(/^[1-4]$/.test(event.key))document.querySelector(`.book-cover[data-game="${keys[Number(event.key)-1]}"]`).click();else if(event.key.toLowerCase()==='f'&&current)fullscreen();else if(event.key.toLowerCase()==='e'&&current)eject()});
const onLayoutChange=()=>{updateFullscreenSize()};
if(mq.addEventListener)mq.addEventListener('change',onLayoutChange);else mq.addListener(onLayoutChange);
window.addEventListener('orientationchange',()=>{updateFullscreenSize();requestAnimationFrame(updateFullscreenSize)});
window.addEventListener('resize',updateFullscreenSize,{passive:true});
if(window.visualViewport)window.visualViewport.addEventListener('resize',updateFullscreenSize,{passive:true});
document.addEventListener('fullscreenchange',updateFullscreenSize);
document.addEventListener('webkitfullscreenchange',updateFullscreenSize);
updateFullscreenSize();
// Direct-link selections: #moonies, #fish, #color, #museum
launchBook(location.hash.slice(1).toLowerCase(), false);
