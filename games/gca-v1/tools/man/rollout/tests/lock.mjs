export default async(g,say)=>{for(let i=0;i<80&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,150));await g.ru(30);
await g.ev(`document.querySelector('#home [data-tab="locker"]').click();0`);await g.ru(20);await g.ev(`[...document.querySelectorAll('#dd-tabs button')].find(b=>b.textContent==='Body').click();0`);
const click=t=>g.ev(`(()=>{const b=[...document.querySelectorAll('#dd-items button')].find(b=>b.textContent==='${t}');b.click();return JSON.stringify(settings.data.look)})()`);
const shot=async n=>{for(let i=0;i<4;i++){await g.ru(15,true);await new Promise(r=>setTimeout(r,60));}const p=globalThis.PG;};
let k=0;for(const L of [[],['Woman'],['Man','Skinny'],['Heavy']]){for(const t of L)say(t,await click(t));await g.ru(60,true);g.save(await g.ev('__T.step(1,true),renderer.domElement.toDataURL("image/jpeg",.9)'),'lo'+k);if(k<1)await g.screenshot({path:'/tmp/w/shots/lou.png'});k++;say(await g.ev('gcaSkin.of(hero.model).type'))}}
