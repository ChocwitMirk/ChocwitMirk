// Eyewitness Museum galleries: one theme per room, episode displays and
// ceiling projectors, fact lecterns, and interactive exhibit models.
// Loaded after museum.js, whose top-level scene, museum, walls, discoveryEntries,
// animatedExhibits, exhibitGroups, checkCollision, bounds and renderer it uses.

const galleryThemes={
  'Entrance Hall':{prefix:'Museum_00_entrance_hall',color:'#2f6f8f',intro:'Welcome to the Eyewitness Museum',facts:[
    ['How to explore','Walk up to anything marked with an i and press E, or A on a controller. Some exhibits do something when you try them.'],
    ['Watch the episodes','Every gallery has screens or projectors showing the Eyewitness episodes that match it. Press E or A in front of one to watch.'],
    ['What museums do','Museums collect, protect and study real objects. Most show only part of their collection and keep the rest safe for research.']
  ]},
  'Long White Corridor':{prefix:'Museum_01_long_white_corridor',color:'#2f6f8f',intro:'Which way next?',facts:[
    ['Two wings','The left wing holds land animals and planet Earth. The right wing holds water life, reptiles, space and your senses.'],
    ['Forest neighbours','Tigers live in forests in Asia. Scarlet macaws live in rainforests in Central and South America.']
  ]},
  'Tiger & Macaw Welcome Room':{prefix:'Museum_02_tiger_macaw_gallery',color:'#c46a1d',intro:'Cats',facts:[
    ['The cat family','All cats, from pet cats to tigers, belong to one family, the Felidae. Most can pull their claws in when they are not using them.'],
    ['Tigers love water','Unlike many cats, tigers are strong swimmers. They often cool off in rivers and lakes.'],
    ['Seeing in the dark','A layer at the back of a cat’s eye called the tapetum lucidum reflects light. It helps cats see in dim light and makes their eyes shine.']
  ]},
  'Biplane Junction':{prefix:'Museum_03_biplane_junction',color:'#b23a3a',intro:'Flight',facts:[
    ['The first flight','On 17 December 1903, Orville Wright flew the Wright Flyer for 12 seconds and about 37 m (120 ft) at Kitty Hawk, North Carolina.'],
    ['How wings lift','A wing’s shape and angle push air down as it moves. The air pushes back up on the wing. That push is called lift.'],
    ['Why two wings?','Biplanes stack two wings to get more lifting area without very long wings. Struts and wires hold them strong.']
  ]},
  'Underwater Portholes':{prefix:'Museum_04_underwater_porthole_gallery',color:'#1f6fa8',intro:'Under the waves',facts:[
    ['A watery planet','The ocean covers about 71% of Earth’s surface.'],
    ['Breathing underwater','Fish breathe with gills. As water flows over them, the gills take in the oxygen dissolved in it.'],
    ['Into the dark','Sunlight fades fast underwater. Below about 200 m (650 ft) there is too little light for plants to grow.']
  ]},
  'Insects & Close-Up':{prefix:'Museum_05_pheasant_camera_gallery',color:'#5f8f2a',intro:'Insects, butterflies and moths',facts:[
    ['Six legs','Every adult insect has six legs and three body parts: head, thorax and abdomen.'],
    ['Tasting with feet','Butterflies taste with their feet. Sensors on their legs tell them whether a leaf is good for laying eggs.'],
    ['Butterfly or moth?','Most butterflies fly by day and fold their wings up when resting. Most moths fly at night and rest with their wings spread flat.']
  ]},
  'Sports Car Atrium':{prefix:'Museum_06_sports_car_atrium',color:'#9a2f2f',intro:'How a car works',facts:[
    ['Inside the engine','An engine burns fuel inside cylinders. Each burst pushes a piston down, and the pistons turn the crankshaft.'],
    ['Stopping power','Disc brakes squeeze pads against a spinning disc. Friction turns the car’s movement into heat.'],
    ['Slipping through air','A low, smooth shape lets air flow around a sports car easily, so less power is spent pushing air aside.']
  ]},
  'T. rex Star Dome':{circle:{x:0,z:-192,radius:26},color:'#6b4bb0',intro:'Dinosaurs',facts:[
    ['When T. rex lived','Tyrannosaurus rex lived about 68 to 66 million years ago, in what is now western North America.'],
    ['Bone-crushing bite','T. rex had one of the strongest bites of any land animal ever, strong enough to crush bone.'],
    ['Dinosaurs today','Birds are living dinosaurs. They come from small, feathered, meat-eating dinosaurs.']
  ]},
  'Mammal Gallery':{prefix:'Museum_08_biome_macaw_annex',color:'#8a5a2b',intro:'Mammals',facts:[
    ['What makes a mammal','All mammals have hair or fur at some point in their lives, and mothers feed their babies milk.'],
    ['Apes','Apes have no tails. Chimpanzees, gorillas, orangutans and gibbons are apes, and so are humans.'],
    ['Polar bears','A polar bear’s fur looks white, but the skin underneath is black.'],
    ['Horses','Horses can doze standing up. A locking system in their legs, called the stay apparatus, keeps them from falling.']
  ]},
  'Dog Gallery':{prefix:'Museum_W_mammals_predators',color:'#a0662a',intro:'Dogs',facts:[
    ['Super sniffers','A dog’s nose has around 300 million scent receptors. A person’s has about 6 million.'],
    ['From wolves','All pet dogs descend from wolves that began living alongside people many thousands of years ago.']
  ]},
  'Elephant Great Hall':{prefix:'Museum_W_elephant_great_hall',color:'#6f6a5e',intro:'Elephants',facts:[
    ['Biggest on land','African elephants are the largest land animals alive today.'],
    ['A trunk of muscle','An elephant’s trunk has around 40,000 muscles. It can pick up a single peanut or pull down a tree branch.'],
    ['Secret rumbles','Elephants talk with low rumbles. Some are too deep for people to hear and can travel for kilometres.']
  ]},
  'Geology & Volcanoes':{prefix:'Museum_W_geology_volcano',color:'#b5471f',intro:'Volcanoes, rocks and weather',facts:[
    ['Magma and lava','Magma is melted rock underground. Once it reaches the surface it is called lava.'],
    ['The highest mountain','Mount Everest is the highest mountain above sea level, at 8,849 m (29,032 ft).'],
    ['Three kinds of rock','Rocks are igneous, sedimentary or metamorphic, depending on whether they formed from melted rock, layers of sediment, or heat and pressure.'],
    ['Wild weather','Tornadoes form when strong thunderstorms make a spinning column of air that reaches the ground.']
  ]},
  'Fossils & Skeletons':{prefix:'Museum_W_fossils_skeletons',color:'#8c7a55',intro:'Fossils and skeletons',facts:[
    ['How fossils form','When remains are buried quickly, minerals slowly replace the bone or shell over millions of years and turn it to stone.'],
    ['206 bones','An adult human skeleton has 206 bones. A newborn baby has around 300, and some of them join together as the baby grows.'],
    ['Biggest and smallest','Your biggest bone is the femur, in your thigh. Your smallest, the stapes, is in your ear and is about the size of a grain of rice.']
  ]},
  'Birds & Jungle':{prefix:'Museum_W_birds_jungle',color:'#2f8a4a',intro:'Birds, jungles and plants',facts:[
    ['Only birds have feathers','Birds are the only animals alive today with feathers.'],
    ['Crowded forests','Tropical rainforests cover only about 6% of Earth’s land, but more than half of all plant and animal species live in them.'],
    ['Food from sunlight','Plants make their own food from sunlight, water and carbon dioxide. This is called photosynthesis, and it releases the oxygen we breathe.']
  ]},
  'Marine Life':{prefix:'Museum_E_ocean_sharks',color:'#147a8f',intro:'Fish, sharks and the sea',facts:[
    ['Older than trees','Sharks have lived in the oceans for more than 400 million years, longer than there have been trees.'],
    ['Endless teeth','Sharks never run out of teeth. They lose and replace thousands of them in a lifetime.'],
    ['The deepest place','The Challenger Deep, the deepest known part of the ocean, is nearly 11,000 m (36,000 ft) down.'],
    ['Why tides happen','Tides happen mostly because the Moon’s gravity pulls on Earth’s oceans.']
  ]},
  'Reptile Hall':{prefix:'Museum_E_reptiles_amphibians',color:'#5a7d2a',intro:'Reptiles and amphibians',facts:[
    ['Solar powered','Reptiles warm up in the sun and cool down in the shade, because their bodies don’t make much heat of their own.'],
    ['Ancient crocodiles','Relatives of crocodiles lived alongside the dinosaurs.'],
    ['Two lives','Most amphibians start life in water with gills, then grow lungs and legs. Frogs begin as tadpoles.']
  ]},
  'Habitats & Adaptation':{prefix:'Museum_E_technology_transport',color:'#b08a2e',intro:'Habitats and survival',facts:[
    ['Poles apart','The Arctic is an ocean surrounded by land. Antarctica is land surrounded by ocean.'],
    ['What is a desert?','A desert is any place that gets less than about 25 cm (10 in) of rain a year. That makes Antarctica the largest desert on Earth.'],
    ['Island life','Islands often have animals found nowhere else, like the lemurs of Madagascar.'],
    ['Hide and seek','Camouflage helps animals survive by blending in, so predators or prey cannot spot them.']
  ]},
  'Astronomy':{prefix:'Museum_E_planets_earth_moon',color:'#3a4fa0',intro:'Planets and space',facts:[
    ['Eight planets','There are eight planets in our solar system. Jupiter is the biggest: more than 1,000 Earths could fit inside it.'],
    ['To the Moon','The Moon is about 384,000 km (239,000 miles) away. Its light takes about 1.3 seconds to reach us.'],
    ['Our star','The Sun is a star. Its light takes about 8 minutes 20 seconds to reach Earth.']
  ]},
  'Optical Illusions':{prefix:'Museum_E_sight_illusions',color:'#7a3fa0',intro:'Sight',facts:[
    ['Upside-down pictures','The lens of your eye makes an upside-down picture on the retina. Your brain flips it the right way up.'],
    ['Your blind spot','Each eye has a blind spot where the optic nerve leaves it. Your brain fills in the gap, so you never notice.'],
    ['Why illusions work','Your brain makes quick guesses about what you see. An optical illusion is a picture that makes those guesses come out wrong.']
  ]}
};
// Flight & Inventions shares its hall with Habitats & Adaptation.

