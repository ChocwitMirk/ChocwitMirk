


const {GLTFLoader}=LoaderKit;
const $=id=>document.getElementById(id);
const animatedExhibits=[];
const rooms=[
['Entrance Hall',0,-12.5,0],['Long White Corridor',0,14.5,0],['Tiger & Macaw Welcome Room',0,35,0],['Biplane Junction',0,59.5,0],['Underwater Portholes',0,88.5,0],['Insects & Close-Up',0,110.5,0],['Sports Car Atrium',0,138,0],['T. rex Star Dome',0,181,0],['Mammal Gallery',0,233,0],
['Dog Gallery',-49,40,1],['Elephant Great Hall',-49,80,1],['Geology & Volcanoes',-49,121,1],['Fossils & Skeletons',-49,165,1],['Birds & Jungle',-49,216,1],
['Marine Life',49,43,2],['Reptile Hall',49,83,2],['Habitats & Adaptation',49,123,2],['Flight & Inventions',49,150,2],['Astronomy',49,184,2],['Optical Illusions',49,226,2]];
const scene=new THREE.Scene(); scene.background=new THREE.Color('#dbe5eb');scene.fog=new THREE.FogExp2('#e9f1f3',.0018);
const eyeHeight=1.82;
const cam=new THREE.PerspectiveCamera(78,innerWidth/innerHeight,.06,1000);const player=new THREE.Object3D();scene.add(player);player.position.set(0,eyeHeight,12);player.add(cam);cam.position.set(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;renderer.shadowMap.enabled=false;$('stage').append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0xc5d2db,3.2)); const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(90,220,90);scene.add(sun);
const fillA=new THREE.DirectionalLight(0xffffff,1.0);fillA.position.set(-40,80,-90);scene.add(fillA);
let museum=null,yaw=0,pitch=0,fly=false,lowDetail=false,ready=false,last=performance.now();const keys=new Set();let joyX=0,joyY=0;
function setRoom(){const wx=player.position.x, originalY=-player.position.z;let best=rooms[0],dist=Infinity;for(const r of rooms){const d=(r[1]-wx)**2+(r[2]-originalY)**2;if(d<dist){best=r;dist=d;}}$('roomname').textContent=best[0];$('coords').textContent=`X ${wx.toFixed(1)}  ·  Y ${originalY.toFixed(1)}  ·  HEIGHT ${player.position.y.toFixed(1)}`;}
const jump=$('jump');for(const r of rooms){const op=document.createElement('option');op.value=r[0];op.textContent=r[0];jump.append(op);}jump.addEventListener('change',()=>{const r=rooms.find(x=>x[0]===jump.value);if(r)teleport(r);jump.value='';});
function teleport(r){
  inputX=inputZ=0;
  const candidates=[[0,0],[0,-3],[3,0],[-3,0],[0,3]];
  const offset=candidates.find(([x,z])=>!checkCollision(r[1]+x,-r[2]+z));
  if(offset)player.position.set(r[1]+offset[0],eyeHeight,-r[2]+offset[1]);
  yaw=0;pitch=0;applyCamera();setRoom();
}
function applyCamera(){player.rotation.y=yaw;cam.rotation.x=pitch;}
const lock=()=>{if(!ready||discoveryOpen||aquariumActive||usingPad||matchMedia('(pointer:coarse)').matches)return;renderer.domElement.requestPointerLock?.()?.catch?.(()=>{});};renderer.domElement.addEventListener('click',lock);document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;yaw-=e.movementX*.00235;pitch=Math.max(-1.52,Math.min(1.52,pitch-e.movementY*.00235));applyCamera();});
document.addEventListener('keydown',e=>{if(discoveryOpen)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyM')toggleMap();if(e.code==='KeyF')toggleFly();if(e.code==='KeyH')toggleHelp();});document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
function toggleMap(){const el=$('mapWrap');el.style.display=el.style.display==='block'?'none':'block';drawMap();}function toggleHelp(){const el=$('help');el.style.display=el.style.display==='flex'?'none':'flex';}
function toggleFly(){fly=!fly;$('flyButton').textContent=fly?'FLY MODE · F':'WALK MODE · F';if(!fly && checkCollision(player.position.x,player.position.z))teleport([...rooms].sort((a,b)=>(a[1]-player.position.x)**2+(a[2]+player.position.z)**2-((b[1]-player.position.x)**2+(b[2]+player.position.z)**2))[0]);if(!fly)player.position.y=eyeHeight;}
$('mapButton').onclick=toggleMap;$('flyButton').onclick=toggleFly;$('helpButton').onclick=toggleHelp;$('closeHelp').onclick=toggleHelp;
$('qualityButton').onclick=()=>{lowDetail=!lowDetail;if(museum)museum.traverse(o=>{if(o.isMesh&&o.userData.isAccent)o.visible=!lowDetail;});renderer.setPixelRatio(lowDetail?Math.min(devicePixelRatio,1):Math.min(devicePixelRatio,1.5));$('qualityButton').textContent=lowDetail?'DETAIL: FAST':'DETAIL: HIGH';};
function drawMap(){const canvas=$('map'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.fillStyle='#101d29';c.fillRect(0,0,w,h);const cv=(x,y)=>[w/2+x*2.75,h-40-(y+25)*1.55];
 for(const r of rooms){const [x,y]=cv(r[1],r[2]);c.fillStyle=r[0].includes('Dome')?'#8c7650':'#2d475c';c.strokeStyle='#91a9b8';c.lineWidth=1.8;const rw=r[3]===0?52:58;c.fillRect(x-rw/2,y-11,rw,22);c.strokeRect(x-rw/2,y-11,rw,22);c.fillStyle='#e6edf2';c.font='12px system-ui';c.textAlign='center';const label=r[0].replace(' Gallery','').replace(' & ','/');c.fillText(label.length>15?label.slice(0,15)+'…':label,x,y+3);}
 const [px,py]=cv(player.position.x,-player.position.z);c.beginPath();c.arc(px,py,7,0,2*Math.PI);c.fillStyle='#ffdc91';c.fill();c.strokeStyle='#1c2630';c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(px,py);c.lineTo(px-Math.sin(yaw)*18,py-Math.cos(yaw)*18);c.strokeStyle='#ffe3a7';c.lineWidth=3;c.stroke();}
$('map').onclick=e=>{const rect=e.target.getBoundingClientRect(),x=e.offsetX*e.target.width/rect.width,y=e.offsetY*e.target.height/rect.height;let best=null,dist=1e9;for(const r of rooms){const px=232+r[1]*2.75,py=520-40-(r[2]+25)*1.55,d=(x-px)**2+(y-py)**2;if(d<dist){dist=d;best=r;}}if(best&&dist<850)teleport(best);};
function animate(t) {
  requestAnimationFrame(animate);
  const dt=Math.min((t-last)/1000,.05);
  last=t;
  const [stickX,stickZ,rise,descend,sprint]=controllerInput(dt);
  if(ready&&!aquariumActive&&!discoveryOpen&&!menuOpen()){
    const dx=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+joyX+stickX;
    const dz=Number(keys.has('KeyS'))-Number(keys.has('KeyW'))-joyY+stickZ;
    const magnitude=Math.max(1,Math.hypot(dx,dz));
    const response=1-Math.exp(-dt*16);
    inputX+=(dx/magnitude-inputX)*response;
    inputZ+=(dz/magnitude-inputZ)*response;
    const running=keys.has('ShiftLeft')||keys.has('ShiftRight')||sprint;
    const speed=(running?runSpeed:walkSpeed)*dt;
    const move=new THREE.Vector3(
      (Math.cos(yaw)*inputX+Math.sin(yaw)*inputZ)*speed,
      0,
      (-Math.sin(yaw)*inputX+Math.cos(yaw)*inputZ)*speed
    );
    const fromX=player.position.x, fromZ=player.position.z;
    movePlayer(move);
    const moved=Math.hypot(player.position.x-fromX,player.position.z-fromZ);
    updateFootsteps(!fly&&Math.hypot(dx,dz)>.05?moved:0,running);
    if(fly){
      player.position.y+=THREE.MathUtils.clamp(Number(keys.has('Space'))-Number(keys.has('KeyC'))+rise-descend,-1,1)*speed;
      player.position.y=THREE.MathUtils.clamp(player.position.y,1,50);
    }else player.position.y=eyeHeight;
    setRoom();
  }else{
    inputX=inputZ=0;
    updateFootsteps(0,false);
    if($('mapWrap').style.display==='block')drawMap();
  }
  for(const exhibit of discoveryMarkers)exhibit.sprite.visible=false;
  findDiscovery();
  for(const fn of animatedExhibits)fn(t*.001,dt);
  const eye=aquariumActive?aquariumCamera.position:player.position;
  for(const group of exhibitGroups)group.visible=group.position.distanceToSquared(eye)<58**2;
  const activeCamera=aquariumActive?aquariumCamera:cam;
  updateRoomSound(activeCamera);
  renderer.render(scene,activeCamera);
}

window.addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
if(matchMedia('(pointer:coarse)').matches){$('mobile').style.display='block';const joy=$('joy'),knob=$('knob');let joyId=null;function updateJoy(e){const b=joy.getBoundingClientRect(),dx=e.clientX-(b.left+b.width/2),dy=e.clientY-(b.top+b.height/2),r=Math.min(1,Math.hypot(dx,dy)/43),ang=Math.atan2(dy,dx);joyX=Math.cos(ang)*r;joyY=-Math.sin(ang)*r;knob.style.transform=`translate(${joyX*36}px,${-joyY*36}px)`;}joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);updateJoy(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)updateJoy(e);});function resetJoy(){joyX=joyY=0;knob.style.transform='none';joyId=null;}joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);const look=$('look');let lastX=0,lastY=0,lookId=null;look.addEventListener('pointerdown',e=>{lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;look.setPointerCapture(e.pointerId);});look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId)return;yaw-=(e.clientX-lastX)*.006;pitch=Math.max(-1.52,Math.min(1.52,pitch-(e.clientY-lastY)*.006));lastX=e.clientX;lastY=e.clientY;applyCamera();});look.addEventListener('pointerup',()=>lookId=null);}

const EXTRA_MODELS=[
  {id:'tiger',x:-5,y:.025,z:-41,length:3.05,rotation:.65,naturalSize:true,hide:/^Museum_TIGER_/},
  {id:'macaw',x:6,y:3.1,z:-44,length:3.3,rotation:-.62,hide:/^Museum_MACAW_/},
  {id:'macaw',x:-53,y:3.3,z:-207,length:2.9,rotation:.8},
  {id:'elephant',x:-51,y:.025,z:-80,length:6.4,rotation:1.05,hide:/^Museum_(ELEPHANT_|elephant_(base|edge))/},
  {id:'crocodile',x:52,y:.025,z:-91,length:4.8,rotation:1.35,hide:/^Museum_ALLIGATOR_/},
  {id:'biplane',x:0,y:3.1,z:-67,length:12.1,rotation:.12,hide:/^Museum_(BIPLANE_|biplane_(base|edge))/},
  {id:'sports-car',x:7,y:.025,z:-139,length:6.4,rotation:.58,hide:/^Museum_(SPORTS_CAR_|sports_car_(base|edge))/},
  {id:'eagle',x:-52,y:3.05,z:-222,length:4.45,rotation:-.65}
];
const floors = [];
const walls = [];
const solid = new THREE.MeshStandardMaterial({color:0xe9edf0, roughness:.86});
const ground = new THREE.MeshStandardMaterial({color:0xd6dee4, roughness:.82});
const water = new THREE.MeshStandardMaterial({color:0x123a50, roughness:.67});
const glass = new THREE.MeshStandardMaterial({color:0x8bd7e4, transparent:true, opacity:.16, depthWrite:false, side:THREE.DoubleSide});
const bounds = mesh => new THREE.Box3().setFromObject(mesh);
const sizeOf = box => box.getSize(new THREE.Vector3());
const centerOf = box => box.getCenter(new THREE.Vector3());
const diagnostics = {mounted:0, assets:[], failed:[]};
const radius = .31;
const exhibitGroups=[];

function block(x,y,z,w,h,d,material=solid) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}

function rectFloor(box) {
  floors.push((x,z) => x>=box.min.x-.025 && x<=box.max.x+.025 && z>=box.min.z-.025 && z<=box.max.z+.025);
}

function link(x1,y1,x2,y2) {
  // Horizontal joins leave the doorway square before angling toward the other gallery.
  const direction=Math.sign(x2-x1);
  const xs=[x1-.025*direction,x1+1.05*direction,x2-1.05*direction,x2+.025*direction];
  const zs=[-y1,-y1,-y2,-y2];
  function surface(y,sideA,sideB,material) {
    const vertices=[];
    const indices=[];
    xs.forEach((x,i)=>vertices.push(x,y,zs[i]+sideA,x,y,zs[i]+sideB));
    for(let i=0;i<6;i+=2) indices.push(i,i+1,i+2,i+1,i+3,i+2);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const finish=material.clone();
    finish.side=THREE.DoubleSide;
    scene.add(new THREE.Mesh(geo,finish));
  }
  surface(-.006,-2.72,2.72,ground);
  surface(3.794,-.055,.055,new THREE.MeshBasicMaterial({color:0xfff2d9,toneMapped:false}));
  surface(3.8,-2.72,2.72,solid);
  for(const side of [-2.72,2.72]) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xs.flatMap((x,i)=>[x,-.02,zs[i]+side,x,3.8,zs[i]+side]),3));
    geo.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6,5,7,6]);
    geo.computeVertexNormals();
    const finish=solid.clone();finish.side=THREE.DoubleSide;
    scene.add(new THREE.Mesh(geo,finish));
  }
  floors.push((x,z)=>{
    if((x-xs[0])*direction<0 || (x-xs[3])*direction>0)return false;
    const fraction=THREE.MathUtils.clamp((x-xs[1])/(xs[2]-xs[1]),0,1);
    return Math.abs(z-THREE.MathUtils.lerp(zs[1],zs[2],fraction))<=2.72;
  });
}

