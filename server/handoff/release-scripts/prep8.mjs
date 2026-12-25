// prep.mjs <exe folder>: a world with two characters ready to try things
import fs from 'node:fs'; const S='/home/user/chocwitmirk/server/', home=process.argv[2];
const {loadGameModules}=await import(S+'shared/game-modules.mjs'), {openDb}=await import(S+'src/db/index.mjs'), {openInventory}=await import(S+'src/characters.mjs'), {hashPassword}=await import(S+'src/accounts.mjs'), {createWorld}=await import(S+'src/world/index.mjs');
const game=loadGameModules().modules, K=game['app/data/constellation.js'], world=await createWorld({game,keys:['island','newisland','lootalulu']});
fs.mkdirSync(home+'/data',{recursive:true}); fs.writeFileSync(home+'/server.ini',fs.readFileSync(S+'server.example.ini','utf8').replace(/^accounts =.*$/m,'accounts = exe_anna, exe_bertil'));
const db=openDb(home+'/data/world.db'), ctx={db,game};
const ids=Object.keys(K.STAR_BY_ID); let stars=ids; console.log('huntEye with all stars',K.constellationBonuses(ids).huntEye, ids.length, ids.slice(0,60).join());
const MAT={...game['app/game/build.js'].BUILD_MATERIALS,iron:5880,gold:2157};
for(const [name,voc] of [['Anna','druid'],['Bertil','knight']]){
  const a=db.accounts.create({name:'exe_'+name.toLowerCase(),passHash:await hashPassword('longpass-exe')}), data={inv:{}}, inv=openInventory(ctx,data.inv,voc), at={...world.spawnPoint('island')};
  inv.L.exp=game['app/data/levels.js']?.expForLevel?.(100)??16000000; inv.L.mlvl=40; inv.L.equip.pack=1988; inv.data.voyageQuest={rats:3,completed:true};
  if(name==='Anna'){ inv.data.constellation=[...stars,...stars,...stars]; inv.addGold(5000); for(const [m,n] of Object.entries({wood:300,stone:100,fiber:100,thatch:50,iron:20,gold:2})) if(!inv.give(MAT[m],n)) console.log('no room',m); inv.give(2291,5); inv.L.equip.weapon=2376; }
  db.characters.create({accountId:a.id,name,vocation:voc,level:100,xp:inv.L.exp,area:'island',...at,yaw:0,hp:1400,mana:2000,look:{},data});
}
const Q=await import(S+'src/chests.mjs'); console.log(JSON.stringify(Q.questChests({world})),JSON.stringify(world.get('newisland').meta.drawbridges),JSON.stringify(world.get('newisland').meta.hazards.filter(h=>h.kind==='lava'&&!h.path)).slice(0,300));
db.close(); console.log('ready'); process.exit(0);
