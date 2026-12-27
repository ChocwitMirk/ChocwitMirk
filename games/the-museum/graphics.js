// Eyewitness Museum graphics: image-based lighting, real surface materials for
// the building, soft contact shadows under exhibits and sharper textures.
// Loaded after museum.js; installGraphics() runs once everything is built.
// DETAIL: FAST turns the costly parts off again.

const graphicsState={environment:null,contactShadows:[],lights:[]};

// A small bright gallery room rendered into a reflection map, so every
// material picks up soft skylight from above and gentle reflections.
function buildGalleryEnvironment(){
  const env=new THREE.Scene();
  const room=new THREE.Mesh(new THREE.BoxGeometry(40,14,40),new THREE.MeshBasicMaterial({color:0x8f979e,side:THREE.BackSide}));
  room.position.y=7;env.add(room);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:0x6d7276}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.01;env.add(floor);
  // Long skylight strips along the ceiling and a warm glow on one wall.
  const strip=new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(3)});
  for(const x of [-12,-4,4,12]){const s=new THREE.Mesh(new THREE.PlaneGeometry(2.4,34),strip);s.rotation.x=Math.PI/2;s.position.set(x,13.9,0);env.add(s);}
  const warm=new THREE.Mesh(new THREE.PlaneGeometry(30,6),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.88,.72).multiplyScalar(1.6)}));
  warm.position.set(0,6,-19.9);env.add(warm);
  const cool=new THREE.Mesh(new THREE.PlaneGeometry(30,6),new THREE.MeshBasicMaterial({color:new THREE.Color(.75,.85,1).multiplyScalar(1.2)}));
  cool.position.set(0,6,19.9);cool.rotation.y=Math.PI;env.add(cool);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const target=pmrem.fromScene(env,.035);
  pmrem.dispose();
  return target.texture;
}

function surfaceCanvas(size,paint){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);return c;}
function repeatTexture(canvas,colorData){
  const t=new THREE.CanvasTexture(canvas);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(colorData)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  return t;
}
function speckle(g,s,count,colors,min,max){
  for(let i=0;i<count;i++){g.fillStyle=colors[i%colors.length];const r=min+Math.random()*(max-min);g.beginPath();g.ellipse(Math.random()*s,Math.random()*s,r,r*(.6+Math.random()*.6),Math.random()*3,0,Math.PI*2);g.fill();}
}

// Polished terrazzo floor: stone chips in a pale binder, with a roughness map
// so it shines unevenly like a real waxed floor.
function terrazzoMaterial(){
  const color=surfaceCanvas(1024,(g,s)=>{
    g.fillStyle='#a2a5a5';g.fillRect(0,0,s,s);
    speckle(g,s,16000,['#919594','#b4b4af','#858988','#a39a8c','#7a7f7f'],.6,1.8);
    speckle(g,s,1200,['#686e6f','#958c7b','#c9c7c0','#5e6465'],1.5,3.5);
    g.strokeStyle='rgba(120,124,122,.35)';g.lineWidth=3; // brass-strip grid every tile
    g.strokeRect(1.5,1.5,s-3,s-3);
  });
  const rough=surfaceCanvas(512,(g,s)=>{
    g.fillStyle='#a0a0a0';g.fillRect(0,0,s,s);
    for(let i=0;i<60;i++){const x=Math.random()*s,y=Math.random()*s,r=30+Math.random()*90;const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(120,120,120,.35)');grad.addColorStop(1,'rgba(120,120,120,0)');g.fillStyle=grad;g.fillRect(0,0,s,s);}
    speckle(g,s,3000,['#3c3c3c','#707070'],1,2);
  });
  return new THREE.MeshPhysicalMaterial({map:repeatTexture(color,true),roughnessMap:repeatTexture(rough),roughness:1,metalness:0,clearcoat:.15,clearcoatRoughness:.4,envMapIntensity:.45});
}
// Fine plaster for walls: a bump map gives a soft, real surface in raking light.
function plasterBump(){
  return repeatTexture(surfaceCanvas(512,(g,s)=>{
    g.fillStyle='#808080';g.fillRect(0,0,s,s);
    speckle(g,s,14000,['rgba(255,255,255,.08)','rgba(0,0,0,.08)'],1,3);
    for(let i=0;i<40;i++){const x=Math.random()*s,y=Math.random()*s,r=20+Math.random()*60;const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,`rgba(${Math.random()<.5?255:0},${Math.random()<.5?255:0},${Math.random()<.5?255:0},.05)`);grad.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=grad;g.fillRect(0,0,s,s);}
  }));
}