// Rooms whose episodes play from a ceiling projector instead of a wall display.
const projectorRooms=new Set(['Astronomy','Optical Illusions','T. rex Star Dome']);

function galleryForPoint(x,z){
  for(const [name,theme] of Object.entries(galleryThemes)){
    const area=galleryArea(theme);
    if(area&&x>=area.minX&&x<=area.maxX&&z>=area.minZ&&z<=area.maxZ)return name;
  }
  return null;
}
function galleryArea(theme){
  if(theme.area)return theme.area;
  if(theme.circle){const {x,z,radius}=theme.circle;return theme.area={minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,circle:theme.circle};}
  const floor=museum.getObjectByName(theme.prefix+'_floor_000');
  if(!floor)return null;
  const box=bounds(floor);
  return theme.area={minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z};
}
const themeColor=room=>new THREE.Color(galleryThemes[room]?.color||'#2f6f8f');

// Fit text into lines no wider than width.
function wrapText(ctx,text,width){
  const lines=[];let line='';
  for(const word of text.split(' ')){
    const test=line?line+' '+word:word;
    if(ctx.measureText(test).width>width&&line){lines.push(line);line=word;}else line=test;
  }
  if(line)lines.push(line);
  return lines;
}
function canvasTexture(canvas){
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return texture;
}

// ---------------------------------------------------------------------------
// Episode displays

const displayMaterials={
  frame:new THREE.MeshStandardMaterial({color:0x2a2e33,metalness:.6,roughness:.35}),
  edge:new THREE.MeshStandardMaterial({color:0x8d969e,metalness:.85,roughness:.25}),
  bracket:new THREE.MeshStandardMaterial({color:0x1d2126,metalness:.5,roughness:.5}),
  glass:new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.05,clearcoat:1,clearcoatRoughness:.03,transparent:true,opacity:.1,depthWrite:false}),
  projector:new THREE.MeshStandardMaterial({color:0xe9ecef,metalness:.2,roughness:.45}),
  lens:new THREE.MeshPhysicalMaterial({color:0x10161c,roughness:.05,clearcoat:1}),
  screenBorder:new THREE.MeshStandardMaterial({color:0x111418,roughness:.8})
};

