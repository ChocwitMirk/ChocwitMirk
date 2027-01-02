// people in town: santa hat, gang hats, wounds, head off, arm off
export default async(g,say)=>{await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,250));for(let i=0;i<30&&await g.ev('cityPedestrians.people.filter(p=>p.model&&p.root.visible&&!p.dead).length')<5;i++)await g.ru(40);
await g.ev(`window.near=(q,d=2.4,a=.5,u=.95)=>{const c=new THREE.PerspectiveCamera(34,1,.05,600),p=q.position,t=q.rotation.y+a;c.position.set(p.x+Math.sin(t)*d,p.y+1.35,p.z+Math.cos(t)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.setSize(700,700);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.Q=cityPedestrians.people.filter(p=>p.model&&p.root.visible&&!p.dead).slice(0,5);for(const p of Q){gcaSkin.now(p.model)}0`);
say(await g.ev('Q.length'));
await g.ev(`{const V=(x,y,z)=>new THREE.Vector3(x,y,z);const at=(p,y,d=.3)=>V(p.root.position.x+Math.sin(p.root.rotation.y)*d,p.root.position.y+y,p.root.position.z+Math.cos(p.root.rotation.y)*d),back=p=>V(-Math.sin(p.root.rotation.y),0,-Math.cos(p.root.rotation.y));
window.TH=HOL.townHat&&HOL.townHat();try{gcaFace.hat(Q[0].model,TH)}catch(e){console.warn('hat '+e.message)}
for(const y of [1.0,.85,.7])gcaGore.wound(Q[1].root,at(Q[1],y,.14),back(Q[1]),.03);
Q[2].headGone=true;gcaGore.burst(Q[2],back(Q[2]));
gcaVacuum.lose(Q[3],'armL',()=>V(0,0,0));gcaVacuum.lose(Q[3],'legR',()=>V(0,0,0));
try{const r=Math.random;Math.random=()=>.1;gcaGangs.dress&&gcaGangs.dress(Q[4],Q[4].model,1.72);Math.random=r;}catch(e){console.warn('gang '+e.message)}}0`);
say(await g.ev('[gcaGore.wounds.length,gcaGore.necks.length,gcaVacuum.cuts.size,Q[4].gang||"",Object.keys(gcaGangs).join()]'));g.save(await g.ev('near(Q[2].root,1.1,.3,1)'),'go5');await g.ru(12);
for(let i=0;i<5;i++)g.save(await g.ev(`near(Q[${i}].root,i_(${i}),.3,${i===1||i===2?1:.85})`.replace('i_('+i+')',i===1||i===2?1.3:2.5)),'go'+i);}