const posterTextures=new Map();
const posterLabels={
 ANATOMY:'Human skeleton',EARTH:'Earth from Apollo 17',REPTILES:'Nile crocodile',REPTILES_ALT:'Green iguana',
 MARINE_LIFE:'Life on a coral reef',FOSSILS:'Triceratops',VOLCANOES:'Mount St. Helens',
 MAMMALS:'African bush elephant',BIRDS:'Scarlet macaw',BIRDS_ALT:'Bald eagle',
 FORESTS:'Old-growth forest',FISH:'Lionfish',FLIGHT:'The Wright Flyer',BIG_CATS:'Bengal tiger',
 ENGINE:'V6 engine cutaway',BRAKE:'Disc brake'
};
async function preparePosters(){
  const base=location.protocol==='file:'?'https://chocwitmirkgames.com/games/the-museum/assets/':'assets/';
  const photos={...window.museumPosterPhotos,ENGINE:base+'v6-engine-cutaway.jpg',BRAKE:base+'disc-brake.jpg'};
  await Promise.all(Object.entries(photos).map(async ([id,source])=>{
    const photo=new Image();
    photo.src=source;
    try{await photo.decode();}catch{return;}
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=640;
    const paper=canvas.getContext('2d');
    paper.fillStyle='#eae6da';paper.fillRect(0,0,1024,640);
    paper.fillStyle='#16302f';paper.fillRect(34,31,956,474);
    const ratio=/^(ANATOMY|ENGINE|BRAKE)$/.test(id)?Math.min(956/photo.width,474/photo.height):Math.max(956/photo.width,474/photo.height);
    const w=photo.width*ratio,h=photo.height*ratio;
    paper.save();
    paper.beginPath();paper.rect(34,31,956,474);paper.clip();
    paper.drawImage(photo,512-w/2,268-h/2,w,h);
    paper.restore();
    paper.fillStyle='#245556';paper.fillRect(34,526,36,3);
    paper.fillStyle='#193031';paper.font='42px Georgia';
    paper.fillText(posterLabels[id],34,585);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    posterTextures.set(id,texture);
  }));
}

// Each move puts a frame in the gallery whose subject matches its photo.
// x and z give the wall and the bay; facing is the side of the wall the
// photo faces (+1 east, -1 west).
const posterMoves={
  // Human skeleton: Optical Illusions -> Fossils & Skeletons.
  ACCENT_VHS_ERA_ANATOMY_media_surface_01570:{x:-34,z:-157,facing:-1},
  // Bald eagle: Mammal Gallery annex -> Birds & Jungle.
  ACCENT_VHS_ERA_BIRDS_media_surface_01521:{x:-34,z:-202,facing:-1},
  // Insects & Close-Up had a bald eagle. Its frame now hangs the forest photo in Birds & Jungle.
  ACCENT_VHS_ERA_BIRDS_media_surface_01493:{x:-34,z:-234,facing:-1},
  // The lionfish photo was hidden behind a porthole tank. Pair it with the reef photo
  // across the gallery.
  ACCENT_VHS_ERA_FISH_media_surface_01486:{x:15,z:-80.75,facing:-1},
  ACCENT_VHS_ERA_MARINE_LIFE_media_surface_01479:{x:-15,z:-80.75,facing:1}
};

// Turn a photo so that it reads left to right and right side up for a visitor
// standing on the side the frame faces. The source frames were modelled with
// mixed UV directions, so each one is checked against its own geometry.
function orientPosterTexture(face,facing){
  const geometry=face.geometry,position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
  if(!position||!uv||!face.material.map)return;
  face.updateWorldMatrix(true,false);
  const index=geometry.index?[0,1,2].map(i=>geometry.index.getX(i)):[0,1,2];
  const p=index.map(i=>new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(face.matrixWorld));
  const t=index.map(i=>new THREE.Vector2().fromBufferAttribute(uv,i));
  const e1=p[1].clone().sub(p[0]),e2=p[2].clone().sub(p[0]);
  const du1=t[1].x-t[0].x,dv1=t[1].y-t[0].y,du2=t[2].x-t[0].x,dv2=t[2].y-t[0].y;
  const det=du1*dv2-du2*dv1;
  if(Math.abs(det)<1e-9)return;
  const alongU=e1.clone().multiplyScalar(dv2).addScaledVector(e2,-dv1).divideScalar(det);
  const alongV=e2.clone().multiplyScalar(du1).addScaledVector(e1,-du2).divideScalar(det);
  const up=new THREE.Vector3(0,1,0);
  const right=facing.clone().negate().cross(up);
  const flipU=alongU.dot(right)<0,flipV=alongV.dot(up)<0;
  const map=face.material.map.clone();
  map.repeat.set(flipU?-1:1,flipV?-1:1);
  map.offset.set(flipU?1:0,flipV?1:0);
  map.needsUpdate=true;
  face.material=face.material.clone();
  face.material.map=map;
  face.userData.posterOrientation={flipU,flipV};
}

function mountArt(parts,wallEntries) {
  const panels=parts.filter(part=>part.name.includes('media_surface'));
  const used=new Map();
  const reveals=[];
  museum.traverse(mesh=>{
    if(mesh.isMesh&&mesh.name.includes('SHALLOW_WALL_REVEAL'))reveals.push({mesh,box:bounds(mesh)});
  });
  for(const face of panels) {
    const original=centerOf(bounds(face));
    const topic=face.name.replace(/_media_surface_\d+$/,'');
    const group=parts.filter(part=>{
      const p=centerOf(bounds(part));
      return part.name.startsWith(topic+'_') && Math.abs(p.x-original.x)<.3 && Math.abs(p.z-original.z)<3.3;
    });
    const back=new THREE.Box3();
    for(const piece of group) back.union(bounds(piece));
    const extents=sizeOf(back);
    const scale=.76;
    const width=extents.z*scale;
    const key=topic.replace('ACCENT_VHS_ERA_','');
    const assignedPhotos={
      ACCENT_VHS_ERA_MAMMALS_media_surface_01507:'ENGINE',
      ACCENT_VHS_ERA_REPTILES_media_surface_01500:'BRAKE',
      ACCENT_VHS_ERA_BIRDS_media_surface_01493:'FORESTS',
      ACCENT_VHS_ERA_FORESTS_media_surface_01514:'MAMMALS'
    };
    if(face.name==='ACCENT_VHS_ERA_MAMMALS_media_surface_01528'){
      for(const piece of group)piece.visible=false;
      continue;
    }
    // Frames that are reused in a gallery that matches their photo.
    const move=posterMoves[face.name];
    const destination=move?new THREE.Vector3(move.x,original.y,move.z):original;
    const variant=assignedPhotos[face.name]??
      ((key==='REPTILES'&&original.x<0)||(key==='BIRDS'&&original.z< -90)?key+'_ALT':key);
    let texture=posterTextures.get(variant);
    if(!texture&&!assignedPhotos[face.name])texture=posterTextures.get(key);
    if(texture){
      face.material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false});
      face.userData.exhibitPhoto=variant;
    }else if(face.material.map){
      face.material=face.material.clone();
      face.material.map=face.material.map.clone();
      face.material.map.repeat.y*=-1;
      face.material.map.offset.y=1-face.material.map.offset.y;
    }
    let target;
    for(const {mesh,box} of wallEntries) {
      const dimensions=sizeOf(box);
      if(dimensions.x>.8 || dimensions.z<width+1.05 || dimensions.y<5 || Math.abs(centerOf(box).x-destination.x)>2)continue;
      const bayCenter=(box.min.z+box.max.z)/2;
      const z=THREE.MathUtils.clamp(move?destination.z:THREE.MathUtils.lerp(destination.z,bayCenter,.4),box.min.z+width/2+.5,box.max.z-width/2-.5);
      const shift=Math.abs(z-destination.z);
      if(used.get(mesh)?.some(entry=>Math.abs(entry.z-z)<(entry.width+width)/2+.45))continue;
      if(!target || shift<target.shift)target={mesh,box,z,shift};
    }
    if(!target) {
      for(const piece of group)piece.visible=false;
      continue;
    }
    const {mesh,box,z}=target;
    const inward=destination.x>0?-1:1;
    // Side-wing panels sit on the inner-facing side of the wing wall.
    const normal=move?.facing??(Math.abs(destination.x)>30?-inward:inward);
    const dx=normal>0?box.max.x+.006-back.min.x:box.min.x-.006-back.max.x;
    // Photos share one centre line with the episode TVs.
    const dy=2.7-centerOf(back).y;
    const mount=new THREE.Group();
    mount.name=topic;
    mount.position.copy(original);
    scene.add(mount);
    for(const piece of group)mount.attach(piece);
    mount.scale.set(1,scale,scale);
    mount.position.add(new THREE.Vector3(dx,dy,z-original.z));
    mount.updateMatrixWorld(true);
    mesh.attach(mount);
    const framed=bounds(mount);
    for(const reveal of reveals){
      const r=reveal.box;
      if(r.max.x>=framed.min.x-.3&&r.min.x<=framed.max.x+.3&&r.max.z>=framed.min.z-.12&&r.min.z<=framed.max.z+.12&&r.max.y>=framed.min.y&&r.min.y<=framed.max.y){
        reveal.mesh.removeFromParent();
      }
    }
    const entries=used.get(mesh)??[];
    entries.push({z,width});used.set(mesh,entries);
    if(face.userData.exhibitPhoto)orientPosterTexture(face,new THREE.Vector3(normal,0,0));
    diagnostics.mounted++;
  }
}


const corridorRoutes=[
 [-17,42.5,-34,41],[-15,66,-34,80],[-13,110.5,-34,122.5],
 [-23,142,-34,167.5],[-18,235.5,-34,215.5],
 [15,66,34,59],[15,88.5,34,100.5],[23,142,34,140.5],[18,235.5,34,229]
];
const necks=[[163.98,166.2],[217.8,220.02]];
const portalTrim=new THREE.MeshStandardMaterial({color:0xa5b2b9,roughness:.78});
const windowGlass=new THREE.MeshStandardMaterial({color:0x9abccc,roughness:.18,transparent:true,opacity:.26,depthWrite:false});
const convertedWindows=[];

function openingBox(portal,side,y,width,height,depth,material=solid){
  const {x,z,acrossX}=portal;
  return acrossX?block(x+side,y,z,depth,height,width,material):block(x,y,z+side,width,height,depth,material);
}

function finishPassage(portal,width,height){
  const openingWidth=portal.width+.08;
  const fillerHeight=portal.top-height+.035;
  if(fillerHeight>0)openingBox(portal,0,height+fillerHeight/2,openingWidth,fillerHeight,.56);
  const sideWidth=(openingWidth-width)/2;
  if(sideWidth>0){
    for(const direction of [-1,1]){
      const offset=direction*(width/2+sideWidth/2);
      const side=portal.acrossX?{...portal,z:portal.z+offset}:{...portal,x:portal.x+offset};
      openingBox(side,0,height/2,sideWidth,height,.59);
    }
  }
  for(const front of [-.312,.312]){
    openingBox(portal,front,height-.06,width+.09,.13,.075,portalTrim);
  }
}

function addGalleryWindow(portal){
  const sill=1.18,header=Math.min(portal.top,3.4),width=portal.width+.08;
  const support=openingBox(portal,0,sill/2,width,sill,.59);
  support.name='Gallery window sill';
  walls.push(bounds(support));
  openingBox(portal,0,(header+portal.top+.04)/2,width,Math.max(.05,portal.top-header+.04),.51);
  openingBox(portal,0,sill,width+.08,.13,.81,portalTrim);
  openingBox(portal,0,header,width,.14,.59,portalTrim);
  openingBox(portal,0,(sill+header)/2,width,header-sill,.042,windowGlass);
  for(const position of [-width/2+.055,0,width/2-.055]){
    const frame=portal.acrossX?{...portal,z:portal.z+position}:{...portal,x:portal.x+position};
    openingBox(frame,0,(sill+header)/2,.115,header-sill,.19,portalTrim);
  }
  convertedWindows.push(portal);
}

function finishGalleryOpenings(portals){
  for(const portal of portals.values()){
    const {x,z,acrossX}=portal;
    const endpoints=corridorRoutes.some(([x1,y1,x2,y2])=>
      acrossX&&((Math.abs(x-x1)<.1&&Math.abs(z+y1)<.1)||(Math.abs(x-x2)<.1&&Math.abs(z+y2)<.1))
    );
    if(endpoints){finishPassage(portal,5.44,3.8);continue;}
    if(!acrossX&&Math.abs(x)<.1&&(Math.abs(z+164)<.1||Math.abs(z+220)<.1)){
      finishPassage(portal,4.38,5.11);continue;
    }
    const dx=acrossX?.66:0,dz=acrossX?0:.66;
    if(checkCollision(x-dx,z-dz)||checkCollision(x+dx,z+dz))addGalleryWindow(portal);
  }
  // The old square side-window assemblies projected outside the circular T. rex dome.
  // Keep original arches/GLB doors; do not add rectangular glass to this curved wall.
}