// Draws the screen: the episode's thumbnail when it loads, otherwise a title card.
function drawEpisodeScreen(item,canvas,thumbnail){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const color=themeColor(item.room),accent='#'+color.getHexString();
  if(thumbnail){
    // hqdefault thumbnails are 4:3 with letterbox bars; crop the 16:9 middle.
    const sh=thumbnail.width*9/16,sy=(thumbnail.height-sh)/2;
    ctx.drawImage(thumbnail,0,sy,thumbnail.width,sh,0,0,w,h);
  }else{
    const sky=ctx.createLinearGradient(0,0,w,h);
    sky.addColorStop(0,'#'+color.clone().multiplyScalar(.55).getHexString());sky.addColorStop(1,'#05070a');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='rgba(255,255,255,.08)';
    for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(w*.72,h*.42,60+i*55,0,Math.PI*2);ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.06)';ctx.stroke();}
  }
  const shade=ctx.createLinearGradient(0,h*.5,0,h);
  shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.82)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  ctx.textAlign='left';
  ctx.fillStyle=accent;ctx.fillRect(56,h-178,8,112);
  ctx.fillStyle='rgba(255,255,255,.8)';ctx.font=`600 ${h*.045|0}px system-ui,Segoe UI,sans-serif`;
  ctx.fillText('EYEWITNESS  ·  '+item.room.toUpperCase(),84,h-142);
  let size=h*.11|0;ctx.font=`700 ${size}px system-ui,Segoe UI,sans-serif`;
  while(ctx.measureText(item.title).width>w*.62&&size>30){size-=4;ctx.font=`700 ${size}px system-ui,Segoe UI,sans-serif`;}
  ctx.fillStyle='#ffffff';ctx.fillText(item.title,80,h-78);
  // Play button
  const playable=item.video||item.dailymotion;
  const cx=w-150,cy=h-118;
  ctx.beginPath();ctx.arc(cx,cy,58,0,Math.PI*2);ctx.fillStyle=playable?accent:'rgba(255,255,255,.2)';ctx.fill();
  ctx.fillStyle='#fff';
  if(playable){ctx.beginPath();ctx.moveTo(cx-18,cy-30);ctx.lineTo(cx-18,cy+30);ctx.lineTo(cx+32,cy);ctx.closePath();ctx.fill();}
  else{ctx.fillRect(cx-6,cy-30,12,12);ctx.fillRect(cx-6,cy-12,12,42);}
  ctx.fillStyle='rgba(255,255,255,.7)';ctx.font=`500 ${h*.035|0}px system-ui,Segoe UI,sans-serif`;
  ctx.textAlign='right';ctx.fillText(playable?'Press E or A to watch':'Coming soon',w-56,h-28);
}

function episodeTexture(item){
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
  drawEpisodeScreen(item,canvas,null);
  const texture=canvasTexture(canvas);
  if(item.video&&location.protocol!=='file:'){
    const image=new Image();
    image.crossOrigin='anonymous';
    image.onload=()=>{
      if(image.width<200)return;
      try{drawEpisodeScreen(item,canvas,image);texture.needsUpdate=true;}catch{drawEpisodeScreen(item,canvas,null);}
    };
    image.src='https://i.ytimg.com/vi/'+encodeURIComponent(item.video)+'/hqdefault.jpg';
  }
  return texture;
}

function labelTexture(item){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=360;
  const ctx=canvas.getContext('2d'),accent='#'+themeColor(item.room).getHexString();
  ctx.fillStyle='#f4f1ea';ctx.fillRect(0,0,512,360);
  ctx.fillStyle=accent;ctx.fillRect(0,0,512,20);
  ctx.fillStyle='#22313a';ctx.font='600 26px system-ui,Segoe UI,sans-serif';ctx.fillText('EPISODE',36,70);
  ctx.font='700 44px system-ui,Segoe UI,sans-serif';
  wrapText(ctx,item.title,440).slice(0,2).forEach((line,i)=>ctx.fillText(line,36,124+i*50));
  ctx.fillStyle='#4b5a63';ctx.font='400 26px system-ui,Segoe UI,sans-serif';
  ctx.fillText(item.room,36,262);
  ctx.fillStyle=accent;ctx.font='600 26px system-ui,Segoe UI,sans-serif';
  ctx.fillText(item.video||item.dailymotion?'Press E or A to watch':'Video coming soon',36,316);
  return canvasTexture(canvas);
}

// Builds a wall display, or a projector and projection screen, inside group.
// group sits on the wall surface, facing into the room along +z.
function createEpisodeDisplay(item,group,outward){
  if(projectorRooms.has(item.room)){createProjector(item,group,outward);return;}
  const width=5.4,height=width*9/16,depth=.07;
  group.position.y=2.75;
  const frame=new THREE.Mesh(new THREE.BoxGeometry(width+.12,height+.12,depth),displayMaterials.frame);
  frame.position.z=.16;group.add(frame);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(width+.16,height+.16,.02),displayMaterials.edge);
  edge.position.z=.13;group.add(edge);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.5,.32,.12),displayMaterials.bracket);
  arm.position.z=.06;group.add(arm);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:episodeTexture(item),toneMapped:false}));
  screen.position.z=.16+depth/2+.002;group.add(screen);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(width,height),displayMaterials.glass);
  glass.position.z=screen.position.z+.004;group.add(glass);
  // Museum label beside the display, at reading height.
  const label=new THREE.Mesh(new THREE.PlaneGeometry(.78,.55),new THREE.MeshBasicMaterial({map:labelTexture(item),toneMapped:false}));
  label.position.set(width/2+.7,1.55-2.75,.02);group.add(label);
  const glow=new THREE.PointLight(themeColor(item.room).getHex(),.55,4.5,2);
  glow.position.set(0,0,1.2);group.add(glow);
}

