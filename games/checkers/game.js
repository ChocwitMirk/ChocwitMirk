import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id), E=Engine(), C=h=>new THREE.Color(h);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a), wait=ms=>tween(ms,()=>{});

// ---------- Worlds ----------
const WORLDS={
  reef:{name:'Aurora reef',a:'#ff4f2b',b:'#7fe9ff',an:'Coral',bn:'Ice',
    props:'reef',under:1,fog:.011,top:'#7fe9e0',mid:'#15929c',low:'#0b5f7d',glowA:'#3dffb0',glowB:'#ff7fc0',aurora:.5,stars:0,sun:'#e8fff4',sunDir:[-.5,.9,-.7],sunSize:.004,
    light:'#d9efe6',dark:'#0a4a4c',rock:'#12393a',crystal:'#9ff5ee',sea:'#1f6f78',sea2:'#d8c795',land:1,key:'#e9fff6',keyI:2.4,bloom:.42,
    css:{ground:'#06302f',panel:'#07393aee',soft:'#b5dcd4',on:'#2b0a02'},root:220,scale:[0,2,4,7,9]},
  mesa:{name:'Sunstone mesa',a:'#d3123f',b:'#0fb5a6',an:'Garnet',bn:'Turquoise',
    top:'#2f7fc0',mid:'#9fd0e6',low:'#ffd9ae',glowA:'#fff1c9',glowB:'#ffb27a',props:'mesa',tex:'sand',aurora:0,stars:0,sun:'#fff3d0',sunDir:[-.7,.32,-1],sunSize:.02,
    light:'#ffe9c9',dark:'#a34a2c',rock:'#8a3b24',crystal:'#ffcf94',sea:'#b8603a',sea2:'#e0a468',land:1,frame:'#a5583a',metal:.05,key:'#fff0d8',keyI:3,bloom:.16,
    css:{ground:'#5a2114',panel:'#5a2114f0',soft:'#ffd9bd',on:'#fff'},root:196,scale:[0,2,5,7,9]},
  moon:{name:'Moon garden',a:'#ffae12',b:'#a98bff',an:'Amber',bn:'Violet',
    top:'#0a0d2b',mid:'#2c3f86',low:'#7f9fd6',glowA:'#7fa8ff',glowB:'#b7ffdf',aurora:.35,stars:1,sun:'#f4f6ff',sunDir:[-.45,.42,-1],sunSize:.045,
    light:'#dfe5f2',dark:'#24452f',rock:'#23304a',crystal:'#8fb4ff',sea:'#101c4d',key:'#dbe6ff',keyI:2.6,bloom:.4,
    css:{ground:'#141c45',panel:'#141c45ee',soft:'#c3cef0',on:'#2b1a00'},root:174.6,scale:[0,3,5,7,10]},
  stones:{name:'Standing stones',a:'#ff7426',b:'#5ccbff',an:'Ember',bn:'Rain',props:'stones',tex:'stone',
    top:'#3b5566',mid:'#8fa9ad',low:'#e6d3ae',glowA:'#ffd9a0',glowB:'#cfe6e0',aurora:0,stars:0,sun:'#ffe9c4',sunDir:[-.6,.2,-1],sunSize:.014,
    light:'#c9c4b6',dark:'#4c5350',rock:'#55584f',frame:'#6b6a60',metal:.05,crystal:'#ffe2b0',sea:'#3d5a2c',sea2:'#7c8a4a',land:1,key:'#ffecd0',keyI:2.8,bloom:.2,
    css:{ground:'#263230',panel:'#263230f0',soft:'#c8d2c6',on:'#2b0f00'},root:164.8,scale:[0,2,5,7,10]},
  temple:{name:'Marble temple',a:'#c9203a',b:'#2c6bd6',an:'Crimson',bn:'Azure',props:'temple',tex:'marble',
    top:'#2f6db5',mid:'#a9d4ee',low:'#fff0d6',glowA:'#ffffff',glowB:'#ffe9bd',aurora:0,stars:0,sun:'#fff4d8',sunDir:[-.6,.35,-1],sunSize:.018,
    light:'#ffffff',dark:'#7d322e',rock:'#cfc6b6',frame:'#d9a441',metal:.85,crystal:'#fff1c4',sea:'#2a86a8',key:'#fff3dc',keyI:2.7,bloom:.14,
    css:{ground:'#1d3a5c',panel:'#1d3a5cf0',soft:'#cfe0f0',on:'#fff'},root:220,scale:[0,2,4,7,11]},
  jungle:{name:'Overgrown jungle',a:'#ff4f86',b:'#ffd029',an:'Orchid',bn:'Marigold',props:'jungle',tex:'wood',
    top:'#0f3b2c',mid:'#3f8a4a',low:'#e9e08c',glowA:'#d8ff7a',glowB:'#7affc0',aurora:.1,stars:0,sun:'#fff2b0',sunDir:[-.45,.3,-1],sunSize:.014,
    light:'#e2bb7e',dark:'#6b452a',rock:'#4a3320',frame:'#5f7d2e',metal:.05,crystal:'#e8ff8a',sea:'#0f4a32',sea2:'#2f7a35',land:.45,key:'#fff3c4',keyI:2.7,bloom:.3,
    css:{ground:'#123322',panel:'#123322f0',soft:'#c5dfb8',on:'#2b0010'},root:196,scale:[0,2,4,7,9]},
  grave:{name:'Zombie graveyard',a:'#f0452f',b:'#9be04a',an:'Blood',bn:'Bile',props:'grave',tex:'grave',
    top:'#0c0a18',mid:'#2b3a34',low:'#87a052',glowA:'#9dff5a',glowB:'#5affb0',aurora:.16,stars:.6,sun:'#f3f0c8',sunDir:[-.42,.36,-1],sunSize:.06,
    light:'#c6bf9f',dark:'#3d3340',rock:'#2f2630',frame:'#3a3238',metal:.5,crystal:'#a8ff5e',sea:'#1a1712',sea2:'#40502a',land:1,key:'#d9ecc0',keyI:2.5,bloom:.36,
    css:{ground:'#1c1a24',panel:'#1c1a24f2',soft:'#c6cfae',on:'#200400'},root:155.6,scale:[0,1,3,7,8]}
};
const MATCH={gem:'reef',stone:'stones',marble:'temple',plant:'jungle',zombie:'grave',turtle:'reef'};
const POWERS={
  1:{name:'Scattergun',c:'#ffb02e',d:'Take aim and blast any enemy that is not shielded. A king loses its crown.'},
  2:{name:'Lightning',c:'#fff06a',d:'Strikes a king, or the enemy stone nearest your side.'},
  3:{name:'Shield',c:'#5fd0ff',d:'Your stone cannot be taken for two enemy turns.'},
  4:{name:'Crown',c:'#ffd447',d:'Your stone becomes a king at once. A king gets a shield.'},
  5:{name:'Revive',c:'#6dff9c',d:'Brings a lost stone back on your home row. With none lost, you get a shield.'},
  6:{name:'Freeze',c:'#c4f3ff',d:'The other side misses a turn, so you move again.'},
  7:{name:'Backfire',c:'#ff62c8',d:'The next enemy to jump or blast this stone is destroyed instead.'}};
const PACE={slow:['Slow',6,2],normal:['Normal',3,3],fast:['Fast',2,4],max:['Nonstop',1,6]}; // name, turns between new power-ups, most on the board at once
const OPP={easy:'Easy',medium:'Medium',hard:'Hard',two:'Same screen',online:'Play a friend with a code'};
const LEVEL={easy:{depth:2,ms:300,noise:90},medium:{depth:5,ms:600,noise:14},hard:{depth:30,ms:1100,noise:0}};

// ---------- Saved state ----------
const KEY='kingstone.v1';
let S={opp:'medium',world:'reef',force:true,sound:true,skins:['gem','gem'],match:null,power:true,kinds:[1,2,3,4,5,6,7],pace:'normal',board:E.start(),turn:1,hist:[],quiet:0,last:null,live:false,flips:{'1':0,'-1':0},forfeit:0}; // flips: table flips each side has used this game
const load=d=>{if(d&&Array.isArray(d.board)&&(d.board.length===64||d.board.length===193)&&WORLDS[d.world]&&OPP[d.opp])S={...S,...d}};
try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
const SKINS={gem:'Gem',stone:'Stone',marble:'Marble',plant:'Plant',zombie:'Zombie',turtle:'Sea turtle'};
const goodKinds=k=>Array.isArray(k)&&k.length>0&&k.length<8&&k.every(v=>POWERS[v]);
if(!goodKinds(S.kinds))S.kinds=[1,2,3,4,5,6,7];if(!Object.hasOwn(PACE,S.pace))S.pace='normal';
if(!Array.isArray(S.skins)||S.skins.length!==2||S.skins.some(k=>!SKINS[k]))S.skins=['gem','gem'];
if(S.match===null)S.match=S.world==='reef'; // saves from before matching boards keep a world that was picked by hand
if(S.match)S.world=MATCH[S.skins[0]];
const skinOf=s=>S.skins[+s>0?0:1];
const save=()=>{try{localStorage.setItem(S.online?KEY+'.online':KEY,JSON.stringify(S))}catch{}};
const mine=()=>S.online?S.online.side:1; // the side this player controls; online, the friend who joins plays the far side
const W=()=>WORLDS[S.world], human=s=>S.opp==='two'||s===mine(), posKey=(b,t)=>b.join()+t;

// ---------- Scene ----------
const canvas=$('view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
let ratio=Math.min(devicePixelRatio||1,2);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#000',0); // only the reef uses it, as water haze
const camera=new THREE.PerspectiveCamera(44,1,.1,400);
const controls=new OrbitControls(camera,canvas);
Object.assign(controls,{enablePan:false,enableDamping:true,dampingFactor:.08,minPolarAngle:.12,maxPolarAngle:1.4,rotateSpeed:.6});
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4}));
const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.4,.6,.9);
composer.addPass(new RenderPass(scene,camera));composer.addPass(bloom);composer.addPass(new OutputPass());

const NOISE=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const U={time:{value:0}};for(const k of ['top','mid','low','glowA','glowB','sun','sea','sea2'])U[k]={value:C('#000')};
for(const k of ['aurora','stars','sunSize','land','under'])U[k]={value:0};U.sunDir={value:new THREE.Vector3(0,.2,-1)};
const SKY=`uniform float under;uniform float time,aurora,stars,sunSize;uniform vec3 top,mid,low,glowA,glowB,sun,sea,sunDir;${NOISE}
float caustic(vec2 p){float t=time*.35;float a=fbm(p+vec2(t,t*.6)),b=fbm(p*1.35-vec2(t*.7,-t));return pow(1.-abs(a-b)*2.4,7.)*step(abs(a-b),.4166);}
vec3 water(vec3 d,float disc){float y=max(d.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.4,y));c=mix(c,top,smoothstep(.35,.95,y));
 float a=atan(d.x,-d.z);float ray=n(vec2(a*7.+time*.06,time*.09))*n(vec2(a*17.-time*.05,3.+time*.07));c+=mix(glowA,top,.6)*ray*smoothstep(.0,.5,y)*.75*disc;
 float w=n(vec2(a*3.-time*.04,time*.05+9.));c+=aurora*mix(glowA,glowB,w)*pow(n(vec2(a*5.+time*.05,y*2.-time*.03)),3.)*smoothstep(.04,.3,y)*.55*disc;
 c+=sun*caustic(d.xz/(y+.12)*2.2)*smoothstep(.3,.8,y)*.7;return c;}
vec3 sky(vec3 d,float disc){if(under>.5)return water(d,disc);float y=max(d.y,0.);
 vec3 c=mix(low,mid,smoothstep(0.,.16,y));c=mix(c,top,smoothstep(.1,.62,y));
 float cl=fbm(vec2(d.x/(y+.18),d.z/(y+.18))*1.4+time*.012);
 c=mix(c,mix(low,sun,.35),smoothstep(.52,.85,cl)*.45*smoothstep(.02,.15,y)*(1.-smoothstep(.3,.7,y)));
 vec2 q=d.xz/(y+.28);float band=fbm(vec2(q.x*1.1+time*.03,q.y*.5-time*.02));
 float cur=pow(1.-abs(sin(q.y*1.7+band*6.)),5.)*(.35+.65*n(vec2(q.x*16.+time*.35,3.)));
 c+=aurora*cur*mix(glowA,glowB,smoothstep(.3,.75,y+band*.3))*smoothstep(.06,.25,y)*.75;
 vec2 g=vec2(atan(d.x,d.z)*42.,asin(clamp(d.y,-1.,1.))*42.);vec2 id=floor(g);float st=h(id);
 c+=disc*stars*step(.955,st)*smoothstep(.12,.0,length(fract(g)-.5))*(.5+.5*sin(time*2.+st*90.))*smoothstep(.1,.4,y)*1.4;
 float s=dot(d,normalize(sunDir));c+=sun*(disc*smoothstep(1.-sunSize*.5,1.-sunSize*.5+.0012,s)*1.3+pow(max(s,0.),40.)*.4);
 return c;}`;
const skyMat=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;${SKY}void main(){gl_FragColor=vec4(sky(normalize(v),1.),1.);}`});
const skyMesh=new THREE.Mesh(new THREE.SphereGeometry(180,48,32),skyMat);scene.add(skyMesh);
const sea=new THREE.Mesh(new THREE.CircleGeometry(178,64).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:U,
  vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying vec3 w;uniform float land;uniform vec3 sea2;${SKY}void main(){vec3 e=normalize(w-cameraPosition);float ds=length(w-cameraPosition);
   vec2 p=w.xz*.32;float t=time*.25,k=1./(1.+ds*.035);
   float a=fbm(p+vec2(t,-t*.6)),b=fbm(p.yx*1.3+vec2(-t*.7,t));
   vec3 nn=normalize(vec3((a-.5)*1.1*k,1.,(b-.5)*1.1*k));vec3 r=reflect(e,nn);r.y=abs(r.y);
   float f=.42+.58*pow(1.-max(dot(-e,nn),0.),3.);
   vec3 c=mix(sea*(.7+.6*a),sky(normalize(r),0.),f);
   if(land>0.){float g=fbm(w.xz*.55),d=fbm(w.xz*3.1);vec3 e2=mix(sea,sea2,smoothstep(.3,.7,g))*(.45+.9*d);float mist=smoothstep(.45,.8,fbm(w.xz*.09+vec2(t*.25,t*.1)));e2=mix(e2,low,mist*.45);e2+=under*sun*caustic(w.xz*.42)*.55*exp(-ds*.02);c=mix(c,e2,land);}
   if(under>.5)c=mix(c,low,1.-exp(-ds*ds*.0006));gl_FragColor=vec4(mix(c,low,smoothstep(70.,175.,ds)*.8),1.);}`}));
sea.position.y=-5;scene.add(sea);

const key=new THREE.DirectionalLight('#fff',2.4);key.position.set(-6,11,-3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30});key.shadow.bias=-.0004;key.shadow.normalBias=.03;key.shadow.radius=5;
const flash=new THREE.PointLight('#fff',0,14,1.6);scene.add(key,flash);

// ---------- Board ----------
const slabs=[]; // the four sides of the frame
const board=new THREE.Group();scene.add(board);
let flip=1; // -1 turns the board round, so the friend who joins also plays from the near edge
const px=i=>((i&7)-3.5)*flip, pz=i=>((i>>3)-3.5)*flip;
const tileG=new RoundedBoxGeometry(.965,.34,.965,3,.055), tiles=[];
const lightM=new THREE.MeshPhysicalMaterial({roughness:.32,clearcoat:.6,clearcoatRoughness:.25});
for(let i=0;i<64;i++){const dark=((i>>3)+i)%2, m=dark?new THREE.MeshPhysicalMaterial({roughness:.22,clearcoat:1,clearcoatRoughness:.12}):lightM;
  const t=new THREE.Mesh(tileG,m);t.position.set(px(i),-.17,pz(i));t.receiveShadow=true;t.castShadow=true;t.userData.sq=i;t.userData.glow=0;t.userData.dark=dark;board.add(t);tiles.push(t)}
const rockM=new THREE.MeshStandardMaterial({roughness:.75,metalness:.1,flatShading:true});
const frameM=new THREE.MeshPhysicalMaterial({roughness:.3,metalness:.75,clearcoat:.5});
for(const [x,z,w,d] of [[0,4.27,9.08,.5],[0,-4.27,9.08,.5],[4.27,0,.5,8.04],[-4.27,0,.5,8.04]]){
  const f=new THREE.Mesh(new RoundedBoxGeometry(w,.44,d,3,.09),frameM);f.position.set(x,-.2,z);f.receiveShadow=f.castShadow=true;board.add(f);slabs.push(f)}
{ // broken-off rock beneath the board
  const g=new THREE.CylinderGeometry(6.1,1,3.6,14,6).rotateY(Math.PI/4).toNonIndexed(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sin(x*3.1+y*2.3)*Math.cos(z*2.7-y*1.9);
    if(y<1.7){p.setXYZ(i,x*(1+s*.16),y+s*.35,z*(1+s*.16))}
    else{const m=Math.max(Math.abs(x),Math.abs(z))||1,l=Math.hypot(x,z);const k=l/m;p.setXYZ(i,Math.max(-4.45,Math.min(4.45,x*k*.8)),y,Math.max(-4.45,Math.min(4.45,z*k*.8)))}}
  g.computeVertexNormals();const r=new THREE.Mesh(g,rockM);r.position.y=-2.2;board.add(r)}
const crystalM=new THREE.MeshPhysicalMaterial({roughness:.1,clearcoat:1,flatShading:true,emissiveIntensity:.35});
const crystalG=(()=>{const g=new THREE.LatheGeometry([[0,0],[.16,0],[.2,.55],[.13,.86],[0,1.1]].map(p=>new THREE.Vector2(...p)),6);return g})();
const cr=new THREE.InstancedMesh(crystalG,crystalM,150);cr.castShadow=true;{
  const o=new THREE.Object3D();let k=0;
  for(const [x,z] of [[-4.8,-4.8],[4.8,-4.8]])for(let j=0;j<24;j++){
    const a=rnd(0,6.28),r=rnd(0,.75),s=rnd(.5,1.5);o.position.set(x+Math.cos(a)*r,-.95,z+Math.sin(a)*r);
    o.rotation.set(Math.sin(a)*r*.7+z*.03,0,-Math.cos(a)*r*.7-x*.03);o.scale.set(s,s*rnd(.9,1.7),s);o.updateMatrix();cr.setMatrixAt(k++,o.matrix)}
  for(;k<150;k++){const a=rnd(0,6.28),r=rnd(15,75),s=rnd(1.2,4)*(r/28);o.position.set(Math.cos(a)*r,-5.4,Math.sin(a)*r);if(o.position.z>4&&Math.abs(o.position.x)<16)o.position.z*=-1;
    o.rotation.set(rnd(-.35,.35),a,rnd(-.35,.35));o.scale.set(s*1.3,s*rnd(.8,1.8),s*1.3);o.updateMatrix();cr.setMatrixAt(k,o.matrix)}
  cr.frustumCulled=false}board.add(cr);
const cursor=new THREE.Mesh(new THREE.RingGeometry(.4,.46,4,1).rotateZ(Math.PI/4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.9}));cursor.visible=false;scene.add(cursor);

// ---------- Gems ----------
const lathe=(pts,n)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n);
// Each cut is a list of planes [nx,ny,nz,distance]. The mesh is built from them, and the shader follows light through the same planes.
const cut=(n,...rows)=>{const out=[[0,1,0,.285],[0,-1,0,0]];for(const [turn,tilt,rad,y,k=1] of rows)for(let i=0;i<n*k;i++){const a=(i+turn)/(n*k)*6.28319,c=Math.cos(tilt),q=Math.sin(tilt);out.push([c*Math.cos(a),q,c*Math.sin(a),c*rad+q*y])}return out};
const CUTS={ '1':cut(8,[0,.86,.405,.15],[.5,1.13,.27,.262],[.5,.55,.42,.13,2],[0,-.72,.415,.12],[.5,-.98,.375,.075]), '-1':cut(6,[0,.62,.4,.13],[0,1.02,.33,.215],[0,-.42,.4,.13],[.5,-.86,.4,.07]) };
function cutGem(P){const v=[],n=P.length,det=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){const a=P[i],b=P[j],c=P[k],D=det(a,b,c);if(Math.abs(D)<1e-4)continue;
    const q=[0,1,2].map(x=>{const m=[a,b,c].map(r=>{const t=r.slice(0,3);t[x]=r[3];return t});return det(...m)/D});
    if(P.every(r=>r[0]*q[0]+r[1]*q[1]+r[2]*q[2]<=r[3]+1e-5)&&!v.some(w=>Math.hypot(w.x-q[0],w.y-q[1],w.z-q[2])<1e-3))v.push(new THREE.Vector3(...q))}
  return new ConvexGeometry(v)}