// Audit and correct mirror-image photo cards ONLY when the original image plane
// is seen from its back side by a visitor standing in the nearest gallery.
// No global flip is applied to every image, preventing previously correct cards
// from being inverted.
function correctBackFacingPosterMaps(){
  const audit=[];window.museumPosterOrientation=audit;
  museum.updateMatrixWorld(true);
  museum.traverse(face=>{
    if(!face.isMesh||!face.name.includes('media_surface')||!face.material?.map||face.userData.posterOrientation)return;
    const normalAttr=face.geometry?.getAttribute('normal');
    if(!normalAttr||normalAttr.count<1)return;
    face.updateWorldMatrix(true,false);
    const c=centerOf(bounds(face));
    let closest=null,distance=Infinity;
    for(const room of rooms){
      const d=(room[1]-c.x)**2+(-room[2]-c.z)**2;
      if(d<distance){closest=room;distance=d;}
    }
    if(!closest)return;
    const outward=new THREE.Vector3(closest[1]-c.x,0,-closest[2]-c.z);
    if(outward.lengthSq()<.1)return;
    outward.normalize();
    const normal=new THREE.Vector3().fromBufferAttribute(normalAttr,0).transformDirection(face.matrixWorld).normalize();
    const facing=normal.dot(outward);
    let mirrored=false;
    if(facing<-.32){
      const material=face.material.clone();
      const tex=material.map.clone();
      tex.wrapS=THREE.RepeatWrapping;
      tex.repeat.x*=-1;
      tex.offset.x=1-tex.offset.x;
      tex.needsUpdate=true;
      material.map=tex;material.needsUpdate=true;
      face.material=material;
      mirrored=true;
    }
    audit.push({name:face.name,nearestRoom:closest[0],facing:Number(facing.toFixed(2)),mirrorCorrected:mirrored});
  });
  console.info('Museum picture orientation audit:',audit.filter(item=>item.mirrorCorrected));
}

// Extend the Marine Life gallery eastward, away from both existing doorways.
const marineLifeExpansion = 8;
function expandMarineLifeGallery() {
  museum.traverse(mesh=>{
    if(!mesh.isMesh || !/^(Museum_E_ocean_sharks_|ACCENT_East_Ocean_)/.test(mesh.name))return;
    const roomBounds=bounds(mesh);
    const eastTrim=mesh.name.startsWith('ACCENT_') && roomBounds.min.x>65.4;
    const eastStructure=/^Museum_E_ocean_sharks_(east_wall|column)_/.test(mesh.name);
    const boundary=/^Museum_E_ocean_sharks_(floor|ceiling|north_wall_R|south_wall)_/.test(mesh.name);
    const boundaryTrim=/^ACCENT_East_Ocean_(TOP_COVE|BASEBOARD)_/.test(mesh.name) &&
      roomBounds.max.x>=65.99 && roomBounds.max.x-roomBounds.min.x>1;
    let scale=1, offset=marineLifeExpansion;
    if(boundary || boundaryTrim){
      scale+=marineLifeExpansion/(roomBounds.max.x-roomBounds.min.x);
      offset=(1-scale)*roomBounds.min.x;
    }else if(!eastStructure && !eastTrim)return;
    // The imported GLB is rotated. Apply the world-space expansion in mesh coordinates.
    const worldChange=new THREE.Matrix4().makeScale(scale,1,1);
    worldChange.setPosition(offset,0,0);
    const localChange=mesh.matrixWorld.clone().invert().multiply(worldChange).multiply(mesh.matrixWorld);
    mesh.geometry=mesh.geometry.clone().applyMatrix4(localChange);
  });
}

// The model's ceilings carry glTF's default metalness of 1 and no normals, so
// with no environment map they render black. Give every gallery ceiling the
// same matte, softly lit plaster finish. The dark trims keep their look, since
// they outline the walls and doorways.
const ceilingPlaster=new THREE.MeshStandardMaterial({color:0xc9d3da,roughness:.92,metalness:0,side:THREE.DoubleSide});
function normalizeMuseumCeilings(){
  museum.traverse(mesh=>{
    if(!mesh.isMesh||!/^Museum_.*_ceiling_/.test(mesh.name))return;
    if(!mesh.geometry.hasAttribute('normal'))mesh.geometry.computeVertexNormals();
    mesh.material=ceilingPlaster;
  });
}

function prepareMuseum() {
  normalizeMuseumCeilings();
  expandMarineLifeGallery();
  const art=[];
  const wallEntries=[];
  const shared=new Map();
  const portals=new Map();
  const discard=[];
  museum.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const name=mesh.name;
    if(/^Museum_.*_lintel_/i.test(name)){
      const here=bounds(mesh),center=centerOf(here),extent=sizeOf(here);
      const acrossX=extent.x<extent.z;
      const id=center.x.toFixed(1)+','+center.z.toFixed(1);
      const existing=portals.get(id);
      if(!existing||existing.top>here.min.y){
        portals.set(id,{x:center.x,z:center.z,top:here.min.y,acrossX,width:acrossX?extent.z:extent.x});
      }
    }
    if(/^ACCENT_VHS_ERA_/.test(name)) {art.push(mesh);return;}
    mesh.userData.isAccent=/^(ACCENT|TRIM)_/.test(name);
    if(/^Museum_entry_logo_/i.test(name)){
      mesh.position.x+=4.8;mesh.updateWorldMatrix(true,false);
    }
    // The source dome contains five unfinished TV test cards.
    if(/^ORIGINAL_COLOR_TEST_CARD_PANEL_/.test(name)){
      discard.push(mesh);
      return;
    }
    // Museum_DOLPHIN_ is a rough placeholder blob that floated in the middle of Marine Life.
    // The rest are empty plinths and a low-poly pheasant left from the original layout.
    if(/^Museum_bridge_|^DOME_TO_MUSEUM_CORRIDOR_|^Museum_FISH_|^Museum_DOLPHIN_|^Museum_SKELETON_exhibit_bone/.test(name) ||
       /^Museum_(entry_logo_(base|edge)|ZONE_\d+_plinth|skeleton_(base|edge)|film_camera_(base|edge)|PHEASANT_)/.test(name)) {
      discard.push(mesh);return;
    }
    if(!/floor|_wall|_column|_base_|_plinth|CURVED_WALL/i.test(name) || mesh.userData.isAccent)return;
    const box=bounds(mesh);
    if(/^Museum_.*_floor_/.test(name))rectFloor(box);
    if(/_wall/i.test(name) && !/^DOME/.test(name)) {
      if(!mesh.geometry.hasAttribute('normal'))mesh.geometry.computeVertexNormals();
      mesh.material=solid;
      const key=[box.min.x,box.max.x,box.min.z,box.max.z].map(number=>number.toFixed(2)).join();
      const previous=shared.get(key);
      if(previous && previous.box.max.y>=box.max.y){discard.push(mesh);return;}
      if(previous)discard.push(previous.mesh);
      shared.set(key,{mesh,box});
    }
    if(box.min.y<eyeHeight && box.max.y>.23 && !/floor/i.test(name))wallEntries.push({mesh,box});
  });
  for(const mesh of discard)mesh.removeFromParent();
  const actualWalls=wallEntries.filter(({mesh})=>mesh.parent);
  for(const {mesh,box} of actualWalls){box.source=mesh;walls.push(box);}
  mountArt(art,actualWalls.filter(({mesh})=>/_wall_/i.test(mesh.name) && !/^DOME/.test(mesh.name)));
  correctBackFacingPosterMaps();

  floors.push((x,z)=>Math.hypot(x,z+192)<=26.02);
  for(const [start,end] of necks) {
    const middle=-(start+end)/2;
    const floor=block(0,-.16,middle,4.45,.31,end-start,ground);
    rectFloor(bounds(floor));
    for(const side of [-2.27,2.27])walls.push(bounds(block(side,2.6,middle,.15,5.2,end-start)));
    block(0,5.2,middle,4.65,.16,end-start);
  }
  for(const route of corridorRoutes)link(...route);
  finishGalleryOpenings(portals);
}

function checkCollision(x,z) {
  if(fly)return false;
  if(![[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]].every(([dx,dz])=>floors.some(contains=>contains(x+dx,z+dz))))return true;
  return walls.some(wall=>{
    const dx=x-THREE.MathUtils.clamp(x,wall.min.x,wall.max.x);
    const dz=z-THREE.MathUtils.clamp(z,wall.min.z,wall.max.z);
    return dx*dx+dz*dz<radius*radius;
  });
}

function movePlayer(move) {
  const steps=Math.max(1,Math.ceil(move.length()/.14));
  const dx=move.x/steps,dz=move.z/steps;
  for(let i=0;i<steps;i++){
    if(!checkCollision(player.position.x+dx,player.position.z))player.position.x+=dx;
    if(!checkCollision(player.position.x,player.position.z+dz))player.position.z+=dz;
  }
}

const placements = [
  {id:'triceratops',x:-55,y:.05,z:-171,length:6, rotation:.55},
  {id:'shepherd',x:-55,y:.02,z:-44,length:1.56,rotation:1.1,naturalSize:true,animated:true},
  // Extra animal and vehicle models are added to this list when source files are available.
  ...EXTRA_MODELS
];

const walkSpeed=5.2, runSpeed=9.0;
const ceilingHeights=[9,9,11,13,10,10,17,21,11,10,15,13,12,13,13,11,12,12,20,12];
const ceilingSpeakers=rooms.map(([,x,depth],i)=>new THREE.Vector3(x,ceilingHeights[i]-.45,-depth));
const listenerPosition=new THREE.Vector3(),listenerForward=new THREE.Vector3(),listenerUp=new THREE.Vector3();
const audioContext=window.AudioContext?new AudioContext():null;
const speaker=audioContext?.createPanner();
const roomTone=audioContext?.createBiquadFilter();
const walkingAudio=new Audio();
walkingAudio.loop=true;
walkingAudio.preservesPitch=true;
let walkingSoundPending=null;
let activeSpeaker=null;
if(speaker){
  speaker.panningModel='HRTF';
  speaker.distanceModel='inverse';
  speaker.refDistance=8;
  speaker.rolloffFactor=.72;
  roomTone.type='lowpass';
  roomTone.frequency.value=2400;
  roomTone.Q.value=.28;
  roomTone.connect(speaker).connect(audioContext.destination);
}

async function readAudio(id){
  const data=await assetScript(id);
  delete exhibits[id];
  return unpack(data);
}
async function prepareAudio(){
  if(!audioContext)return;
  const results=await Promise.allSettled([
    readAudio('steps-audio'),
    readAudio('flute-audio')
  ]);
  if(results[0].status==='fulfilled'){
    walkingAudio.src=URL.createObjectURL(new Blob([results[0].value],{type:'audio/mpeg'}));
    const walkingGain=audioContext.createGain();
    walkingGain.gain.value=.65;
    audioContext.createMediaElementSource(walkingAudio).connect(walkingGain).connect(audioContext.destination);
  }
  if(results[1].status==='fulfilled'){
    flute.src=URL.createObjectURL(new Blob([results[1].value],{type:'audio/mpeg'}));
    audioContext.createMediaElementSource(flute).connect(roomTone);
  }
}

function updateFootsteps(distance,running){
  if(distance<=0||document.hidden){
    if(!walkingAudio.paused)walkingAudio.pause();
    return;
  }
  walkingAudio.playbackRate=running?1.22:1;
  if(walkingAudio.paused&&!walkingSoundPending){
    walkingSoundPending=walkingAudio.play().catch(()=>{}).finally(()=>{walkingSoundPending=null;});
  }
}
window.addEventListener('blur',()=>updateFootsteps(0,false));

function updateRoomSound(camera){
  if(!speaker||audioContext.state!=='running')return;
  camera.updateWorldMatrix(true,false);
  camera.getWorldPosition(listenerPosition);
  camera.getWorldDirection(listenerForward);
  listenerUp.set(0,1,0).transformDirection(camera.matrixWorld);
  const {listener,currentTime:now}=audioContext;
  const p=listenerPosition;
  listener.positionX.value=p.x;listener.positionY.value=p.y;listener.positionZ.value=p.z;
  listener.forwardX.value=listenerForward.x;listener.forwardY.value=listenerForward.y;listener.forwardZ.value=listenerForward.z;
  listener.upX.value=listenerUp.x;listener.upY.value=listenerUp.y;listener.upZ.value=listenerUp.z;
  let closest=ceilingSpeakers[0],distance=Infinity;
  for(const point of ceilingSpeakers){
    const horizontal=(p.x-point.x)**2+(p.z-point.z)**2;
    if(horizontal<distance){closest=point;distance=horizontal;}
  }
  if(closest===activeSpeaker)return;
  activeSpeaker=closest;
  speaker.positionX.setTargetAtTime(closest.x,now,.085);
  speaker.positionY.setTargetAtTime(closest.y,now,.085);
  speaker.positionZ.setTargetAtTime(closest.z,now,.085);
}

const habitatRock=new THREE.IcosahedronGeometry(.55,0);
const habitatBlade=new THREE.ConeGeometry(.10,.85,5);
const tankStyles=[
  {label:'SCHOOLING FISH', habitat:'Open water', sand:0x9ca98f, stone:0x556f70, plants:0x428888, back:0x123943, light:0x80ccd0},
  {label:'CORAL REEF FISH', habitat:'Coral reef', sand:0xc7aa80, stone:0x9b686b, plants:0xd38e67, back:0x153d55, light:0x83dbe1},
  {label:'LIONFISH', habitat:'Rocky reef', sand:0xbbac98, stone:0x53617c, plants:0x8a637f, back:0x19344b, light:0xa1c7f6},
  {label:'GOLIATH TIGERFISH', habitat:'Congo River', sand:0x91765a, stone:0x655c47, plants:0x667747, back:0x263d32, light:0xc3d394}
];