// Ceiling-mounted projector throwing the episode onto a large wall screen.
const projectorRay=new THREE.Raycaster();
function createProjector(item,group,outward){
  const width=8.4,height=width*9/16,center=4.4;
  group.position.y=center;
  const border=new THREE.Mesh(new THREE.PlaneGeometry(width+.24,height+.24),displayMaterials.screenBorder);
  border.position.z=.01;group.add(border);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:episodeTexture(item),toneMapped:false,transparent:true,opacity:.94}));
  screen.position.z=.02;group.add(screen);
  // Projector hangs about 9 units out from the screen, near the ceiling.
  const throwDistance=9;
  const world=group.position.clone().addScaledVector(outward,-throwDistance);
  projectorRay.set(new THREE.Vector3(world.x,center,world.z),new THREE.Vector3(0,1,0));
  projectorRay.far=40;
  const hit=projectorRay.intersectObject(museum,true).find(h=>h.distance>.5);
  const ceiling=hit?center+hit.distance:center+5;
  const mountY=Math.min(ceiling-.05,center+5.2)-center;
  const projectorY=Math.min(mountY-.6,3.4);
  const body=new THREE.Mesh(new THREE.BoxGeometry(.9,.32,.7),displayMaterials.projector);
  body.position.set(0,projectorY,throwDistance);group.add(body);
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.1,24),displayMaterials.lens);
  lens.rotation.x=Math.PI/2;lens.position.set(.22,projectorY-.02,throwDistance-.39);group.add(lens);
  const poleLength=Math.max(.1,ceiling-center-projectorY-.16);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,poleLength,10),displayMaterials.bracket);
  pole.position.set(0,projectorY+.16+poleLength/2,throwDistance);group.add(pole);
  const plate=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.04,20),displayMaterials.bracket);
  plate.position.set(0,ceiling-center-.02,throwDistance);group.add(plate);
  // Soft beam from the lens to the screen.
  const lensPoint=new THREE.Vector3(.22,projectorY-.02,throwDistance-.44);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>new THREE.Vector3(sx*width/2,sy*height/2,.03));
  const positions=[];
  for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];positions.push(...lensPoint.toArray(),...a.toArray(),...b.toArray());}
  const beamGeometry=new THREE.BufferGeometry();beamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const beam=new THREE.Mesh(beamGeometry,new THREE.MeshBasicMaterial({color:0xcfe6ff,transparent:true,opacity:.05,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  group.add(beam);
}

// ---------------------------------------------------------------------------
// Fact lecterns

const lecternMaterials={
  post:new THREE.MeshStandardMaterial({color:0x2b3238,metalness:.6,roughness:.4}),
  base:new THREE.MeshStandardMaterial({color:0x1f252a,metalness:.4,roughness:.6})
};
function lecternTexture(room,title,text,index,count){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=680;
  const ctx=canvas.getContext('2d'),accent=galleryThemes[room].color;
  ctx.fillStyle='#f6f3ec';ctx.fillRect(0,0,1024,680);
  ctx.fillStyle=accent;ctx.fillRect(0,0,1024,112);
  ctx.fillStyle='#ffffff';ctx.font='600 40px system-ui,Segoe UI,sans-serif';ctx.textAlign='left';
  ctx.fillText(galleryThemes[room].intro.toUpperCase(),48,72);
  ctx.textAlign='right';ctx.font='500 32px system-ui,Segoe UI,sans-serif';
  ctx.fillText(`${index+1} / ${count}`,976,70);
  ctx.textAlign='left';ctx.fillStyle='#1d2a33';
  let size=70;ctx.font=`700 ${size}px system-ui,Segoe UI,sans-serif`;
  while(ctx.measureText(title).width>928&&size>44){size-=4;ctx.font=`700 ${size}px system-ui,Segoe UI,sans-serif`;}
  ctx.fillText(title,48,214);
  ctx.fillStyle='#34444e';ctx.font='400 44px system-ui,Segoe UI,sans-serif';
  wrapText(ctx,text,928).slice(0,7).forEach((line,i)=>ctx.fillText(line,48,300+i*60));
  return canvasTexture(canvas);
}
function addLectern(room,x,z,facing,title,text,index,count){
  const group=new THREE.Group();
  group.name='GalleryFact_'+title.replace(/\W+/g,'_');
  group.position.set(x,0,z);
  group.rotation.y=Math.atan2(facing.x,facing.z);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.38,.05,24),lecternMaterials.base);base.position.y=.025;group.add(base);
  const post=new THREE.Mesh(new THREE.BoxGeometry(.12,.98,.12),lecternMaterials.post);post.position.y=.52;group.add(post);
  const tilt=new THREE.Group();tilt.position.y=1.08;tilt.rotation.x=-.62;group.add(tilt);
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.36,.92,.05),lecternMaterials.post);tilt.add(board);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.86),new THREE.MeshBasicMaterial({map:lecternTexture(room,title,text,index,count),toneMapped:false}));
  face.position.z=.027;tilt.add(face);
  scene.add(group);
  walls.push(new THREE.Box3(new THREE.Vector3(x-.32,0,z-.32),new THREE.Vector3(x+.32,1.4,z+.32)));
  discoveryEntries.push([title,x+facing.x*.2,1.95,z+facing.z*.2,text]);
}

// Free spots near the walls, facing into the room, clear of displays,
// exhibits, doorways and paths.
function lecternSpots(area,avoid){
  const spots=[];
  if(area.circle){
    const {x,z,radius}=area.circle;
    for(let a=0;a<Math.PI*2;a+=Math.PI/36){
      const px=x+Math.cos(a)*(radius-4),pz=z+Math.sin(a)*(radius-4);
      spots.push({x:px,z:pz,facing:new THREE.Vector3(x-px,0,z-pz).normalize(),wall:new THREE.Vector3(px+Math.cos(a)*4,0,pz+Math.sin(a)*4)});
    }
  }else{
    const inset=3.1;
    const sides=[
      {from:[area.minX,area.minZ+inset],to:[area.maxX,area.minZ+inset],facing:[0,1],wall:[0,-inset]},
      {from:[area.minX,area.maxZ-inset],to:[area.maxX,area.maxZ-inset],facing:[0,-1],wall:[0,inset]},
      {from:[area.minX+inset,area.minZ],to:[area.minX+inset,area.maxZ],facing:[1,0],wall:[-inset,0]},
      {from:[area.maxX-inset,area.minZ],to:[area.maxX-inset,area.maxZ],facing:[-1,0],wall:[inset,0]}
    ];
    for(const side of sides){
      const length=Math.hypot(side.to[0]-side.from[0],side.to[1]-side.from[1]);
      for(let d=inset+.8;d<=length-inset-.8;d+=.8){
        const t=d/length,px=side.from[0]+(side.to[0]-side.from[0])*t,pz=side.from[1]+(side.to[1]-side.from[1])*t;
        spots.push({x:px,z:pz,facing:new THREE.Vector3(side.facing[0],0,side.facing[1]),wall:new THREE.Vector3(px+side.wall[0],0,pz+side.wall[1])});
      }
    }
  }
  return spots.filter(spot=>{
    for(const [dx,dz] of [[0,0],[.7,0],[-.7,0],[0,.7],[0,-.7]])if(checkCollision(spot.x+dx,spot.z+dz))return false;
    // A wall must stand behind the lectern; otherwise it would block a doorway.
    const behind=spot.wall.clone().addScaledVector(spot.facing,.2);
    if(!checkCollision(behind.x,behind.z))return false;
    // Reader space in front must be clear.
    const reader=new THREE.Vector3(spot.x,0,spot.z).addScaledVector(spot.facing,1.4);
    if(checkCollision(reader.x,reader.z))return false;
    return avoid.every(({x,z,r})=>Math.hypot(spot.x-x,spot.z-z)>r);
  });
}

function installFactLecterns(blockers){
  let placed=0;
  for(const [room,theme] of Object.entries(galleryThemes)){
    const area=galleryArea(theme);
    if(!area)continue;
    const avoid=blockers.filter(b=>b.x>=area.minX-4&&b.x<=area.maxX+4&&b.z>=area.minZ-4&&b.z<=area.maxZ+4);
    const spots=lecternSpots(area,avoid);
    const chosen=[];
    // Spread the lecterns: each new one goes as far as possible from the others.
    const cx=(area.minX+area.maxX)/2,cz=(area.minZ+area.maxZ)/2;
    while(chosen.length<theme.facts.length&&spots.length){
      let best=-1,bestScore=-Infinity;
      spots.forEach((spot,i)=>{
        const nearest=chosen.length?Math.min(...chosen.map(c=>Math.hypot(c.x-spot.x,c.z-spot.z))):100-Math.hypot(spot.x-cx,spot.z-cz)*.01;
        if(nearest>bestScore){bestScore=nearest;best=i;}
      });
      if(chosen.length&&bestScore<3.2)break;
      chosen.push(spots.splice(best,1)[0]);
    }
    chosen.forEach((spot,i)=>{
      const [title,text]=theme.facts[i];
      addLectern(room,spot.x,spot.z,spot.facing,title,text,i,theme.facts.length);placed++;
    });
    if(chosen.length<theme.facts.length)console.warn('Room for only',chosen.length,'fact panels in',room);
  }
  return placed;
}