const gemG={ '1':cutGem(CUTS['1']), '-1':cutGem(CUTS['-1']) };
const gemM={}, inlayM={};
const gemEnv=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
const gemU={env:{value:gemEnv.texture},lightC:{value:C('#fff')},darkC:{value:C('#000')},lit:{value:1}};
// Clear crystal: light bends in through the facet, bounces inside, and leaves with a little rainbow spread. Rays that leave
// downwards land on the board, so the squares show through the stone.
const GEM_V='varying vec3 vP,vN,vC;void main(){vP=position;vN=normal;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const GEM_F=`uniform samplerCube env;uniform vec3 tint,lightC,darkC;uniform float lit;uniform vec4 P[N];uniform mat4 modelMatrix;varying vec3 vP,vN,vC;
vec3 sky(vec3 d,float l){return min(textureLod(env,vec3(-d.x,d.yz),l).rgb,vec3(7.));}
vec3 outside(vec3 p,vec3 d){vec3 w=(modelMatrix*vec4(p,1.)).xyz,v=normalize(mat3(modelMatrix)*d);
 if(v.y<-.01){vec2 h=w.xz+v.xz*max(w.y,0.)/-v.y;if(max(abs(h.x),abs(h.y))<4.){vec2 q=fract((floor(h.x)+floor(h.y))*vec2(.5));return mix(lightC,darkC,step(.25,q.x))*lit+tint*.12*smoothstep(.6,.1,length(v.xz*max(w.y,0.)/-v.y));}}
 return sky(v,1.);}