function addTankHabitat(x,z,index){
  const {label,habitat,sand,stone,plants,back,light}=tankStyles[index];
  const viewingSide=x<0?1:-1;
  const material=color=>new THREE.MeshStandardMaterial({color,roughness:.87});
  block(x,.91,z,5.42,.13,7.61,material(sand));
  block(x-viewingSide*2.69,2.05,z,.07,2.4,7.57,material(back));
  const rockMaterial=material(stone),plantMaterial=material(plants);
  for(let i=0;i<8;i++){
    const rock=new THREE.Mesh(habitatRock,rockMaterial);
    rock.position.set(x-viewingSide*(1.12+(i%3)*.43),1.01+(i%3)*.06,z+(i-3.5)*.95);
    rock.rotation.set(i*.43,i*.72,i*.35);
    rock.scale.set(.82+(i%3)*.16,.54+(i%4)*.16,1.1);
    scene.add(rock);
  }
  for(let cluster=0;cluster<3;cluster++){
    for(let blade=0;blade<4;blade++){
      const sprig=new THREE.Mesh(habitatBlade,plantMaterial);
      const height=(index===0?.46:.70)+(blade%3)*.19;
      sprig.position.set(x-viewingSide*(1.3+blade*.21),.97+height*.34,z+(cluster-1)*2.6+blade*.13);
      sprig.scale.y=height;
      sprig.rotation.x=(blade-1.5)*.28;
      scene.add(sprig);
    }
  }
  const tankGlow=new THREE.PointLight(light,14,6,2);
  tankGlow.position.set(x,3.03,z);scene.add(tankGlow);
  const droplets=new THREE.BufferGeometry();
  const positions=new Float32Array(15);
  droplets.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const bubbles=new THREE.Points(droplets,new THREE.PointsMaterial({color:light,size:.055,transparent:true,opacity:.66,depthWrite:false}));
  bubbles.position.set(x-viewingSide*1.1,0,z+2.2);bubbles.frustumCulled=false;scene.add(bubbles);
  animatedExhibits.push(t=>{
    for(let i=0;i<5;i++){
      positions[i*3]=Math.sin(t*1.4+i)*.12;
      positions[i*3+1]=1.03+((t*.57+i*.38)%1.98);
      positions[i*3+2]=i*.09;
    }
    droplets.attributes.position.needsUpdate=true;
  });

  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#102e3a';ctx.fillRect(0,0,768,160);
  ctx.fillStyle='#91c5c4';ctx.fillRect(0,0,768,5);
  ctx.textAlign='center';ctx.fillStyle='#e8f0e9';ctx.font='bold 44px Georgia';
  ctx.fillText(label,384,76);
  ctx.fillStyle='#b4d1d3';ctx.font='31px sans-serif';ctx.fillText(habitat,384,124);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(3.15,.66),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  plaque.position.set(x+viewingSide*2.81,3.65,z);
  plaque.rotation.y=viewingSide*Math.PI/2;scene.add(plaque);
}

function tank(x,z,index) {
  block(x,.42,z,5.6,.84,7.8,water);
  block(x,3.28,z,5.65,.16,7.85,water);
  for(const side of [-1,1]){
    block(x+side*2.8,2.05,z,.075,2.45,7.8,glass);
    block(x,2.05,z+side*3.9,5.6,2.45,.075,glass);
  }
  walls.push(bounds(block(x,.62,z,5.55,1.24,7.75,glass)));
  addTankHabitat(x,z,index);
}

async function unpack(value) {
  const bytes=new Uint8Array(value.length*3/4);
  let at=0;
  for(let i=0;i<value.length;i+=262144){
    const chunk=atob(value.slice(i,i+262144));
    for(let j=0;j<chunk.length;j++)bytes[at++]=chunk.charCodeAt(j);
  }
  const blob=new Blob([bytes.subarray(0,at)]);
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

const exhibits=Object.create(null);
window.museumAsset=(id,data)=>{exhibits[id]=data;};
function assetScript(id) {
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src=(location.protocol==='file:'?'https://chocwitmirkgames.com/games/the-museum/assets/':'assets/')+id+'.js';
    tag.onload=()=>{tag.remove(); if(exhibits[id])resolve(exhibits[id]);else reject(Error(id+' asset is empty'));};
    tag.onerror=()=>{tag.remove();reject(Error(id+' asset file is unavailable'));};
    document.head.append(tag);
  });
}

async function loadExhibits(loader) {
  tanks.forEach(([x,z],index)=>tank(x,z,index));
  const fish=tankFish.flatMap((group,index)=>group.map(([id,x,y,z,length])=>({
    id,x:tanks[index][0]+x,y,z:tanks[index][1]+z,length,swim:true,animated:id==='school'
  })));
  for(const spec of [...placements,...fish]) {
    $('progress').textContent='Installing '+spec.id+' exhibit…';
    try {
      const data=await unpack(await assetScript(spec.id));
      delete exhibits[spec.id];
      const file=await loader.parseAsync(data,'');
      const model=file.scene;
      if(!spec.naturalSize)model.rotation.y=spec.rotation??0;
      model.updateMatrixWorld(true);
      const original=bounds(model);
      const dimensions=sizeOf(original);
      const factor=spec.length/Math.max(dimensions.x,dimensions.y,dimensions.z);
      if(!Number.isFinite(factor))throw Error('model has no bounds');
      const middle=centerOf(original);
      model.scale.multiplyScalar(factor);
      model.position.set(-middle.x*factor,-original.min.y*factor,-middle.z*factor);
      const stand=new THREE.Group();
      stand.name='Exhibit_'+spec.id;
      stand.position.set(spec.x,spec.y,spec.z);
      if(spec.naturalSize)stand.rotation.y=spec.rotation??0;
      stand.add(model);
      scene.add(stand);
      exhibitGroups.push(stand);
      if(spec.y<.1 && !spec.swim){
        const collider=bounds(stand);if(collider.max.y>.25)walls.push(collider);
      }
      if(spec.animated && file.animations.length) {
        const mixer=new THREE.AnimationMixer(model);
        const clip=file.animations.find(clip=>/idle|swim/i.test(clip.name))??file.animations[0];
        mixer.clipAction(clip).play();
        animatedExhibits.push((time,dt)=>mixer.update(dt));
      }
      if(spec.swim)animatedExhibits.push(time=>{
        const phase=time*.38+spec.x*.09+spec.z*.08;
        stand.position.set(spec.x+.49*Math.cos(phase),spec.y+.14*Math.sin(phase*1.5),spec.z+.65*Math.sin(phase));
        stand.rotation.y=Math.atan2(-.49*Math.sin(phase),.65*Math.cos(phase));
      });
      if(spec.hide){
        const deprecated=[];
        museum.traverse(mesh=>{if(spec.hide.test(mesh.name))deprecated.push(mesh);});
        for(const mesh of deprecated){mesh.visible=false;const old=walls.findIndex(box=>box.source===mesh);if(old>=0)walls.splice(old,1);}
      }
      if(!diagnostics.assets.includes(spec.id))diagnostics.assets.push(spec.id);
    }catch(error){
      diagnostics.failed.push(spec.id);
      console.error(error);
    }
  }
}



const tankFish=[
  [
    ['school', .5,1.66,.25,1.35],['school',-.65,1.4,-1.3,1.18],
    ['school',-.5,1.85,1.4,1.1],['school',.9,1.2,1.8,1.05],
    ['school',.2,2.15,-2,.92],['school',.45,1.65,-2.6,.87],
    ['school',-.6,1.2,-.25,.95]
  ],
  [
    ['butterflyfish',0,1.42,.16,1.55],['butterflyfish',-.35,1.7,-1.82,1.22],
    ['clownfish',.4,1.18,2.15,1.64],['triggerfish',.15,1.7,-2.46,1.45]
  ],
  [['lionfish',0,1.3,0,2.1]],
  [['tigerfish',0,1.3,0,3.1]]
];

const aquariumCamera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.06,1000);
const tanks=[
  [-11.93,-95.8,'Schooling fish','Moving as a group can make it harder for a predator to single out one fish.'],
  [11.93,-95.8,'Coral reef fish','Many reef butterflyfish have a dark stripe across the eye, which makes the eye harder to spot.'],
  [62.93+marineLifeExpansion,-46,'Lionfish','Lionfish spread their broad fins to corner prey. Native to the Indo-Pacific, they are invasive on many Atlantic reefs.'],
  [62.93+marineLifeExpansion,-57,'Goliath tigerfish','This large freshwater predator lives in the Congo River basin and has prominent interlocking teeth.']
];
let aquariumActive=false,tankIndex=0;
const flute=new Audio('assets/Filtered Flute.mp3');
flute.loop=true;
flute.volume=.52;
function viewTank(){
  const [x,z,title,fact]=tanks[tankIndex];
  aquariumCamera.aspect=innerWidth/innerHeight;
  aquariumCamera.updateProjectionMatrix();
  aquariumCamera.position.set(x+(x>45?-7.3:(x<0?7.3:-7.3)),2.45,z+1.5);
  aquariumCamera.lookAt(x,1.95,z);
  $('tankTitle').textContent=title;
  $('tankHabitat').textContent=tankStyles[tankIndex].habitat;
  $('tankFact').textContent=fact;
}
function closeAquarium(){
  aquariumActive=false;
  document.body.classList.remove('aquarium');
  $('aquariumPanel').style.display='none';
  keys.clear();
}
function openAquarium(preferredTank){
  if(!ready)return;
  document.exitPointerLock?.();
  keys.clear();
  tankIndex=preferredTank??tanks.map(([x,z],index)=>({index,d:Math.hypot(player.position.x-x,player.position.z-z)})).sort((a,b)=>a.d-b.d)[0].index;
  aquariumActive=true;
  document.body.classList.add('aquarium');
  $('aquariumPanel').style.display='block';
  viewTank();
};
$('aquariumButton').onclick=()=>openAquarium();
$('nextTank').onclick=()=>{tankIndex=(tankIndex+1)%tanks.length;viewTank();};
$('quietTank').onclick=()=>{
  $('tankFact').hidden=!$('tankFact').hidden;
  $('quietTank').textContent=$('tankFact').hidden?'SHOW FACT':'HIDE FACT';
};
let musicEnabled=true,episodeMusicSuppressed=false;
const musicButtons=[$('musicButton'),$('tankSound')];
function syncMusicButtons(){
  for(const button of musicButtons){
    button.textContent=flute.paused?'MUSIC OFF':'MUSIC ON';
    button.setAttribute('aria-pressed',String(!flute.paused));
  }
}
function startMusic(){
  if(!ready)return;
  audioContext?.resume().catch(()=>{});
  if(musicEnabled&&!episodeMusicSuppressed&&flute.paused)flute.play().catch(syncMusicButtons);
}
function toggleMusic(){
  musicEnabled=!musicEnabled;
  if(musicEnabled)startMusic();
  else flute.pause();
  syncMusicButtons();
}
for(const button of musicButtons)button.onclick=toggleMusic;
flute.addEventListener('playing',syncMusicButtons);
flute.addEventListener('pause',syncMusicButtons);
window.addEventListener('pointerdown',event=>{
  if(!musicButtons.includes(event.target))startMusic();
},{capture:true});
window.addEventListener('keydown',startMusic,{capture:true});
$('exitTank').onclick=closeAquarium;
document.addEventListener('keydown',event=>{
  if(!aquariumActive)return;
  if(event.code==='Escape')closeAquarium();
  event.stopImmediatePropagation();
},true);
window.addEventListener('resize',()=>{if(aquariumActive)viewTank();});

const discoveryEntries=[
  ['Bengal tiger',-4.6,1.75,-40,'A tiger’s stripe pattern is unique. The stripes break up its outline among grasses and shadows.'],
  ['Macaw',5.5,2.5,-43,'A macaw’s hooked bill cracks hard nuts. Two toes point forward and two point back, making it easier to grip branches.'],
  ['Biplane',4.6,1.7,-67,'Early aircraft often stacked two wings to get more wing area in a compact span. Struts and bracing wires helped hold the wings in shape.'],
  ['Aquarium',-8.75,1.85,-95.8,'Watch fish swim up close and switch between four tanks.',0],
  ['Coral reef fish',8.75,1.85,-95.8,'Look for the dark stripe near the eye. That marking can make the fish’s real eye harder to spot.',1],
  ['Sports car',5,1.7,-138,'A low, wide body helps a sports car manage airflow and keep its center of gravity low.'],
  ['T. rex',5,1.8,-180,'Large areas of muscle attachment on the skull helped T. rex deliver a powerful bite. Its teeth could break bone.'],
  ['German Shepherd',-54,1.7,-43,'The breed grew out of regional German herding dogs. Max von Stephanitz began formalizing the breed in the late 1800s.'],
  ['Guard hairs and undercoat',-56,1.65,-50,'A German Shepherd has two layers of fur. The outer guard hairs are coarser, while the soft undercoat helps insulate the dog.'],
  ['From pastures to search teams',-47,1.65,-47,'German Shepherds were bred for farm and herding work. Today some train for search and rescue, guide work, or other jobs that involve working closely with a person.'],
  ['Elephant',-47,1.75,-79,'An elephant uses its trunk for breathing, smelling, drinking, and handling objects. The trunk contains muscle, with no bones.'],
  ['Lionfish',tanks[2][0]-3.18,1.85,-46,'The long spines contain venom and help protect the lionfish from predators.',2],
  ['Goliath tigerfish',tanks[3][0]-3.18,1.85,-57,'This freshwater hunter comes from the Congo basin. Look for its prominent interlocking teeth.',3],
  ['Crocodile',50,1.65,-90,'A crocodile’s eyes and nostrils sit high on its head, so it can watch and breathe while most of its body is underwater.'],
  ['Triceratops',-52,1.75,-170,'Triceratops means three-horned face. Its beak cropped plants, which rows of teeth then processed.'],
  ['Eagle',-51,2.0,-221,'Broad wings help an eagle soar. Rising columns of warm air can let it gain altitude with little flapping.']
];
const discoveryMarkers=[];
const discoveries=new Set();
let discoveryTarget=null, discoveryOpen=false, usingPad=false;
let padIndex=null, pressedButtons=[],mapSelection=0;
let inputX=0,inputZ=0;
const viewDirection=new THREE.Vector3(), markerDirection=new THREE.Vector3(), markerRay=new THREE.Ray();
const promptPanel=$('discoveryPrompt');