// ---------------------------------------------------------------------------
// Exhibit models built from simple shapes, several of them interactive.

function plinth(x,z,radius=1.2,height=.6,color=0xe6e9ec){
  const top=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius*1.04,height,40),new THREE.MeshStandardMaterial({color,roughness:.55}));
  top.position.set(x,height/2,z);scene.add(top);
  const trim=new THREE.Mesh(new THREE.CylinderGeometry(radius+.02,radius+.02,.04,40),new THREE.MeshStandardMaterial({color:0x9aa6ad,metalness:.5,roughness:.35}));
  trim.position.set(x,height,z);scene.add(trim);
  walls.push(new THREE.Box3(new THREE.Vector3(x-radius,0,z-radius),new THREE.Vector3(x+radius,height,z+radius)));
  return height;
}
const exhibitMat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...extra});
let interactionClock=0;
const pulses=[];
function pulse(seconds,update){pulses.push({start:interactionClock,seconds,update});}

function buildAnt(x,z){
  const h=plinth(x,z,1.5,.55);
  const ant=new THREE.Group();ant.position.set(x,h+.45,z);ant.rotation.y=.6;ant.scale.setScalar(1.15);
  const shell=exhibitMat(0x5a2a17,{roughness:.35,metalness:.15});
  [[-.75,.34],[0,.24],[.82,.46]].forEach(([px,r],i)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),shell);s.position.x=px;s.scale.set(i===2?1.35:1,1,1);ant.add(s);});
  const legs=[];
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const leg=new THREE.Group();leg.position.set(-.15+i*.18,0,side*.15);leg.rotation.x=side*1.05;leg.rotation.z=(i-1)*.45;
    const upper=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,.62,8),shell);upper.position.y=.31;leg.add(upper);
    ant.add(leg);legs.push(leg);
  }
  const antennae=[];
  for(const side of [-1,1]){
    const a=new THREE.Group();a.position.set(-1.0,.18,side*.1);a.rotation.set(side*.5,0,.9);
    const stalk=new THREE.Mesh(new THREE.CylinderGeometry(.015,.02,.7,6),shell);stalk.position.y=.35;a.add(stalk);ant.add(a);antennae.push(a);
  }
  scene.add(ant);exhibitGroups.push(ant);
  let busy=0;
  animatedExhibits.push(t=>{
    const speed=busy>t?9:1.2;
    legs.forEach((leg,i)=>leg.rotation.z=((i%3)-1)*.45+Math.sin(t*speed+i)*.12);
    antennae.forEach((a,i)=>a.rotation.z=.9+Math.sin(t*speed*.8+i*1.7)*.16);
  });
  return ()=>{busy=interactionClock+5;};
}

function buildButterfly(x,z){
  const h=plinth(x,z,1.1,.9);
  const holder=new THREE.Group();holder.position.set(x,h+1.2,z);scene.add(holder);exhibitGroups.push(holder);
  const fly=new THREE.Group();holder.add(fly);
  const wingCanvas=document.createElement('canvas');wingCanvas.width=wingCanvas.height=256;
  const w=wingCanvas.getContext('2d');
  const grad=w.createRadialGradient(60,128,10,60,128,200);grad.addColorStop(0,'#ffb12b');grad.addColorStop(.75,'#e2560f');grad.addColorStop(1,'#1a0f08');
  w.fillStyle=grad;w.beginPath();w.ellipse(128,128,124,110,0,0,Math.PI*2);w.fill();
  w.fillStyle='#ffffff';for(let i=0;i<8;i++){w.beginPath();w.arc(200+Math.cos(i)*30,128+Math.sin(i*1.7)*70,7,0,Math.PI*2);w.fill();}
  const wingMat=new THREE.MeshStandardMaterial({map:canvasTexture(wingCanvas),side:THREE.DoubleSide,transparent:true,alphaTest:.1,roughness:.5});
  const wings=[];
  for(const side of [-1,1]){
    const hinge=new THREE.Group();fly.add(hinge);
    const wing=new THREE.Mesh(new THREE.CircleGeometry(.6,32),wingMat);wing.scale.set(1,.82,1);wing.position.x=side*.6;wing.rotation.x=-Math.PI/2;hinge.add(wing);
    wings.push({hinge,side});
  }
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.05,.6,4,8),exhibitMat(0x1a1410));body.rotation.x=Math.PI/2;fly.add(body);
  let flight=0;
  animatedExhibits.push(t=>{
    const flying=flight>interactionClock;
    const beat=flying?Math.sin(t*16):Math.sin(t*1.6)*.35;
    wings.forEach(({hinge,side})=>hinge.rotation.z=side*(.25+beat*.6));
    if(flying){
      const p=1-(flight-interactionClock)/8,a=p*Math.PI*2;
      fly.position.set(Math.sin(a)*3,1.2*Math.sin(p*Math.PI),Math.cos(a)*3-3);
      fly.rotation.y=a+Math.PI/2;
    }else{fly.position.set(0,0,0);fly.rotation.y=t*.15;}
  });
  return ()=>{flight=interactionClock+8;};
}

function buildCrystal(x,z){
  const h=plinth(x,z,1.2,.8,0x2b2f36);
  const cluster=new THREE.Group();cluster.position.set(x,h,z);scene.add(cluster);exhibitGroups.push(cluster);
  const crystal=new THREE.MeshPhysicalMaterial({color:0x9b59d0,emissive:0x3a1260,emissiveIntensity:.3,roughness:.1,transmission:.3,thickness:.5,clearcoat:1});
  const rock=exhibitMat(0x5d5660,{roughness:.9});
  const base=new THREE.Mesh(new THREE.DodecahedronGeometry(.75,0),rock);base.scale.set(1.2,.45,1);base.position.y=.2;cluster.add(base);
  for(let i=0;i<11;i++){
    const a=i*2.39,r=i?.18+.38*Math.sqrt(i/11):0,len=.55+((i*37)%10)/10*.75;
    const point=new THREE.Mesh(new THREE.ConeGeometry(.12+.05*((i*13)%3),len,6),crystal);
    point.position.set(Math.cos(a)*r,.35+len/2,Math.sin(a)*r);point.rotation.set(Math.sin(a)*r*.9,0,-Math.cos(a)*r*.9);
    cluster.add(point);
  }
  const light=new THREE.PointLight(0xb57bff,0,5,2);light.position.set(0,1.3,0);cluster.add(light);
  animatedExhibits.push(()=>{});
  return ()=>pulse(6,p=>{const k=Math.sin(Math.min(1,p)*Math.PI);crystal.emissiveIntensity=.3+k*2.2;light.intensity=k*3;});
}

