export default async(g,say)=>{const P=process.env.P;
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ev(`window.near=(q,d=2.4,a=.5,u=.95)=>{const c=new THREE.PerspectiveCamera(16,16/9,.05,600),p=q.position,f=q.rotation.y+a;c.position.set(p.x+Math.sin(f)*d,p.y+1.25,p.z+Math.cos(f)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.F=[];hero.root.traverse(o=>{if(o.name==='gca-face-skin')F.push(o)});window.BD=null;hero.root.traverse(o=>{if(!BD&&o.isSkinnedMesh)BD=o});0`);
say('mat',await g.ev(`JSON.stringify([F.length,F[0].material.customProgramCacheKey(),F[0].material.color.getHexString(),F[0].material.roughness,BD.material.color.getHexString(),BD.material.roughness,BD.castShadow,F[0].castShadow,String(F[0].material.onBeforeCompile).length])`));
g.save(await g.ev('near(hero.root,2.2,-.9,1.2)'),P+'1');
await g.ev('F[0].receiveShadow=false;F[0].material.needsUpdate=true;BD.receiveShadow=false;BD.material.needsUpdate=true;0');
g.save(await g.ev('{const L=F[0].parent.children.find(c=>c.next!==undefined);if(L)L.who=null;}near(hero.root,2.2,-.9,1.2)'),P+'2');}