function installDiscoveries(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#101e29';ctx.strokeStyle='#eee0ac';ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(48,48,34,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.font='bold 49px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff2cc';
  ctx.fillText('i',48,50);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false});
  for(const [title,x,y,z,description,tank,episode] of discoveryEntries){
    const sprite=new THREE.Sprite(material);
    sprite.position.set(x,y,z);
    sprite.scale.set(.54,.54,1);sprite.visible=false;
    scene.add(sprite);
    discoveryMarkers.push({title,description,tank,sprite,episode});
  }
}

function findDiscovery(){
  let best=null;
  let score=0;
  if(ready&&!fly&&!aquariumActive&&!discoveryOpen&&!menuOpen()&&!episodeOpen){
    cam.updateWorldMatrix(true,false);
    cam.getWorldDirection(viewDirection);
    for(const exhibit of discoveryMarkers){
      markerDirection.subVectors(exhibit.sprite.position,player.position);
      const distance=markerDirection.length();
      if(distance>7.5)continue;
      markerDirection.normalize();
      const facing=viewDirection.dot(markerDirection);
      if(facing<.55)continue;
      markerRay.set(player.position,markerDirection);
      const occluded=walls.some(box=>box.source&&/_wall/i.test(box.source.name)&&markerRay.intersectBox(box,occlusionPoint)&&occlusionPoint.distanceTo(player.position)<distance-.12);
      if(occluded)continue;
      exhibit.sprite.visible=true;
      const rank=facing-distance*.025;
      if(distance<=4.2&&facing>.77&&rank>score){best=exhibit;score=rank;}
    }
  }
  discoveryTarget=best;
  promptPanel.hidden=!best;
  if(best){
    const input=usingPad?'A':'E';
    const caption=input+'  ·  '+(discoveries.has(best.title)?'Read again':'Discover')+' '+best.title;
    if(promptPanel.textContent!==caption)promptPanel.textContent=caption;
  }
}
const occlusionPoint=new THREE.Vector3();

function openDiscovery(){
  if(!discoveryTarget||discoveryOpen)return;
  const item=discoveryTarget;
  if(item.episode){openMuseumEpisode(item.episode);return;}
  discoveries.add(item.title);
  inputX=inputZ=0;
  keys.clear();
  document.exitPointerLock?.();
  discoveryOpen=true;
  $('discoveryTitle').textContent=item.title;
  $('discoveryText').textContent=item.description;
  $('discoveryView').hidden=item.tank===undefined;
  $('discoveryView').onclick=()=>{closeDiscovery();openAquarium(item.tank);};
  $('discoveryClose').textContent=usingPad?'B · Continue':'Continue';
  $('discoveryView').textContent=usingPad?'A · View tank':'View tank';
  $('discoveryCard').hidden=false;
}
function closeDiscovery(){
  discoveryOpen=false;
  $('discoveryCard').hidden=true;
  keys.clear();
}
$('discoveryClose').onclick=closeDiscovery;
promptPanel.onclick=openDiscovery;

function menuOpen(){
  return $('help').style.display==='flex'||$('mapWrap').style.display==='block';
}
function stick(x=0,y=0,deadZone=.18){
  const magnitude=Math.hypot(x,y);
  const strength=Math.min(1,Math.max(0,(magnitude-deadZone)/(1-deadZone)));
  if(!strength)return [0,0];
  return [x/magnitude*strength,y/magnitude*strength];
}

function showMapSelection(){
  $('mapHint').textContent='D-pad · '+rooms[mapSelection][0]+'   A · Travel   B · Close';
}
function controllerInput(dt){
  let pads;
  try{pads=Array.from(navigator.getGamepads?.()??[]);}catch{pads=[];}
  const pad=pads.find(candidate=>candidate?.connected&&candidate.index===padIndex)??pads.find(candidate=>candidate?.connected&&candidate.mapping==='standard');
  if(!pad){padIndex=null;pressedButtons=[];return [0,0,0,0,false];}
  if(padIndex!==pad.index){padIndex=pad.index;pressedButtons=[];}
  const buttons=pad.buttons.map(button=>button.pressed);
  const tapped=index=>buttons[index]&&!pressedButtons[index];
  const [x,y]=stick(pad.axes[0],pad.axes[1]);
  const [lookX,lookY]=stick(pad.axes[2],pad.axes[3],.16);
  if(buttons.some(Boolean)||Math.abs(x)+Math.abs(y)+Math.abs(lookX)+Math.abs(lookY)>.05)usingPad=true;
  if(!ready){
    if(tapped(0)&&!$('enter').disabled)$('enter').click();
  }else if(episodeOpen){
    if(tapped(1))closeMuseumEpisode();
    else if(tapped(2))showEpisodeDirectory();
    else if(episodeDialog?.querySelector('[data-episode-directory]')?.hidden===false){
      if(tapped(12)||tapped(14)){episodeSelection=(episodeSelection+episodeLibrary.length-1)%episodeLibrary.length;updateEpisodeSelection();}
      if(tapped(13)||tapped(15)){episodeSelection=(episodeSelection+1)%episodeLibrary.length;updateEpisodeSelection();}
      if(tapped(0))openMuseumEpisode(episodeLibrary[episodeSelection]);
    }else if(tapped(0))activateEpisodePlayback();
  }else if(aquariumActive){
    if(tapped(1))closeAquarium();
    if(tapped(0)||tapped(5))$('nextTank').click();
    if(tapped(2))$('quietTank').click();
    if(tapped(3))toggleMusic();
  }else if(discoveryOpen){
    if(tapped(1))closeDiscovery();
    else if(tapped(0)){
      if($('discoveryView').hidden)closeDiscovery();
      else $('discoveryView').click();
    }
  }else if(menuOpen()){
    if($('mapWrap').style.display==='block'){
      if(tapped(12)||tapped(13)){
        mapSelection=(mapSelection+(tapped(12)?-1:1)+rooms.length)%rooms.length;
        showMapSelection();
      }
      if(tapped(0)){teleport(rooms[mapSelection]);toggleMap();}
    }
    if(tapped(1)||tapped(8)||tapped(9)){
      if($('help').style.display==='flex')toggleHelp();
      if($('mapWrap').style.display==='block')toggleMap();
    }
  }else{
    if(tapped(0))openDiscovery();
    if(tapped(8)){toggleMap();showMapSelection();}
    if(tapped(2))showEpisodeDirectory();
    if(tapped(3))toggleMusic();
    if(tapped(9))toggleHelp();
    yaw-=lookX*Math.abs(lookX)*2.25*dt;
    pitch=THREE.MathUtils.clamp(pitch-lookY*Math.abs(lookY)*1.7*dt,-1.52,1.52);
    if(lookX||lookY)applyCamera();
  }
  pressedButtons=buttons;
  return [x,y,Number(buttons[5]),Number(buttons[4]),Boolean(buttons[10])];
}

document.addEventListener('keydown',event=>{
  if(aquariumActive)return;
  if(!['KeyE','Escape'].includes(event.code)){usingPad=false;return;}
  if(event.repeat)return;
  if(discoveryOpen){
    if(event.code==='Escape'||event.code==='KeyE')closeDiscovery();
  }else if(event.code==='KeyE'){
    usingPad=false;
    openDiscovery();
  }
});
window.addEventListener('pointerdown',()=>{usingPad=false;});


// STAGED MUSEUM UPGRADES — source-of-truth: working GitHub museum (Nov 28).
// Intentionally installed after existing real animal models; never replaces them.
function installStageOneMuseumUpgrades() {
  const results={pedestals:0,groundedVolcano:false,corridorLights:0,jellyfish:0};
  window.museumUpgradeStatus=results;
  const neutral=new THREE.MeshStandardMaterial({color:0xd5dce0,roughness:.82});
  const edge=new THREE.MeshStandardMaterial({color:0xa0b4bd,roughness:.58});
  // Match low supporting platforms to the ACTUAL imported models. Flight exhibits stay suspended.
  const heights={triceratops:.32,shepherd:.18,elephant:.33,crocodile:.25,'sports-car':.28};
  for(const stand of exhibitGroups) {
    const id=stand.name.replace(/^Exhibit_/,'');
    const h=heights[id];
    if(h==null)continue;
    stand.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(stand);
    if(box.isEmpty())continue;
    const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    if(![size.x,size.z,center.x,center.z,box.min.y].every(Number.isFinite))continue;
    if(size.x>12||size.z>12)continue;
    const width=THREE.MathUtils.clamp(size.x+.55,1.3,9.5);
    const depth=THREE.MathUtils.clamp(size.z+.55,1.3,9.5);
    const base=block(center.x,h/2,center.z,width,h,depth,neutral);
    base.name='STAGED_Pedestal_'+id;
    block(center.x,h+.015,center.z,width+.05,.045,depth+.05,edge).name='STAGED_PedestalTrim_'+id;
    stand.position.y+=h+.052-box.min.y;
    stand.updateMatrixWorld(true);
    // The new plinth is an obstacle for the visitor, not a floor.
    walls.push(bounds(base));
    results.pedestals++;
  }
  // Ground the source geology cone and lava by moving their shared WORLD-space bounds.
  const mountain=[];
  museum.traverse(mesh=>{if(mesh.isMesh&&/^Museum_VOLCANO_(cone|lava)_/i.test(mesh.name)) mountain.push(mesh);});
  if(mountain.length) {
    const box=new THREE.Box3();
    mountain.forEach(mesh=>box.union(bounds(mesh)));
    const raise=.025-box.min.y;
    if(Number.isFinite(raise)&&Math.abs(raise)>.03) {
      const holder=new THREE.Group();holder.name='STAGED_GroundedVolcano';scene.add(holder);
      for(const mesh of mountain)holder.attach(mesh);
      holder.position.y+=raise;
      results.groundedVolcano=true;
    }
  }
  // Subdued museum light with soft proximity-activated ceiling fixtures, no flashing.
  const hemi=scene.children.find(obj=>obj.isHemisphereLight);
  const sun=scene.children.find(obj=>obj.isDirectionalLight);
  if(hemi)hemi.intensity=Math.min(hemi.intensity,2.75);
  if(sun)sun.intensity=Math.min(sun.intensity,1.8);
  const discs=new THREE.CylinderGeometry(.44,.44,.065,20);
  const lamps=[];
  const ceilings=[];
  const carFloor=museum.getObjectByName('Museum_06_sports_car_atrium_floor_000');
  const atriumBounds=carFloor?bounds(carFloor):null;
  museum.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible||!/ceiling|roof/i.test(mesh.name))return;
    const box=bounds(mesh),size=sizeOf(box);
    if(box.min.y>3&&size.x>3&&size.z>3)ceilings.push(box);
  });
  const palette=[0xa3cff2,0xc9b9d5,0xb4d5ee,0xdcc6b0];
  function fixture(x,y,z,n) {
    const inAtrium=atriumBounds&&x>=atriumBounds.min.x&&x<=atriumBounds.max.x&&
      z>=atriumBounds.min.z&&z<=atriumBounds.max.z;
    if(inAtrium)return;
    const overhead=ceilings.filter(box=>x>=box.min.x&&x<=box.max.x&&z>=box.min.z&&z<=box.max.z);
    if(!overhead.length)return;
    const ceiling=Math.min(...overhead.map(box=>box.min.y));
    const material=new THREE.MeshBasicMaterial({color:0x263f53,toneMapped:false});
    const mesh=new THREE.Mesh(discs,material);
    mesh.position.set(x,ceiling-.0325,z);mesh.name='STAGED_ProximityLight';scene.add(mesh);
    const lamp=new THREE.PointLight(palette[n%palette.length],0,11,2);
    lamp.position.set(x,y-.22,z);scene.add(lamp);
    lamps.push({mesh,lamp,x,z,power:0});
    results.corridorLights++;
  }
  for(let i=0;i<14;i++)fixture(0,7.75,-12-i*10,i);
  for(const x of [-49,49])for(let i=0;i<5;i++)fixture(x,8.65,-43-i*39,i+(x>0?1:0));
  animatedExhibits.push((t,dt)=>{
    const px=player.position.x,pz=player.position.z;
    for(const l of lamps) {
      const range=Math.hypot(px-l.x,pz-l.z);
      const target=THREE.MathUtils.clamp((19-range)/14,0,1);
      l.power=THREE.MathUtils.lerp(l.power,target,Math.min(1,dt*2.3));
      l.lamp.intensity=2.0*l.power;
      l.mesh.material.color.setRGB(.17+.3*l.power,.23+.39*l.power,.3+.52*l.power);
    }
    // Aquarium and astronomy are darker only when occupied; display lamps remain active.
    const quiet=aquariumActive||Math.hypot(px-49,pz+43)<15||Math.hypot(px-49,pz+184)<15;
    if(hemi)hemi.intensity=THREE.MathUtils.lerp(hemi.intensity,quiet?2.45:2.75,Math.min(1,dt*.9));
    if(sun)sun.intensity=THREE.MathUtils.lerp(sun.intensity,quiet?1.55:1.8,Math.min(1,dt*.9));
  });
  installCeilingJellyfish(results);
  console.info('Eyewitness staged improvements',results);
}