function buildTornado(x,z){
  const h=plinth(x,z,1.3,.25,0x3a4148);
  const funnel=new THREE.Group();funnel.position.set(x,h,z);scene.add(funnel);exhibitGroups.push(funnel);
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,3.6,32,1,true),new THREE.MeshPhysicalMaterial({color:0xbfd8e6,transparent:true,opacity:.16,roughness:.05,side:THREE.DoubleSide,depthWrite:false}));
  glass.position.y=1.8;funnel.add(glass);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.12,32),exhibitMat(0x3a4148));cap.position.y=3.62;funnel.add(cap);
  const count=900,positions=new Float32Array(count*3),seeds=[];
  for(let i=0;i<count;i++)seeds.push([Math.random(),Math.random()*Math.PI*2,Math.random()]);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const points=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x9fb3c0,size:.05,transparent:true,opacity:.8,depthWrite:false}));
  funnel.add(points);
  let strength=1;
  animatedExhibits.push(t=>{
    const boost=strength>interactionClock?2.6:1;
    seeds.forEach(([hgt,phase,jit],i)=>{
      const y=((hgt+t*.12*boost)%1)*3.4+.05,r=.08+y*.24*(1+.3*Math.sin(t*.7)),a=phase+t*(3.5*boost)-y*.8;
      positions[i*3]=Math.cos(a)*r*(1+jit*.25)+Math.sin(t*1.3+y)*.06;positions[i*3+1]=y;positions[i*3+2]=Math.sin(a)*r*(1+jit*.25);
    });
    geometry.attributes.position.needsUpdate=true;
  });
  return ()=>{strength=interactionClock+6;};
}

function buildVolcanoEruption(){
  const cone=scene.getObjectByName('Museum_VOLCANO_cone_000');
  if(!cone)return null;
  const box=bounds(cone),top=new THREE.Vector3((box.min.x+box.max.x)/2,box.max.y-.2,(box.min.z+box.max.z)/2);
  const count=700,positions=new Float32Array(count*3),velocity=[];
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const lava=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xff6a1a,size:.22,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
  lava.visible=false;lava.frustumCulled=false;scene.add(lava);
  const glow=new THREE.PointLight(0xff5a14,0,22,2);glow.position.copy(top).add(new THREE.Vector3(0,1,0));scene.add(glow);
  let start=-99;
  const reset=i=>{positions[i*3]=top.x;positions[i*3+1]=top.y;positions[i*3+2]=top.z;const a=Math.random()*Math.PI*2,s=Math.random()*1.4;velocity[i]=[Math.cos(a)*s,4+Math.random()*4,Math.sin(a)*s];};
  for(let i=0;i<count;i++)reset(i);
  let last=0;
  animatedExhibits.push(t=>{
    const dt=Math.min(.05,t-last);last=t;
    const age=interactionClock-start;
    if(age>7){lava.visible=false;glow.intensity=0;return;}
    lava.visible=true;glow.intensity=4*Math.max(0,1-age/7)*(1+.3*Math.sin(t*20));
    for(let i=0;i<count;i++){
      const v=velocity[i];v[1]-=9*dt;
      positions[i*3]+=v[0]*dt;positions[i*3+1]+=v[1]*dt;positions[i*3+2]+=v[2]*dt;
      if(positions[i*3+1]<box.min.y+.1){if(age<5)reset(i);else positions[i*3+1]=-50;}
    }
    geometry.attributes.position.needsUpdate=true;
  });
  return {point:top,trigger:()=>{start=interactionClock;for(let i=0;i<count;i++)reset(i);}};
}

function buildAmmonite(x,z,colors=[0xc9a77c,0x8a6a45],name='ammonite'){
  const h=plinth(x,z,1.1,.9);
  const shell=new THREE.Group();shell.position.set(x,h+.95,z);shell.rotation.set(0,.4,0);scene.add(shell);exhibitGroups.push(shell);
  const a=exhibitMat(colors[0],{roughness:.5}),b=exhibitMat(colors[1],{roughness:.6});
  // Spiral of shrinking rings: a logarithmic spiral like a real shell.
  for(let i=0;i<46;i++){
    const angle=i*.32,r=.08*Math.exp(angle*.18),size=.035*Math.exp(angle*.18);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(size,size*.38,8,18),i%2?a:b);
    ring.position.set(Math.cos(angle)*r,Math.sin(angle)*r,0);ring.rotation.y=Math.PI/2;ring.rotation.x=angle;
    shell.add(ring);
  }
  animatedExhibits.push(t=>{shell.rotation.y=.4+Math.sin(t*.2)*.4;});
}

function buildFrog(x,z){
  const h=plinth(x,z,1.4,.35,0x2c5a6b);
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,.05,32,1,false,.3,Math.PI*2-.6),exhibitMat(0x3f8a3a,{side:THREE.DoubleSide}));
  pad.position.set(x,h+.03,z);scene.add(pad);
  const frog=new THREE.Group();frog.position.set(x,h+.06,z);frog.rotation.y=-.8;scene.add(frog);exhibitGroups.push(frog);
  const skin=exhibitMat(0x4caf3a,{roughness:.35}),belly=exhibitMat(0xd8e6a0);
  const body=new THREE.Mesh(new THREE.SphereGeometry(.42,24,16),skin);body.scale.set(1.25,.7,1);body.position.y=.32;frog.add(body);
  const chin=new THREE.Mesh(new THREE.SphereGeometry(.3,20,12),belly);chin.position.set(.22,.22,0);chin.scale.set(1,.6,1);frog.add(chin);
  for(const side of [-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.12,16,12),skin);eye.position.set(.3,.58,side*.2);frog.add(eye);
    const pupil=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),exhibitMat(0x111111));pupil.position.set(.38,.62,side*.22);frog.add(pupil);
    const leg=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),skin);leg.scale.set(1.4,.6,.7);leg.position.set(-.35,.14,side*.38);frog.add(leg);
  }
  const home=frog.position.clone();
  animatedExhibits.push(()=>{});
  return ()=>pulse(1.4,p=>{
    const k=Math.min(1,p);frog.position.y=home.y+Math.sin(k*Math.PI)*1.3;
    frog.rotation.z=Math.sin(k*Math.PI*2)*.25;
  });
}