void main(){vec3 d=normalize(vP-vC),n=normalize(vN);float c=max(dot(-d,n),0.),F=.09+.91*pow(1.-c,5.);
 vec3 R=reflect(d,n),spec=sky(normalize(mat3(modelMatrix)*R),0.)*F;
 vec3 o=vP,q=refract(d,n,1./1.75),sum=vec3(0.);float thr=1.,path=0.;
 for(int b=0;b<4;b++){float t=9.;vec3 m=vec3(0.,1.,0.);
  for(int i=0;i<N;i++){float k=dot(q,P[i].xyz);if(k>1e-4){float e=(P[i].w-dot(o,P[i].xyz))/k;if(e>1e-4&&e<t){t=e;m=P[i].xyz;}}}
  if(t>8.)break;o+=q*t;path+=t;float cs=dot(q,m);vec3 g=refract(q,-m,1.75);float f=1.;
  vec3 keep=mix(vec3(1.),tint,1.-exp(-path*3.2));
  if(dot(g,g)>.5){f=.075+.925*pow(1.-cs,5.);vec3 r1=refract(q,-m,1.71),r2=refract(q,-m,1.79);if(dot(r2,r2)<.5)r2=g;
   sum+=thr*(1.-f)*keep*vec3(outside(o,r1).r,outside(o,g).g,outside(o,r2).b);}
  thr*=f;q=reflect(q,m);if(b==3)sum+=thr*keep*sky(normalize(mat3(modelMatrix)*q),2.);if(thr<.02)break;}
 float edge=pow(1.-c,2.);sum+=tint*mix(tint,vec3(1.),.35)*(.13+.3*edge);
 float a=mix(.8,1.,F);gl_FragColor=vec4(sum*(1.-F)*a+spec,a);}`;
for(const s of ['1','-1']){const N=CUTS[s].length;gemM[s]=new THREE.ShaderMaterial({uniforms:{...gemU,tint:{value:C('#fff')},P:{value:CUTS[s].map(p=>new THREE.Vector4(...p))}},defines:{N},vertexShader:GEM_V,fragmentShader:GEM_F,transparent:true,premultipliedAlpha:true});
  inlayM[s]=new THREE.MeshStandardMaterial({emissiveIntensity:1.1,roughness:.3})}
// the pool of coloured light a clear stone throws on the board. It stays on the board while the stone jumps.
const poolG=new THREE.PlaneGeometry(1.5,1.5).rotateX(-Math.PI/2), poolM={};
for(const s of ['1','-1'])poolM[s]=new THREE.ShaderMaterial({uniforms:{tint:gemM[s].uniforms.tint},transparent:true,premultipliedAlpha:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 tint;varying vec2 vU;void main(){float r=length(vU);float dark=smoothstep(.56,.34,r)*.5;vec2 q=vU-vec2(.1,.12);float a=atan(q.y,q.x),l=length(q);float glow=smoothstep(.62,.1,l)*(.55+.45*sin(a*8.)*smoothstep(.1,.4,l));gl_FragColor=vec4(tint*glow*.34,dark*.8);}'});
function pool(s){const m=new THREE.Mesh(poolG,poolM[s]);m.position.y=.012;m.onBeforeRender=()=>{m.matrixWorld.elements[13]=.012};return m}
const pointG=new THREE.OctahedronGeometry(.075).scale(.7,1.5,.7);

// Every style gives a body plus a decoration on top. The two sides also differ in shape, not only in colour.
const wob=(x,y,z,f)=>Math.sin(x*f+z*2.1)*Math.cos(z*f*1.13-y*3)+.5*Math.sin(x*f*2.3-z*f*1.7+y*4);
function blob(pts,seg,amp,f){const g=mergeVertices((()=>{const l=lathe(pts,seg);l.deleteAttribute('uv');l.deleteAttribute('normal');return l})(),1e-4),p=g.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+amp*wob(x,y,z,f);p.setXYZ(i,x*k,y>.02?y*(1+amp*.8*wob(z,y,x,f)):y,z*k);uv[i*2]=x*1.1+.5;uv[i*2+1]=z*1.1+y*.6+.5}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeVertexNormals();return g}
function paintTex(f){const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);
  const h=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)},no=(u,v)=>{const i=Math.floor(u),j=Math.floor(v);let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
  const fb=(u,v)=>no(u,v)*.5+no(u*2,v*2)*.27+no(u*4,v*4)*.15+no(u*8,v*8)*.08;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4,q=f(i/n,j/n,fb);d.data[o]=q[0]*255;d.data[o+1]=q[1]*255;d.data[o+2]=q[2]*255;d.data[o+3]=255}
  x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), clamp1=v=>Math.max(0,Math.min(1,v)), srgb=c=>{const o={};C(c).getRGB(o,THREE.SRGBColorSpace);return [o.r,o.g,o.b]};
const part=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m};
const at=(g,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);o.updateMatrix();return g.clone().applyMatrix4(o.matrix)};
const ring3=(n,f)=>mergeGeometries(Array.from({length:n},(_,i)=>f(i/n*Math.PI*2,i)));
const geo={}, once=(k,f)=>geo[k]||(geo[k]=f());
let kit={}; // materials for each side's chosen style, rebuilt when the style or world changes
function buildKit(){
  for(const s in kit)for(const m of Object.values(kit[s].m)){m.map?.dispose();m.dispose()}kit={};
  for(const s of ['1','-1']){const k=skinOf(s),col=s>0?W().a:W().b,rgb=srgb(col),P=o=>new THREE.MeshPhysicalMaterial(o),m={};let debris=[col],make;
    if(k==='gem')make=()=>{const b=part(gemG[s],gemM[s]);b.castShadow=b.receiveShadow=false;return [b,pool(s)]};
    const band=()=>once('band'+(s>0?1:0),()=>new THREE.TorusGeometry(.4,.048,8,s>0?40:6).rotateX(Math.PI/2));
    if(k==='stone'){
      m.rock=P({map:paintTex((u,v,f)=>{const g=.24+.42*f(u*7,v*7),c=mix3([g,g*.97,g*.92],rgb,.16);return f(u*5+9,v*5)>.62?mix3(c,[.3,.38,.16],.6):c}),roughness:.95,flatShading:true});
      m.glow=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.75,roughness:.4});debris=['#77736b','#5c5952','#8f8a80',col];
      const g=once('stone',()=>blob([[0,0],[.33,0],[.41,.07],[.42,.16],[.35,.25],[.18,.27],[0,.27]],15,.055,9));
      const rune=once('rune'+s,()=>mergeGeometries([new THREE.TorusGeometry(.2,.028,4,s>0?3:4).rotateX(Math.PI/2),new THREE.TorusGeometry(.055,.028,4,s>0?3:4).rotateX(Math.PI/2)]));
      make=()=>{const b=new THREE.Group();b.add(part(g,m.rock),part(once('sband'+s,()=>new THREE.TorusGeometry(.415,.022,6,s>0?40:6).rotateX(Math.PI/2)),m.glow,0,.115));return [b,part(rune,m.glow,0,.285)]}}
    if(k==='marble'){
      const base=s>0?[.93,.92,.9]:[.035,.035,.045],vein=s>0?[.03,.03,.04]:[.95,.94,.92],cloud=s>0?[1,1,1]:[.13,.13,.15]; // white with black veins, black with white veins
      m.marble=P({map:paintTex((u,v,f)=>{const w=f(u*3,v*3),a=Math.pow(1-Math.abs(Math.sin((u*2.2+v*1.4+w*3.2)*3.14)),9),b=Math.pow(1-Math.abs(Math.sin((v*3.1-u*1.6+w*4.4)*3.14)),16);return mix3(mix3(base,cloud,f(u*4+5,v*4)*.6),vein,clamp1(a*.85+b*.6))}),roughness:.12,clearcoat:1,clearcoatRoughness:.04});
      m.trim=P({color:s>0?'#111114':'#f4f2ee',roughness:.2,clearcoat:1});debris=s>0?['#f4f1ec','#dcd8d2','#141416','#ffffff']:['#0c0c0f','#1d1d22','#f2f0ec','#ffffff'];
      const g=once('marble',()=>blob([[0,0],[.34,0],[.4,.03],[.42,.09],[.42,.16],[.4,.22],[.35,.255],[.31,.255],[.285,.225],[.25,.225],[.225,.255],[.15,.262],[0,.262]],56,0,1));
      make=()=>{const b=new THREE.Group();b.add(part(g,m.marble),part(band(),m.trim,0,.125));return [b,part(once('mtop'+s,()=>s>0?new THREE.SphereGeometry(.085,24,12,0,6.3,0,1.57).scale(1,.6,1):new THREE.OctahedronGeometry(.1).scale(1,.55,1)),m.trim,0,.26)]}}
    if(k==='plant'){
      m.moss=P({map:paintTex((u,v,f)=>{const n=f(u*14,v*14);return mix3([.1,.22,.05],[.36,.55,.14],n)}),roughness:1});
      m.leaf=new THREE.MeshStandardMaterial({color:'#5fa02c',roughness:.65,side:THREE.DoubleSide,flatShading:true});m.petal=P({color:col,emissive:col,emissiveIntensity:.18,roughness:.5,side:THREE.DoubleSide});m.heart=new THREE.MeshStandardMaterial({color:s>0?'#ffd84a':'#fff3b8',roughness:.7});
      debris=['#5fa02c','#7dbb3a','#3f7a1e',col,col];
      const g=once('moss',()=>blob([[0,0],[.31,0],[.38,.05],[.39,.12],[.32,.19],[.18,.225],[0,.23]],30,.07,13));
      const blades=once('blades',()=>mergeGeometries(Array.from({length:64},(_,i)=>{const a=i*2.4,q=.13+.24*Math.sqrt(i/64),h=.1+.1*Math.abs(Math.sin(i*7.7));return at(new THREE.ConeGeometry(.017,1,3).translate(0,.5,0),Math.cos(a)*q,.2-q*q*.75,Math.sin(a)*q,Math.sin(a)*q*1.9,0,-Math.cos(a)*q*1.9,1,h,1)})));
      const fan=once('leaves',()=>ring3(7,a=>at(new THREE.SphereGeometry(1,8,5),Math.cos(a)*.35,.045,Math.sin(a)*.35,0,-a,.3,.12,.014,.06)));
      const petals=once('petals'+s,()=>s>0?ring3(8,a=>at(new THREE.SphereGeometry(1,10,6),Math.cos(a)*.14,.02,Math.sin(a)*.14,0,-a,.35,.095,.018,.052)):mergeGeometries([0,1].map(l=>ring3(5,a=>{const b=a+l*.63,q=l?.09:.15;return at(new THREE.ConeGeometry(1,2,4).rotateZ(-Math.PI/2),Math.cos(b)*q,.02+l*.05,Math.sin(b)*q,0,-b,.4+l*.3,.1,.018,.06)}))));
      make=()=>{const b=new THREE.Group(),sw=part(blades,m.leaf);b.add(part(g,m.moss),sw,part(fan,m.leaf));b.userData.sway=sw;const f=new THREE.Group();f.add(part(petals,m.petal),part(once('heart',()=>new THREE.SphereGeometry(.06,12,8)),m.heart,0,.045));f.position.y=.3;f.scale.setScalar(1.35);f.userData.sway=f;return [b,f]}}
    if(k==='turtle'){
      // side one: coral turtles with five-armed starfish. Side two: blue turtles with six-armed ones.
      const lin3=q=>{const c=new THREE.Color().setRGB(...q,THREE.SRGBColorSpace);return [c.r,c.g,c.b]},hue=mix3(rgb,s>0?[1,.42,.1]:[.1,.42,1],.45);
      const shellC=mix3(hue,[0,0,0],.38),groove=mix3(hue,[.03,.02,.05],.86),rimC=mix3(hue,[1,.93,.7],.42),skinC=s>0?[.93,.72,.34]:[.36,.8,.76],spotC=mix3(skinC,groove,.55),starC=s>0?[1,.95,.5]:[1,.78,.95],tipC=s>0?[1,.72,.1]:[1,.36,.72];
      const paint=(g,f)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const a=g.attributes.position,c=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)c.set(lin3(typeof f==='function'?f(a.getX(i),a.getY(i),a.getZ(i)):f),i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
      const key='turtle'+s+col,dome=(x,z)=>.08+.2*Math.sqrt(Math.max(0,1-(x/.32)**2-(z/.355)**2));
      const spots=(x,y,z)=>Math.sin(x*71+z*23)*Math.sin(z*67-x*19)*Math.sin(y*60+1)>.22?spotC:skinC;
      const plates=[[0,0],[0,.17],[0,-.17],...[-1,1].flatMap(q=>[[q*.15,.09],[q*.15,-.09],[q*.13,.25],[q*.13,-.25]])];
      const body=once(key+'b',()=>{const g=new THREE.SphereGeometry(1,64,22,0,6.2832,0,1.5708),a=g.attributes.position;const seam=(x,z)=>{const d=plates.map(q=>Math.hypot(x-q[0],z-q[1])).sort((m,n)=>m-n);return clamp1((d[1]-d[0])/.035)};
        for(let i=0;i<a.count;i++){const x=a.getX(i)*.32,z=a.getZ(i)*.355;a.setXYZ(i,x,.08+a.getY(i)*.2+(seam(x,z)-1)*.013,z)}g.computeVertexNormals();
        const rim=new THREE.TorusGeometry(.33,.035,10,48).rotateX(Math.PI/2).scale(1,.8,1.1).translate(0,.085,0);
        const back=[-1,1].map(q=>paint(at(new THREE.SphereGeometry(1,14,8),q*.25,.055,-.33,0,q*-.7,0,.075,.022,.13),spots));
        return mergeGeometries([paint(g,(x,y,z)=>mix3(groove,mix3(shellC,hue,clamp1((y-.1)*6)),seam(x,z))),paint(rim,(x,y,z)=>Math.sin(Math.atan2(z,x)*16)>-.75?rimC:groove),paint(new THREE.CircleGeometry(.34,32).rotateX(Math.PI/2).scale(1,1,1.08).translate(0,.06,0),skinC),paint(at(new THREE.ConeGeometry(.035,.12,8),0,.06,-.42,-1.6),skinC),...back])});
      const fin=q=>once(key+'f'+q,()=>{const g=new THREE.SphereGeometry(1,20,10),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=(a.getX(i)+1)/2;a.setXYZ(i,q*u*.27,a.getY(i)*.026*(1.2-u*.7),a.getZ(i)*.092*(1.15-u*.5)-u*u*.16)}g.computeVertexNormals();return paint(g,spots)});
      const head=once(key+'h',()=>{const e=[-1,1].flatMap(q=>[paint(at(new THREE.SphereGeometry(1,14,10),q*.062,.045,.115,0,0,0,.034),[1,1,.97]),paint(at(new THREE.SphereGeometry(1,12,8),q*.074,.05,.135,0,0,0,.021),[.03,.03,.05]),paint(at(new THREE.SphereGeometry(1,6,5),q*.078,.062,.151,0,0,0,.0065),[1,1,1])]);
        const smile=paint(at(new THREE.TorusGeometry(.045,.006,5,14,2.2),0,-.01,.163,.35,0,-2.67),groove);
        return mergeGeometries([paint(at(new THREE.SphereGeometry(1,20,14),0,.01,.09,0,0,0,.092,.082,.1),spots),paint(at(new THREE.SphereGeometry(1,12,8),0,-.01,0,0,0,0,.06,.05,.1),skinC),smile,...e])});
      const star=once(key+'s',()=>{const n=s>0?5:6,A=n*18,B=10,v=[],ix=[],reach=t=>.1+.17*Math.pow(.5+.5*Math.cos(n*t),s>0?1.15:1.4);
        for(let j=0;j<=B;j++)for(let i=0;i<A;i++){const t=i/A*6.28319,u=j/B,q=reach(t)*u,x=Math.sin(t)*q,z=Math.cos(t)*q,w=.5+.5*Math.cos(n*t);v.push(x,dome(x,z)-.002+.06*Math.sqrt(1-u*u)*(.55+.45*w),z)}
        for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*A+i,b=j*A+(i+1)%A;ix.push(a,a+A,b,b,a+A,b+A)}
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
        const dots=[];for(let i=0;i<n;i++){const t=i/n*6.28319;for(const [q,z] of [[.06,.0115],[.105,.0105],[.15,.0085],[.19,.0065]]){const x=Math.sin(t)*q,y=Math.cos(t)*q;dots.push(paint(at(new THREE.SphereGeometry(1,8,6),x,dome(x,y)+.057*Math.sqrt(Math.max(0,1-(q/.24)**2)),y,0,0,0,z),[1,1,.94]))}}
        return mergeGeometries([paint(g,(x,y,z)=>mix3(starC,tipC,clamp1(Math.hypot(x,z)/.22))),...dots])});
      m.skin=P({vertexColors:true,roughness:.42,clearcoat:.55,clearcoatRoughness:.3});m.star=P({vertexColors:true,roughness:.55,clearcoat:.25,emissive:s>0?'#ffa820':'#ff4fa8',emissiveIntensity:.22});
      const css=q=>'#'+new THREE.Color().setRGB(...q,THREE.SRGBColorSpace).getHexString();m.trim=P({color:css(starC),emissive:css(tipC),emissiveIntensity:.5,roughness:.3});debris=[css(shellC),css(hue),css(rimC),css(skinC),css(starC)];
      make=()=>{const b=new THREE.Group(),l=part(fin(1),m.skin,.24,.075,.2),r=part(fin(-1),m.skin,-.24,.075,.2),h=part(head,m.skin,0,.115,.34);b.add(part(body,m.skin),l,r,h);b.userData.paddle={l,r,head:h};
        const d=new THREE.Group(),st=part(star,m.star);d.add(st);d.userData.star=st;return [b,d]}}
    if(k==='zombie'){
      const rot=s>0?[.52,.3,.22]:[.36,.55,.22],skin=mix3(rgb,rot,s>0?.58:.74);
      m.flesh=P({map:paintTex((u,v,f)=>{const w=f(u*4,v*4),vn=Math.pow(1-Math.abs(Math.sin((u*2+v*2.6+w*4)*3.14)),14),sore=clamp1((f(u*6+3,v*6+8)-.6)*7);return mix3(mix3(mix3(skin,skin.map(q=>q*.55),w*.9),[.35,.06,.14],vn*.65),[.5,.03,.05],sore)}),roughness:.35,clearcoat:.8,clearcoatRoughness:.25});
      m.bone=P({color:'#e9dfbd',roughness:.5});m.thread=new THREE.MeshStandardMaterial({color:'#1d1210',roughness:.9});m.white=P({color:'#f6efdc',roughness:.12,clearcoat:1});m.iris=P({color:col,emissive:col,emissiveIntensity:.5,roughness:.15,clearcoat:1});m.pupil=P({color:'#050304',roughness:.05,clearcoat:1});
      debris=['#b00d12','#8a070c','#d0161a','#6a0508'];debris.blood=true;
      const g=once('flesh',()=>blob([[0,0],[.33,0],[.41,.05],[.43,.13],[.39,.2],[.29,.245],[.15,.24],[0,.23]],40,.06,10));
      const teeth=once('teeth',()=>ring3(5,(_,i)=>{const a=1.57+(i-2)*.24;return at(new THREE.ConeGeometry(.035,.11,5),Math.cos(a)*.415,.1+(i%2)*.012,Math.sin(a)*.415,i%2?3.14:0)}));
      const st=once('stitch',()=>mergeGeometries([-2.6,-.35].flatMap(a0=>[0,1,2,3,4].map(i=>{const a=a0+i*.13;return at(new THREE.BoxGeometry(.12,.018,.018),Math.cos(a)*.335,.235,Math.sin(a)*.335,0,-a,-.45)}).concat(at(new THREE.TorusGeometry(.335,.009,4,14,.62).rotateX(Math.PI/2),0,.235,0,0,-a0,0)))));
      const cap=(q,t)=>once('cap'+q+t,()=>new THREE.SphereGeometry(q,20,8,0,6.284,0,t));
      make=()=>{const b=new THREE.Group();b.add(part(g,m.flesh),part(teeth,m.bone),part(st,m.thread));b.userData.breathe=true;
        const d=new THREE.Group(),eye=new THREE.Group();eye.add(part(cap(.165,3.15),m.white),part(cap(.168,.62),m.iris));const pu=part(cap(.171,s>0?.3:.42),m.pupil);if(s<0)pu.scale.set(.32,1.004,1);eye.add(pu);
        const lid=part(once('lid',()=>new THREE.TorusGeometry(.155,.045,8,24).rotateX(Math.PI/2)),m.flesh);d.add(eye,lid);d.position.y=.235;d.userData.eye=eye;eye.rotation.x=.5;return [b,d]}}
    kit[s]={m,make,debris};document.documentElement.style.setProperty(s>0?'--pa':'--pb',k==='marble'?(s>0?'#f4f1ec':'#0c0c0f'):col)}}
const tint=s=>skinOf(s)==='marble'?(s>0?'#ffffff':'#aab0bd'):s>0?W().a:W().b; // colour of a side's sparks and rings
let gems=new Map(); // square -> gem
function makeGem(v,sq){
  const s=v>0?'1':'-1',g=new THREE.Group(),[body,deco]=kit[s].make();g.add(body,deco);
  if(skinOf(s)!=='gem'){g.rotation.y=skinOf(s)==='zombie'?rnd(-.35,.35):skinOf(s)==='turtle'?(s*flip>0?Math.PI:0)+rnd(-.3,.3):rnd(0,6.28)} // turtles face the other side
  g.position.set(px(sq),0,pz(sq));g.userData={sq,s,lift:0,crown:null,seed:Math.random()*9};
  if(Math.abs(v)===2)crown(g);scene.add(g);gems.set(sq,g);return g}
function crown(g){ // a king is the traditional stacked pair, ringed by floating points
  const s=g.userData.s,k=new THREE.Group(),top=new THREE.Group();top.add(...kit[s].make());top.scale.setScalar(.8);top.position.y=skinOf(s)==='gem'?.25:.23;k.add(top);if(skinOf(s)==='gem')top.children[1].visible=false;
  const orbit=new THREE.Group();for(let i=0;i<6;i++){const m=new THREE.Mesh(pointG,kit[s].m.trim||inlayM[s]),a=i/6*6.283,q=skinOf(s)==='gem'?.27:.33;m.position.set(Math.cos(a)*q,.62,Math.sin(a)*q);orbit.add(m)}
  k.add(orbit);g.userData.crown=k;g.userData.orbit=orbit;if(skinOf(s)!=='gem')g.children[1].visible=false;g.add(k)}
function alive(g){ // idle life: grass sways, flesh breathes, eyes wander, turtles paddle
  const t=now/1000+g.userData.seed,up=g.userData.lift>.02;g.traverse(o=>{const u=o.userData;
    if(u.paddle){const q=u.paddle,w=Math.sin(t*(up?15:2.1)),k=up?.75:.2;q.l.rotation.z=w*k;q.r.rotation.z=-w*k;q.l.rotation.y=Math.cos(t*2.1)*.12;q.r.rotation.y=-Math.cos(t*2.1)*.12;q.head.rotation.y=Math.sin(t*.7)*.32;q.head.rotation.x=Math.sin(t*1.1)*.09}
    if(u.star){u.star.rotation.y=Math.sin(t*.5)*.22;const k=1+Math.sin(t*1.7)*.035;u.star.scale.set(k,1,k)}if(u.sway){u.sway.rotation.x=Math.sin(t*1.4)*.07;u.sway.rotation.z=Math.cos(t*1.1)*.07}
    if(u.breathe){const k=Math.sin(t*2.2)*.025;o.scale.set(1+k,1+k*2.2,1+k)}
    if(u.eye){if(!u.next||now>u.next){u.next=now+rnd(500,2600);u.to=[rnd(.1,.95),rnd(-.65,.65)]}u.eye.rotation.x+=(u.to[0]-u.eye.rotation.x)*.18;u.eye.rotation.z+=(u.to[1]-u.eye.rotation.z)*.18}})}
function sync(drop){for(const g of gems.values())scene.remove(g);gems=new Map();
  syncPowers();S.board.slice(0,64).forEach((v,i)=>{if(!v)return;const g=makeGem(v,i);if(i===S.board.slice(0,64).findLastIndex(x=>x))shields();if(drop&&!calm){const d=((i>>3)*8+(i&7))*9;g.userData.lift=9;g.visible=false;
    tween(d,()=>{}).then(()=>{g.visible=true;return tween(420,t=>g.userData.lift=9*(1-t*t))}).then(()=>{if(gems.get(i)===g){ripple(i,.035);if(i%5===0)note(i%9,.05)}})}})}

// ---------- Power-ups ----------
const pwM={},pwG={};for(const k in POWERS)pwM[k]=new THREE.MeshPhysicalMaterial({color:POWERS[k].c,emissive:POWERS[k].c,emissiveIntensity:.3,roughness:.2,metalness:.35,clearcoat:1,flatShading:true});
const steelM=new THREE.MeshPhysicalMaterial({color:'#4a525c',roughness:.24,metalness:.95,clearcoat:.6}), silverM=new THREE.MeshPhysicalMaterial({color:'#c3c8cf',roughness:.2,metalness:.9,clearcoat:.6}),
  brassM=new THREE.MeshPhysicalMaterial({color:'#e8ab3c',roughness:.22,metalness:.9,clearcoat:.5}), boreM=new THREE.MeshBasicMaterial({color:'#050505'}), rubberM=new THREE.MeshStandardMaterial({color:'#1a1614',roughness:.9}), shellM=new THREE.MeshPhysicalMaterial({color:'#d3202c',roughness:.35,clearcoat:.7});
const extrude=(pts,d=.09)=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{depth:d,bevelSize:.02,bevelThickness:.02,bevelSegments:1});g.translate(0,0,-d/2);return g};
pwG[2]=extrude([[.06,.36],[-.2,-.04],[-.03,-.04],[-.09,-.36],[.2,.08],[.03,.08],[.16,.36]]);
pwG[3]=extrude([[0,.32],[.27,.22],[.25,-.06],[.13,-.24],[0,-.34],[-.13,-.24],[-.25,-.06],[-.27,.22]]);
pwG[5]=extrude([[-.09,.29],[.09,.29],[.09,.09],[.29,.09],[.29,-.09],[.09,-.09],[.09,-.29],[-.09,-.29],[-.09,-.09],[-.29,-.09],[-.29,.09],[-.09,.09]]);
function loop(mat,R,w){ // two arrows chasing each other round a circle
  const g=new THREE.Group();for(let i=0;i<2;i++){const h=new THREE.Group(),a=2.25;h.add(new THREE.Mesh(new THREE.TorusGeometry(R,w,8,24,a),mat));
    const c=new THREE.Mesh(new THREE.ConeGeometry(w*2.6,w*5,10),mat);c.position.set(Math.cos(a)*R,Math.sin(a)*R,0);c.rotation.z=a;h.add(c);h.rotation.z=i*Math.PI;g.add(h)}
  g.traverse(o=>o.castShadow=true);return g}
// A side-by-side double barrel. Points along +x; the barrels hang on a hinge so they can break open.
const woodM=()=>once('wood',()=>new THREE.MeshPhysicalMaterial({roughness:.38,clearcoat:.9,clearcoatRoughness:.15,map:paintTex((u,v,f)=>{const w=f(u*2.5,v*9),g=.5+.5*Math.sin((v*26+w*9)*3.14);return mix3([.2,.075,.03],[.62,.3,.12],clamp1(g*.55+w*.5))})}));
function profile(draw,d,bv){const sh=new THREE.Shape();draw(sh);const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelSize:bv,bevelThickness:bv,bevelSegments:4,curveSegments:14});g.translate(0,0,-d/2);return g}
function shotgun(){
  const g=new THREE.Group(),hinge=new THREE.Group(),wood=woodM(),cyl=(a,b,l)=>once('cy'+[a,b,l],()=>new THREE.CylinderGeometry(a,b,l,24).rotateZ(-Math.PI/2)),box=(x,y,z)=>once('bx'+[x,y,z],()=>new RoundedBoxGeometry(x,y,z,2,Math.min(x,y,z)*.3));
  const put=(o,geo,mat,x=0,y=0,z=0,rz=0)=>{const m=part(geo,mat,x,y,z);m.rotation.z=rz;o.add(m);return m};
  put(g,once('stock',()=>profile(q=>{q.moveTo(.02,.045);q.bezierCurveTo(-.1,.05,-.14,.0,-.22,.0);q.bezierCurveTo(-.32,.0,-.42,.0,-.52,-.02);q.lineTo(-.545,-.21);q.bezierCurveTo(-.44,-.2,-.33,-.165,-.235,-.115);q.bezierCurveTo(-.2,-.1,-.2,-.17,-.155,-.185);q.bezierCurveTo(-.11,-.19,-.1,-.1,.02,-.06);q.closePath()},.055,.024)),wood);
  put(g,box(.035,.235,.1),rubberM,-.555,-.115,0,.12);put(g,box(.014,.225,.105),brassM,-.533,-.113,0,.12);
  put(g,once('recv',()=>profile(q=>{q.moveTo(.0,.06);q.bezierCurveTo(.05,.075,.1,.075,.19,.07);q.lineTo(.19,-.05);q.bezierCurveTo(.12,-.075,.05,-.075,.0,-.055);q.closePath()},.105,.014)),silverM);
  for(const z of [-.069,.069]){put(g,once('plate',()=>new THREE.TorusGeometry(.034,.0065,6,24)),brassM,.1,.005,z);put(g,once('plate2',()=>new THREE.TorusGeometry(.017,.005,6,4)),brassM,.1,.005,z);
    put(g,cyl(.008,.008,.09),brassM,.1,.052,z*.98);const h=put(g,box(.022,.07,.022),steelM,-.005,.09,z*.55,.45);put(h,box(.04,.016,.026),steelM,-.012,.035,0)}
  const guard=put(g,once('guard',()=>new THREE.TorusGeometry(.052,.009,8,24,Math.PI).rotateZ(Math.PI)),brassM,.045,-.068);guard.scale.set(1.15,1,1);
  for(const x of [.03,.065])put(g,box(.011,.045,.012),steelM,x,-.085,0,-.25);
  put(g,box(.05,.016,.02),steelM,-.03,.066,0,.1);
  hinge.position.set(.19,-.03,0);g.add(hinge); // everything from here swings with the barrels
  for(const z of [-.041,.041]){put(hinge,cyl(.036,.041,.7),steelM,.35,.055,z);put(hinge,cyl(.041,.041,.022),brassM,.69,.055,z);put(hinge,cyl(.043,.043,.05),silverM,.025,.055,z);
    put(hinge,cyl(.027,.027,.004),boreM,.7025,.055,z);put(hinge,cyl(.029,.029,.004),boreM,-.002,.055,z)}
  put(hinge,box(.68,.014,.022),steelM,.35,.094,0);put(hinge,once('bead',()=>new THREE.SphereGeometry(.013,12,8)),brassM,.675,.108,0);
  put(hinge,once('fore',()=>profile(q=>{q.moveTo(.02,.04);q.lineTo(.36,.04);q.bezierCurveTo(.39,.02,.37,-.01,.33,-.012);q.bezierCurveTo(.2,-.04,.1,-.05,.02,-.045);q.closePath()},.1,.018)),wood);
  put(hinge,cyl(.0185,.0185,.16),brassM,.37,-.002,0).scale.set(.12,1,1);
  g.userData.hinge=hinge;return g}
function shell(x,y,z){const g=new THREE.Group();g.add(part(once('sh1',()=>new THREE.CylinderGeometry(.045,.045,.13,14)),shellM,0,.03,0),part(once('sh2',()=>new THREE.CylinderGeometry(.047,.05,.055,14)),brassM,0,-.055,0));g.position.set(x,y,z);scene.add(g);return g}
function muzzle(x,y,z,yaw){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:C('#ffb347').multiplyScalar(2.2),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
  for(let i=0;i<7;i++){const c=new THREE.Mesh(once('fl',()=>new THREE.ConeGeometry(.075,1,5,1,true).translate(0,.5,0).rotateZ(-Math.PI/2)),m),l=i?rnd(.35,.7):1;c.rotation.set(0,i?rnd(-.7,.7):0,i?rnd(-.6,.6):0);c.scale.set(l,1,1);g.add(c)}
  g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g);tween(130,t=>{g.scale.setScalar(.6+t*.7);m.opacity=1-t*t}).then(()=>{scene.remove(g);m.dispose()});
  for(let i=0;i<9;i++){const sm=new THREE.Mesh(once('smoke',()=>new THREE.PlaneGeometry(1,1)),new THREE.MeshBasicMaterial({map:dot,color:'#b9b4ae',transparent:true,opacity:0,depthWrite:false})),a=yaw+rnd(-.35,.35),d=rnd(.3,1.3),up=rnd(.1,.6),z0=rnd(.35,.8);scene.add(sm);
    tween(rnd(700,1200),t=>{const e=1-(1-t)**2;sm.position.set(x+Math.cos(a)*d*e,y+up*t,z-Math.sin(a)*d*e);sm.quaternion.copy(camera.quaternion);sm.scale.setScalar(z0*(.4+e));sm.material.opacity=.42*(1-t)*Math.min(1,t*8)}).then(()=>{scene.remove(sm);sm.material.dispose()})}}
function model(k){if(k===7)return loop(pwM[7],.25,.05);const g=new THREE.Group(),add=(geo,m,x=0,y=0,z=0,rx=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=true;g.add(o);return o};
  if(k===1)return shotgun();
  if(k===4){add(new THREE.CylinderGeometry(.23,.2,.14,10,1,true),pwM[4],0,-.1).material.side=THREE.DoubleSide;for(let i=0;i<5;i++){const a=i/5*6.283;add(new THREE.ConeGeometry(.08,.26,4),pwM[4],Math.cos(a)*.2,.08,Math.sin(a)*.2);add(new THREE.SphereGeometry(.035,8,6),inlayM['1'],Math.cos(a)*.2,.23,Math.sin(a)*.2)}}
  else if(k===6)for(let i=0;i<3;i++){const a=i*Math.PI/3;add(new THREE.BoxGeometry(.07,.66,.07),pwM[6],0,0,0,0,a);for(const e of [-1,1])add(new THREE.OctahedronGeometry(.085),pwM[6],-Math.sin(a)*.22*e,Math.cos(a)*.22*e,0,0,a)}
  else add(pwG[k],pwM[k]);
  return g}
let pows=new Map(); // square -> floating power-up
const padG=new THREE.RingGeometry(.33,.4,6).rotateX(-Math.PI/2);
function addPower(sq,pop){const k=S.board[64+sq],g=new THREE.Group(),m=model(k);g.add(m);m.position.y=.5;m.rotation.order='YXZ';m.rotation.x=k===4?0:-.45;m.scale.setScalar(k===1?1.05:1.3);if(k===1){m.children.forEach(o=>o.position.x-=.17);m.rotation.z=.28}
  const pad=new THREE.Mesh(padG,new THREE.MeshBasicMaterial({color:POWERS[k].c,transparent:true,opacity:.85}));pad.position.y=.02;g.add(pad);
  g.position.set(px(sq),0,pz(sq));g.userData={sq,k,m};scene.add(g);pows.set(sq,g);
  if(pop){shock(sq,POWERS[k].c,2);spark(px(sq),.3,pz(sq),POWERS[k].c,30,.8);ripple(sq,.05);note(7,.1);note(9,.1,.09);tween(420,t=>g.scale.setScalar(Math.max(.01,1+2.7*(t-1)**3+1.7*(t-1)**2)))}}
function dropPower(sq){const g=pows.get(sq);if(g){scene.remove(g);g.children[1].material.dispose();pows.delete(sq)}}
function syncPowers(){for(const q of [...pows.keys()])dropPower(q);for(let i=0;i<64;i++)if(S.board[64+i])addPower(i)}
function spawn(b){ // now and then a new one appears on an empty square away from both home rows
  let n=0;const free=[];for(let i=0;i<64;i++){if(b[64+i])n++;const r=i>>3;if((r+i)%2&&r>1&&r<6&&!b[i]&&!b[64+i])free.push(i)}
  if(n>=PACE[S.pace][2]||!free.length)return -1;const q=free[Math.random()*free.length|0];b[64+q]=S.kinds[Math.random()*S.kinds.length|0];return q}
const bubbleG=new THREE.IcosahedronGeometry(.47,1),bubbleM=new THREE.MeshPhysicalMaterial({color:'#8fe0ff',emissive:'#5fd0ff',emissiveIntensity:.35,transparent:true,opacity:.32,roughness:.05,clearcoat:1,flatShading:true,depthWrite:false});
function shields(){for(const [sq,g] of gems){const on=S.board[128+sq]>0,u=g.userData;if(on&&!u.bubble){u.bubble=new THREE.Mesh(bubbleG,bubbleM);u.bubble.position.y=.2;g.add(u.bubble)}else if(!on&&u.bubble){g.remove(u.bubble);u.bubble=null;spark(g.position.x,.3,g.position.z,'#8fe0ff',24,.7)}
  const back=S.board[128+sq]===-1;if(back&&!u.loop){u.loop=new THREE.Group();const l=loop(pwM[7],.47,.032);l.rotation.x=-Math.PI/2;u.loop.add(l);u.loop.position.y=.22;g.add(u.loop)}else if(!back&&u.loop){g.remove(u.loop);u.loop=null}}}
function repel(sq,g,foe){ // the attack turns round: the holder flares and the attacker breaks
  const x=g.position.x,z=g.position.z,y=g.userData.lift;say('Backfire!');shields();shock(sq,POWERS[7].c,4);ripple(sq,.12);spark(px(sq),.4,pz(sq),POWERS[7].c,60,1.2);
  scene.remove(g);shatter(x,y+.2,z,kit[g.userData.s].debris,44,1.2);boom(sq,POWERS[7].c,24);crash(skinOf(g.userData.s));[9,7,5,4,2].forEach((d,i)=>note(d+3,.13,i*.06))}
function strike(h,foe){const g=gems.get(h.sq);if(!g)return;const [x,z]=[px(h.sq),pz(h.sq)];
  if(h.dead){scene.remove(g);gems.delete(h.sq);shatter(x,.15,z,kit[g.userData.s].debris)}else{const u=g.userData;if(u.crown){g.remove(u.crown);u.crown=u.orbit=null;g.children[1].visible=true}shatter(x,.5,z,kit[g.userData.s].debris,12,.7)}
  shock(h.sq,foe,2.6);ripple(h.sq,.11);boom(h.sq,foe);crash(skinOf(g.userData.s))}
function bolt(sq){const pts=[];for(let i=0;i<=9;i++)pts.push(new THREE.Vector3(px(sq)+(i<9?rnd(-.45,.45):0),9-i,pz(sq)+(i<9?rnd(-.3,.3):0)));
  const path=new THREE.CurvePath();for(let i=0;i<9;i++)path.add(new THREE.LineCurve3(pts[i],pts[i+1]));
  const m=new THREE.Mesh(new THREE.TubeGeometry(path,72,.045,5),new THREE.MeshBasicMaterial({color:C('#fff6b0').multiplyScalar(3),transparent:true}));scene.add(m);
  tween(420,t=>m.material.opacity=1-t*t).then(()=>{scene.remove(m);m.geometry.dispose();m.material.dispose()})}
// ---------- Aiming ----------
const reticle=new THREE.Group();{const m=new THREE.MeshBasicMaterial({color:'#ff2338',transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),k=m.clone();k.color.set('#fff');k.opacity=.9;
  const both=(g,x=0,y=0,z=0)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.renderOrder=21;reticle.add(a)};
  const back=new THREE.Mesh(new THREE.RingGeometry(.43,.55,48),k);back.renderOrder=20;reticle.add(back);both(new THREE.RingGeometry(.45,.53,48));both(new THREE.CircleGeometry(.045,16));
  for(const [x,y,w,h] of [[0,.46,.05,.34],[0,-.46,.05,.34],[.46,0,.34,.05],[-.46,0,.34,.05]]){const b=new THREE.Mesh(new THREE.PlaneGeometry(w+.03,h+.03),k);b.position.set(x,y,0);b.renderOrder=20;reticle.add(b);both(new THREE.PlaneGeometry(w,h),x,y)}
  reticle.visible=false;scene.add(reticle)}
let aiming=null, gun=null; // aiming: {list, i, from, done}
const yawTo=(a,b)=>Math.atan2(pz(a)-pz(b),px(b)-px(a));
function holdGun(sq){if(gun)scene.remove(gun);gun=model(1);gun.scale.setScalar(1.45);gun.rotation.y=Math.PI/2;scene.add(gun);const g=gun;tone(900,.1,.05,'square',.05,.1);tone(600,.12,.06,'square',.2,.1);
  return tween(260,t=>g.position.set(px(sq),.3+.6*t,pz(sq)))}
function dropGun(){if(gun)scene.remove(gun);gun=null;reticle.visible=false}
function lock(i){if(aiming&&aiming.i!==i){aiming.i=i;tone(1300,.05,.05,'square',0,.1);showLock()}}
function showLock(){const q=aiming.list[aiming.i];say(`Take aim: ${aiming.i+1} of ${aiming.list.length}, ${Math.abs(S.board[q])===2?'a king':'row '+((q>>3)+1)}`)}
async function aim(sq,list){ // resolves to the square the player shoots, or null if the move is taken back
  let i=0;list.forEach((q,k)=>{const d=a=>Math.hypot(px(a)-px(sq),pz(a)-pz(sq));if(d(q)<d(list[i]))i=k});
  $('tip').hidden=true;const p=holdGun(sq);aiming={list,i,from:sq};marks=new Map(list.map(q=>[q,.8]));reticle.position.set(px(sq),.4,pz(sq));reticle.visible=true;showLock();hud();
  const t=await new Promise(done=>aiming.done=done);if(t===null)return t;await p;aiming=null;marks=new Map();return t}
function shootAt(sq){if(!aiming)return;const i=aiming.list.indexOf(sq);if(i<0){tone(150,.12,.15,'triangle');if(S.board[sq]*S.turn<0)say(S.board[128+sq]>0?'That one is shielded. Pick another':'That one is already beaten. Pick another');return}
  aiming.i=i;aiming.done(sq)}
function stepAim(dt){const q=aiming?aiming.list[aiming.i]:reticle.userData.sq;if(!reticle.visible||q===undefined)return;
  const k=1-Math.exp(-dt*16);reticle.position.x+=(px(q)-reticle.position.x)*k;reticle.position.z+=(pz(q)-reticle.position.z)*k;reticle.position.y=.35;reticle.quaternion.copy(camera.quaternion);reticle.scale.setScalar(calm?1:1+.07*Math.sin(now/130));
  if(gun){let d=yawTo(aiming?aiming.from:reticle.userData.from,q)-gun.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));gun.rotation.y+=d*k}}

async function fire(ev,s,foe,col,live){ // plays one power-up; the board already holds its result
  const P=POWERS[ev.k],sq=ev.sq,g=gems.get(sq),x=px(sq),z=pz(sq);say(P.name+'!');
  if(ev.k===1&&ev.tgt===undefined){tone(300,.1,.1,'square');say('Nothing to shoot');await wait(400)}
  else if(ev.k===1){const q=ev.tgt,sight=reticle.userData;sight.sq=q;sight.from=sq;
    if(!gun){reticle.position.set(x,.35,z);await holdGun(sq);if(!live())return;reticle.visible=true;await wait(650);if(!live())return} // the computer takes a moment to aim too
    const yaw=yawTo(sq,q),dx=Math.cos(yaw),dz=-Math.sin(yaw),tx=px(q),tz=pz(q),g1=gun;g1.rotation.y=yaw;
    await tween(130,t=>g1.position.set(x-dx*.12*t,.9,z-dz*.12*t));if(!live())return;
    boom(sq,'#ffd08a',9);crash();tone(70,.7,.4,'sawtooth',0,.4,.4);spark(x+dx*1.3,.95,z+dz*1.3,'#ffc46b',70,1.4);muzzle(x+dx*1.3,.93,z+dz*1.3,yaw);
    const pel=Array.from({length:12},()=>{const m=new THREE.Mesh(pointG,pwM[1]);m.scale.setScalar(.7);scene.add(m);return {m,x:tx+rnd(-.35,.35),z:tz+rnd(-.35,.35)}});
    tween(320,t=>{const k=Math.sin(t*Math.PI)*.35;g1.position.set(x-dx*k,.9+k*.25,z-dz*k);g1.rotation.z=k*.9});
    await tween(90+Math.hypot(tx-x,tz-z)*22,t=>pel.forEach(p=>p.m.position.set(x+dx*.6*(1-t)+(p.x-x)*t,.95-.75*t,z+dz*.6*(1-t)+(p.z-z)*t)));pel.forEach(p=>scene.remove(p.m));
    reticle.visible=false;if(!live())return;
    if(ev.hits[0].back){shock(q,POWERS[7].c,2);await tween(240,t=>{if(t<1)spark(tx+(x-tx)*t,.5,tz+(z-tz)*t,POWERS[7].c,4,.2)});if(live()&&g){gems.delete(sq);repel(q,g,col)}}else strike(ev.hits[0],foe);
    
    const hg=g1.userData.hinge,sh=[];let out=false;tone(420,.1,.06,'square',.12,.15);
    await tween(820,t=>{const o=Math.max(0,Math.min(1,(t-.12)/.25));hg.rotation.z=-.62*o*(2-o);g1.rotation.z*=.9;
      if(!out&&t>.32){out=true;tone(1700,.07,.12,'triangle',.2,.3);tone(1450,.06,.12,'triangle',.3,.3);for(const e of [-1,1]){const m=shell(x+dx*.25+dz*.06*e,1,z+dz*.25-dx*.06*e);sh.push({m,v:[-dx*1.4+dz*.7*e,3.1+rnd(0,.5),-dz*1.4-dx*.7*e],y:1})}
        for(const c of sh){const p0=c.m.position.clone();tween(1000,k=>{const q=k;c.m.position.set(p0.x+c.v[0]*q,Math.max(.06,p0.y+c.v[1]*q-5.2*q*q),p0.z+c.v[2]*q);c.m.rotation.set(q*11,q*4,q*7);if(k>.8)c.m.scale.setScalar((1-k)*5+.001)}).then(()=>scene.remove(c.m))}}
      if(t>.75)g1.scale.setScalar(1.45*(1-(t-.75)/.25)+.001)});if(gun===g1)dropGun()}
  else if(ev.k===2){for(const h of ev.hits){bolt(h.sq);bolt(h.sq);if(h.back){shock(h.sq,POWERS[7].c,2);tone(2400,.12,.3,'sawtooth',0,.5,.05);await wait(300);if(!live())return;bolt(sq);bolt(sq);if(g){gems.delete(sq);repel(h.sq,g,col)}continue}tone(2400,.12,.3,'sawtooth',0,.5,.05);strike(h,foe);boom(h.sq,'#fff3a0',34)}await wait(550)}
  else if(ev.k===5&&ev.at!==undefined){const n=makeGem(s,ev.at);beam(ev.at,P.c);[2,4,7,9].forEach((d,i)=>note(d,.12,i*.07));await tween(520,t=>n.userData.lift=5*(1-t*t));if(live()){n.userData.lift=0;ripple(ev.at,.07);shock(ev.at,P.c,3)}}
  else if(ev.k===6&&!ev.none){for(const f of gems.values())if(+f.userData.s===-s){spark(f.position.x,.3,f.position.z,P.c,14,.6);shock(f.userData.sq,P.c,1)}[9,8,7,5].forEach((d,i)=>note(d+5,.09,i*.06));await wait(600)}
  else if(ev.k===4&&g&&!g.userData.crown){crown(g);beam(sq,P.c);shock(sq,P.c,4);[0,2,4,7].forEach((d,i)=>note(d+3,.13,i*.08));await wait(500)}
  else{shock(sq,P.c,2);note(4,.12);note(8,.12,.1);await wait(350)}
}

// ---------- Effects ----------
const N=420, shards=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.11),new THREE.MeshPhysicalMaterial({roughness:.1,clearcoat:1,flatShading:true}),N);
shards.frustumCulled=false;shards.castShadow=true;shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const SH=[];
{const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<N;i++){SH.push({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),r:new THREE.Euler(),w:new THREE.Vector3(),s:1});shards.setMatrixAt(i,z);shards.setColorAt(i,C('#fff'))}}scene.add(shards);
const M=700, spG=new THREE.BufferGeometry(), spP=new Float32Array(M*3), spC=new Float32Array(M*3), SP=[];
for(let i=0;i<M;i++){SP.push({life:0,max:1,v:new THREE.Vector3(),c:C('#000')});spP[i*3+1]=-99}
spG.setAttribute('position',new THREE.BufferAttribute(spP,3));spG.setAttribute('color',new THREE.BufferAttribute(spC,3));
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffaa');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const sparks=new THREE.Points(spG,new THREE.PointsMaterial({size:.16,map:dot,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.frustumCulled=false;scene.add(sparks);
let shI=0,spI=0;
// Blood flies as round drops, and each drop leaves a round stain where it lands.
const BD=260, BS=320, bloodM=new THREE.MeshPhysicalMaterial({roughness:.12,clearcoat:1}), stainM=new THREE.MeshPhysicalMaterial({roughness:.16,clearcoat:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(.09,12,9),bloodM,BD), stains=new THREE.InstancedMesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),stainM,BS), DR=[], ST=[];
{const z=new THREE.Matrix4().makeScale(0,0,0);for(const [m,n,l] of [[drops,BD,DR],[stains,BS,ST]]){m.frustumCulled=false;for(let i=0;i<n;i++){m.setMatrixAt(i,z);m.setColorAt(i,C('#fff'));l.push({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),s:1})}scene.add(m)}drops.castShadow=true;stains.receiveShadow=true}
let drI=0,stI=0;
function stain(x,z,size,col,life=9){if(Math.abs(x)>4.45||Math.abs(z)>4.45)return;const s=ST[stI];s.p.set(x,.006+stI*.00002,z);s.s=size;s.life=s.max=life;s.c=col;stains.setColorAt(stI,C(col));stains.instanceColor.needsUpdate=true;stI=(stI+1)%BS}
function splatter(x,y,z,col,n,pow){const pickC=()=>col[Math.random()*col.length|0];
  for(let i=0;i<n*1.7;i++){const d=DR[drI],a=rnd(0,6.28),e=rnd(.4,3.6)*pow;d.life=3;d.p.set(x+rnd(-.2,.2),y+rnd(0,.25),z+rnd(-.2,.2));d.v.set(Math.cos(a)*e,rnd(1.2,5.4)*pow,Math.sin(a)*e);d.s=rnd(.35,1)**1.5*1.7;d.c=pickC();drops.setColorAt(drI,C(d.c));drI=(drI+1)%BD}drops.instanceColor.needsUpdate=true;
  if(y<.6){stain(x,z,.42*Math.min(1,n/30),col[1],11);for(let i=0;i<7;i++){const a=rnd(0,6.28),q=rnd(.3,.55);stain(x+Math.cos(a)*q,z+Math.sin(a)*q,rnd(.05,.15),pickC(),10)}}}
function stepBlood(dt){for(let i=0;i<BD;i++){const d=DR[i];if(d.life<=0)continue;d.life-=dt;d.v.y-=12*dt;d.p.addScaledVector(d.v,dt);const on=Math.abs(d.p.x)<4.5&&Math.abs(d.p.z)<4.5;
    if(on&&d.p.y<.03&&d.v.y<0){stain(d.p.x,d.p.z,d.s*rnd(.09,.17),d.c,rnd(6,10));d.life=0}else if(d.p.y<-5)d.life=0;
    q.position.copy(d.p);q.rotation.set(0,0,0);const st=Math.min(1.8,1+Math.abs(d.v.y)*.08);q.scale.set(d.s/Math.sqrt(st),d.s*st,d.s/Math.sqrt(st));if(d.life<=0)q.scale.setScalar(0);q.updateMatrix();drops.setMatrixAt(i,q.matrix)}
  drops.instanceMatrix.needsUpdate=true;
  for(let i=0;i<BS;i++){const s=ST[i];if(s.life<=0)continue;s.life-=dt;const age=s.max-s.life,k=s.life<=0?0:s.s*Math.min(1,.35+age*5)*Math.min(1,s.life/1.5);q.position.set(s.p.x,s.p.y+Math.max(0,waveAt(s.p.x,s.p.z)),s.p.z);q.rotation.set(0,0,0);q.scale.set(k,1,k);q.updateMatrix();stains.setMatrixAt(i,q.matrix)}
  stains.instanceMatrix.needsUpdate=true}
function shatter(x,y,z,col,n=34,pow=1){if(col.blood)return splatter(x,y,z,col,n,pow);for(let i=0;i<n;i++){const s=SH[shI],a=rnd(0,6.28),e=rnd(.5,3.4)*pow;s.life=rnd(1.1,1.9);s.p.set(x+rnd(-.2,.2),y+rnd(0,.2),z+rnd(-.2,.2));s.v.set(Math.cos(a)*e,rnd(2,6)*pow,Math.sin(a)*e);s.w.set(rnd(-9,9),rnd(-9,9),rnd(-9,9));s.s=rnd(.45,1.5);
  shards.setColorAt(shI,C(Array.isArray(col)?col[Math.random()*col.length|0]:col).offsetHSL(rnd(-.02,.02),0,rnd(-.08,.14)));shI=(shI+1)%N}shards.instanceColor.needsUpdate=true;spark(x,y+.1,z,Array.isArray(col)?col.at(-1):col,40,pow*1.2)}
function spark(x,y,z,col,n,pow=1){for(let i=0;i<n;i++){const s=SP[spI],a=rnd(0,6.28),e=rnd(.2,3)*pow;s.life=s.max=rnd(.4,1.2);s.c.set(col);s.v.set(Math.cos(a)*e,rnd(.3,4)*pow,Math.sin(a)*e);spP.set([x,y,z],spI*3);spI=(spI+1)%M}}
const waves=[];function ripple(sq,amp){if(!calm)waves.push({x:px(sq),z:pz(sq),t:0,amp})}
const rings=[];function shock(sq,col,size=3){const m=new THREE.Mesh(new THREE.RingGeometry(.95,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.position.set(px(sq),.06,pz(sq));m.renderOrder=3;scene.add(m);rings.push({m,t:0,size})}
const beamMat=c=>new THREE.ShaderMaterial({uniforms:{c:{value:C(c)},a:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 u;uniform vec3 c;uniform float a;void main(){gl_FragColor=vec4(c*2.,pow(1.-u.y,2.)*a*(.6+.4*sin(u.x*60.)));}`});
function beam(sq,col){const m=new THREE.Mesh(new THREE.CylinderGeometry(.44,.4,6,32,1,true),beamMat(col));m.position.set(px(sq),3,pz(sq));scene.add(m);
  tween(1300,t=>{m.material.uniforms.a.value=Math.sin(Math.min(1,t*1.02)*Math.PI);m.scale.set(1-t*.5,1,1-t*.5)}).then(()=>{scene.remove(m);m.geometry.dispose();m.material.dispose()})}