// Hanging jellyfish across the whole Marine Life ceiling, in the spirit of the
// teal suspended sculpture at Indianapolis International Airport: hundreds of
// curved, perforated teal pieces on fine cables at staggered heights, drifting
// in one general direction like a school.
function installCeilingJellyfish(results){
  const room={minX:34,maxX:66+marineLifeExpansion,minZ:-81,maxZ:-37,ceiling:12.98};
  const inset=1.6,spacing=2.45,lowest=5.9,highest=11.4;
  // Seeded random numbers keep the layout the same on every visit.
  let seed=20261214;
  const random=()=>((seed=Math.imul(seed^seed>>>15,2246822519)^Math.imul(seed^seed>>>13,3266489917))>>>0)/4294967296;

  // One piece: a long, cupped, pointed blade whose ends sweep upward and whose
  // cross-section twists along its length, like a drifting jellyfish bell.
  const across=10,along=30,positions=[],uvs=[],indices=[];
  for(let i=0;i<=along;i++){
    const u=i/along*2-1,width=.46*Math.pow(Math.max(0,1-u*u),.7);
    const twist=.55*u,lift=.42*u*u+.08*u*u*u;
    for(let j=0;j<=across;j++){
      const v=j/across*2-1,side=v*width,cup=-.5*v*v*width;
      positions.push(u*1.55,lift+cup*Math.cos(twist)-side*Math.sin(twist),cup*Math.sin(twist)+side*Math.cos(twist));
      uvs.push(i/along*3.5,j/across);
    }
  }
  for(let i=0;i<along;i++)for(let j=0;j<across;j++){
    const a=i*(across+1)+j,b=a+across+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  shape.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  shape.setIndex(indices);shape.computeVertexNormals();

  // Perforated metal: a fine grid of holes cut out with alphaTest.
  const holes=document.createElement('canvas');holes.width=holes.height=64;
  const paint=holes.getContext('2d');
  paint.fillStyle='#fff';paint.fillRect(0,0,64,64);paint.fillStyle='#000';
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    paint.beginPath();paint.arc(8+x*16+(y%2)*8,8+y*16,3.3,0,Math.PI*2);paint.fill();
  }
  const perforation=new THREE.CanvasTexture(holes);
  perforation.wrapS=perforation.wrapT=THREE.RepeatWrapping;perforation.repeat.set(5,2);
  const metal=new THREE.MeshStandardMaterial({
    color:0xffffff,emissive:0x0b4f57,emissiveIntensity:.35,metalness:.45,roughness:.32,
    side:THREE.DoubleSide,alphaMap:perforation,alphaTest:.5
  });

  const spots=[];
  for(let x=room.minX+inset;x<=room.maxX-inset+.01;x+=spacing){
    for(let z=room.minZ+inset;z<=room.maxZ-inset+.01;z+=spacing){
      spots.push({x:x+(random()-.5)*1.3,z:z+(random()-.5)*1.3});
    }
  }
  const pieces=new THREE.InstancedMesh(shape,metal,spots.length),tint=new THREE.Color();
  pieces.name='STAGED_HangingJellyfish';
  const cables=[],drift=[];
  const matrix=new THREE.Matrix4(),turn=new THREE.Quaternion(),euler=new THREE.Euler(),scale=new THREE.Vector3(),where=new THREE.Vector3();
  spots.forEach(spot=>{
    // Heights rise and fall in slow waves across the room, like a moving school.
    const wave=.5+.5*Math.sin(spot.x*.21+spot.z*.17)*Math.cos(spot.z*.11);
    const y=lowest+(highest-lowest)*(.15+.7*wave)+(random()-.5)*1.1;
    const size=.75+random()*.5;
    const piece={x:spot.x,y,z:spot.z,size,yaw:-.55+(random()-.5)*.7,pitch:(random()-.5)*.28,roll:(random()-.5)*.35,phase:random()*Math.PI*2};
    drift.push(piece);
    pieces.setColorAt(drift.length-1,tint.setHSL(.5+(random()-.5)*.035,.62+random()*.15,.36+random()*.1));
    cables.push(spot.x,room.ceiling,spot.z,spot.x,y+.2*size,spot.z);
  });
  function place(t){
    drift.forEach((piece,index)=>{
      euler.set(piece.roll+Math.sin(t*.21+piece.phase)*.05,piece.yaw+Math.sin(t*.09+piece.phase)*.07,piece.pitch);
      turn.setFromEuler(euler);
      scale.setScalar(piece.size);
      matrix.compose(where.set(piece.x,piece.y+Math.sin(t*.25+piece.phase)*.06,piece.z),turn,scale);
      pieces.setMatrixAt(index,matrix);
    });
    pieces.instanceMatrix.needsUpdate=true;
  }
  place(0);
  pieces.computeBoundingSphere();
  scene.add(pieces);
  const lines=new THREE.BufferGeometry();
  lines.setAttribute('position',new THREE.Float32BufferAttribute(cables,3));
  const cableLines=new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:0xc9dfe4,transparent:true,opacity:.35}));
  cableLines.name='STAGED_JellyfishCables';
  scene.add(cableLines);
  const center=[(room.minX+room.maxX)/2,(room.minZ+room.maxZ)/2];
  for(const [dx,dz] of [[-10,-10],[10,-10],[-10,10],[10,10]]){
    const glow=new THREE.PointLight(0x6fd3e0,1.1,18,2);glow.position.set(center[0]+dx,7.5,center[1]+dz);scene.add(glow);
  }
  animatedExhibits.push(place);
  results.jellyfish=spots.length;
}

// REAL EARTH / MOON — only activates when both GLBs are installed in assets/.
async function installRealEarthAndMoon(loader){
  const earthDiameter=5.5;
  // Earth hovers this far above the pedestal rim, so it reads as floating.
  const earthLift=.75;
  const earthCenterY=.88+earthDiameter/2+earthLift;
  // The Moon is 27.3% of Earth's diameter and orbits level with Earth's centre,
  // one Earth diameter clear of its surface.
  const moonOrbitRadius=earthDiameter*1.6;
  const manifest=[
    {file:'planet-earth.glb',name:'Earth',diameter:earthDiameter,position:[49,0,-184],seconds:300},
    {file:'moon.glb',name:'Moon',diameter:earthDiameter*.273,position:[49+moonOrbitRadius,earthCenterY,-184],seconds:420}
  ];
  function removeLegacyAstronomy(names){
    let removed=0;
    for(const name of names){
      const object=museum.getObjectByName(name);
      if(!object)continue;
      const collision=walls.findIndex(box=>box.source===object);
      if(collision>=0)walls.splice(collision,1);
      object.removeFromParent();removed++;
    }
    return removed;
  }
  const status={earth:false,moon:false,missing:[]};window.eyewitnessPlanetAssets=status;
  for(const item of manifest){
    let data;
    try{
      // The portable HTML carries the exact user-supplied GLBs in gzip/base64
      // script payloads. Website builds continue to load their normal asset URLs.
      const embedded=document.getElementById(item.name==='Earth'?'eyewitnessEarthData':'eyewitnessMoonData');
      if(embedded?.textContent?.trim()){
        data=await unpack(embedded.textContent.trim());
      }else{
        const base=location.protocol==='file:'?'https://chocwitmirkgames.com/games/the-museum/assets/':'assets/';
        const response=await fetch(base+item.file,{cache:'no-store'});
        if(!response.ok)throw Error('HTTP '+response.status);
        data=await response.arrayBuffer();
      }
    }catch(err){
      status.missing.push(item.file);
      console.info('Eyewitness optional planet asset not installed:',item.file,String(err));
      continue;
    }
    try{
      const gltf=await loader.parseAsync(data,'');
      const root=gltf.scene;
      root.updateMatrixWorld(true);
      const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      const extent=Math.max(size.x,size.y,size.z);
      if(!Number.isFinite(extent)||extent<.000001)throw Error('Invalid GLB model bounds');
      // Meshy's large/offset export is centered on a local pivot before movement.
      const factor=item.diameter/extent;
      root.scale.multiplyScalar(factor);
      root.position.set(-center.x*factor,-center.y*factor,-center.z*factor);
      const pivot=new THREE.Group();
      pivot.name='Eyewitness_REAL_'+item.name;
      pivot.position.set(...item.position);
      if(item.name==='Earth')pivot.position.y=.88+size.y*factor/2+earthLift;
      pivot.add(root);
      scene.add(pivot);exhibitGroups.push(pivot);
      animatedExhibits.push((t)=>{pivot.rotation.y=(t*2*Math.PI/item.seconds)%(Math.PI*2);});
      if(item.name==='Earth'){
        const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(2,2.2,.76,40),new THREE.MeshStandardMaterial({color:0x455e6d,metalness:.16,roughness:.45}));
        pedestal.name='STAGED_EarthPedestal';
        pedestal.position.set(49,.38,-184);scene.add(pedestal);walls.push(bounds(pedestal));
        const rim=new THREE.Mesh(new THREE.CylinderGeometry(2.01,2.01,.04,40),new THREE.MeshStandardMaterial({color:0xb8cbd0,metalness:.34,roughness:.38}));
        rim.position.set(49,.78,-184);scene.add(rim);
        const glow=new THREE.PointLight(0xa1d8fc,2.7,9,2);glow.position.set(47.8,earthCenterY+2.6,-183.4);scene.add(glow);
        // A soft light under the globe shows the gap between Earth and the pedestal.
        const underGlow=new THREE.PointLight(0x9fd4ff,1.6,4,2);underGlow.position.set(49,1.05,-184);scene.add(underGlow);
        status.hiddenPriorEarth=removeLegacyAstronomy([
          'Museum_EARTH_globe_000','Museum_globe_edge_000','Museum_globe_base_000','Museum_ZONE_08_plinth_000'
        ]);
        status.earth=true;
      }else{
        const moonGlow=new THREE.PointLight(0xe7ecf2,1.35,5,2);
        moonGlow.position.set(-1.6,1.2,0);pivot.add(moonGlow);
        const orbitOrigin=new THREE.Vector3(49,0,-184);
        const px=item.position[0]-orbitOrigin.x,pz=item.position[2]-orbitOrigin.z;
        animatedExhibits.push(t=>{
          // Decorative orbit kept extremely slow to avoid distracting children.
          const angle=t*2*Math.PI/420;
          pivot.position.x=orbitOrigin.x+px*Math.cos(angle)-pz*Math.sin(angle);
          pivot.position.z=orbitOrigin.z+px*Math.sin(angle)+pz*Math.cos(angle);
        });
        removeLegacyAstronomy(['Museum_MOON_globe_000']);
        status.moon=true;
      }
    }catch(err){status.missing.push(item.file+' (invalid model)');console.warn('Could not place',item.name,err);}
  }
  if(status.earth||status.moon)console.info('Eyewitness planet exhibits:',status);
}