// World-space UVs so textures keep the same size on every wall and floor.
function worldUVs(mesh,scale){
  const geometry=mesh.geometry.clone();
  if(!geometry.hasAttribute('normal'))geometry.computeVertexNormals();
  const pos=geometry.attributes.position,nor=geometry.attributes.normal,uv=new Float32Array(pos.count*2);
  mesh.updateWorldMatrix(true,false);
  const p=new THREE.Vector3(),n=new THREE.Vector3(),normalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);n.fromBufferAttribute(nor,i).applyMatrix3(normalMatrix);
    const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
    const [u,v]=ay>=ax&&ay>=az?[p.x,p.z]:ax>=az?[p.z,p.y]:[p.x,p.y];
    uv[i*2]=u/scale;uv[i*2+1]=v/scale;
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  mesh.geometry=geometry;
}

function upgradeBuildingMaterials(){
  const floorMat=terrazzoMaterial();
  const bump=plasterBump();
  const plaster=new THREE.MeshStandardMaterial({color:0xeef1f3,roughness:.9,metalness:0,bumpMap:bump,bumpScale:.6});
  const domePlaster=new THREE.MeshStandardMaterial({color:0x2c3036,roughness:.8,metalness:.1,bumpMap:bump,bumpScale:.4}); // keeps the planetarium dark
  const darkTrim=new THREE.MeshStandardMaterial({color:0x2b3035,roughness:.5,metalness:.25,envMapIntensity:.8});
  const counts={floor:0,wall:0,trim:0,dome:0};
  museum.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.exhibitPhoto)return;
    const name=mesh.name,m=mesh.material;
    // Untouched glTF default: white, fully metallic and rough. Without an
    // environment it read as grey; with one it would turn to chrome.
    const raw=m&&m.isMeshStandardMaterial&&m.metalness>=.99&&m.roughness>=.99&&!m.map&&/^(ACCENT_|OPEN_ARCH|Museum_|DOME_)/.test(name);
    if(raw&&!mesh.geometry.hasAttribute('normal'))mesh.geometry.computeVertexNormals();
    if(/^Museum_.*_floor_/.test(name)){worldUVs(mesh,6);mesh.material=floorMat;counts.floor++;}
    else if(/^Museum_.*_wall_/i.test(name)&&!m.map&&!m.transparent){
      worldUVs(mesh,4);
      const wall=plaster.clone();wall.color.copy(m.color.getHex()===0xffffff?plaster.color:m.color);mesh.material=wall;counts.wall++;
    }
    else if(/^Museum_.*_ceiling_/.test(name)){worldUVs(mesh,5);mesh.material=mesh.material.clone();mesh.material.bumpMap=bump;mesh.material.bumpScale=.35;}
    else if(raw&&/^DOME_.*(WALL|CURVED)/.test(name)){worldUVs(mesh,4);mesh.material=domePlaster;counts.dome++;}
    // Arches, reveals, frames and rings keep the museum's dark charcoal accents.
    else if(raw){mesh.material=darkTrim;counts.trim++;}
  });
  return counts;
}

