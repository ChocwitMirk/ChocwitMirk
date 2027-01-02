// a match with bots: does everything still run, and what do they look like
export default async(g,say)=>{await g.ev(`{const n=document.getElementById("pname");n.value="Tester";settings.data.gcaMatch=Object.assign(settings.data.gcaMatch||{},{mode:"${process.env.MODE||'tdm'}",who:"bots"});gcaHome.refresh();gcaHome.play();}0`);
for(let i=0;i<60;i++){await g.ru(20);await new Promise(r=>setTimeout(r,20));if(await g.ev('!!(gcaBR.on&&!gcaHome.on&&!gcaDrop.on)'))break;}
for(let i=0;i<25;i++){await g.ru(12);await new Promise(r=>setTimeout(r,40));}
say(await g.ev(`({on:gcaBR.on,mode:JSON.stringify(settings.data.gcaMatch).slice(0,120)})`));
await g.ev(`window.BB=[];scene.traverse(o=>{if(o.name==='GCA match bot'&&o.visible)BB.push(o)});0`);say('bots',await g.ev('BB.length'));
for(let k=0;k<4;k++){const s=await g.ev(`(()=>{const q=BB[${k}];if(!q)return '';const c=new THREE.PerspectiveCamera(36,1,.05,600),p=q.position,f=q.rotation.y+.6;c.position.set(p.x+Math.sin(f)*2.8,p.y+1.3,p.z+Math.cos(f)*2.8);c.lookAt(p.x,p.y+.85,p.z);c.updateMatrixWorld(true);renderer.setSize(700,700);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)})()`);if(s)g.save(s,'mat'+k);}}