// EPISODE SCREENS — uses the museum's existing E/A discovery controls.
const episodeGalleries=[
  ['Tiger & Macaw Welcome Room','Museum_02_tiger_macaw_gallery',[
    ['Cat','qp5CAsEwLKU']
  ]],
  ['Biplane Junction','Museum_03_biplane_junction',[
    ['Flight','5R1kw7jYDUQ']
  ]],
  ['Insects & Close-Up','Museum_05_pheasant_camera_gallery',[
    ['Insect','NtEkgBD3xGk'],['Butterfly and Moth','NN8zfZ0_6-g']
  ]],
  ['T. rex Star Dome',null,[
    ['Dinosaur','0E0y5D5ab5c']
  ]],
  ['Mammal Gallery','Museum_08_biome_macaw_annex',[
    ['Mammal','HhkCAaUYOjw'],['Ape','vRpRS18r2ek'],['Bear'],['Horse','CqKk1SE8wzg']
  ]],
  ['Dog Gallery','Museum_W_mammals_predators',[
    ['Dog','3q2A2aBw-nA']
  ]],
  ['Elephant Great Hall','Museum_W_elephant_great_hall',[
    ['Elephant','oaWyNUVt-Ko']
  ]],
  ['Geology & Volcanoes','Museum_W_geology_volcano',[
    ['Volcano','ccAcjgaaQ6A'],['Mountain',null,'x2o2zl9'],['Rock and Mineral','nanh3Pi4vw0'],
    ['Weather','fk54hCqAzuQ'],['Natural Disaster','9bT3Q58nIcw']
  ]],
  ['Fossils & Skeletons','Museum_W_fossils_skeletons',[
    ['Skeleton','FdRFYxz9VbA'],['Human Machine','dqxqG2LYM4k'],['Life',null,'x2o2w5g'],
    ['Prehistoric Life','2M42sBSA0p4'],['Monster','XkYisoES2Gc']
  ]],
  ['Birds & Jungle','Museum_W_birds_jungle',[
    ['Bird','0d_5ppyglJI'],['Jungle','k4CyVkpTPEs'],['Tree','9kueDsJNznA'],['Plant','VC8ryxoLJPI']
  ]],
  ['Marine Life','Museum_E_ocean_sharks',[
    ['Fish','gBcPylRyvKs'],['Shark','_Oewu0m5PAs'],['Ocean','VAl3DwqvHps'],
    ['Seashore'],['Shell','vHT8h0FRsEk'],['Pond and River','VNeYII_UVno']
  ]],
  ['Reptile Hall','Museum_E_reptiles_amphibians',[
    ['Reptile','WQVHdP7mJbQ'],['Amphibian','Qw4c4aMBMBg']
  ]],
  ['Habitats & Adaptation','Museum_E_technology_transport',[
    ['Arctic and Antarctic','8PNwsRRh6xY'],['Desert','NPEnBwgk_Tg'],['Island'],['Survival','PSU8zAUPljM']
  ]],
  ['Astronomy','Museum_E_planets_earth_moon',[
    ['Planets','9OWSmnjPeXw']
  ]],
  ['Optical Illusions','Museum_E_sight_illusions',[
    ['Sight','tOb9Y9BjKDI']
  ]]
];
// Wall and bay for each screen: N, S, E or W wall of its gallery, then the
// position along that wall. Each position is the middle of a bay between the
// wall's reveal lines, and rows on one wall keep the same 10-unit rhythm.
const episodeWallPlan={
  Cat:['W',-50.75],
  Flight:['W',-72.5],
  Insect:['N',-9.5],'Butterfly and Moth':['N',9.5],
  Mammal:['N',-14.5],Ape:['N',-6],Bear:['N',4],Horse:['N',13.5],
  Dog:['W',-44],
  Elephant:['W',-82],
  Weather:['W',-141],Mountain:['W',-132],Volcano:['W',-122],'Rock and Mineral':['W',-112],'Natural Disaster':['W',-103.5],
  Monster:['W',-186],Skeleton:['W',-177],'Human Machine':['W',-167],'Prehistoric Life':['W',-157],Life:['W',-148.5],
  Plant:['W',-234],Jungle:['W',-222],Tree:['W',-212],Bird:['W',-202],
  Ocean:['S',46],Fish:['S',56],Shark:['S',67.5],Seashore:['N',44],Shell:['N',56],'Pond and River':['W',-69],
  Reptile:['E',-103],Amphibian:['E',-93],
  Survival:['E',-154],'Arctic and Antarctic':['E',-142],Desert:['E',-132],Island:['E',-123.5],
  Planets:['E',-183],
  Sight:['E',-229]
};
const episodeLibrary=episodeGalleries.flatMap(([room,,episodes])=>
  episodes.map(([title,video,dailymotion])=>({title,room,video,dailymotion}))
);
let episodeDialog=null,episodeFrame=null,episodeOpen=false,episodeSelection=0;
let episodePlayer=null,episodePlayButton=null,episodeStatus=null,episodePlayerReady=false;
let episodePlayRequested=false,youtubePlayerAPI=null;

function suppressEpisodeMusic(suppress){
  if(episodeMusicSuppressed===suppress)return;
  episodeMusicSuppressed=suppress;
  if(suppress)flute.pause();
  else startMusic();
}

function loadYouTubePlayerAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(!youtubePlayerAPI)youtubePlayerAPI=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const previous=window.onYouTubeIframeAPIReady;
    const timeout=setTimeout(()=>finish(Error('YouTube controls timed out')),12000);
    function finish(error){
      clearTimeout(timeout);
      window.onYouTubeIframeAPIReady=previous;
      if(error){script.remove();reject(error);}
      else resolve(window.YT);
    }
    window.onYouTubeIframeAPIReady=()=>{finish();previous?.();};
    script.src='https://www.youtube.com/iframe_api';
    script.onerror=()=>finish(Error('YouTube controls failed to load'));
    document.head.append(script);
  }).catch(error=>{youtubePlayerAPI=null;throw error;});
  return youtubePlayerAPI;
}

function setEpisodePlaybackState(playing){
  episodePlayRequested=playing;
  episodePlayButton.textContent=playing?'PAUSE · A':'PLAY · A';
  suppressEpisodeMusic(playing);
}

function activateEpisodePlayback(){
  if(episodePlayButton.dataset.external){
    episodeDialog.querySelector('[data-episode-link]').click();
  }else toggleEpisodePlayback();
}

function toggleEpisodePlayback(){
  if(!episodePlayerReady||!episodePlayer)return;
  const play=!episodePlayRequested;
  setEpisodePlaybackState(play);
  episodeStatus.textContent='';
  if(play)episodePlayer.playVideo();
  else episodePlayer.pauseVideo();
}

function resetEpisodePlayer(){
  const oldFrame=episodeFrame;
  const newFrame=oldFrame.cloneNode(false);
  newFrame.src='about:blank';
  oldFrame.replaceWith(newFrame);
  episodeFrame=newFrame;
  const player=episodePlayer;
  episodePlayer=null;
  episodePlayerReady=false;
  player?.destroy();
  episodePlayButton.disabled=true;
  episodePlayButton.hidden=true;
  delete episodePlayButton.dataset.external;
  episodeStatus.textContent='';
  setEpisodePlaybackState(false);
}