let shake=0;function boom(sq,col,i=20){if(calm)i*=.3;flash.color.set(col);flash.position.set(px(sq),1.1,pz(sq));flash.intensity=i;if(!calm)shake=Math.min(.22,shake+.1)}

// ---------- Clock ----------
let now=0,prev=null;const tw=new Set();
function tween(ms,f){return new Promise(res=>tw.add({t0:now,ms:Math.max(1,ms),f,res}))}
const ease=t=>t<.5?2*t*t:1-(2-2*t)**2/2, q=new THREE.Object3D(); let ambient=0, slow=0, frames=0;
const waveAt=(x,z)=>{let y=0;for(const w of waves){const d=Math.hypot(x-w.x,z-w.z),k=w.t*7-d;if(k>0)y-=w.amp*Math.sin(k*1.9)*Math.exp(-k*.55)*Math.exp(-d*.22)}return y};
function frame(ms){
  requestAnimationFrame(frame);
  const raw=prev===null?16:ms-prev;prev=ms;const dt=Math.min(raw,60)/1000;now+=dt*1000;U.time.value=now/1000;
  if(++frames>30&&document.visibilityState==='visible'){slow=slow*.96+raw*.04;if(slow>34&&ratio>.8&&frames>90){ratio=Math.max(.75,ratio*.8);frames=0;slow=16;resize()}}
  for(const t of [...tw]){const k=Math.min(1,(now-t.t0)/t.ms);t.f(k);if(k===1){tw.delete(t);t.res()}}
  for(let i=waves.length;i--;)if((waves[i].t+=dt)>2.6)waves.splice(i,1);
  const pulse=.5+.5*Math.sin(now/260);
  for(const t of tiles){const u=t.userData,y=waveAt(t.position.x,t.position.z);t.position.y=-.17+y;t.rotation.x=y*.5;
    if(u.dark){const want=marks.get(u.sq)||0;u.glow+=(want-u.glow)*Math.min(1,dt*10);t.material.emissiveIntensity=u.glow*(.55+.45*pulse)+Math.abs(y)*2.5}}
  for(const g of gems.values()){const u=g.userData,up=u.sq===selected?.2+.05*pulse:0;u.rise=(u.rise||0)+(up-(u.rise||0))*Math.min(1,dt*12);
    g.position.y=u.lift+u.rise+(u.lift>.02?0:waveAt(g.position.x,g.position.z));g.rotation.y+=dt*(u.sq===selected?1.6:0);
    if(u.loop)u.loop.rotation.y+=dt*2.4;
    if(!calm&&/plant|zombie|turtle/.test(skinOf(u.s)))alive(g);
    if(u.orbit){u.orbit.rotation.y+=dt*.9;u.orbit.position.y=Math.sin(now/600+u.seed)*.035}}
  for(const g of pows.values()){g.userData.m.rotation.y=controls.getAzimuthalAngle()+Math.sin(now/700+g.userData.sq)*.6;g.userData.m.position.y=.52+Math.sin(now/420+g.userData.sq)*.07;g.position.y=waveAt(g.position.x,g.position.z)}
  for(let i=0;i<N;i++){const s=SH[i];if(s.life<=0)continue;s.life-=dt;s.v.y-=12*dt;s.p.addScaledVector(s.v,dt);
    if(s.p.y<.05&&s.v.y<0&&Math.abs(s.p.x)<4.5&&Math.abs(s.p.z)<4.5){s.p.y=.05;s.v.y*=-.42;s.v.x*=.7;s.v.z*=.7;s.w.multiplyScalar(.6)}
    q.position.copy(s.p);q.rotation.set(s.r.x+=s.w.x*dt,s.r.y+=s.w.y*dt,s.r.z+=s.w.z*dt);q.scale.setScalar(s.life<=0?0:s.s*Math.min(1,s.life*2.5));q.updateMatrix();shards.setMatrixAt(i,q.matrix)}
  shards.instanceMatrix.needsUpdate=true;
  if((ambient+=dt)>.12){ambient=0;const i=spI,s=SP[i];s.life=s.max=rnd(2.5,5);s.c.set(W().crystal).multiplyScalar(W().land?.3:.5);s.v.set(rnd(-.15,.15),rnd(.25,.6),rnd(-.15,.15));s.f=1;spP.set([rnd(-6,6),rnd(-2,.5),rnd(-6,6)],i*3);spI=(spI+1)%M}
  for(let i=0;i<M;i++){const s=SP[i];if(s.life<=0)continue;s.life-=dt;if(!s.f)s.v.y-=4*dt;for(let k=0;k<3;k++)spP[i*3+k]+=s.v.getComponent(k)*dt;
    const a=s.life<=0?0:Math.sin(Math.min(1,s.life/s.max)*Math.PI*(s.f?1:.5));spC[i*3]=s.c.r*a*1.6;spC[i*3+1]=s.c.g*a*1.6;spC[i*3+2]=s.c.b*a*1.6;if(s.life<=0){spP[i*3+1]=-99;s.f=0}}
  spG.attributes.position.needsUpdate=spG.attributes.color.needsUpdate=true;
  for(let i=rings.length;i--;){const r=rings[i];r.t+=dt/.7;const e=1-(1-Math.min(1,r.t))**3;r.m.scale.setScalar(.2+e*r.size);r.m.material.opacity=(1-e)*.8;if(r.t>=1){scene.remove(r.m);r.m.geometry.dispose();r.m.material.dispose();rings.splice(i,1)}}
  flash.intensity*=Math.exp(-dt*6);shake*=Math.exp(-dt*7);
  stepFlight(dt);
  if(kb>=0){cursor.visible=true;cursor.position.set(px(kb),.04+Math.max(0,waveAt(px(kb),pz(kb))),pz(kb))}else cursor.visible=false;
  stepAim(dt);stepBlood(dt);stepSea();
  controls.autoRotate=!calm&&(document.body.classList.contains('menu')||over);controls.autoRotateSpeed=.5;controls.update();
  const cx=camera.position.x,cy=camera.position.y;if(shake>.002){camera.position.x+=rnd(-1,1)*shake;camera.position.y+=rnd(-1,1)*shake}
  composer.render();camera.position.x=cx;camera.position.y=cy}
