import { DatabaseSync } from 'node:sqlite';
const S='/home/user/chocwitmirk/server/';
const {loadGameModules}=await import(S+'shared/game-modules.mjs'),{createWorld}=await import(S+'src/world/index.mjs');
const W=await createWorld({game:loadGameModules().modules,keys:[],startArea:'island'}),w=W.get('island').world;
let s; for(let i=0;i<400&&!s;i++){const x=-60+(i%20)*6,z=-260-Math.floor(i/20)*6,q=W.standSpot('island',x,z),r=[-3,0,3].flatMap(a=>[-3,0,3].map(b=>[x+a,z+b])),h=r.map(k=>w.terrainHeight(...k));if(z<=-240&&Math.hypot(q.x-x,q.z-z)<1&&r.every(([a,b],k)=>!w.isDeepWater(a,b)&&!(h[k]<(w.waterAt?.(a,b)??-1e9)+.3))&&Math.max(...h)-Math.min(...h)<.25)s={x,z,y:Math.max(...h)+.15};}
const d=new DatabaseSync(process.argv[2]+'/data/world.db'),id=d.prepare('select id from characters where name=?').get('Anna').id,H=Math.PI/2;
for(const [kind,dx,dy,dz,a] of [['foundation',0,0,0,0],['wall',0,0,-1.5,0],['wall',1.5,0,0,H],['wall',-1.5,0,0,H],['doorframe',0,0,1.5,0],['door',0,0,1.5,0],['ceiling',0,3,0,0]])
  d.prepare('INSERT INTO world_objects (area,kind,owner_id,data,updated_at) VALUES (?,?,?,?,?)').run('island','build',id,JSON.stringify({kind,tier:'stone',x:s.x+dx,y:s.y+dy,z:s.z+dz,a,rep:Date.now()}),Date.now());
d.prepare('update characters set area=?,x=?,y=?,z=?,hp=600 where id=?').run('island',s.x,s.y+.05,s.z,id); d.close(); console.log(s);
