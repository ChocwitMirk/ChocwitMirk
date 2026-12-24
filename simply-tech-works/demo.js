const STW={auth(){try{return sessionStorage.getItem("stwDemoAuth")==="1"}catch{return false}},get(k,f){try{return JSON.parse(sessionStorage.getItem('stw-preview-v17:'+k))??f}catch{return f}},set(k,v){try{sessionStorage.setItem('stw-preview-v17:'+k,JSON.stringify(v));return true}catch{return false}},prices:{'tv-mounting':179.99,'tv-mounting-setup':249.99,printer:124.99,computer:174.99,wifi:174.99,'smart-home':149.99,lessons:180,'not-sure':99}};
document.addEventListener('DOMContentLoaded',()=>{const nav=document.querySelector('header nav');if(nav){const b=document.createElement('button');b.className='nav-toggle secondary';b.textContent='Menu';b.setAttribute('aria-expanded','false');nav.id='mainnav';b.setAttribute('aria-controls','mainnav');nav.before(b);b.onclick=()=>{const open=nav.classList.toggle('expanded');b.setAttribute('aria-expanded',String(open))};nav.querySelectorAll('a').forEach(a=>{if(a.getAttribute('href')===(location.pathname.split('/').pop()||'index.html'))a.setAttribute('aria-current','page')})}});
document.addEventListener('DOMContentLoaded',()=>{
 const toggle=document.getElementById('textToggle');
 if(toggle){let large=false;try{large=localStorage.getItem('stwLarge')==='1'}catch{}
 function apply(){document.body.classList.toggle('large',large);toggle.setAttribute('aria-pressed',String(large));toggle.textContent=large?'A− Standard text':'A+ Larger text'}
 apply();toggle.addEventListener('click',()=>{large=!large;apply();try{localStorage.setItem('stwLarge',large?'1':'0')}catch{}})}
 const menu=document.querySelector('.nav-toggle'),nav=document.getElementById('mainnav');
 if(menu&&nav){document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('expanded')){nav.classList.remove('expanded');menu.setAttribute('aria-expanded','false');menu.focus()}})}
});