function fit(){ // distance at which the whole board fits, whatever the window's shape
  const v=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));return Math.max(5.5/v,5.3/(v*camera.aspect)+2.2)}
function resetView(){const d=fit(),m=document.body.classList.contains('menu'),a=m?1.33:camera.aspect<.8?.5:.82;controls.minDistance=d*.5;controls.maxDistance=d*1.5;controls.target.set(0,-.3,0);camera.position.set(0,Math.cos(a)*d,Math.sin(a)*d);controls.update()}
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);composer.setPixelRatio(ratio);composer.setSize(w,h);camera.aspect=w/h;offset();}
function offset(){const w=innerWidth,h=innerHeight,m=document.body.classList.contains('menu'); // slide the board clear of the setup panel
  if(m&&w>700)camera.setViewOffset(w,h,-Math.min(230,w*.17),0,w,h);else if(m)camera.setViewOffset(w,h,0,h*.27,w,h);else camera.setViewOffset(w,h,0,-h*.015,w,h);camera.updateProjectionMatrix()}
let asp=0;addEventListener('resize',()=>{resize();if(Math.abs(camera.aspect-asp)>.05){asp=camera.aspect;resetView()}});

// ---------- Scenery ----------
const TILE={ // surface of one tile, tinted by the world's own tile colour
  stone:(c,f,u,v)=>{const g=f(u*6,v*6),k=f(u*19,v*19),crack=Math.pow(1-Math.abs(Math.sin((u*1.3+v*.9+f(u*3,v*3)*2.6)*3.14)),40);return mix3(mix3(c.map(q=>q*(.62+.6*g)*(.85+.3*k)),[.36,.42,.18],clamp1((f(u*4+9,v*4)-.6)*3)),[.08,.08,.07],crack*.8)},
  marble:(c,f,u,v)=>{const w=f(u*3,v*3),a=Math.pow(1-Math.abs(Math.sin((u*1.7+v*2.2+w*3.4)*3.14)),10);return mix3(mix3(c,[1,1,1],f(u*4+4,v*4)*.22),c.map(q=>q*.45),a*.7)},
  sand:(c,f,u,v)=>{const g=f(u*18,v*18),b=.5+.5*Math.sin((v*7+f(u*2.2,v*2.2)*3.6)*3.14);return mix3(c.map(q=>q*(.72+.42*g)),c.map((q,i)=>q*[1.12,.92,.8][i]),b*.6)},
  wood:(c,f,u,v)=>{const w=f(u*1.6,v*7),g=.5+.5*Math.sin((v*17+w*8)*3.14);return c.map(q=>q*(.55+.35*g+.35*w))},
  grave:(c,f,u,v)=>{const g=f(u*5,v*5),st=clamp1((f(u*3+7,v*3+2)-.62)*6),cr=Math.pow(1-Math.abs(Math.sin((u*1.1-v*1.6+f(u*4,v*4)*3)*3.14)),34);return mix3(mix3(c.map(q=>q*(.55+.75*g)),[.3,.03,.03],st*.75),[.04,.03,.04],cr*.85)}};
const rough=(g,amp,f)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x+amp*wob(y,z,x,f),y+amp*.6*wob(z,x,y,f),z+amp*wob(x,y,z,f))}g.deleteAttribute('uv');g.computeVertexNormals();return g};
const bare=l=>mergeGeometries(l.map(g=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');return g}));
function inst(geom,mat,list,shadow){const m=new THREE.InstancedMesh(geom,mat,list.length),o=new THREE.Object3D();list.forEach(([x,y,z,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0],i)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;m.castShadow=!!shadow;m.receiveShadow=true;return m}
const far=(n,a,b,f)=>Array.from({length:n},()=>{const t=rnd(0,6.28),q=a+(b-a)*Math.random()**1.4;let x=Math.cos(t)*q,z=Math.sin(t)*q;if(z>4&&Math.abs(x)<18)z=-z;return f(x,z,q)}); // never between the camera and the board
const CORNERS=[[-4.9,-4.9],[4.9,-4.9]], near=(n,f)=>CORNERS.flatMap(([x,z])=>Array.from({length:n},(_,i)=>{const a=rnd(0,6.28),q=rnd(0,.7);return f(x+Math.cos(a)*q,z+Math.sin(a)*q,i,Math.sign(x))}));
const std=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.9,...o});
// Models from L's Fish is Fish project, cut down for the web: positions, faces, and either a picture or a colour per point.
const unpack=(t,A)=>new A(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer), modelCache={};
function loadModel(name){return modelCache[name]||(modelCache[name]=fetch(`models/${name}.json`).then(x=>{if(!x.ok)throw Error(name+' '+x.status);return x.json()}).then(async j=>{
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(unpack(j.pos,Int16Array),3,true));g.setIndex(new THREE.BufferAttribute(unpack(j.index,Uint16Array),1));const o={roughness:.6};
  if(j.tex){g.setAttribute('uv',new THREE.BufferAttribute(unpack(j.uv,Uint16Array),2,true));const t=new THREE.Texture(await createImageBitmap(new Blob([unpack(j.tex,Uint8Array)],{type:'image/webp'})));t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;o.map=t}
  else{const c=unpack(j.color,Uint8Array),f=new Float32Array(c.length),k=C('#fff');for(let i=0;i<c.length;i+=3){k.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255,THREE.SRGBColorSpace);f[i]=k.r;f[i+1]=k.g;f[i+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(f,3));o.vertexColors=true}
  g.computeVertexNormals();return {g,o}}))}
function bend(mat,code){mat.onBeforeCompile=s=>{s.uniforms.time=U.time;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.4;'+code)};mat.customProgramCacheKey=()=>code;return mat}
const SWIM='float tl=smoothstep(.45,-1.,position.z);transformed.x+=sin(time*7.+position.z*3.)*.17*tl;', FLAP='float wg=abs(position.x);transformed.y+=sin(time*2.1-wg*2.2)*.34*wg*wg;';
const shoals=[]; // {mesh, fish:[{r,y,sp,a,sc,...}]}
function stepSea(){if(!built.reef||!built.reef.visible)return;const t=calm?12:now/1000,o=q;
  for(const {mesh,fish} of shoals){fish.forEach((f,i)=>{const a=f.a+t*f.sp,at=k=>[Math.cos(k)*f.r*1.12+Math.sin(k*2+f.a)*.9,f.y+Math.sin(k*3+f.a*5)*f.bob,Math.sin(k)*f.r-1+Math.cos(k*3)*.6],p=at(a),n=at(a+.02*Math.sign(f.sp));
      o.position.set(...p);o.up.set(0,1,0);o.lookAt(p[0]*2-n[0],p[1]*2-n[1],p[2]*2-n[2]);o.rotateY(Math.PI);o.scale.setScalar(f.sc);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.instanceMatrix.needsUpdate=true}
  const b=built.reef.userData.bubbles;if(b){b.list.forEach((c,i)=>{const y=(c.y+t*c.v)%13;o.position.set(c.x+Math.sin(t*1.6+c.p)*.16,y-5,c.z+Math.cos(t*1.3+c.p)*.16);o.rotation.set(0,0,0);o.scale.setScalar(c.s*(.7+y*.04));o.updateMatrix();b.mesh.setMatrixAt(i,o.matrix)});b.mesh.instanceMatrix.needsUpdate=true}}
// A sandstone butte: grooved walls, ledges between the layers, a skirt of fallen rock, and colour banded by height.
function butte(seed,seg=44,rows=30,point=0){const g=new THREE.CylinderGeometry(1,1,1,seg,rows).translate(0,.5,0),p=g.attributes.position,col=new Float32Array(p.count*3),c=C('#fff');
  const band=[[0,'#8c3f26'],[.18,'#b4532f'],[.34,'#a2452a'],[.5,'#cf7346'],[.64,'#bd5c36'],[.78,'#e6a878'],[.9,'#f3d3a8'],[1,'#f7e2c2']].map(([y,h])=>[y,C(h)]);
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const l=Math.hypot(x,z),a=Math.atan2(z,x),gr=Math.sin(a*5+seed)*.5+Math.sin(a*11+seed*2.3)*.3+Math.sin(a*23+seed*3.1)*.2,step=Math.floor(y*7+gr*.35)/7;
    let k=1+.13*gr-.24*step-.05*Math.sin(y*46+gr*2);k-=point*y*y*.75;if(y<.16)k+=(.16-y)*2.6;const n=wob(x+seed,y*4,z,3.1)*.035;
    if(l>.001){p.setX(i,x*(k+n));p.setZ(i,z*(k+n)*(1+.18*Math.sin(seed)))}p.setY(i,y*(1+.07*Math.sin(a*2+seed)*(y>.5?1:0))+(y>.97&&l<.9?.04*wob(x*3,1,z*3,2):0));
    const v=clamp1(y+gr*.02+n);let j=0;while(j<band.length-2&&band[j+1][0]<v)j++;c.copy(band[j][1]).lerp(band[j+1][1],clamp1((v-band[j][0])/(band[j+1][0]-band[j][0])*1.6-.3));
    const streak=clamp1(Math.sin(a*31+seed*7)*Math.sin(a*13+seed)*1.4-.5)*clamp1(1.1-Math.abs(y-.6)*2);c.multiplyScalar((.9+.12*Math.sin(y*92+gr*3))*(1-.42*streak));col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.deleteAttribute('uv');g.computeVertexNormals();return g}
const SCENES={
  reef(g){const bubble=new THREE.MeshPhysicalMaterial({color:'#dffcff',roughness:.02,transparent:true,opacity:.38,clearcoat:1,depthWrite:false}),list=Array.from({length:46},(_,i)=>{const v=i%4,[x,z]=[[-7,-6],[7.5,-5],[-9,2],[2,-11]][v];return {x:x+rnd(-.5,.5),z:z+rnd(-.5,.5),y:rnd(0,13),v:rnd(.7,1.5),p:rnd(0,6),s:rnd(.04,.17)}});
    const bm=inst(new THREE.SphereGeometry(1,14,10),bubble,list.map(()=>[0,-99,0]));g.userData.bubbles={mesh:bm,list};g.add(bm);
    const kelp=(()=>{const L=[];const st=new THREE.CylinderGeometry(.012,.022,1,5,14).translate(0,.5,0);L.push(st);for(let i=0;i<17;i++){const y=.06+i*.055,l=new THREE.PlaneGeometry(.24,.055,5,1).translate(.12,0,0),p=l.attributes.position;for(let k=0;k<p.count;k++){const t=p.getX(k)/.24;p.setY(k,p.getY(k)*Math.sin(Math.min(1,t*.95+.12)*3.14)+t*.05);p.setZ(k,Math.sin(t*6)*.012)}L.push(l.rotateY(i*2.4).translate(0,y,0))}return bare(L)})();
    kelp.computeVertexNormals();const sway='float hy=position.y*position.y;transformed.x+=sin(time*.9+ph+position.y*2.6)*.16*hy;transformed.z+=cos(time*.7+ph+position.y*2.)*.12*hy;';
    const k1=bend(std('#3f8f3a',{side:THREE.DoubleSide,roughness:.55}),sway),k2=bend(std('#a8842f',{side:THREE.DoubleSide,roughness:.55}),sway);
    g.add(inst(kelp,k1,far(60,11,48,(x,z)=>[x,-5.1,z,rnd(0,6),rnd(2.6,4),rnd(4.5,9),rnd(2.6,4)])),inst(kelp,k2,far(36,9,36,(x,z)=>[x,-5.1,z,rnd(0,6),rnd(2,3),rnd(2.4,4.6),rnd(2,3)])));
    const rock=rough(new THREE.IcosahedronGeometry(1,3),.12,2.6),rm=std('#4b6470',{flatShading:true});g.add(inst(rock,rm,far(40,9,55,(x,z,d)=>{const k=rnd(.5,1.5)*(1+d/40);return [x,-5.2,z,rnd(0,6),k*1.4,k*.7,k]})),inst(rock,rm,near(4,(x,z)=>[x,-.75,z,rnd(0,6),.6,.45,.6]),true));
    const add=(name,list,o={})=>loadModel(name).then(m=>{const mat=new THREE.MeshStandardMaterial({...m.o,...o}),im=inst(m.g,mat,list,o.sh);g.add(im)}).catch(e=>console.warn('reef model',e));
    // each entry: x, floor height, z, turn, half-size. y is lifted by the model's own half height
    const set=(h,l)=>l.map(([x,y,z,ry,k])=>[x,y+h*k,z,ry,k]);
    add('reef',set(.92,[[-11.5,-5.2,-9.5,.5,3.6],[12.5,-5.2,-8.5,-.7,3.9],[2.5,-5.2,-18,0,5],[-19,-5.2,-19,.9,5.4],[21,-5.2,-19,-.4,5.6],[-16,-5.2,1.5,1.2,3.2],[17,-5.2,3,-1.4,3.2]]));
    add('reef',set(.92,[[-4.95,-.72,-5.05,.35,1.05],[5.15,-.72,-5.1,-.5,.95]]));
    add('sunburst',set(.8,[[-7.6,-5.2,-13,.4,1.9],[8,-5.2,-12.5,2,2.2],[-13,-5.2,-3.6,1,1.5],[13.6,-5.2,-2.4,3,1.6],[-9,-5.2,5.5,0,1.2],[10,-5.2,6,2,1.3],[-4.1,-.66,-5.3,1,.42],[6,-.66,-4.4,2,.5]]));
    add('brain',set(.62,[[-10,-5.2,-5.4,0,1.5],[5.2,-5.2,-13.4,1,1.9],[-3.4,-5.2,-14,2,1.4],[11.2,-5.2,-.4,1,1.1],[-12.4,-5.2,4,3,1.3],[-5.7,-.72,-4.2,0,.42],[4.3,-.72,-5.35,2,.36]]));
    const swim=(name,n,size,code,f)=>loadModel(name).then(m=>{const mat=bend(new THREE.MeshStandardMaterial({...m.o,side:THREE.DoubleSide,roughness:.45}),calm?'':code),mesh=inst(m.g,mat,Array.from({length:n},()=>[0,-99,0]));g.add(mesh);
      shoals.push({mesh,fish:Array.from({length:n},(_,i)=>{const o=f(i);return {bob:.35,...o,sc:size/2*rnd(.88,1.12)}})})}).catch(e=>console.warn('reef model',e));
    swim('clown',6,1,SWIM,i=>({r:7.6+(i%3)*.5,y:-.7-(i%2)*.55,sp:.11,a:4+i*.13+(i>3?1.6:0)}));
    swim('butterfly',4,1.25,SWIM,i=>({r:8.8+(i%2)*.7,y:.5+(i%3)*.4,sp:-.09,a:5.2+i*.17}));
    swim('banner',4,1.5,SWIM,i=>({r:9.4+(i%2)*.6,y:-1.7+(i%2)*.5,sp:.085,a:.4+i*.16}));
    swim('angel',2,1.7,SWIM,i=>({r:8.4,y:-2.2+i*.7,sp:-.075,a:2.6+i*.3}));
    swim('trigger',2,1.8,SWIM,i=>({r:10.6,y:.9-i*.6,sp:.07,a:4.6+i*.22}));
    swim('parrot',3,2,SWIM,i=>({r:9.9,y:-2.9+i*.4,sp:.06,a:3.3+i*.34}));
    swim('turtle',1,3.1,FLAP,()=>({r:11,y:1.4,sp:-.05,a:4.9,bob:.6}));
    swim('ray',2,3.2,FLAP,i=>({r:8.6+i*2,y:-3.6+i*.3,sp:.055,a:1+i*2.6,bob:.2}))},
  mesa(g){const rk=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide}),sage=std('#7f9a5a',{flatShading:true}),pine=std('#3d6b34',{flatShading:true}),bark=std('#5a3a26'),cot=std('#8fb23c',{flatShading:true});
    const A=butte(1.3),B=butte(4.1),T=butte(2.2,40,30,.75),lump=rough(new THREE.IcosahedronGeometry(1,2),.14,2.6);
    // canyon walls left and right, a tall temple in the gap, more buttes beyond
    g.add(inst(A,rk,[[-25,-5.6,-17,.4,10,17,8.5],[-31,-5.6,0,1.2,10,14,10],[34,-5.6,-5,2.4,10,15,11],[17,-5.6,-62,.3,11,17,10],[-44,-5.6,-42,2,15,23,13]]),
      inst(B,rk,[[25.5,-5.6,-20,.9,9.5,18.5,9],[-15.5,-5.6,-33,.2,9.5,15,8],[47,-5.6,-40,1,15,25,14],[-30,-5.6,15,3,8,10,8],[33,-5.6,14,1.7,8,11,8]]),
      inst(T,rk,[[5.5,-5.6,-58,.5,8,19,7],[19,-5.6,-40,1.6,6,11,6],[-9,-5.6,-74,2.4,12,22,10],[-13.4,-5.6,-13.5,1,2,5.4,1.9],[15.6,-5.6,-11,2.8,2.1,6.2,2]]));
    const arch=new THREE.TorusGeometry(3.1,.85,12,40,Math.PI),p=arch.attributes.position,col=new Float32Array(p.count*3),c=C('#fff');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.1*wob(x,y,z,2.3)+(y<.6?(.6-y)*.25:0);p.setXYZ(i,x*k,y*1.12*(1+.05*wob(z,x,y,2)),z*k*1.1);c.set(y>2.9?'#eebd8c':y>1.6?'#cf7346':'#b4532f').multiplyScalar(.92+.1*Math.sin(y*14+x));col.set([c.r,c.g,c.b],i*3)}
    arch.setAttribute('color',new THREE.BufferAttribute(col,3));arch.deleteAttribute('uv');arch.computeVertexNormals();g.add(inst(arch,rk,[[-6.6,-5.4,-17,.35,1.35]]));
    const river=new THREE.PlaneGeometry(1,1,2,60).rotateX(-Math.PI/2),rp=river.attributes.position;for(let i=0;i<rp.count;i++){const t=rp.getZ(i)+.5,w=1.5+Math.sin(t*9)*.35,x=rp.getX(i)*2*w;rp.setXYZ(i,9.5+Math.sin(t*7.5)*3.2-(1-t)*3+x,-4.93,-46+t*64)}river.computeVertexNormals();
    const wm=new THREE.MeshPhysicalMaterial({color:'#1f5a58',roughness:.22,clearcoat:.6,envMapIntensity:.55});g.add(new THREE.Mesh(river,wm));
    const tree=bare([0,1,2,3].map(i=>new THREE.ConeGeometry(.62-i*.13,.8,8).translate(0,.75+i*.42,0))),trunk=new THREE.CylinderGeometry(.06,.1,.7,6).translate(0,.3,0),pi=far(58,11,42,(x,z)=>[x,-5.1,z,rnd(0,6),rnd(.8,1.7)]);
    const cw=Array.from({length:22},()=>{const t=rnd(.18,.95),e=Math.random()<.5?-1:1;return [9.5+Math.sin(t*7.5)*3.2-(1-t)*3+e*rnd(2.2,3.2),-3.9,-46+t*64,rnd(0,6),rnd(.7,1.3)]}).filter(t=>Math.hypot(t[0],t[2])>9);
    g.add(inst(tree,pine,pi),inst(trunk,bark,pi),inst(lump,cot,cw.map(t=>[t[0],t[1]+t[4]*.3,t[2],t[3],t[4]])),inst(trunk,bark,cw.map(t=>[t[0],-5.1,t[2],0,1.9])),inst(lump,sage,far(90,8,45,(x,z)=>[x,-5,z,rnd(0,6),rnd(.2,.5),rnd(.16,.34),rnd(.2,.5)])),
      inst(A,rk,CORNERS.map(([x,z])=>[x,-.8,z,x,.62,1.75,.55]),true),inst(T,rk,CORNERS.map(([x,z])=>[x*1.17,-.9,z*.96,x*2,.42,2.7,.4]),true),inst(B,rk,CORNERS.map(([x,z])=>[x*.86,-.8,z*1.1,x*3,.42,1.05,.36]),true),
      inst(tree,pine,CORNERS.map(([x,z])=>[x*1.02,-.65,z*.86,0,.4]),true),inst(lump,sage,CORNERS.map(([x,z])=>[x*.8,-.4,z*1.02,0,.17]),true))},
  stones(g){const rk=std('#7f7e72',{flatShading:true}),dk=std('#5d6152',{flatShading:true}),ms=std('#5f7a2c',{flatShading:true});
    const slab=rough(new THREE.BoxGeometry(1,1,1,3,7,2).translate(0,.5,0),.05,5),bould=rough(new THREE.IcosahedronGeometry(1,2),.13,2.4);
    const ring=[],lint=[];for(let i=0;i<13;i++){const a=-2.95+i*.235,x=Math.cos(a)*17,z=Math.sin(a)*17-2,h=rnd(5.2,6.8);if(i%3===2)continue;ring.push([x,-5.3,z,-a+1.57,2.1,h,1.1,rnd(-.04,.04),rnd(-.05,.05)]);if(i%3===0){const b=a+.1175;ring[ring.length-1][5]=6.2;lint.push([Math.cos(b)*17,.85,Math.sin(b)*17-2,-b+1.57,5.9,1,1.3])}else ring[ring.length-1][5]=6.2}
    g.add(inst(slab,rk,ring),inst(slab,rk,lint),inst(slab,dk,far(26,24,70,(x,z,q)=>[x,-5.4,z,rnd(0,6),rnd(1.5,3),rnd(3,8),rnd(1,1.6),rnd(-.12,.12),rnd(-.12,.12)])),
      inst(bould,dk,far(70,10,70,(x,z,q)=>{const k=rnd(.4,1.6)*(1+q/50);return [x,-5.2,z,rnd(0,6),k*1.3,k*.8,k]})),
      inst(bould,rk,near(9,(x,z,i)=>{const k=rnd(.25,.6);return [x,-.6+(i<3?.45:0),z,rnd(0,6),k*1.15,k,k]}),true),inst(bould,ms,near(6,(x,z)=>[x,-.25,z,rnd(0,6),.3,.14,.3]),true))},
  temple(g){const mb=new THREE.MeshPhysicalMaterial({color:'#f3eee4',roughness:.35,clearcoat:.4}),gd=new THREE.MeshPhysicalMaterial({color:'#e2ac45',roughness:.25,metalness:.9});
    const shaft=(h)=>{const c=new THREE.CylinderGeometry(.42,.5,h,32,1),p=c.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z);if(l>.1){const k=Math.round(Math.atan2(z,x)/(Math.PI/16))%2?.9:1;p.setX(i,x*k);p.setZ(i,z*k)}}c.computeVertexNormals();return c.translate(0,h/2,0)};
    const base=[new THREE.BoxGeometry(1.35,.22,1.35).translate(0,.11,0),new THREE.TorusGeometry(.5,.1,8,28).rotateX(Math.PI/2).translate(0,.3,0)];
    const whole=bare([...base.map(q=>q.clone()),shaft(6).translate(0,.3,0),new THREE.TorusGeometry(.44,.08,8,28).rotateX(Math.PI/2).translate(0,6.25,0),new THREE.CylinderGeometry(.72,.45,.32,28).translate(0,6.45,0),new THREE.BoxGeometry(1.5,.24,1.5).translate(0,6.72,0)]),broke=bare([...base,shaft(2.6).translate(0,.3,0)]);
    const row=[],beam=[],brk=[];for(let i=0;i<8;i++){const x=-15.75+i*4.5;row.push([x,-5.1,-16]);if(i>0&&i<8)beam.push([x-2.25,2.05,-16,0,4.7,.9,1.7])}
    for(const e of [-1,1])for(let i=1;i<4;i++)(i===3?brk:row).push([e*15.75,-5.1,-16+i*4.8]);
    const ped=new THREE.CylinderGeometry(1,1,1,3).rotateX(Math.PI/2).rotateZ(0);
    const roof=(()=>{const q=new THREE.Shape();q.moveTo(-17,0);q.lineTo(0,4.2);q.lineTo(17,0);q.closePath();return new THREE.ExtrudeGeometry(q,{depth:1.6,bevelEnabled:false}).translate(0,2.5,-16.8)})();
    g.add(inst(whole,mb,row),inst(new THREE.BoxGeometry(1,1,1),mb,beam),inst(broke,mb,[...brk,...far(12,24,60,(x,z)=>[x,-5.2,z,rnd(0,3),1.6,rnd(1,2),1.6])]),inst(whole,mb,far(14,28,70,(x,z)=>[x,-5.2,z,0,1.7])),new THREE.Mesh(roof,mb),
      inst(new THREE.SphereGeometry(1,24,16),gd,[[0,3.75,-15.2,0,.8]]),
      inst(whole,mb,CORNERS.map(([x,z])=>[x,-.75,z,0,.62,.36,.62]),true),inst(new THREE.SphereGeometry(.34,28,18),gd,CORNERS.map(([x,z])=>[x,2.1,z]),true));ped.dispose()},
  jungle(g){const bark=std('#5b4028',{flatShading:true}),lf=std('#3f8f2f',{side:THREE.DoubleSide,flatShading:true,roughness:.6}),lf2=std('#7cb83a',{side:THREE.DoubleSide,flatShading:true,roughness:.6}),pad=std('#4f9a3a',{side:THREE.DoubleSide}),cap=new THREE.MeshPhysicalMaterial({color:'#ff5a4a',roughness:.35,clearcoat:.7,emissive:'#ff3a3a',emissiveIntensity:.15}),stem=std('#f0e6cd');
    const leaf=(l,w,droop)=>{const q=new THREE.PlaneGeometry(l,w,8,2).rotateX(-Math.PI/2).translate(l/2,0,0),p=q.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i)/l,z=p.getZ(i);p.setZ(i,z*Math.sin(Math.min(1,t*1.05+.06)*Math.PI)**.7);p.setY(i,Math.sin(t*2.2)*l*.3-droop*t*t*l+Math.abs(z)*.25)}q.computeVertexNormals();return q};
    const crown=(n,l,w,d)=>bare(Array.from({length:n},(_,i)=>leaf(l*(i%2?1:.8),w,d*(i%2?1:.55)).rotateY(i/n*6.283)));
    const trunk=rough(new THREE.CylinderGeometry(.32,.62,1,9,5).translate(0,.5,0),.05,6),palm=crown(11,3.6,1,.75),fern=crown(12,1,.24,.55);
    const trees=far(34,17,62,(x,z,q)=>[x,-5.4,z,rnd(0,6),1+q/45,rnd(6,10)*(1+q/60),1+q/45,rnd(-.08,.08),rnd(-.08,.08)]),tops=trees.map(t=>[t[0]+Math.sin(-t[8])*t[5],t[1]+t[5]*.99,t[2]+Math.sin(t[7])*t[5],t[3],t[4]*1.15]);
    const mush=bare([new THREE.SphereGeometry(.2,20,10,0,6.284,0,1.6).scale(1,.8,1).translate(0,.3,0)]),mst=new THREE.CylinderGeometry(.05,.075,.34,10).translate(0,.15,0),ms=near(4,(x,z)=>[x+rnd(-.1,.1),-.15,z+.45+rnd(-.1,.2),0,rnd(.7,1.5)]);
    g.add(inst(trunk,bark,trees),inst(palm,lf,tops.filter((_,i)=>i%2)),inst(palm,lf2,tops.filter((_,i)=>!(i%2))),inst(fern,lf2,far(60,9,45,(x,z,q)=>[x,-5.1,z,rnd(0,6),rnd(1.4,3)])),
      inst(new THREE.CircleGeometry(1,22,.25,5.8).rotateX(-Math.PI/2),pad,far(46,8,32,(x,z)=>[x,-4.93+rnd(0,.03),z,rnd(0,6),rnd(.4,1.3)])),
      inst(fern,lf,near(5,(x,z,i)=>[x,-.25,z,i*1.3,rnd(.9,1.5)]),true),inst(fern,lf2,near(3,(x,z,i)=>[x,.05,z,i*2,rnd(.6,1)]),true),inst(mush,cap,ms,true),inst(mst,stem,ms,true))},
  grave(g){const st=std('#777a70',{flatShading:true}),dirt=std('#352a20',{flatShading:true}),wd=std('#2a211c',{flatShading:true}),bone=std('#d8cfae'),eye=new THREE.MeshBasicMaterial({color:C('#a8ff5e').multiplyScalar(1.6)});
    const tomb=rough(profile(q=>{q.moveTo(-.5,0);q.lineTo(-.5,.95);q.bezierCurveTo(-.5,1.5,.5,1.5,.5,.95);q.lineTo(.5,0);q.closePath()},.16,.03),.018,7),cross=bare([new THREE.BoxGeometry(.2,1.6,.18).translate(0,.8,0),new THREE.BoxGeometry(.95,.2,.18).translate(0,1.1,0)]),mound=rough(new THREE.SphereGeometry(1,14,8),.06,5);
    const tree=(()=>{const L=[];let sd=3;const R=(a,b)=>{sd=(sd*16807)%2147483647;return a+(b-a)*(sd/2147483647)};
      const go=(p,d,l,w,k)=>{const q=p.clone().addScaledVector(d,l),c=new THREE.CylinderGeometry(w*.62,w,l*1.04,6).translate(0,l/2,0);c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d)).translate(p.x,p.y,p.z);L.push(c);if(k>0)for(let i=0;i<(k>3?3:2);i++)go(q,d.clone().add(new THREE.Vector3(R(-.95,.95),R(-.25,.5),R(-.95,.95))).normalize(),l*R(.62,.84),w*.6,k-1)};
      go(new THREE.Vector3(),new THREE.Vector3(.05,1,0).normalize(),1.5,.24,5);return bare(L)})();
    const spots=far(95,9,58,(x,z,q)=>[x,z,rnd(-.45,.45),1+q/45]),T=spots.filter((_,i)=>i%3),X=spots.filter((_,i)=>!(i%3));
    const skull=bare([new THREE.SphereGeometry(.2,16,12).scale(1,.92,1.08),new THREE.BoxGeometry(.2,.14,.16).translate(0,-.17,.1)]),sk=CORNERS.map(([x,z])=>[x,1.02,z+.1,x<0?.35:-.35,1.25]);
    const sock=sk.flatMap(([x,y,z,ry,k])=>[-1,1].map(e=>{const v=new THREE.Vector3(.075*e*k,.02,.19*k).applyAxisAngle(new THREE.Vector3(0,1,0),ry);return [x+v.x,y+v.y,z+v.z,0,.055*k]}));
    g.add(inst(mound,dirt,spots.map(([x,z,r,k])=>[x,-5.15,z+.9*k,r,.75*k,.3*k,1.3*k])),inst(tomb,st,T.map(([x,z,r,k])=>[x,-5.2,z,r,1.25*k,rnd(1.2,1.9)*k,1.3*k,rnd(-.16,.1),rnd(-.13,.13)])),inst(cross,wd,X.map(([x,z,r,k])=>[x,-5.2,z,r,1.4*k,1.5*k,1.4*k,rnd(-.1,.1),rnd(-.2,.2)])),
      inst(tree,wd,far(17,15,55,(x,z,q)=>[x,-5.4,z,rnd(0,6),1.7+q/30])),
      inst(tomb,st,CORNERS.map(([x,z])=>[x,-.6,z,0,.95,1.05,2.2]),true),inst(skull,bone,sk,true),inst(new THREE.SphereGeometry(1,10,8),eye,sock),inst(tree,wd,CORNERS.map(([x,z])=>[x*1.13,-.8,z*1.12,x,.52]),true))}
};
const built={};
function dress(w){ // swaps in the world's props and tile surfaces
  cr.visible=!w.props;for(const k in built)built[k].visible=k===w.props;if(w.props&&!built[w.props]){const g=built[w.props]=new THREE.Group();SCENES[w.props](g);board.add(g)}
  const T=side=>w.tex?once('tile'+S.world+side,()=>paintTex((u,v,f)=>TILE[w.tex](srgb(w[side]),f,u,v))):null,l=T('light'),d=T('dark'),shine=w.tex==='marble'||!w.tex?1:.12;
  tiles.forEach((t,i)=>{t.rotation.y=(i*7%4)*Math.PI/2;if(t.userData.dark){const m=t.material;if(!m.map!==!d)m.needsUpdate=true;m.map=d;m.clearcoat=shine;m.roughness=shine<1?.8:.22}});
  if(!lightM.map!==!l)lightM.needsUpdate=true;lightM.map=l;lightM.clearcoat=.6*shine;lightM.roughness=shine<1?.8:.32}