function buildTree(x,z){
  const tree=new THREE.Group();tree.position.set(x,0,z);scene.add(tree);exhibitGroups.push(tree);
  const bark=exhibitMat(0x6b4a2f,{roughness:.9}),leaves=[exhibitMat(0x2e7d32),exhibitMat(0x3f9a3a),exhibitMat(0x256b2b)];
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,5.2,12),bark);trunk.position.y=2.6;tree.add(trunk);
  for(let i=0;i<5;i++){const root=new THREE.Mesh(new THREE.ConeGeometry(.2,1.4,6),bark);root.position.set(Math.cos(i*1.26)*.55,.25,Math.sin(i*1.26)*.55);root.rotation.set(Math.sin(i*1.26)*1.2,0,-Math.cos(i*1.26)*1.2);tree.add(root);}
  for(let i=0;i<14;i++){
    const a=i*2.4,r=.4+((i*7)%5)*.32,y=5+((i*3)%4)*.55;
    const blob=new THREE.Mesh(new THREE.IcosahedronGeometry(1+((i*5)%3)*.3,1),leaves[i%3]);
    blob.position.set(Math.cos(a)*r,y,Math.sin(a)*r);tree.add(blob);
  }
  walls.push(new THREE.Box3(new THREE.Vector3(x-.7,0,z-.7),new THREE.Vector3(x+.7,5,z+.7)));
  animatedExhibits.push(t=>{tree.rotation.z=Math.sin(t*.5)*.006;});
}

function buildDiorama(x,z,kind){
  const h=plinth(x,z,1.5,.7,kind==='arctic'?0x1d4f73:kind==='island'?0x1f6f9a:0xc9a56b);
  const group=new THREE.Group();group.position.set(x,h,z);scene.add(group);exhibitGroups.push(group);
  if(kind==='arctic'){
    const water=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.45,.04,40),new THREE.MeshPhysicalMaterial({color:0x2a6f9a,roughness:.1,transparent:true,opacity:.85}));group.add(water);
    const ice=new THREE.MeshPhysicalMaterial({color:0xe8f6ff,roughness:.2,transmission:.15,thickness:.4});
    const berg=new THREE.Mesh(new THREE.IcosahedronGeometry(.6,0),ice);berg.scale.set(1.2,1.4,1);berg.position.y=.45;group.add(berg);
    const flat=new THREE.Mesh(new THREE.DodecahedronGeometry(.4,0),ice);flat.scale.set(1.6,.35,1.1);flat.position.set(.7,.08,.5);group.add(flat);
    const bear=new THREE.Group();bear.position.set(.7,.2,.45);group.add(bear);
    const fur=exhibitMat(0xf4f1e8);const b=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),fur);b.scale.set(1.6,1,1);bear.add(b);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.1,12,10),fur);head.position.set(.27,.06,0);bear.add(head);
  }else if(kind==='desert'){
    const sand=exhibitMat(0xe3c48a,{roughness:1});
    const dune=new THREE.Mesh(new THREE.SphereGeometry(1.4,32,12,0,Math.PI*2,0,Math.PI*.18),sand);dune.position.y=-1.25;group.add(dune);
    const cactus=exhibitMat(0x3d7a3b,{roughness:.7});
    const stem=new THREE.Mesh(new THREE.CapsuleGeometry(.18,1.5,6,12),cactus);stem.position.y=.95;group.add(stem);
    for(const [side,hgt] of [[-1,.9],[1,1.2]]){
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.5,6,10),cactus);arm.position.set(side*.34,hgt+.28,0);group.add(arm);
      const elbow=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.2,6,10),cactus);elbow.rotation.z=Math.PI/2;elbow.position.set(side*.2,hgt,0);group.add(elbow);
    }
  }else{
    const sea=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.45,.04,40),new THREE.MeshPhysicalMaterial({color:0x1f8fb8,roughness:.1}));group.add(sea);
    const sand=new THREE.Mesh(new THREE.SphereGeometry(.8,24,12,0,Math.PI*2,0,Math.PI*.32),exhibitMat(0xe9d3a0));sand.position.y=-.55;group.add(sand);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.05,.08,1.3,8),exhibitMat(0x8a6a45));trunk.position.set(.1,.85,0);trunk.rotation.z=-.18;group.add(trunk);
    for(let i=0;i<6;i++){
      const leaf=new THREE.Mesh(new THREE.ConeGeometry(.12,.8,4),exhibitMat(0x2f8a3a));
      leaf.position.set(.22+Math.cos(i*1.05)*.3,1.48,Math.sin(i*1.05)*.3);leaf.rotation.set(Math.sin(i*1.05)*1.2,0,-Math.cos(i*1.05)*1.2-.2);group.add(leaf);
    }
  }
  animatedExhibits.push(t=>{group.rotation.y=t*.08;});
}

function buildOrrery(x,z){
  const h=plinth(x,z,1.7,.85,0x1b2333);
  const system=new THREE.Group();system.position.set(x,h+1.35,z);system.scale.setScalar(1.6);scene.add(system);exhibitGroups.push(system);
  const sun=new THREE.Mesh(new THREE.SphereGeometry(.32,32,16),new THREE.MeshBasicMaterial({color:0xffc443,toneMapped:false}));system.add(sun);
  const sunLight=new THREE.PointLight(0xffd27a,1.6,5,2);system.add(sunLight);
  const brass=new THREE.MeshStandardMaterial({color:0xb08d57,metalness:.8,roughness:.3});
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.84,8),brass);rod.position.y=-.42;system.add(rod);
  const planets=[
    [.5,.05,0x9e9e9e,88],[.68,.08,0xe0c07a,225],[.88,.085,0x3d7bd9,365],[1.05,.065,0xc1502e,687],
    [1.3,.17,0xd8b48a,4333],[1.52,.14,0xe6d29a,10759],[1.68,.1,0x9fd6e0,30687],[1.82,.1,0x4466d6,60190]
  ];
  const bodies=planets.map(([radius,size,color,days],i)=>{
    const arm=new THREE.Group();system.add(arm);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.004,4,96),new THREE.MeshBasicMaterial({color:0x6b7a99,transparent:true,opacity:.5}));ring.rotation.x=Math.PI/2;system.add(ring);
    const p=new THREE.Mesh(new THREE.SphereGeometry(size,20,12),exhibitMat(color,{roughness:.5}));p.position.x=radius;arm.add(p);
    if(i===5){const r=new THREE.Mesh(new THREE.RingGeometry(size*1.3,size*2,32),new THREE.MeshStandardMaterial({color:0xd9c79a,side:THREE.DoubleSide}));r.rotation.x=Math.PI/2.4;p.add(r);}
    arm.rotation.y=i*1.7;
    return {arm,days};
  });
  let fast=0,clock=0,last=0;
  animatedExhibits.push(t=>{
    const dt=Math.min(.05,t-last);last=t;
    clock+=dt*(fast>interactionClock?60:2);
    bodies.forEach(({arm,days},i)=>arm.rotation.y=i*1.7+clock*(365/days)*.35);
  });
  return ()=>{fast=interactionClock+10;};
}