// Soft dark ovals on the floor under exhibits, stands and kiosks, so nothing
// looks like it is floating.
let contactTexture=null;
function contactShadowTexture(){
  if(contactTexture)return contactTexture;
  const c=surfaceCanvas(128,(g,s)=>{const grad=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);grad.addColorStop(0,'rgba(0,0,0,.55)');grad.addColorStop(.55,'rgba(0,0,0,.25)');grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.fillRect(0,0,s,s);});
  contactTexture=new THREE.CanvasTexture(c);return contactTexture;
}
const shadowSpots=[];
function addContactShadow(x,z,width,depth){shadowSpots.push([x,z,width,depth]);}
// All shadows are drawn together in one instanced draw call.
function buildContactShadowMesh(){
  if(!shadowSpots.length)return;
  const geometry=new THREE.PlaneGeometry(1,1);geometry.rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,depthWrite:false,toneMapped:false});
  const mesh=new THREE.InstancedMesh(geometry,mat,shadowSpots.length);
  const m=new THREE.Matrix4();
  shadowSpots.forEach(([x,z,w,d],i)=>{m.makeScale(w,1,d).setPosition(x,.015,z);mesh.setMatrixAt(i,m);});
  mesh.renderOrder=1;mesh.name='ContactShadows';mesh.frustumCulled=false;
  scene.add(mesh);graphicsState.contactShadows.push(mesh);
}
function installContactShadows(){
  const box=new THREE.Box3(),size=new THREE.Vector3(),center=new THREE.Vector3();
  const seen=new Set();
  const shadowFor=(object,pad=1.35,strength=1)=>{
    if(seen.has(object))return;seen.add(object);
    box.setFromObject(object);if(box.isEmpty())return;
    if(box.min.y>2.2)return; // hanging or flying: no floor shadow
    box.getSize(size);box.getCenter(center);
    if(size.x>14||size.z>14)return;
    addContactShadow(center.x,center.z,Math.max(.6,size.x*pad),Math.max(.6,size.z*pad));
  };
  for(const group of exhibitGroups)shadowFor(group);
  scene.traverse(o=>{
    if(/^(GalleryFact_|GalleryKiosk_)/.test(o.name))shadowFor(o,1.6,.8);
    else if(o.isMesh&&o.geometry?.type==='CylinderGeometry'&&o.parent===scene&&o.position.y<1&&o.geometry.parameters.radiusTop>.9)shadowFor(o,1.25,.9); // exhibit plinths
  });
  buildContactShadowMesh();
  return shadowSpots.length;
}

// Sharper textures at an angle, and richer materials on the procedural models.
function polishMaterials(){
  const maxAniso=renderer.capabilities.getMaxAnisotropy();
  const seen=new Set();
  scene.traverse(o=>{
    if(!o.isMesh&&!o.isInstancedMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||seen.has(m))continue;seen.add(m);
      for(const key of ['map','roughnessMap','normalMap','bumpMap','emissiveMap'])if(m[key]&&m[key].anisotropy<maxAniso){m[key].anisotropy=maxAniso;m[key].needsUpdate=true;}
      // Exhibit models from files: let them pick up the room's reflections.
      if(m.isMeshStandardMaterial&&m.envMapIntensity===1)m.envMapIntensity=.85;
    }
  });
}

function setGraphicsDetail(high){
  scene.environment=high?graphicsState.environment:null;
  renderer.toneMappingExposure=high?1.08:1.35;
  for(const shadow of graphicsState.contactShadows)shadow.visible=high;
  // Image lighting replaces part of the flat ambient light.
  for(const {light,base} of graphicsState.lights)light.intensity=high?base*light.userData.withEnvironment:base;
}

function installGraphics(){
  graphicsState.environment=buildGalleryEnvironment();
  scene.traverse(o=>{
    if(o.isHemisphereLight){graphicsState.lights.push({light:o,base:o.intensity});o.userData.withEnvironment=.5;}
    else if(o.isDirectionalLight){graphicsState.lights.push({light:o,base:o.intensity});o.userData.withEnvironment=.8;}
  });
  const counts=upgradeBuildingMaterials();
  const shadows=installContactShadows();
  polishMaterials();
  setGraphicsDetail(!lowDetail);
  window.museumGraphics={...counts,shadows};
  console.info('Eyewitness graphics',window.museumGraphics);
}
