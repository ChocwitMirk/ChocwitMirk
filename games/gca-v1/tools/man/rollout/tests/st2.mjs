export default async(g,say)=>{
await g.ev('{const n=document.getElementById("pname");n.value="Tester";settings.data.gcaMatch=Object.assign(settings.data.gcaMatch||{},{mode:"story",who:"bots"});gcaHome.refresh();gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<8&&!await g.ev('!!gcaFolk.now');i++)await g.ru(60);await g.ru(30);
say(await g.ev(`{const p=gcaFolk.now,P=ctrl.pos,a=Math.atan2(P.x-p.x,P.z-p.z),o=[];for(let i=-4;i<5;i++){const b=a+i*.5;o.push([i*.5,...[.3,.6,1,2].map(r=>{const y=cityPedestrians.safe(p.x+Math.sin(b)*r,p.z+Math.cos(b)*r,p.y);return y===null?null:+(y-p.y).toFixed(2)})])}({me:[P.x,P.y,P.z],p:[p.x,p.y,p.z],here:cityPedestrians.safe(p.x,p.z,p.y),free:cityPedestrians.safe(p.x,p.z),z:cityPedestrians.zoneAt(p.x,p.z),src:world.surfaceAt(p.x,p.z,p.y+1),o})}`));
await g.ev(`window.near=(x,y,z,d,a,h,u,f)=>{const c=new THREE.PerspectiveCamera(f,1280/800,.05,900);c.position.set(x+Math.sin(a)*d,y+h,z+Math.cos(a)*d);c.lookAt(x,y+u,z);c.updateMatrixWorld(true);renderer.setSize(1280,800,false);renderer.shadowMap.needsUpdate=true;renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.94)};0`);
await g.ev('window.Q=gcaFolk.now;0');g.save(await g.ev('near(Q.x,Q.y,Q.z,7,Q.yaw+.5,2.5,.6,45)'),'sk0')}
