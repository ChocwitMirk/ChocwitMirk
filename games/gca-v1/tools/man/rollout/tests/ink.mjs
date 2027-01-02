// tattoos and face paint on the player
export default async(g,say)=>{await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,250));
say(await g.ev(`(()=>{const S=gcaInk.SHAPES,no=n=>S.findIndex(s=>s.name===n);ddState.ink=gcaInk.clean({d:[{n:'a',l:[[no('Skull'),0,0,100,100,0,'15171c',0,100]]},{n:'b',l:[[no('Heart'),0,0,100,100,0,'c01020',0,100]]},{n:'c',l:[[no('Star'),0,0,100,100,0,'1030c0',0,100]]}],p:[{d:0,a:'L',x:0,y:.62,s:.12,r:0},{d:1,a:'R',x:0,y:.35,s:.12,r:0},{d:2,a:'F',x:40,y:-10,s:.1,r:0}],f:${process.env.PAINT||'null'}});wearInk(hero.model,ddState,look.u,2048);return [look.u.uInkOn.value,gcaInk.PAINTS.map(p=>p.id).join()]})()`));
await g.ru(40);await g.ev(`window.near=(d,a,u,f)=>{const q=hero.root,c=new THREE.PerspectiveCamera(f,1,.05,600),p=q.position,t=q.rotation.y+a;c.position.set(p.x+Math.sin(t)*d,p.y+1.2,p.z+Math.cos(t)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.setSize(800,800);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};0`);
for(const [i,a] of [0,1.2,-1.2].entries())g.save(await g.ev(`near(2.6,${a},1.0,30)`),'ink'+i);}
