/* Moonie's Fun Farm — recurring holidays, 2026-12-03.
 * Runs inside the original farm script. No network, extra models or persistent changes.
 * Preview: ?holidayPreview=christmas|christmas-day|new-year|valentine|normal
 * or window.moonieHolidayPreview('auto' or one of those names).
 */
function holidayDate(d){
  const m=d.getMonth()+1,n=d.getDate();
  if(m===12&&n<=25)return 'christmas';
  if((m===12&&n===31)||(m===1&&n===1))return 'new-year';
  if(m===2&&n===14)return 'valentine';
  return 'normal';
}
function holidayCountdown(d){
  if(d.getMonth()===11&&d.getDate()===25)return 'Merry Christmas!';
  const ms=Math.max(0,new Date(d.getFullYear(),11,25)-d);
  const minutes=Math.ceil(ms/60000),days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),mins=minutes%60;
  return days+'d '+String(hours).padStart(2,'0')+'h '+String(mins).padStart(2,'0')+'m';
}
const HOL={kind:'normal',preview:'auto',checked:0,date:null,active:false,failed:false,parts:null,headFix:null,drop:-1,celebrate:-1,elapsed:0};
(function(){
  try{const p=new URLSearchParams(location.search).get('holidayPreview');if(['christmas','christmas-day','new-year','valentine','normal'].includes(p))HOL.preview=p;}catch(e){}
  window.moonieHolidayPreview=function(p='auto'){
    if(!['auto','christmas','christmas-day','new-year','valentine','normal'].includes(p))return false;
    HOL.preview=p;HOL.checked=0;return true;
  };
})();
function holidayNow(){
  const d=new Date(),y=d.getFullYear();
  if(HOL.preview==='christmas')return new Date(y,11,1,12);
  if(HOL.preview==='christmas-day')return new Date(y,11,25,12);
  if(HOL.preview==='new-year')return new Date(y,11,31,12);
  if(HOL.preview==='valentine')return new Date(y,1,14,12);
  if(HOL.preview==='normal')return new Date(y,6,15,12);
  return d;
}
function holidayRegisterMoonie(){
  try{
    const h=moonie.rig.Head;if(!h)return;
    const p=h.getWorldPosition(new THREE.Vector3()),q=h.getWorldQuaternion(new THREE.Quaternion()),r=moonie.root.getWorldQuaternion(new THREE.Quaternion());
    const local=moonie.root.worldToLocal(p.clone());local.y=1.53;local.z+=.015;
    HOL.headFix={head:h,offset:moonie.root.localToWorld(local).sub(p).applyQuaternion(q.clone().invert()),rotation:q.clone().invert().multiply(r)};
  }catch(e){console.warn('Holiday hat calibration',e);}
}
function holidayInit(){
  if(HOL.parts)return HOL.parts;
  const H=HOL.parts={root:new THREE.Group(),winter:new THREE.Group(),ny:new THREE.Group(),hats:[],hearts:[],original:null,ground:null};
  H.root.name='MoonieHolidayEffects';H.root.visible=false;scene.add(H.root);H.root.add(H.winter,H.ny);
  const mat=c=>new THREE.MeshBasicMaterial({color:c});
  const white=mat(0xfff9ef),red=mat(0xd92d36),green=mat(0x26934d),gold=mat(0xffcb55);
  const sphere=new THREE.SphereGeometry(1,10,8),cone=new THREE.ConeGeometry(1,1,12),trim=new THREE.CylinderGeometry(1,1,.22,14);
  function mesh(g,m,p,x,y,z,sx,sy,sz){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;}
  function hat(elf){
    const g=new THREE.Group();H.root.add(g);g.visible=false;
    mesh(trim,elf?red:white,g,0,0,0,1,1,1);
    const crown=new THREE.Group();g.add(crown);crown.rotation.z=-.24;
    mesh(cone,elf?green:red,crown,0,.93,0,.9,1.85,.9);
    mesh(sphere,elf?gold:white,crown,0,1.86,0,.24,.24,.24);
    return g;
  }
  const heartCanvas=document.createElement('canvas');heartCanvas.width=heartCanvas.height=64;const hc=heartCanvas.getContext('2d');
  hc.fillStyle='#fff';hc.beginPath();hc.moveTo(32,57);hc.bezierCurveTo(25,50,4,37,4,20);hc.bezierCurveTo(4,3,24,0,32,15);hc.bezierCurveTo(40,0,60,3,60,20);hc.bezierCurveTo(60,37,39,50,32,57);hc.fill();
  const ht=new THREE.CanvasTexture(heartCanvas);
  const all=[null,...FRIENDS];all.forEach((f,i)=>{
    H.hats.push({f,g:hat(i!==0&&i%2===0)});
    for(let j=0;j<2;j++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ht,color:j?0xff719d:0xe83859,transparent:true,depthWrite:false}));s.visible=false;H.root.add(s);H.hearts.push({f,s,i,j});}
  });
  H.ground=farmRoot.children.find(o=>o.userData.ground&&o.geometry&&o.geometry.attributes.color);
  if(H.ground)H.original=H.ground.geometry.attributes.color.array.slice();
  H.signCanvas=document.createElement('canvas');H.signCanvas.width=768;H.signCanvas.height=240;
  H.signTex=new THREE.CanvasTexture(H.signCanvas);H.signTex.minFilter=THREE.LinearFilter;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.2,1.31),new THREE.MeshBasicMaterial({map:H.signTex,transparent:true,depthWrite:true,side:THREE.DoubleSide}));
  sign.position.set(BARN.x,4.57,BARN.z+BARN.D/2+.35);H.winter.add(sign);
  const colors=[0xff4c50,0x48d877,0x52b7ff,0xffd455],bulbs=[[],[],[],[]];
  const addBulb=(x,y,z)=>bulbs[bulbs.reduce((n,a)=>n+a.length,0)%4].push([x,y,z]);
  for(let i=0;i<=18;i++){const x=-BARN.W/2+i*BARN.W/18;addBulb(BARN.x+x,BARN.H-.15,BARN.z+BARN.D/2+.40);addBulb(BARN.x+x,BARN.H-.15,BARN.z-BARN.D/2-.40);}
  for(let i=1;i<13;i++){const z=BARN.z-BARN.D/2+i*BARN.D/13;addBulb(BARN.x-BARN.W/2-.30,BARN.H-.15,z);addBulb(BARN.x+BARN.W/2+.30,BARN.H-.15,z);}
  const dummy=new THREE.Object3D();
  bulbs.forEach((list,i)=>{
    const lights=new THREE.InstancedMesh(sphere,mat(colors[i]),list.length);
    list.forEach((p,j)=>{dummy.position.set(...p);dummy.scale.set(.12,.16,.12);dummy.updateMatrix();lights.setMatrixAt(j,dummy.matrix);});lights.instanceMatrix.needsUpdate=true;H.winter.add(lights);
  });
  const flakeCanvas=document.createElement('canvas');flakeCanvas.width=flakeCanvas.height=32;const fc=flakeCanvas.getContext('2d');fc.fillStyle='#fff';fc.beginPath();fc.arc(16,16,12,0,Math.PI*2);fc.fill();
  const mobile=window.__moonieAndroid||matchMedia('(pointer:coarse)').matches;
  H.snowCount=mobile?48:84;H.snowPos=new Float32Array(H.snowCount*3);H.snowVel=new Float32Array(H.snowCount);H.snowGeo=new THREE.BufferGeometry();H.snowGeo.setAttribute('position',new THREE.BufferAttribute(H.snowPos,3));
  H.snow=new THREE.Points(H.snowGeo,new THREE.PointsMaterial({color:0xffffff,size:.13,map:new THREE.CanvasTexture(flakeCanvas),transparent:true,opacity:.82,depthWrite:false}));H.snow.frustumCulled=false;H.winter.add(H.snow);
  for(let i=0;i<H.snowCount;i++){H.snowPos[i*3]=Math.random()*30-15;H.snowPos[i*3+1]=Math.random()*10+.3;H.snowPos[i*3+2]=Math.random()*30-15;H.snowVel[i]=.7+Math.random()*.65;}
  H.ballX=BARN.x+4.45;H.ballZ=BARN.z+BARN.D/2+1.5;
  mesh(new THREE.CylinderGeometry(.065,.085,3.8,10),gold,H.ny,H.ballX,1.9,H.ballZ,1,1,1);
  mesh(new THREE.CylinderGeometry(.6,.75,.16,16),red,H.ny,H.ballX,.08,H.ballZ,1,1,1);
  H.ball=mesh(sphere,gold,H.ny,H.ballX,3.65,H.ballZ,.36,.36,.36);
  mesh(new THREE.TorusGeometry(.34,.035,6,16),white,H.ball,0,0,0,1/.36,1/.36,1/.36);
  const confCount=mobile?36:64;H.confPos=new Float32Array(confCount*3);H.confVel=new Float32Array(confCount*3);
  const cc=new Float32Array(confCount*3),c=new THREE.Color();for(let i=0;i<confCount;i++){c.set(colors[i%4]);cc.set([c.r,c.g,c.b],i*3);}
  const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.BufferAttribute(H.confPos,3));cg.setAttribute('color',new THREE.BufferAttribute(cc,3));
  H.conf=new THREE.Points(cg,new THREE.PointsMaterial({vertexColors:true,size:.14,transparent:true,depthWrite:false}));H.conf.frustumCulled=false;H.conf.visible=false;H.ny.add(H.conf);
  H.button=document.createElement('button');H.button.type='button';H.button.textContent='Drop the ball!';
  H.button.setAttribute('aria-label','Drop the New Year ball');H.button.style.cssText='position:fixed;z-index:15;display:none;transform:translate(-50%,-50%);border:3px solid #6e421e;border-radius:15px;background:#fff1a8;color:#53341d;padding:8px 13px;max-width:85vw;white-space:nowrap;font:bold 16px system-ui;touch-action:manipulation;box-shadow:0 3px #6e421e;cursor:pointer;';
  ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup'].forEach(k=>H.button.addEventListener(k,e=>e.stopPropagation()));
  H.button.addEventListener('click',e=>{e.stopPropagation();if(HOL.active&&HOL.kind==='new-year'&&HOL.drop<0&&HOL.celebrate<0){HOL.drop=0;H.button.textContent='10';}});
  document.body.appendChild(H.button);
  return H;
}
function holidayGround(H,snow){
  if(!H.ground||H.snowGround===snow)return;
  const a=H.ground.geometry.attributes.color,o=H.original;
  if(snow){for(let i=0;i<o.length;i+=3){const light=.82+Math.min(.13,(o[i]+o[i+1]+o[i+2])*.08);a.array[i]=light*.95;a.array[i+1]=light*.98;a.array[i+2]=light;}}
  else a.array.set(o);
  a.needsUpdate=true;H.snowGround=snow;
}
function holidaySign(H,d){
  const label=holidayCountdown(d),m=label==='Merry Christmas!'?label:'CHRISTMAS COUNTDOWN';
  if(H.signLabel===label)return;H.signLabel=label;
  const c=H.signCanvas.getContext('2d');c.clearRect(0,0,768,240);c.fillStyle='#a72530';c.fillRect(0,0,768,240);c.strokeStyle='#fff1cf';c.lineWidth=12;c.strokeRect(8,8,752,224);c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#fff7df';c.font='bold '+(label===m?'58':'40')+'px sans-serif';c.fillText(m,384,label===m?120:60,705);
  if(label!==m){c.fillStyle='#ffe385';c.font='bold 80px sans-serif';c.fillText(label,384,154,705);}
  H.signTex.needsUpdate=true;
}
function holidaySuspend(){
  const H=HOL.parts;HOL.active=false;if(!H)return;
  H.root.visible=false;holidayGround(H,false);if(H.button)H.button.style.display='none';
}
function holidayTick(dt){
  if(HOL.failed)return;
  try{
    if(state!=='play'||mode!=='hub'||level!=='farm'||v8panel||document.hidden||window.__moonieNativePaused){holidaySuspend();return;}
    const now=Date.now();
    if(!HOL.date||now>=HOL.checked||now<HOL.checked-2000){HOL.date=holidayNow();HOL.checked=now+1000;}
    const kind=holidayDate(HOL.date),changed=kind!==HOL.kind;
    if(changed){HOL.kind=kind;HOL.drop=-1;HOL.celebrate=-1;if(HOL.parts){HOL.parts.ball.position.y=3.65;HOL.parts.conf.visible=false;HOL.parts.button.textContent='Drop the ball!';}}
    if(kind==='normal'){holidaySuspend();return;}
    const H=holidayInit();HOL.active=true;H.root.visible=true;H.winter.visible=kind==='christmas';H.ny.visible=kind==='new-year';holidayGround(H,kind==='christmas');
    dt=Math.max(0,Math.min(.05,dt||0));HOL.elapsed+=dt;
    const p=new THREE.Vector3(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),off=new THREE.Vector3();
    const sizes={pig:[.23,.28],chicken:[.13,.22],sheep:[.16,.26],duck:[.13,.16],goat:[.16,.24],horse:[.18,.29],dog:[.15,.26],cat:[.12,.19],llama:[.13,.22],donkey:[.13,.23]};
    for(const a of H.hats){
      const f=a.f,head=f?f.obj.userData.head:moonie.rig.Head,visible=f?f.obj.visible:moonie.root.visible;
      a.g.visible=kind==='christmas'&&!!head&&visible;if(!a.g.visible)continue;
      head.getWorldQuaternion(q);
      if(f){const k=sizes[f.kind]||[.15,.25];head.localToWorld(p.set(0,k[1],-.035));head.getWorldScale(sc);a.g.scale.setScalar(k[0]*Math.abs(sc.x));a.g.quaternion.copy(q);}
      else{if(!HOL.headFix||HOL.headFix.head!==head)holidayRegisterMoonie();head.getWorldPosition(p);if(HOL.headFix){p.add(off.copy(HOL.headFix.offset).applyQuaternion(q));q.multiply(HOL.headFix.rotation);}else p.y+=.18;a.g.scale.setScalar(.20);a.g.quaternion.copy(q);}
      a.g.position.copy(p);
    }
    for(const a of H.hearts){
      const f=a.f,head=f?f.obj.userData.head:moonie.rig.Head,visible=f?f.obj.visible:moonie.root.visible;
      a.s.visible=kind==='valentine'&&!!head&&visible;if(!a.s.visible)continue;
      head.getWorldPosition(p);const t=(HOL.elapsed*.42+a.i*.137+a.j*.5)%1;
      const angle=HOL.elapsed*.8+a.i+a.j*Math.PI,rad=.37+t*.13;
      a.s.position.set(p.x+Math.cos(angle)*rad,p.y+.28+t*.8,p.z+Math.sin(angle)*rad);
      a.s.scale.setScalar(.20+.10*Math.sin(t*Math.PI));a.s.material.opacity=Math.sin(t*Math.PI)*.93;
    }
    if(kind==='christmas'){
      holidaySign(H,HOL.date);const cx=moonie.pos.x,cz=moonie.pos.z;
      for(let i=0;i<H.snowCount;i++){const j=i*3;H.snowPos[j]+=(.12+Math.sin(HOL.elapsed+i)*.12)*dt;H.snowPos[j+1]-=H.snowVel[i]*dt;H.snowPos[j+2]+=.07*dt;
        if(H.snowPos[j+1]<.08||Math.abs(H.snowPos[j]-cx)>16||Math.abs(H.snowPos[j+2]-cz)>16){H.snowPos[j]=cx+Math.random()*30-15;H.snowPos[j+1]=7+Math.random()*4;H.snowPos[j+2]=cz+Math.random()*30-15;}}
      H.snowGeo.attributes.position.needsUpdate=true;
    }
    if(kind!=='new-year'){H.button.style.display='none';return;}
    if(HOL.drop>=0){HOL.drop+=dt;H.ball.position.y=3.65-3.10*Math.min(1,HOL.drop/10);H.button.textContent=String(Math.max(1,Math.ceil(10-HOL.drop)));
      if(HOL.drop>=10){HOL.drop=-1;HOL.celebrate=0;H.button.textContent='Happy New Year!';H.conf.visible=true;
        for(let i=0;i<H.confPos.length;i+=3){H.confPos.set([H.ballX,2.8,H.ballZ],i);H.confVel.set([(Math.random()-.5)*4,1.5+Math.random()*3,(Math.random()-.5)*4],i);}}}
    if(HOL.celebrate>=0){HOL.celebrate+=dt;for(let i=0;i<H.confPos.length;i+=3){H.confVel[i+1]-=3*dt;for(let j=0;j<3;j++)H.confPos[i+j]+=H.confVel[i+j]*dt;}H.conf.geometry.attributes.position.needsUpdate=true;H.conf.material.opacity=Math.max(0,1-HOL.celebrate/3.5);
      if(HOL.celebrate>=3.5){HOL.celebrate=-1;H.conf.visible=false;H.ball.position.y=3.65;H.button.textContent='Drop the ball!';}}
    cam.updateMatrixWorld();p.copy(H.ball.position).project(cam);
    const on=p.z>-1&&p.z<1&&Math.abs(p.x)<.96&&Math.abs(p.y)<.90;
    H.button.style.display=on?'block':'none';if(on){H.button.style.left=((p.x*.5+.5)*innerWidth)+'px';H.button.style.top=((.5-p.y*.5)*innerHeight)+'px';}
  }catch(e){HOL.failed=true;try{holidaySuspend();}catch(_){}console.warn('Holiday effects disabled; farm continues normally.',e);}
}
