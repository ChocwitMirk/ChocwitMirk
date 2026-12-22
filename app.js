 'use strict';
/* Chocwit Mirk Studios bookshelf launcher — stable iframe across rotation. */
const catalog = Object.freeze({
  moonies:{title:"Moonie's Fun Farm",url:'games/moonies-fun-farm/index.html'},
  spinfield:{title:'Spinfield',url:'games/spinfield/index.html'},
  color:{title:'Color It Alive',url:(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))?'games/color-it-alive/play.html':'games/color-it-alive/index.html'},
  museum:{title:'The Museum',url:'games/the-museum/index.html'},
  rippin:{title:"Rippin' Racin'",url:'games/rippin-racin/index.html'},
  checkers:{title:'Really Fun Checkers',url:'games/checkers/index.html'},
  deck:{title:'What the Deck?!',url:'games/what-the-deck/index.html'}
});
const $ = id=>document.getElementById(id);
function prepareGame(gameId){
  if(gameId!=='moonies')return;
  // Reset the retired animal-model option before the same-origin game reads it.
  try{localStorage.setItem('moonie-animals','classic')}catch{}
}
function updateFullscreenSize(){
  // Re-read the current viewport after rotation. Avoid touching the iframe node or its src.
  const h=window.visualViewport?.height||window.innerHeight;
  if(Number.isFinite(h)&&h>0)document.documentElement.style.setProperty('--arcade-fs-height',`${Math.round(h)}px`);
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
    prepareGame(gameId);
    window.location.assign(game.url);
    return;
  }
  prepareGame(gameId);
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

document.querySelectorAll('.book-cover').forEach(button => {
  button.addEventListener('click', () => launchBook(button.dataset.game, true));
});
$('helpBtn').addEventListener('click',()=>$('helpDialog').showModal());$('closeHelp').addEventListener('click',()=>$('helpDialog').close());$('year').textContent=new Date().getFullYear();
document.addEventListener('keydown', event => {
  if (event.target?.matches('input, textarea, select') || document.querySelector('dialog[open]')) return;
  if (/^[1-9]$/.test(event.key)) launchBook(Object.keys(catalog)[Number(event.key) - 1], true);
});
window.addEventListener('orientationchange',()=>{updateFullscreenSize();requestAnimationFrame(updateFullscreenSize)});
window.addEventListener('resize',updateFullscreenSize,{passive:true});
if(window.visualViewport)window.visualViewport.addEventListener('resize',updateFullscreenSize,{passive:true});
document.addEventListener('fullscreenchange',updateFullscreenSize);
document.addEventListener('webkitfullscreenchange',updateFullscreenSize);
updateFullscreenSize();
// Direct-link selections: #moonies, #spinfield, #color, #museum, #rippin, #checkers, #deck
launchBook(location.hash.slice(1).toLowerCase(), false);