function buildEyeball(x,z){
  const h=plinth(x,z,1,.9,0x2a2433);
  const eye=new THREE.Group();eye.position.set(x,h+1.45,z);scene.add(eye);exhibitGroups.push(eye);
  const white=new THREE.Mesh(new THREE.SphereGeometry(1.1,48,32),new THREE.MeshPhysicalMaterial({color:0xf7f3ee,roughness:.25,clearcoat:.8}));eye.add(white);
  const veinCanvas=document.createElement('canvas');veinCanvas.width=veinCanvas.height=256;
  const v=veinCanvas.getContext('2d');
  const iris=v.createRadialGradient(128,128,20,128,128,128);iris.addColorStop(0,'#173a5a');iris.addColorStop(.6,'#2f7fb0');iris.addColorStop(1,'#0d2236');
  v.fillStyle=iris;v.beginPath();v.arc(128,128,128,0,Math.PI*2);v.fill();
  v.strokeStyle='rgba(180,220,255,.35)';v.lineWidth=2;for(let i=0;i<48;i++){v.beginPath();v.moveTo(128,128);v.lineTo(128+Math.cos(i*.13)*128,128+Math.sin(i*.13)*128);v.stroke();}
  const irisMesh=new THREE.Mesh(new THREE.CircleGeometry(.48,48),new THREE.MeshStandardMaterial({map:canvasTexture(veinCanvas),roughness:.4}));
  irisMesh.position.z=1.11;eye.add(irisMesh);
  const pupil=new THREE.Mesh(new THREE.CircleGeometry(.2,40),new THREE.MeshBasicMaterial({color:0x050505}));pupil.position.z=1.115;eye.add(pupil);
  const cornea=new THREE.Mesh(new THREE.SphereGeometry(.56,32,16,0,Math.PI*2,0,Math.PI*.32),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.18,roughness:0,clearcoat:1,depthWrite:false}));
  cornea.rotation.x=Math.PI/2;cornea.position.z=.71;eye.add(cornea);
  const target=new THREE.Vector3();
  animatedExhibits.push(()=>{
    target.copy(player.position);target.y=Math.max(1.2,target.y);
    const look=new THREE.Matrix4().lookAt(target,eye.position,new THREE.Vector3(0,1,0));
    const q=new THREE.Quaternion().setFromRotationMatrix(look);
    eye.quaternion.slerp(q,.15);
  });
  return ()=>pulse(4,p=>{const k=Math.sin(Math.min(1,p)*Math.PI);pupil.scale.setScalar(1+k*1.2);});
}

function installGalleryExhibits(){
  const add=(title,x,z,y,text,trigger)=>discoveryEntries.push([title,x,y,z,text,undefined,undefined,trigger]);
  const out=[];
  const place=(x,z,r,build,...info)=>{out.push({x,z,r});const trigger=build();if(info.length)add(info[0],x,z,info[1],info[2],trigger);};
  place(-4,-110,3,()=>buildAnt(-4,-110),'Try it: wake the ant',2.2,'Ants are tiny but strong. Some can carry objects many times heavier than their own bodies. Press E again to watch it hurry.');
  place(4,-110,3,()=>buildButterfly(4,-110),'Try it: let the butterfly fly',2.6,'A butterfly’s wings are covered in tiny overlapping scales, which give them their colours. Press E to send it flying.');
  place(-41,-138,2.6,()=>buildCrystal(-41,-138),'Try it: light up the amethyst',2.2,'Amethyst is a purple kind of quartz. Its colour comes from tiny amounts of iron and natural radiation in the rock.');
  place(-41,-106,2.6,()=>buildTornado(-41,-106),'Try it: spin up the tornado',2.6,'The strongest tornadoes can have winds faster than 300 km/h (about 200 mph).');
  const volcano=buildVolcanoEruption();
  if(volcano)add('Try it: make the volcano erupt',-43.6,-123,1.8,'When pressure from gas and magma builds up, a volcano erupts. In 1980, Mount St. Helens blasted about 400 m (1,300 ft) off its own top.',volcano.trigger);
  place(-42,-183,2.6,()=>buildAmmonite(-42,-183),'Ammonite',2.4,'Ammonites were sea animals with spiral shells, related to octopus and squid. They died out 66 million years ago, along with the non-bird dinosaurs.');
  place(-41,-232,3,()=>buildTree(-41,-232),'Trees',2.2,'The tallest known tree is a coast redwood called Hyperion. It is about 116 m (380 ft) tall.');
  place(50,-111,3,()=>buildFrog(50,-111),'Try it: make the frog jump',1.6,'Some frogs can jump more than 20 times their own body length.');
  place(42,-152,3,()=>buildDiorama(42,-152,'arctic'),'Icebergs',2,'About 90% of an iceberg is hidden under the water.');
  place(50,-152,3,()=>buildDiorama(50,-152,'desert'),'Desert survivors',2,'A big saguaro cactus can soak up hundreds of litres of water after one rainstorm and live on it for months.');
  place(58,-152,3,()=>buildDiorama(58,-152,'island'),'New islands',2,'Some islands are brand new. Surtsey, near Iceland, rose out of the sea in a volcanic eruption in 1963.');
  place(40,-200,3.2,()=>buildOrrery(40,-200),'Try it: speed up the planets',2.4,'Planets closer to the Sun orbit faster. Mercury goes round in 88 days, but Neptune takes about 165 years.');
  place(50,-238,3,()=>buildEyeball(50,-238),'Try it: the watching eye',2.6,'Your pupil gets bigger in dim light and smaller in bright light, to control how much light gets in. This eye follows you. Press E to see its pupil change.');
  place(50,-58,3,()=>buildAmmonite(50,-58,[0xf2e6d4,0xb5693a]),'Nautilus shell',2.4,'A nautilus adds a new chamber to its shell as it grows. It floats up or sinks by changing the gas and liquid inside the chambers.');
  return out;
}

// Called by museum.js once the episode screens are in place.
function installGalleries(){
  let last=0;
  animatedExhibits.push(t=>{interactionClock=t;for(let i=pulses.length-1;i>=0;i--){const p=pulses[i],k=(t-p.start)/p.seconds;p.update(k);if(k>=1)pulses.splice(i,1);}last=t;});
  const exhibitSpots=installGalleryExhibits();
  // Keep lecterns away from displays, exhibits and existing fact markers.
  const blockers=[...exhibitSpots];
  scene.traverse(o=>{
    if(o.name?.startsWith('EyewitnessScreen_'))blockers.push({x:o.position.x,z:o.position.z,r:4.6});
  });
  for(const group of exhibitGroups){
    const box=new THREE.Box3().setFromObject(group);
    if(box.isEmpty())continue;
    const c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
    if(c.y>4.5)continue;
    blockers.push({x:c.x,z:c.z,r:Math.max(s.x,s.z)/2+1.6});
  }
  for(const entry of discoveryEntries)blockers.push({x:entry[1],z:entry[3],r:2.2});
  museum.traverse(mesh=>{
    if(mesh.isMesh&&mesh.userData.exhibitPhoto){
      const c=bounds(mesh).getCenter(new THREE.Vector3());
      blockers.push({x:c.x,z:c.z,r:4.4});
    }
  });
  const panels=installFactLecterns(blockers);
  window.museumGalleries={panels,exhibits:exhibitSpots.length};
  console.info('Eyewitness galleries',window.museumGalleries);
}