function applyWorld(){const w=W();
  for(const k of ['top','mid','low','glowA','glowB','sun','sea'])U[k].value.set(w[k]);U.sea2.value.set(w.sea2||w.sea);U.land.value=w.land||0;U.under.value=w.under||0;scene.fog.color.set(w.low);scene.fog.density=w.fog||0;for(const k of ['aurora','stars','sunSize'])U[k].value=w[k];U.sunDir.value.set(...w.sunDir);
  lightM.color.set(w.tex?'#fff':w.light);dress(w);for(const t of tiles)if(t.userData.dark){t.material.color.set(w.tex?'#fff':w.dark);t.material.emissive.set(w.glowA)}
  rockM.color.set(w.rock);frameM.color.set(w.frame||w.rock);if(!w.frame)frameM.color.lerp(C(w.sun),.35);frameM.metalness=w.metal??.75;crystalM.color.set(w.crystal);crystalM.emissive.set(w.crystal);
  for(const [s,c] of [['1',w.a],['-1',w.b]]){gemM[s].uniforms.tint.value.set(c).offsetHSL(0,.12,-.04);inlayM[s].color.set(c);inlayM[s].emissive.set(c).lerp(C('#fff'),.12)}
  buildKit();key.color.set(w.key);key.intensity=w.keyI;bloom.strength=w.bloom;bloom.threshold=['mesa','temple','stones','reef'].includes(S.world)?1:.85;
  // reflections: the sky itself plus a few bright panels that make the facets sparkle
  const s=new THREE.Scene(),dome=new THREE.Mesh(new THREE.SphereGeometry(50,32,24),skyMat);s.add(dome);
  for(const [x,y,z,a,b] of [[-8,12,-6,7,3],[9,10,4,3,7],[0,14,9,8,1.5]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(a,b),new THREE.MeshBasicMaterial({color:C(w.sun).multiplyScalar(w.under?3:7),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
  {const extra=[];for(let i=0;i<22;i++){const a=i*2.4,y=.25+.7*((i*.618)%1),q=Math.sqrt(1-y*y),m=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({color:C(i%3?w.sun:'#ffffff').multiplyScalar(8),side:THREE.DoubleSide}));m.position.set(Math.cos(a)*q*14,y*14,Math.sin(a)*q*14);m.lookAt(0,0,0);s.add(m);extra.push(m)} // pinpoint lights, seen only in the gems
    new THREE.CubeCamera(.1,100,gemEnv).update(renderer,s);for(const m of extra){s.remove(m);m.geometry.dispose();m.material.dispose()}
    const avg=(side)=>{if(!w.tex)return C(w[side]);const c=TILE[w.tex](srgb(w[side]),()=>.5,.3,.3);return new THREE.Color().setRGB(...c.slice(0,3),THREE.SRGBColorSpace)};gemU.lightC.value.copy(avg('light'));gemU.darkC.value.copy(avg('dark'));gemU.lit.value=w.under?.75:.9}
  const pm=new THREE.PMREMGenerator(renderer);scene.environment?.dispose();if(w.under){U.top.value.set('#0f5560');U.mid.value.set('#0a3f4a')} // reflections stay deep, or the bright water above bleaches the board
  scene.environment=pm.fromScene(s,.01,.1,100).texture;U.top.value.set(w.top);U.mid.value.set(w.mid);pm.dispose();
  const r=document.documentElement.style;r.setProperty('--a',w.a);r.setProperty('--b',w.b);for(const k in w.css)r.setProperty('--'+k,w.css[k])}

// ---------- Sound: everything is synthesised ----------
let AC,master,echo,musicT;
function audio(){if(!S.sound)return;if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
    master=AC.createGain();master.gain.value=.7;const lim=AC.createDynamicsCompressor();master.connect(lim).connect(AC.destination);
    echo=AC.createDelay(1);echo.delayTime.value=.38;const fb=AC.createGain();fb.gain.value=.42;const lp=AC.createBiquadFilter();lp.frequency.value=1900;echo.connect(lp).connect(fb).connect(echo);lp.connect(master);
    musicT=setInterval(music,2400);music()}AC.resume?.().catch(()=>{})}
const hz=d=>{const s=W().scale,n=s.length;return W().root*2**((s[((d%n)+n)%n]+12*Math.floor(d/n))/12)};
function tone(f,g,len,type='sine',at=0,wet=.5,slide=1){if(!AC||!S.sound)return;const t=AC.currentTime+at,o=AC.createOscillator(),a=AC.createGain(),w=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide!==1)o.frequency.exponentialRampToValueAtTime(f*slide,t+len);
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+len);w.gain.value=wet;o.connect(a).connect(master);a.connect(w).connect(echo);o.start(t);o.stop(t+len+.05)}
const note=(d,g=.14,at=0)=>{tone(hz(d),g,.9,'sine',at);tone(hz(d)*2.76,g*.3,.35,'sine',at)};
// each style breaks with its own sound: [filter, cutoff, noise level, noise length]
const BREAK={gem:['highpass',2600,.3,.45],stone:['lowpass',900,.9,.6],marble:['bandpass',1900,.8,.4],plant:['bandpass',3400,.45,.55],zombie:['lowpass',520,1.1,.5],turtle:['bandpass',1300,.55,.3]};
function crash(k='gem'){if(!AC||!S.sound)return;const [type,cut,vol,len]=BREAK[k],n=AC.sampleRate*len|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++){const t=i/n,g=k==='zombie'?.5+.5*Math.sin(t*70):k==='plant'?(Math.sin(t*160)>0?1:.25):k==='stone'?(Math.random()<.02?3:.6):1;d[i]=(Math.random()*2-1)*(1-t)**3*g}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type=type;f.frequency.value=cut;g.gain.value=vol;s.connect(f).connect(g).connect(master);g.connect(echo);s.start();
  tone(k==='plant'?170:95,k==='plant'?.2:.5,.35,'sine',0,0,.45);
  if(k==='gem'||k==='marble')for(let i=0;i<6;i++)tone(k==='gem'?rnd(1800,5200):rnd(900,2200),.05,k==='gem'?.25:.12,'sine',i*.03+rnd(0,.03),.6);
  if(k==='turtle')for(let i=0;i<7;i++)tone(rnd(380,900),.16,.11,'sine',.05+i*.055+rnd(0,.03),.35,2.1); // a burst of bubbles
  if(k==='zombie'){tone(240,.22,.28,'sawtooth',.02,.1,.3);tone(130,.2,.5,'triangle',.12,.2,.55)}}
let bar=0;function music(){if(!AC||!S.sound||document.hidden)return;const roots=[0,3,1,4],r=roots[(bar>>2)%4];
  if(bar%4===0)for(const [k,g] of [[r-5,.07],[r-3,.045],[r,.04],[r+2,.03]]){const t=AC.currentTime;for(const det of [-5,6]){const o=AC.createOscillator(),a=AC.createGain(),f=AC.createBiquadFilter();o.type='triangle';o.frequency.value=hz(k);o.detune.value=det;f.frequency.value=750;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+3.5);a.gain.linearRampToValueAtTime(0,t+11.5);o.connect(f).connect(a).connect(master);o.start(t);o.stop(t+11.6)}}
  for(let i=0;i<4;i++)if(Math.random()<.45)note(r+[0,2,4,5,7][Math.random()*5|0],.028,i*.6);bar++}

// ---------- Game flow ----------
let legal=[],every=[],selected=-1,via=[],marks=new Map(),busy=false,over=false,epoch=0,kb=-1,worker=null,thinking=false;
try{const u=URL.createObjectURL(new Blob([`const E=(${Engine})();onmessage=e=>postMessage({id:e.data.id,m:E.think(e.data.b,e.data.s,e.data.o)})`],{type:'text/javascript'}));worker=new Worker(u);worker.onerror=()=>{worker=null}}catch{}
let askId=0;function ask(o){const a={id:++askId,b:S.board,s:S.turn,o:{...o,force:S.force,seen:S.hist.map(h=>posKey(h.board,h.turn))}};
  return new Promise(res=>{const local=()=>setTimeout(()=>res(E.think(a.b,a.s,a.o)),30);if(!worker)return local();
    const w=worker,on=e=>{if(e.data.id===a.id){done();res(e.data.m)}},bad=()=>{done();local()},done=()=>{w.removeEventListener('message',on);w.removeEventListener('error',bad)};w.addEventListener('message',on);w.addEventListener('error',bad);w.postMessage(a)})}
const name=s=>skinOf(s)==='marble'?(s>0?'White':'Black'):s>0?W().an:W().bn;
const say=t=>{if($('status').textContent!==t)$('status').textContent=t};
function hud(){const n=[0,0];S.board.slice(0,64).forEach(v=>{if(v)n[v>0?0:1]++});
  for(const [id,s,lost,c] of [['sa',1,12-n[1],'--pb'],['sb',-1,12-n[0],'--pa']]){const e=$(id);e.classList.toggle('on',S.turn===s&&!over);e.firstChild.textContent=S.opp==='two'?name(s):s===mine()?(mic?'You (mic on)':'You'):S.online?(friend?.mic?'Friend (mic on)':'Friend'):'Computer';
    e.lastChild.innerHTML=`<i style="--c:var(${c})"></i>`.repeat(lost);e.lastChild.setAttribute('aria-label',lost+' captured')}
  $('undoB').disabled=!aiming&&(!!S.online||busy||!!S.forfeit||!S.hist.length);$('hintB').disabled=!!S.online||busy||over||thinking||!human(S.turn);flipUI();micUI()}