function closeMuseumEpisode(){
  if(!episodeDialog)return;
  episodeOpen=false;
  resetEpisodePlayer();
  episodeDialog.style.display='none';
  keys.clear();
}
function openMuseumEpisode(item){
  if(!episodeDialog)return;
  inputX=inputZ=0;keys.clear();
  document.exitPointerLock?.();
  const title=episodeDialog.querySelector('[data-episode-title]');
  const fallback=episodeDialog.querySelector('[data-episode-link]');
  title.textContent='Eyewitness · '+item.title;
  fallback.removeAttribute('href');
  fallback.textContent='';
  episodeDialog.querySelector('[data-episode-directory]').hidden=true;
  episodeDialog.querySelector('[data-episode-directory]').style.display='none';
  resetEpisodePlayer();
  const frame=episodeFrame;
  frame.title='Eyewitness '+item.title+' episode';
  frame.hidden=!item.video;
  if(!item.video){
    episodeOpen=true;
    episodeDialog.style.display='flex';
    if(item.dailymotion){
      fallback.href='https://www.dailymotion.com/video/'+item.dailymotion;
      fallback.textContent='Watch '+item.title+' on the official Eyewitness channel';
      episodePlayButton.hidden=false;
      episodePlayButton.disabled=false;
      episodePlayButton.dataset.external='true';
      episodePlayButton.textContent='OPEN VIDEO · A';
      episodeStatus.textContent='This episode opens in a separate tab.';
    }else{
      episodeStatus.textContent='This episode has a gallery station. A playback source has not been added yet.';
    }
    return;
  }
  fallback.href='https://www.youtube.com/watch?v='+encodeURIComponent(item.video);
  fallback.textContent='Watch '+item.title+' on YouTube if embedding is unavailable';
  const url=new URL('https://www.youtube-nocookie.com/embed/'+encodeURIComponent(item.video));
  url.search=new URLSearchParams({rel:'0',playsinline:'1',enablejsapi:'1'});
  if(location.protocol==='https:'||location.protocol==='http:')url.searchParams.set('origin',location.origin);
  frame.src=url.href;
  episodeOpen=true;
  episodeDialog.style.display='flex';
  episodePlayButton.hidden=false;
  episodeStatus.textContent='Connecting to YouTube…';
  loadYouTubePlayerAPI().then(YT=>{
    if(frame!==episodeFrame)return;
    function unavailable(message){
      if(frame!==episodeFrame)return;
      setEpisodePlaybackState(false);
      episodeStatus.textContent=message;
    }
    episodePlayer=new YT.Player(frame,{
      events:{
        onReady:()=>{
          if(frame!==episodeFrame)return;
          episodePlayerReady=true;
          episodePlayButton.disabled=false;
          episodeStatus.textContent='';
        },
        onStateChange:({data})=>{
          if(frame!==episodeFrame)return;
          if(data===YT.PlayerState.PLAYING){
            setEpisodePlaybackState(true);
            episodeStatus.textContent='';
          }else if(data===YT.PlayerState.BUFFERING){
            suppressEpisodeMusic(true);
          }else if(data===YT.PlayerState.PAUSED||data===YT.PlayerState.ENDED){
            setEpisodePlaybackState(false);
          }
        },
        onAutoplayBlocked:()=>unavailable('The browser blocked controller playback. Click Play once, then try A again.'),
        onError:()=>unavailable('This video could not play here. Open it on YouTube below.')
      }
    });
  }).catch(()=>{
    if(frame===episodeFrame)episodeStatus.textContent='Controller playback is unavailable. Use the video controls or open it on YouTube.';
  });
}
function showEpisodeDirectory(){
  if(!episodeDialog||!ready)return;
  document.exitPointerLock?.();
  inputX=inputZ=0;keys.clear();
  const dir=episodeDialog.querySelector('[data-episode-directory]');
  dir.hidden=false;dir.style.display='flex';
  resetEpisodePlayer();
  loadYouTubePlayerAPI().catch(()=>{});
  episodeDialog.querySelector('[data-episode-title]').textContent='Choose an Eyewitness episode';
  episodeFrame.hidden=true;
  episodeDialog.querySelector('[data-episode-link]').textContent='';
  episodeSelection=0;episodeOpen=true;episodeDialog.style.display='flex';updateEpisodeSelection();
}
function updateEpisodeSelection(){
  const dir=episodeDialog?.querySelector('[data-episode-directory]');
  if(!dir||dir.hidden)return;
  const buttons=[...dir.querySelectorAll('button')];
  buttons.forEach((button,i)=>{
    button.style.outline=i===episodeSelection?'3px solid #ffd67c':'none';
    button.setAttribute('aria-pressed',String(i===episodeSelection));
  });
  buttons[episodeSelection]?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function installEpisodeGalleryScreens(){
  if(episodeDialog)return;
  const wrap=document.createElement('section');
  wrap.id='museumEpisodeDialog';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');
  wrap.setAttribute('aria-label','Eyewitness episode player');
  wrap.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(4,12,20,.96);color:#f5f4e9;padding:clamp(12px,3vw,28px);display:none;flex-direction:column;gap:10px;overflow:auto;font:16px system-ui,sans-serif;';
  const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';
  const title=document.createElement('strong');title.dataset.episodeTitle='';title.style.cssText='font:clamp(18px,3vw,30px) Georgia,serif';
  const close=document.createElement('button');close.textContent='CLOSE · ESC / B';close.style.cssText='font:600 14px system-ui;padding:12px 18px;cursor:pointer;border-radius:9px;border:1px solid #a5b8c1;background:#e8e1c9;color:#132737';
  close.onclick=closeMuseumEpisode;
  const play=document.createElement('button');
  play.type='button';play.textContent='PLAY · A';play.hidden=true;play.disabled=true;
  play.style.cssText=close.style.cssText;
  play.onclick=activateEpisodePlayback;
  header.append(title,play,close);
  const status=document.createElement('div');
  status.setAttribute('role','status');
  status.style.cssText='font-size:14px;color:#b5cad2;';
  episodePlayButton=play;episodeStatus=status;
  const directory=document.createElement('div');directory.dataset.episodeDirectory='';directory.hidden=true;
  directory.style.cssText='display:none;flex-wrap:wrap;gap:9px;padding:6px 4px;overflow:auto;max-height:72vh;align-content:flex-start';
  for(const item of episodeLibrary){
    const button=document.createElement('button');button.textContent=item.title;
    button.title=item.room;
    button.setAttribute('aria-label',item.title+', '+item.room);
    button.style.cssText='padding:12px 15px;border-radius:8px;background:#dae8e8;color:#173c50;border:none;font-weight:700;cursor:pointer';
    button.onclick=()=>openMuseumEpisode(item);
    directory.append(button);
  }
  const frame=document.createElement('iframe');frame.id='museumEpisodeFrame';frame.hidden=true;
  frame.setAttribute('allow','autoplay;encrypted-media;picture-in-picture;fullscreen');
  frame.setAttribute('allowfullscreen','');
  frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
  frame.style.cssText='align-self:center;width:min(100%,1150px);height:auto;aspect-ratio:16/9;max-height:75vh;border:1px solid #758992;background:#05080a';
  const a=document.createElement('a');a.dataset.episodeLink='';a.target='_blank';a.rel='noopener noreferrer';
  a.style.cssText='color:#aee1ff;align-self:center;text-align:center;padding:7px';
  const note=document.createElement('small');note.textContent='Xbox X opens episodes, D-pad chooses, A selects or plays/pauses, and B closes.';note.style.cssText='color:#b5cad2;align-self:center;text-align:center';
  wrap.append(header, status, directory, frame, a, note);document.body.append(wrap);
  episodeDialog=wrap;episodeFrame=frame;
  document.addEventListener('keydown',event=>{
    if(!episodeOpen)return;
    if(event.code==='Escape'||event.code==='KeyB'){
      event.preventDefault();event.stopImmediatePropagation();closeMuseumEpisode();
    }
  },true);
  const episodesButton=document.createElement('button');
  episodesButton.textContent='EPISODES · V / X';episodesButton.type='button';episodesButton.title='Choose a documentary';
  episodesButton.onclick=showEpisodeDirectory;
  const tools=$('tools');
  if(tools)tools.append(episodesButton);
  document.addEventListener('keydown',event=>{
    if(event.code==='KeyV'&&!episodeOpen&&!discoveryOpen&&!aquariumActive&&!event.repeat)showEpisodeDirectory();
  });
  const wallMeshes=[],posterBoxes=[];
  museum.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible)return;
    if(/_wall/i.test(mesh.name)&&!mesh.userData.isAccent)wallMeshes.push(mesh);
    if(mesh.userData.exhibitPhoto)posterBoxes.push(bounds(mesh));
  });
  const raycaster=new THREE.Raycaster(undefined,undefined,0,32);
  const mounts=[];
  for(const [room,prefix] of episodeGalleries){
    let episodes=episodeLibrary.filter(item=>item.room===room);
    const floor=prefix&&museum.getObjectByName(prefix+'_floor_000');
    if(floor){
      // Planned screens hang in the middle of a wall bay, between the wall's reveal lines.
      const center=centerOf(bounds(floor));
      episodes=episodes.filter(item=>{
        const plan=episodeWallPlan[item.title];
        if(!plan)return true;
        const [side,along]=plan;
        const outward=new THREE.Vector3(...{N:[0,0,-1],S:[0,0,1],E:[1,0,0],W:[-1,0,0]}[side]);
        const probe=side==='N'||side==='S'?new THREE.Vector3(along,3,center.z):new THREE.Vector3(center.x,3,along);
        raycaster.set(probe,outward);
        const hit=raycaster.intersectObjects(wallMeshes,false).find(candidate=>candidate.distance>1);
        if(!hit){console.warn('Planned wall missing for Eyewitness episode',item.title);return true;}
        mounts.push({item,slot:{point:hit.point,outward,clearance:.12}});
        return false;
      });
    }
    const slots=[];
    if(!prefix){
      const outward=new THREE.Vector3(.5,0,Math.sqrt(.75));
      raycaster.set(new THREE.Vector3(0,3,-192),outward);
      const hit=raycaster.intersectObjects(wallMeshes,false).find(candidate=>candidate.distance>3);
      if(hit)slots.push({point:hit.point,outward,clearance:.38});
    }else{
      const floor=museum.getObjectByName(prefix+'_floor_000');
      if(!floor)continue;
      const center=centerOf(bounds(floor));
      for(const wall of wallMeshes){
        if(!wall.name.startsWith(prefix+'_'))continue;
        const box=bounds(wall),size=sizeOf(box);
        const acrossX=size.x>size.z,length=acrossX?size.x:size.z;
        if(length<7||box.min.y>1||box.max.y<5)continue;
        const normal=acrossX?'z':'x',along=acrossX?'x':'z';
        const outward=new THREE.Vector3();
        outward[normal]=Math.sign(centerOf(box)[normal]-center[normal]);
        const acrossMin=box.min[along]+3.4,acrossMax=box.max[along]-3.4;
        const slotCount=Math.max(1,Math.floor((acrossMax-acrossMin)/7.2)+1);
        for(let index=0;index<slotCount;index++){
          const probe=centerOf(box).addScaledVector(outward,-3);
          probe[along]=slotCount===1?(acrossMin+acrossMax)/2:THREE.MathUtils.lerp(acrossMin,acrossMax,index/(slotCount-1));
          probe.y=3;
          raycaster.set(probe,outward);
          const hit=raycaster.intersectObject(wall,false)[0];
          if(!hit)continue;
          const point=hit.point;
          const approach=point.clone().addScaledVector(outward,-2.72);
          const viewer=point.clone().addScaledVector(outward,-4.4);
          if(checkCollision(approach.x,approach.z)||checkCollision(viewer.x,viewer.z))continue;
          if(posterBoxes.some(poster=>point[normal]>=poster.min[normal]-.7&&point[normal]<=poster.max[normal]+.7&&
              point[along]+3.25>poster.min[along]&&point[along]-3.25<poster.max[along]))continue;
          slots.push({point,outward,clearance:.12});
        }
      }
      slots.sort((a,b)=>a.point.distanceToSquared(center)-b.point.distanceToSquared(center));
    }
    for(const item of episodes){
      const index=slots.findIndex(slot=>mounts.every(mount=>slot.point.distanceToSquared(mount.slot.point)>6.5**2));
      if(index<0){console.warn('No wall location available for Eyewitness episode',item.title);continue;}
      mounts.push({item,slot:slots.splice(index,1)[0]});
    }
  }

  // Slim wall-mounted flat-screen TVs: 16:9 panel, thin glossy black bezel.
  const screenWidth=5.6,screenHeight=3.15,bezel=.07,depth=.09;
  const bezelGeometry=new THREE.BoxGeometry(screenWidth+bezel*2,screenHeight+bezel*2,depth);
  const bezelMaterial=new THREE.MeshPhysicalMaterial({color:0x0b0d10,roughness:.28,metalness:.1,clearcoat:1,clearcoatRoughness:.12});
  const backGeometry=new THREE.BoxGeometry(screenWidth*.62,screenHeight*.62,.06);
  const backMaterial=new THREE.MeshStandardMaterial({color:0x1b1f24,roughness:.7});
  const glassMaterial=new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.06,metalness:0,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:.12,depthWrite:false});
  const lightGeometry=new THREE.PlaneGeometry(.06,.025);
  const lightMaterial=new THREE.MeshBasicMaterial({color:0x6fe3ff,toneMapped:false});
  const screenGeometry=new THREE.PlaneGeometry(screenWidth,screenHeight);
  const tvCenterHeight=2.7;
  // Each gallery gets its own accent colour on its screens.
  const hueFor=room=>{let h=0;for(const c of room)h=(h*31+c.charCodeAt(0))%360;return h;};
  for(const {item,slot:{point,outward,clearance}} of mounts){
    const group=new THREE.Group();
    group.name='EyewitnessScreen_'+item.title.replace(/\s+/g,'_');
    group.position.copy(point).addScaledVector(outward,-clearance);
    group.position.y=tvCenterHeight;
    group.rotation.y=Math.atan2(-outward.x,-outward.z);
    const frame=new THREE.Mesh(bezelGeometry,bezelMaterial);frame.position.z=depth/2;group.add(frame);
    const back=new THREE.Mesh(backGeometry,backMaterial);back.position.z=-.03;group.add(back);
    const screen=new THREE.Mesh(screenGeometry,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
    screen.position.z=depth+.002;
    const glass=new THREE.Mesh(screenGeometry,glassMaterial);glass.position.z=depth+.006;group.add(glass);
    const power=new THREE.Mesh(lightGeometry,lightMaterial);power.position.set(screenWidth/2-.18,-screenHeight/2-bezel/2,depth+.003);group.add(power);
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
    const ctx=canvas.getContext('2d'),hue=hueFor(item.room);
    const sky=ctx.createLinearGradient(0,0,1024,576);
    sky.addColorStop(0,`hsl(${hue},48%,22%)`);sky.addColorStop(.55,`hsl(${(hue+28)%360},42%,12%)`);sky.addColorStop(1,'#05070a');
    ctx.fillStyle=sky;ctx.fillRect(0,0,1024,576);
    const glow=ctx.createRadialGradient(760,250,20,760,250,420);
    glow.addColorStop(0,`hsla(${hue},70%,60%,.35)`);glow.addColorStop(1,'hsla(0,0%,0%,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,1024,576);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.fillStyle=`hsl(${hue},70%,72%)`;ctx.font='600 26px system-ui,Segoe UI,sans-serif';
    ctx.fillText('EYEWITNESS',70,120);
    ctx.fillStyle='#ffffff';
    let size=92;ctx.font=`700 ${size}px system-ui,Segoe UI,sans-serif`;
    while(ctx.measureText(item.title).width>560&&size>48){size-=4;ctx.font=`700 ${size}px system-ui,Segoe UI,sans-serif`;}
    ctx.fillText(item.title,66,250);
    ctx.fillStyle='rgba(235,242,247,.72)';ctx.font='400 30px system-ui,Segoe UI,sans-serif';
    ctx.fillText(item.room,70,305);
    const playable=item.video||item.dailymotion;
    // Play button
    ctx.beginPath();ctx.arc(790,250,92,0,Math.PI*2);ctx.fillStyle='rgba(255,255,255,.14)';ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.stroke();
    ctx.fillStyle='#ffffff';
    if(playable){ctx.beginPath();ctx.moveTo(762,200);ctx.lineTo(762,300);ctx.lineTo(848,250);ctx.closePath();ctx.fill();}
    else{ctx.fillRect(782,205,16,16);ctx.fillRect(782,234,16,62);}
    // Player bar
    ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(70,470,884,6);
    ctx.fillStyle=`hsl(${hue},75%,62%)`;ctx.fillRect(70,470,120,6);
    ctx.beginPath();ctx.arc(190,473,11,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.88)';ctx.font='600 26px system-ui,Segoe UI,sans-serif';
    ctx.fillText(playable?'Press E or A to watch':'Press E or A for details',70,530);
    ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,.55)';ctx.font='500 24px system-ui,Segoe UI,sans-serif';
    ctx.fillText(item.dailymotion?'Dailymotion':item.video?'YouTube':'Coming soon',954,530);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    screen.material.map=texture;screen.material.needsUpdate=true;
    group.add(screen);
    scene.add(group);
    const approach=group.position.clone().addScaledVector(outward,-2.6);
    discoveryEntries.push(['Video: '+item.title,approach.x,1.8,approach.z,'Eyewitness: '+item.title+' · '+item.room,undefined,item]);
  }
}

function installPlayfulLoading() {
  const intro=$('intro'),panel=intro?.querySelector('#panel')||intro?.firstElementChild;
  if(!panel)return ()=>{};
  const style=document.createElement('style');
  style.textContent='@keyframes museumEmojiPop{0%{transform:translateY(14px) scale(.55);opacity:0}25%{opacity:1}65%{transform:translateY(-9px) scale(1.08);opacity:1}100%{transform:translateY(-20px) scale(.85);opacity:0}}.museumEmoji{position:absolute;animation:museumEmojiPop 1.75s ease forwards;pointer-events:none;font-size:25px;top:7px}';
  document.head.append(style);
  const tray=document.createElement('div');tray.setAttribute('aria-hidden','true');tray.style.cssText='position:relative;margin:5px auto;height:43px;max-width:310px;overflow:hidden';
  const bar=$('bar');if(bar)bar.insertAdjacentElement('afterend',tray);else panel.append(tray);
  const icons=['🐶','🦖','✈️','🐠','🪼','🐘','🪐','🌋','🦜','🌕'];
  let n=0;
  const timer=setInterval(()=>{
    if(!intro.isConnected||intro.style.display==='none')return;
    const item=document.createElement('span');item.className='museumEmoji';
    item.textContent=icons[n++%icons.length];item.style.left=(12+(n*23)%76)+'%';
    tray.append(item);setTimeout(()=>item.remove(),1800);
  },650);
  return ()=>{clearInterval(timer);};
}

async function loadModel(){const stopEmoji=installPlayfulLoading();try{$('progress').textContent='Loading museum geometry (optimized for faster startup)…';$('fill').style.width='8%';const str=$('glbdata').textContent.trim();if(!str)throw new Error('Museum data missing');const chunks=[];const step=300000;for(let i=0;i<str.length;i+=step){const txt=atob(str.slice(i,i+step));const a=new Uint8Array(txt.length);for(let j=0;j<txt.length;j++)a[j]=txt.charCodeAt(j);chunks.push(a);if(i%(step*20)===0){$('fill').style.width=`${8+Math.round(40*i/str.length)}%`;await new Promise(r=>setTimeout(r,0));}}const compressed=new Blob(chunks,{type:'application/gzip'});chunks.length=0;$('progress').textContent='Restoring textured 3D museum…';$('fill').style.width='54%';if(!('DecompressionStream' in window))throw new Error('This browser cannot unpack the embedded museum. Use current Chrome, Edge or Firefox.');const glb=await new Response(compressed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();$('progress').textContent='Building galleries, lighting and navigation…';$('fill').style.width='75%';const loader=new GLTFLoader();const gltf=await loader.parseAsync(glb,'');museum=gltf.scene;museum.rotation.x=-Math.PI/2;scene.add(museum);museum.updateMatrixWorld(true);
 await preparePosters();prepareMuseum();await Promise.all([loadExhibits(loader),prepareAudio()]);installStageOneMuseumUpgrades();await installRealEarthAndMoon(loader);installEpisodeGalleryScreens();installDiscoveries();setRoom();requestAnimationFrame(animate);$('fill').style.width='100%';$('progress').textContent='Museum ready to explore';$('enter').disabled=false;$('enter').textContent='ENTER THE MUSEUM';$('enter').onclick=()=>{$('intro').style.display='none';ready=true;stopEmoji();startMusic();setRoom();lock();};}catch(err){stopEmoji();console.error(err);$('progress').textContent=[
  'OH NO! 🦖 The T. rex escaped with the museum keys! Try again!',
  'Who let the tiger borrow the keys? 🐯 We need another try!',
  'Uh-oh! 🐘 The elephant got grounded for not doing his homework. Try again!',
  'Oops! 🦜 The macaw flew off with our instructions. Try again!',
  'Splash! 🪼 The jellyfish threw a surprise pool party in the computer. Try again!',
  'Yikes! 🐶 A museum puppy hid the loading tickets! Try again!'
][Math.floor(Math.random()*6)];$('error').textContent='For grown-ups: '+String(err?.message||err);$('enter').textContent='TRY AGAIN';$('enter').disabled=false;$('enter').onclick=()=>location.reload();}}
if(location.search.includes('verify'))window.museumTest={diagnostics,rooms,scene,player,checkCollision,teleport,renderer,aim(y,p){yaw=y;pitch=p;applyCamera();},get discovery(){return discoveryTarget?.title;}};
loadModel();




