export default async(g,say)=>{await g.ru(60);
await g.ev(`document.querySelector('#home [data-tab="locker"]').click();0`);for(let i=0;i<5;i++){await g.ru(20);await new Promise(r=>setTimeout(r,200));}
say(await g.ev('[hero.root.visible,hero.root.position.toArray(),camera.position.toArray(),hero.root.parent&&hero.root.parent.type,hero.model&&hero.model.visible,gcaHome.on]'));g.save(await g.ev('__T.step(1,true),renderer.domElement.toDataURL("image/jpeg",.9)'),process.env.P);}