function setMarks(){marks=new Map();if(over||busy||!human(S.turn)||document.body.classList.contains('menu'))return;
  if(selected<0){for(const m of legal)if(S.force&&m.c.length)marks.set(m.p[0],.5)}
  else{for(const m of cands()){marks.set(m.p[via.length+1],1.1);marks.set(m.p.at(-1),1.1)}marks.set(selected,.35)}}
const cands=()=>legal.filter(m=>m.p[0]===selected&&via.every((s,i)=>m.p[i+1]===s));
function pick(sq){ if(aiming)return shootAt(sq);if(busy||over||thinking||!human(S.turn)||document.body.classList.contains('menu'))return;
  if(selected>=0){const c=cands().filter(m=>m.p[via.length+1]===sq||m.p.at(-1)===sq);
    if(c.length===1)return play(c[0]);
    if(c.length>1){const n=c.filter(m=>m.p[via.length+1]===sq);if(n.length===1)return play(n[0]);
      if(n.length){via.push(sq);note(5);say('Choose the next landing square');return setMarks()}
      return say('Several routes lead there. Choose the first landing square')}}
  via=[];
  if(S.board[sq]*S.turn>0&&sq!==selected){if(legal.some(m=>m.p[0]===sq)){selected=sq;note((sq&7)+2,.1);say(legal.find(m=>m.p[0]===sq).c.length?'Choose where to jump':'Choose where to move')}
    else{selected=-1;tone(150,.12,.15,'triangle');say(S.force&&legal[0]?.c.length?'You must jump with a glowing stone':'That stone is blocked')}}
  else{selected=-1;const k=S.board[64+sq];if(k)say(`${POWERS[k].name}: ${POWERS[k].d}`);else prompt()}
  setMarks()}
function prompt(){say(S.opp==='two'?`${name(S.turn)} to move`:S.turn===mine()?(S.force&&legal[0]?.c.length?'Your move: you must jump':'Your move'):S.online?(friend?'Your friend\'s move':'Waiting for your friend to reconnect'):'Computer is thinking')}
const route=m=>m.p.join()+'|'+m.c.join();
function list(){every=E.moves(S.board,S.turn,S.force);const seen=new Set();legal=every.filter(m=>!seen.has(route(m))&&seen.add(route(m)))} // moves that differ only in who gets shot count once
async function play(m,given){
  const e=epoch,s=S.turn,col=tint(s),foe=tint(-s);busy=true;const g=gems.get(m.p[0]),u=g.userData;
  const shots=human(s)?every.filter(q=>q.t!==undefined&&route(q)===route(m)).map(q=>q.t):[];
  const man=Math.abs(S.board[m.p[0]])===1;let log=[],next=E.apply(S.board,m,log),frozen=false,pop=-1;const rb=log.find(l=>l.back!==undefined),king=!rb&&man&&(m.p.at(-1)>>3)===(s>0?0:7);
  const commit=()=>{S.hist.push({board:S.board,turn:S.turn,quiet:S.quiet,last:S.last});if(S.hist.length>300)S.hist.shift();
  frozen=!!next[192];pop=-1;if(given){if(given.pop){pop=given.pop[0];next[64+pop]=given.pop[1]}}else if(next.length>64&&(S.online?S.online.n+1:S.hist.length)%PACE[S.pace][1]===0)pop=spawn(next);if(frozen)next[192]=0;
  S.quiet=m.c.length||man||log.length?0:S.quiet+1;S.board=next;S.turn=frozen?s:-s;S.last=m.p;if(S.online){S.online.n++;S.online.mv=[...S.online.mv,{n:S.online.n,p:m.p,c:m.c,...(m.t===undefined?{}:{t:m.t}),...(pop<0?{}:{pop:[pop,next[64+pop]]})}].slice(-8);publish()}save();hud()};
  if(!shots.length)commit(); // saved first, so closing the page mid-animation loses nothing. A shot is saved once it is aimed
  selected=-1;via=[];marks=new Map(m.p.map(q=>[q,.6]));hud();gems.delete(m.p[0]);gems.set(m.p.at(-1),g);
  for(let i=1;i<m.p.length;i++){const a=m.p[i-1],b=m.p[i],jump=m.c.length>0,h=jump?1.25:.35;let hit=false;u.sq=b;if(skinOf(s)==='turtle')g.rotation.y=Math.atan2(px(b)-px(a),pz(b)-pz(a)); // swim forwards
    await tween(jump?440:300,t=>{const k=ease(t);g.position.x=px(a)+(px(b)-px(a))*k;g.position.z=pz(a)+(pz(b)-pz(a))*k;u.lift=Math.sin(t*Math.PI)*h;if(!calm)g.rotation.z=jump?Math.sin(t*Math.PI*2)*.22:0;
      if(jump&&g.parent){spark(g.position.x,u.lift+.1,g.position.z,col,1,.15);
        if(t>.5&&!hit&&rb&&rb.back===i-1){hit=true;gems.delete(m.p.at(-1));repel(rb.sq,g,col)}
        if(t>.5&&!hit){hit=true;const c=m.c[i-1],v=gems.get(c);if(v){scene.remove(v);gems.delete(c)}shatter(px(c),.15,pz(c),kit[-s].debris);shock(c,foe,2.6);boom(c,foe);ripple(c,.11);crash(skinOf(-s));note(4+i*2,.16,.05)}}});
    if(e!==epoch)return;
    if(rb&&rb.back===i-1)break;
    u.lift=0;g.rotation.z=0;ripple(b,jump?.08:.03);tone(jump?120:190,.25,.16,'sine',0,.1,.6);if(!jump)note((b&7),.09);
    if(pows.has(b)){spark(px(b),.5,pz(b),POWERS[pows.get(b).userData.k].c,50,1);dropPower(b);note(7,.14);note(10,.14,.07)}
    if(!calm)tween(200,t=>{const q=Math.sin(t*Math.PI)*.2;g.scale.set(1+q*.6,1-q,1+q*.6)});
  }
  if(king){const sq=m.p.at(-1);crown(g);beam(sq,col);shock(sq,col,5);boom(sq,col,45);ripple(sq,.09);spark(px(sq),.3,pz(sq),col,90,1.4);[0,2,4,5,7,9].forEach((d,i)=>note(d+3,.13,i*.08));
    await tween(700,t=>{const b=1+2.7*(t-1)**3+1.7*(t-1)**2;g.userData.crown.scale.setScalar(Math.max(.01,b));g.rotation.y+=.12*(1-t)});if(e!==epoch)return}
  if(shots.length){const t=await aim(m.p.at(-1),shots);if(e!==epoch||t===null)return;log=[];m={...m,t};next=E.apply(S.board,m,log);commit()}
  for(const ev of log.filter(l=>l!==rb)){await fire(ev,s,foe,col,()=>e===epoch);if(e!==epoch)return}
  if(pop>=0)addPower(pop,true);shields();if(frozen){say(S.opp==='two'?`${name(-s)} is frozen`:-s===mine()?'You are frozen':`${S.online?'Your friend':'Computer'} is frozen`);await wait(700);if(e!==epoch)return}
  busy=false;turn()}
async function turn(){
  const e=epoch;list();selected=-1;via=[];setMarks();
  if(S.forfeit)return finish(-S.forfeit);
  const k=posKey(S.board,S.turn),rep=S.hist.filter(h=>posKey(h.board,h.turn)===k).length;
  if(!legal.length)return finish(-S.turn);if(S.quiet>=80||rep>=2)return finish(0,rep>=2);
  if(!S.board.slice(0,64).some(v=>v*S.turn<0))return finish(S.turn);
  prompt();hud();
  if(S.online){save();return pump()}
  if(!human(S.turn)&&!document.body.classList.contains('menu')){thinking=true;hud();const [m]=await Promise.all([ask(LEVEL[S.opp]),wait(520)]);if(e!==epoch)return;thinking=false;play(m)}
  save()}
async function finish(w,rep){over=true;if(S.online)S.online.end=[w,rep?1:0];if(S.online)publish();const e=epoch;S.live=false;hud();marks=new Map();
  const t=w===0?'A draw':S.opp==='two'?`${name(w)} wins`:w===mine()?'You win':S.online?'Your friend wins':'Computer wins';say(t);$('endT').textContent=t;
  $('endP').textContent=w===0?(rep?'The same position came up three times.':'Forty moves each without a capture or a stone advancing.'):S.forfeit?`${S.opp==='two'?name(-w):-w===mine()?'You':S.online?'Your friend':'The computer'} flipped the table twice. That is a forfeit.`:`${S.board.slice(0,64).some(v=>v*w<0)?`${name(-w)} has no legal move left`:`Every ${name(-w).toLowerCase()} stone is gone`} after ${Math.ceil(S.hist.length/2)} ${S.hist.length<3?'move':'moves'}.`;save();
  if(w){const col=tint(w);[0,2,4,5,7,9,10].forEach((d,i)=>note(w===mine()||S.opp==='two'?d+2:7-d,.14,i*.13));
    if(!S.forfeit)for(const g of [...gems.values()].filter(g=>+g.userData.s===w)){await tween(190,()=>{});if(e!==epoch)return;const sq=g.userData.sq;ripple(sq,.08);shock(sq,col,3);shatter(px(sq),1.2,pz(sq),kit[w].debris,14,.9);if(!calm)tween(600,t=>g.userData.lift=Math.sin(t*Math.PI)*1.1)}}
  await wait(700);if(e===epoch&&over&&!document.body.classList.contains('menu')){$('end').hidden=false;$('again').focus({preventScroll:true})}}
function reset(){settle();epoch++;if(aiming){aiming.done(null);aiming=null}dropGun();busy=thinking=over=false;$('end').hidden=true}
// ---------- Flipping the table ----------
// Each side may flip once a game: everything flies off, then goes back exactly where it was. A second flip is a forfeit.
const noFlips=()=>({flips:{'1':0,'-1':0},forfeit:0}), flipper=()=>S.opp==='two'?S.turn:mine();
let flight=null, sure=0;
function flipUI(){const b=$('flipB'),last=S.flips[flipper()]>0;b.disabled=busy||over||!!aiming||!S.live;if(b.disabled||!last)sure=0;b.classList.toggle('last',last);
  b.textContent=!last?'Flip table':sure?'Sure? You lose':'Flip and lose';b.title=last?'You have used your free flip. Flipping again forfeits the game.':'Send everything flying. It all goes back, once per game.'}
$('flipB').onclick=()=>{const s=flipper();if(S.flips[s]>0&&!sure){const id=sure=setTimeout(()=>{if(sure===id){sure=0;flipUI()}},3500);say('Flip again and you forfeit');flipUI();return}
  clearTimeout(sure);sure=0;audio();flipTable(s)};
async function flipTable(s){if(busy||over||aiming||!S.live)return;reset();const e=epoch;busy=true;selected=-1;via=[];marks=new Map();kb=-1;
  S.flips={...S.flips,[s]:S.flips[s]+1};const lose=S.flips[s]>1;if(lose)S.forfeit=s;if(S.online)publish();save();hud();
  const who=S.opp==='two'?name(s):s===mine()?'You':S.online?'Your friend':'Computer';say(`${who} flipped the table!`);
  await toss(s*flip>0?1:-1,lose);if(e!==epoch)return;busy=false;if(!lose)settle();turn()}
// d is 1 when the near player heaves. The motion is simulated once and recorded, so the way back retraces it exactly.
async function toss(d,stay){
  tone(70,.6,.7,'sawtooth',0,.3,.35);tone(48,.7,1.1,'sine',.05,.3,.5);
  const later=(ms,f)=>tween(ms,()=>{}).then(()=>{if(flight||calm)f()});
  later(260,()=>{crash(S.skins[0]);shake=.55});later(430,()=>crash('stone'));later(620,()=>crash(S.skins[1]));for(let i=0;i<9;i++)later(700+i*150+rnd(0,90),()=>tone(rnd(110,420),.2,.12,'triangle',0,.3,.6));
  if(calm){await tween(1100,()=>{});return} // reduced motion: the sound and the message, nothing thrown
  const items=[...tiles,...slabs,...gems.values(),...pows.values()].map(o=>{const gem=o.userData.s!==undefined,pow=!!o.userData.m,slab=slabs.includes(o),p=o.position.clone(),far=(p.z*d+4.6)/9.2; // far: 1 at the edge being lifted
    return {o,p,r:o.rotation.clone(),q0:o.quaternion.clone(),pos:p.clone(),q:o.quaternion.clone(),free:false,out:gem||pow?rnd(.1,.3):slab?.62:rnd(.3,.6),
      v:new THREE.Vector3(rnd(-3.4,3.4)+p.x*.55,rnd(3.5,6)+far*(slab?3:4.5),-d*rnd(2,8)*(.5+far)),w:new THREE.Vector3(rnd(-7,7),rnd(-5,5),rnd(-7,7)).multiplyScalar(slab?.35:1),floor:-4.9,rec:[]}});
  flight={items,t:0,acc:0,d,back:-1};
  await tween(stay?2700:2500,()=>{});if(stay||!flight)return;
  say('And back it goes');tone(180,.18,1.2,'sine',0,.6,4);const n=items[0].rec.length/7-1;flight.back=n;
  await tween(1300,t=>{if(flight)flight.back=n*(1-t*t*(3-2*t))})}
const fq=new THREE.Quaternion(), fv=new THREE.Vector3(), fx=new THREE.Vector3(1,0,0), fa=new THREE.Quaternion(), fb=new THREE.Quaternion();
function stepFlight(dt){const F=flight;if(!F)return;
  if(F.back>=0){const i=Math.floor(F.back),k=F.back-i;for(const m of F.items){const a=m.rec,x=i*7,y=Math.min(a.length-7,x+7);for(const [j,ax] of [[0,'x'],[1,'y'],[2,'z']])m.o.position[ax]=a[x+j]+(a[y+j]-a[x+j])*k;m.o.quaternion.copy(fa.fromArray(a,x+3).slerp(fb.fromArray(a,y+3),k))}return}
  F.acc=Math.min(F.acc+dt,.1);const H=1/60;
  while(F.acc>=H){F.acc-=H;const turn=-F.d*1.25*Math.min(1,F.t/.62)**2;F.t+=H;fq.setFromAxisAngle(fx,turn);const pz0=-4.6*F.d,py0=-.4;
    for(const m of F.items){
      if(!m.free){m.pos.copy(m.p);fv.set(m.p.x,m.p.y-py0,m.p.z-pz0).applyQuaternion(fq);m.pos.set(fv.x,fv.y+py0,fv.z+pz0);m.q.copy(fq).multiply(m.q0);if(F.t>=m.out)m.free=true}
      else{m.v.y-=15*H;m.pos.addScaledVector(m.v,H);if(m.pos.y<m.floor&&m.v.y<0){m.pos.y=m.floor;m.v.y*=-.36;if(m.v.y<.9)m.v.y=0;m.v.x*=.62;m.v.z*=.62;m.w.multiplyScalar(.5)}
        const l=m.w.length();if(l>.01)m.q.premultiply(fa.setFromAxisAngle(fv.copy(m.w).divideScalar(l),l*H)).normalize()}
      m.rec.push(m.pos.x,m.pos.y,m.pos.z,m.q.x,m.q.y,m.q.z,m.q.w)}}
  if(F.t>0)for(const m of F.items){m.o.position.copy(m.pos);m.o.quaternion.copy(m.q)}}
function settle(){if(!flight)return;for(const m of flight.items){m.o.position.copy(m.p);m.o.rotation.copy(m.r)}flight=null}
function newGame(){reset();Object.assign(S,{board:E.start(),turn:1,hist:[],quiet:0,last:null,live:true,...noFlips()});if(S.power){S.board=[...S.board,...new Array(129).fill(0)];spawn(S.board)}kb=-1;sync(true);show(false);turn()}
function undo(){if(S.forfeit||S.online&&!aiming)return;if(aiming){reset();sync();say('Move taken back');turn();return}if(busy||!S.hist.length)return;reset();let h;do h=S.hist.pop();while(S.hist.length&&!human(h.turn));Object.assign(S,h);S.live=true;sync();tone(420,.12,.3,'sine',0,.5,.6);turn()}
async function hint(){if(S.online||busy||over||thinking||!human(S.turn))return;const e=epoch;thinking=true;say('Looking for a good move');hud();const m=await ask({depth:9,ms:700,noise:0});if(e!==epoch)return;thinking=false;hud();if(!m)return;
  selected=m.p[0];via=[];marks=new Map(m.p.map(q=>[q,1.4]));note(6);note(8,.12,.12);say(m.c.length?'Try this jump':'Try this move')}
function show(menu){document.body.classList.toggle('menu',menu);$('menu').hidden=!menu;$('resume').hidden=!S.live;$('resume').textContent=S.online?'Back to online game':'Back to current game';netUI();offset();resetView();if(!menu){canvas.focus({preventScroll:true})}}

// ---------- Input ----------
const drawOpp=()=>{for(const b of $('oOpp').children)b.setAttribute('aria-pressed',b.dataset.v===opp)};
const opts=(id,list,get,set)=>{const el=$(id),draw=()=>{for(const b of el.children)b.setAttribute('aria-pressed',b.dataset.v===String(get()))};
  for(const [v,t] of list){const b=document.createElement('button');b.textContent=t;b.dataset.v=v;b.onclick=()=>{set(v);draw();audio();note(3,.08);save()};el.append(b)}draw()};
let opp=S.opp,force=S.force,power=S.power; // these two apply to the next game, not the one under way
opts('oOpp',Object.entries(OPP),()=>opp,v=>{opp=v;if(opp!=='online'&&S.online)leaveOnline();netUI();if(opp==='online')$('net').scrollIntoView({block:'nearest'})});
{const el=$('world');el.innerHTML='<option value="match">Match my checkers</option>'+Object.entries(WORLDS).map(([k,w])=>`<option value="${k}">${w.name}</option>`).join('');
  el.onchange=()=>{S.match=el.value==='match';goWorld(S.match?MATCH[S.skins[mine()>0?0:1]]:el.value);audio();note(3,.08);save()}}
function goWorld(w){S.world=w;applyWorld();sync();hud()}
opts('oForce',[['true','Forced'],['false','Optional']],()=>force,v=>force=v==='true');
for(const [id,i] of [['skA',0],['skB',1]]){const el=$(id);el.innerHTML=Object.entries(SKINS).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');el.value=S.skins[i];
  el.onchange=()=>{const k=S.online&&S.online.side<0?1-i:i;S.skins[k]=el.value;if(S.online)publish();if(!S.online&&S.match&&i===0)goWorld(MATCH[el.value]);else{buildKit();sync();hud()}audio();crash(el.value);save()}}
opts('oPower',[['true','On'],['false','Off']],()=>power,v=>{power=v==='true';pwUI()});
// Which power-ups turn up, and how often. These take effect straight away, even in a game under way.
for(const k in POWERS){const b=document.createElement('button');b.textContent=POWERS[k].name;b.title=POWERS[k].d;b.dataset.k=k;b.style.setProperty('--c',POWERS[k].c);$('oKinds').append(b);
  b.onclick=()=>{const on=S.kinds.includes(+k);if(on&&S.kinds.length===1){power=false;$('oPower').children[0].setAttribute('aria-pressed',false);$('oPower').children[1].setAttribute('aria-pressed',true)} // the last one off means no power-ups
    else S.kinds=on?S.kinds.filter(v=>v!==+k):[...S.kinds,+k].sort();pwUI();if(S.online)publish();audio();note(on?1:5,.08);save()}}
opts('oPace',Object.entries(PACE).map(([k,v])=>[k,v[0]]),()=>S.pace,v=>{S.pace=v;if(S.online)publish()});
function pwUI(){const guest=!!S.online&&S.online.side<0;$('pwSet').hidden=!power;for(const b of $('oKinds').children){b.setAttribute('aria-pressed',S.kinds.includes(+b.dataset.k));b.disabled=guest}
  for(const b of $('oPace').children){b.setAttribute('aria-pressed',b.dataset.v===S.pace);b.disabled=guest}} // online, the host's choices count
pwUI();
$('guide').innerHTML=Object.values(POWERS).map(p=>`<dt>${p.name}</dt><dd>${p.d}</dd>`).join('');
$('play').onclick=$('again').onclick=()=>{if(S.online)return rematch();S.opp=opp;S.force=force;S.power=power;audio();newGame()};
$('resume').onclick=()=>{audio();if(S.online&&!room&&link!=='joining')connect();show(false);reset();sync();turn()};
$('menuB').onclick=$('endMenu').onclick=()=>{if(aiming){reset();sync()}if(busy)return;const o=over;reset();over=o;selected=-1;marks=new Map();opp=S.opp;drawOpp();show(true)};
$('undoB').onclick=undo;$('hintB').onclick=hint;$('viewB').onclick=resetView;
const snd=()=>{$('sndB').textContent=S.sound?'Sound on':'Sound off';$('sndB').setAttribute('aria-pressed',S.sound)};snd();
$('sndB').onclick=()=>{S.sound=!S.sound;if(S.sound)audio();else AC?.suspend();snd();save()};
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
function hitSq(e){mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(mouse,camera);
  const h=ray.intersectObjects([...tiles,...gems.values(),...pows.values()],true)[0];if(!h)return -1;let o=h.object;while(o&&o.userData.sq===undefined)o=o.parent;return o?o.userData.sq:-1}
let dn=null;canvas.addEventListener('pointerleave',()=>$('tip').hidden=true);canvas.addEventListener('pointerdown',e=>{$('tip').hidden=true;dn=[e.clientX,e.clientY];kb=-1});
canvas.addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<8){let s=hitSq(e);if(aiming&&e.pointerType==='mouse'&&!(S.board[s]*S.turn<0))s=aiming.list[aiming.i];if(s>=0)pick(s)}dn=null});
canvas.addEventListener('pointermove',e=>{if(aiming&&e.pointerType==='mouse'&&!e.buttons){canvas.style.cursor='crosshair';$('tip').hidden=true;
    let best=-1,bd=1e9;const v=new THREE.Vector3();aiming.list.forEach((q,i)=>{v.set(px(q),.2,pz(q)).project(camera);const d=Math.hypot((v.x+1)/2*innerWidth-e.clientX,(1-v.y)/2*innerHeight-e.clientY);if(d<bd){bd=d;best=i}});return lock(best)}
  if(e.pointerType==='mouse'&&!e.buttons){const s=hitSq(e);canvas.style.cursor=s>=0&&!busy&&human(S.turn)&&(marks.has(s)||legal.some(m=>m.p[0]===s))?'pointer':'grab';const k=s>=0&&!document.body.classList.contains('menu')&&S.board[64+s],t=$('tip');t.hidden=!k;if(k){t.textContent=`${POWERS[k].name}: ${POWERS[k].d}`;t.style.left=Math.min(e.clientX+16,innerWidth-256)+'px';t.style.top=e.clientY+18+'px'}}});
canvas.addEventListener('keydown',e=>{if(aiming){const n=aiming.list.length,d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d)lock((aiming.i+d+n)%n);else if(e.key==='Enter'||e.key===' ')shootAt(aiming.list[aiming.i]);else return;e.preventDefault();return}
  const d={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(d){e.preventDefault();if(kb<0)kb=flip>0?42:21;else{const c=(kb&7)+(Math.abs(d)===1?d*flip:0),r=(kb>>3)+(Math.abs(d)===8?d/8*flip:0);if(c>=0&&c<8&&r>=0&&r<8)kb=r*8+c}}
  else if((e.key==='Enter'||e.key===' ')&&kb>=0){e.preventDefault();pick(kb)}else if(e.key==='Escape'){selected=-1;via=[];setMarks();prompt()}});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();if(!document.body.classList.contains('menu'))undo()}});

// ---------- Online play ----------
// Both pages join a room named after the code. Each keeps its whole view of the game in its presence (recent moves plus
// the full board), so a dropped message or a reload heals itself: whoever is behind catches up from the other.
let room=null, friend=null, link='off', offline=null; // friend: the other player's latest state
const onClaude=!!window.claude?.use; // inside Claude the page has its own rooms; on a website it connects the two browsers with PeerJS
// The website version of a room: the host's browser is reachable under the game code through the free PeerJS matchmaking
// server, and after that the game goes straight from browser to browser. Both ends keep retrying after a dropped line.
const webRoom={async join(name,host){
  if(!window.Peer)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('PeerJS did not load'))};document.head.append(s)});
  const id='really-fun-checkers-'+name,lines=new Map();let me={},peer=null,out=null,tries=0,gone=false,tell=()=>{},timer=0;
  let mine=null,call=null,callAt=0,heard=()=>{};const rings=new Map(); // voice: my stream and the call carrying it; the latest call from each browser
  const report=()=>{tell({peers:[...lines.values()].filter(l=>l.state).map(l=>({presence:l.state}))});voice()};
  // Voice goes one way per call, so each player's microphone is on or off by itself. Only the player this game is paired with is called or answered.
  const pal=()=>{const to=S.online?.to;return to?[...lines].filter(([c,l])=>c.open&&l.state?.key===to).at(-1)?.[0].peer:null};
  const hang=()=>{const c=call;call=null;try{c?.close()}catch{}};
  function voice(){if(gone)return;const id=pal();
    if(call&&(!mine||call.peer!==id||['failed','closed'].includes(call.peerConnection?.connectionState)||Date.now()-callAt>15000&&call.peerConnection?.connectionState!=='connected'))hang();
    if(mine&&id&&!call&&peer&&!peer.disconnected&&!peer.destroyed){const c=peer.call(id,mine);if(c){call=c;callAt=Date.now();c.on('close',()=>{if(call===c)call=null});c.on('error',()=>{if(call===c)hang()})}}
    for(const [from,c] of rings){if(from!==id){if(![...lines.keys()].some(l=>l.peer===from)&&Date.now()-c.at>20000){rings.delete(from);try{c.close()}catch{}}continue}
      if(c.taken)continue;c.taken=true;c.on('stream',m=>{if(rings.get(from)===c)heard(m)});c.on('close',()=>{if(rings.get(from)===c){rings.delete(from);heard(null)}});c.on('error',()=>{});c.answer()}}
  const later=(f,ms=2500)=>{clearTimeout(timer);timer=setTimeout(()=>{if(!gone)f()},ms)};
  const drop=c=>{if(!lines.delete(c))return;try{c.close()}catch{}report();if(!host&&!gone&&out===c)later(dial)};
  const wire=c=>{lines.set(c,{heard:Date.now(),state:null});c.on('open',()=>{tries=0;c.send({state:me})});
    c.on('data',d=>{const l=lines.get(c);if(!l||!d||typeof d!=='object')return;l.heard=Date.now();if(d.state&&typeof d.state==='object'){l.state=d.state;report()}});
    c.on('close',()=>drop(c));c.on('error',()=>drop(c))};
  const dial=()=>{if(!peer||peer.destroyed)return open();if(peer.disconnected){peer.reconnect();return later(dial)}if(out&&lines.has(out))return;out=peer.connect(id,{reliable:true});wire(out)};
  const open=()=>{const p=peer=host?new Peer(id):new Peer();p.on('open',()=>{if(gone)return p.destroy();if(!host)dial()});
    p.on('call',c=>{const old=rings.get(c.peer);if(!old&&rings.size>7)return c.close();c.at=Date.now();rings.set(c.peer,c);if(old)try{old.close()}catch{}voice()});
    p.on('connection',c=>{if(host&&lines.size<4)wire(c);else c.on('open',()=>c.close())});
    p.on('disconnected',()=>{if(!gone&&peer===p&&!p.destroyed)setTimeout(()=>{if(!gone&&p.disconnected&&!p.destroyed)p.reconnect()},2500)});
    p.on('error',e=>{if(gone||peer!==p)return;tries++;
      if(e.type==='peer-unavailable'){hang();if(host)return;if(out){lines.delete(out);out=null}if(!S.live)netMsg('No game found with that code yet. Check it with your friend. Still looking.');return later(dial)}
      if(p.destroyed||e.type==='unavailable-id'){if(tries>2&&!S.live)netMsg('Having trouble connecting. Still trying.');p.destroy();later(open)}})};
  const beat=setInterval(()=>{for(const [c,l] of [...lines]){if(c.open)c.send({beat:1});if(Date.now()-l.heard>20000)drop(c)}voice()},4000);
  open();
  return {presence:async o=>{Object.assign(me,o);for(const c of lines.keys())if(c.open)c.send({state:me})},onPeers:f=>{tell=f;report()},speak:m=>{mine=m;if(!m)hang();voice()},onVoice:f=>{heard=f},
    leave:async()=>{gone=true;hang();heard(null);clearInterval(beat);clearTimeout(timer);peer?.destroy();lines.clear()}}}};
const roomApi=(async()=>{if(!onClaude)return webRoom;try{return await window.claude.use('room')||null}catch{return null}})();
const ABC='ABCDEFGHJKMNPQRTUVWXYZ2346789', rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>ABC[v%ABC.length]).join('');
const packB=b=>b.slice(0,64).map(v=>'abcde'[v+2]).join('')+(b.length>64?b.slice(64,128).join('')+b.slice(128,192).map(v=>v<0?9:v).join(''):'');
function unpackB(t){if(typeof t!=='string'||!/^[a-e]{64}([0-7]{64}[0-9]{64})?$/.test(t))return null;const b=[...t.slice(0,64)].map(c=>'abcde'.indexOf(c)-2);return t.length>64?[...b,...[...t.slice(64,128)].map(Number),...[...t.slice(128)].map(v=>v==='9'?-1:Math.min(2,+v)),0]:b}
const netMsg=t=>$('netMsg').textContent=t;
function netUI(){const on=opp==='online';pwUI();$('net').hidden=!on;$('play').hidden=on;$('netStart').hidden=!!S.online;$('netWait').hidden=!S.online;$('cancel').textContent=S.live?'Leave online game':'Cancel';
  $('skB').disabled=!!S.online||on;$('skB').parentNode.style.opacity=on?.5:1;if(S.online)$('codeOut').textContent=S.online.code;if(!S.online&&!on)netMsg('')}
function fields(){const f=S.online&&S.online.side<0;$('skA').value=S.skins[f?1:0];$('skB').value=S.skins[f?0:1];$('world').value=S.match?'match':S.world}
function turnBoard(){flip=S.online?S.online.side:1;tiles.forEach((t,i)=>t.userData.sq=flip>0?i:63-i)}
function publish(){if(!room||!S.online)return;const o=S.online;room.presence({rfc:1,mic:mic?1:0,fl:S.flips[o.side],key:o.key,to:o.to||null,side:o.side,skin:S.skins[o.side>0?0:1],g:o.g,n:o.n,mv:o.mv,end:o.end||null,again:o.again||0,
  ...(o.n>=0?{b:packB(S.board),turn:S.turn,quiet:S.quiet}:{}),...(o.side>0?{force:S.force,world:S.world,kinds:S.kinds,pace:S.pace}:{})}).catch(()=>{})}
async function connect(){link='joining';const o=S.online,api=await Promise.race([roomApi,new Promise(r=>setTimeout(()=>r(undefined),15000))]);if(S.online!==o)return;
  if(!api){link='off';leaveOnline();netMsg('Online play did not connect. Open the game on claude.ai while signed in. A friend also has to sign in and be invited to this page.');return}
  try{const rm=await api.join('rfc-'+o.code.toLowerCase(),o.side>0);if(S.online!==o){rm.leave().catch(()=>{});return}room=rm;link='on';rm.onVoice?.(hear);if(mic)rm.speak?.(mic);
    rm.onPeers(({peers})=>{if(room===rm)seen(peers)},()=>{if(room===rm){room=null;friend=null;link='off';netMsg('The connection closed. Press Back to online game to try again.');if(!document.body.classList.contains('menu'))say('Connection lost')}});publish()}
  catch(e){if(S.online!==o)return;link='off';leaveOnline();netMsg(e?.code==='limit_reached'?'Online play is busy. Try again in a moment.':'Could not open that game. Try again in a moment.')}}
function seen(peers){const o=S.online;if(!o)return;const all=peers.filter(p=>!p.sameTab&&p.presence?.rfc===1&&typeof p.presence.key==='string'&&p.presence.key!==o.key).map(p=>p.presence)
    .sort((a,b)=>(+b.g||0)-(+a.g||0)||(+b.n||0)-(+a.n||0)); // after a reload the old tab can linger for a moment, so the newest state goes first
  let f=o.to?all.find(p=>p.key===o.to&&(!p.to||p.to===o.key)):null;
  if(!f&&!o.to){f=all.find(p=>p.side===-o.side&&(!p.to||p.to===o.key));
    if(f&&o.side<0&&f.to!==o.key){friend=null;return} // the joiner waits until the host picks them
    if(f){o.to=f.key.slice(0,20);if(o.side>0&&o.n<0)deal();publish();save()}
    else if(o.side<0&&all.some(p=>p.side>0&&p.to))return netMsg('That game already has two players.')}
  const had=friend;friend=f||null;if(!had!==!friend||had?.mic!==friend?.mic)hud();if(!friend){if(had&&S.live){if(!document.body.classList.contains('menu'))prompt();netMsg('Your friend left. The game waits for them to come back.')}return}
  if(!had&&S.live){netMsg('Your friend is here.');if(!busy&&!over&&!document.body.classList.contains('menu'))prompt()}
  if(o.side<0){if(goodKinds(f.kinds))S.kinds=f.kinds.slice();if(typeof f.pace==='string'&&Object.hasOwn(PACE,f.pace))S.pace=f.pace;pwUI()}
  const k=o.side>0?1:0;if(SKINS[f.skin]&&S.skins[k]!==f.skin){S.skins[k]=f.skin;fields();if(busy)o.redraw=true;else{buildKit();sync();hud()}}
  pump()}
function deal(){const o=S.online;o.g++;o.n=0;o.mv=[];o.end=null;S.board=E.start();S.power=power;S.force=force;if(power){S.board=[...S.board,...new Array(129).fill(0)];spawn(S.board)}Object.assign(S,{turn:1,hist:[],quiet:0,last:null,live:true,...noFlips()});begin(true)}
function begin(drop){reset();kb=-1;turnBoard();buildKit();sync(drop);fields();publish();save();show(false);turn()}
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
function adopt(f){const b=unpackB(f.b);if(!b||!int(f.g,1,1e6)||!int(f.n,0,1e6)||Math.abs(f.turn)!==1)return;const o=S.online,fresh=f.g!==o.g;o.g=f.g;o.n=f.n;o.mv=Array.isArray(f.mv)?f.mv.slice(-8):[];o.end=null;if(fresh){o.again=0;Object.assign(S,noFlips())}
  if(o.side<0){S.force=f.force!==false;if(WORLDS[f.world]&&f.world!==S.world&&fresh){S.world=f.world;S.match=false;applyWorld()}}S.power=b.length>64;
  Object.assign(S,{board:b,turn:f.turn,hist:[],quiet:int(f.quiet,0,99)?f.quiet:0,last:null,live:true});begin(fresh)}
function pump(){ // take the friend's next move, or their whole board if several were missed
  const o=S.online,f=friend;if(!o||!f||busy||aiming)return;if(o.redraw){o.redraw=false;buildKit();sync();hud()}
  if(o.side>0&&over&&o.again>o.g&&f.again>o.g)return deal();
  if(int(f.g,1,1e6)&&f.g>o.g)return adopt(f);if(document.body.classList.contains('menu')||f.g!==o.g)return;
  if(!over&&int(f.fl,0,2)&&f.fl>S.flips[-o.side])return flipTable(-o.side);
  if(f.n>o.n){const m=Array.isArray(f.mv)&&f.mv.find(q=>q&&q.n===o.n+1);
    if(m&&S.turn===-o.side&&Array.isArray(m.p)&&Array.isArray(m.c)){const hit=every.find(q=>route(q)===route(m)&&q.t===m.t),pop=Array.isArray(m.pop)&&int(m.pop[0],0,63)&&int(m.pop[1],1,7)&&S.board.length>64?m.pop:null;
      if(hit)return play(hit,{pop})}
    return adopt(f)}
  if(f.n===o.n&&o.side<0&&f.b!==packB(S.board))return adopt(f); // the host's board settles any disagreement
  if(f.n===o.n&&f.end&&!over&&[-1,0,1].includes(f.end[0]))finish(f.end[0],!!f.end[1]);
  if(over&&f.again>o.g&&o.again<=o.g){$('endP').textContent='Your friend wants to play again.'}}
function goOnline(code,side){if(!S.online){save();offline=JSON.stringify(S)}audio();const skins=side>0?[...S.skins]:['gem',S.skins[0]];
  S={...S,opp:'online',skins,online:{code,side,key:rid(12),to:null,g:0,n:-1,mv:[],end:null,again:0},live:false,hist:[]};reset();netUI();netMsg(side>0?'Send this code to your friend. The game starts when they join.':'Looking for your friend\'s game. It starts as soon as they have it open, with their board and rules.');connect()}
function leaveOnline(){micStop();const rm=room;room=null;friend=null;link='off';rm?.leave?.().catch(()=>{});try{localStorage.removeItem(KEY+'.online')}catch{}reset();
  if(offline)S=JSON.parse(offline);else{try{const d=JSON.parse(localStorage.getItem(KEY));if(d)load(d)}catch{}}delete S.online;if(S.opp==='online')S.opp='medium';offline=null;turnBoard();fields();applyWorld();sync();list();hud();show(true)}
function rematch(){const o=S.online;o.again=o.g+1;publish();$('endP').textContent=friend?'Waiting for your friend to accept.':'Your friend is not here right now.';pump()}
$('host').onclick=()=>goOnline(rid(5),1);
$('joinF').onsubmit=e=>{e.preventDefault();const c=$('code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==5)return netMsg('Codes have five letters or numbers.');goOnline(c,-1)};
$('cancel').onclick=()=>{leaveOnline();netMsg('')};
$('copy').onclick=()=>navigator.clipboard.writeText(S.online.code).then(()=>netMsg('Code copied. The game starts when your friend joins.'),()=>netMsg('Copying is blocked here. Select the code above instead.'));

// ---------- Voice ----------
// The microphone is off until its button is pressed, and off again after a reload or when the online game ends.
const canTalk=!onClaude&&!!navigator.mediaDevices?.getUserMedia, ear=new Audio();ear.autoplay=true;ear.setAttribute('playsinline','');
let mic=null, asking=false, earOff=false;
const hearing=()=>!!S.online&&!!friend?.mic;
function micUI(){const show=canTalk&&!!S.online&&(!!friend||!!mic),talk=hearing();
  for(const b of document.querySelectorAll('.mic')){b.hidden=!show;b.disabled=asking;b.setAttribute('aria-pressed',!!mic);b.textContent=asking?'Mic...':mic?'Mic on':'Mic off'}
  $('undoB').hidden=$('hintB').hidden=!!S.online;$('earB').hidden=!talk||!canTalk;$('earB').textContent=earOff?'Unmute friend':'Mute friend';$('earB').setAttribute('aria-pressed',earOff);
  ear.muted=earOff||!talk;if(master)master.gain.value=talk&&!earOff||mic?.35:.7} // the game gets quieter while someone talks
function micStop(){const m=mic;mic=null;for(const t of m?.getTracks()||[])t.stop();room?.speak?.(null)}
async function micToggle(){if(asking||!S.online)return;if(mic){micStop();publish();return hud()}
  const o=S.online,tell=t=>{if(document.body.classList.contains('menu'))return netMsg(t);say(t);setTimeout(()=>{if($('status').textContent===t&&!busy&&!over&&!aiming)prompt()},3500)};asking=true;micUI();let m=null;
  try{m=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(e){asking=false;hud();return tell(e?.name==='NotFoundError'?'No microphone was found':e?.name==='NotAllowedError'?'Allow the microphone in your browser, then try again':'The microphone could not start')}
  asking=false;if(S.online?.key!==o.key){m.getTracks().forEach(t=>t.stop());return micUI()}
  mic=m;m.getTracks()[0].onended=()=>{if(mic===m){micStop();publish();hud();tell('Your microphone was disconnected')}};room?.speak?.(m);publish();hud();tell('Your friend can hear you')}
for(const b of document.querySelectorAll('.mic'))b.onclick=micToggle;
$('earB').onclick=()=>{earOff=!earOff;hud()};
const hear=m=>{ear.srcObject=m;if(m)ear.play().catch(()=>{})}; // some browsers hold the sound until the first tap
addEventListener('pointerup',()=>{if(ear.srcObject&&ear.paused)ear.play().catch(()=>{})});

// ---------- Start ----------
window.claude?.hot?.snapshot?.(()=>({save:S,playing:!document.body.classList.contains('menu')}));
function boot(d){if(!d?.save){try{const o=JSON.parse(localStorage.getItem(KEY+'.online'));if(o?.online&&o.live)load(o)}catch{}} // an online game survives a reload
  if(d?.save){load(d.save);opp=S.opp;force=S.force;power=S.power}
  resize();asp=camera.aspect;fields();applyWorld();resetView();sync();list();hud();if(S.online){turnBoard();sync();connect()}show(!(d?.playing&&S.live));if(d?.playing&&S.live)turn();window.kingstoneReady=true;requestAnimationFrame(frame)}
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
