// M8: the script that held the attack button while fishing (run in the game page with drawing turned off). See M8.md.
(async()=>{ const I=__lab.input, F=__lab.fishing, code=(I.bindings.attack||[])[0]; const log=[]; const toasts=[];
const hud=__lab.hud, ot=hud.toast.bind(hud); hud.toast=(m,...a)=>{toasts.push([Math.round((performance.now()-T0)/1000),String(m)]); return ot(m,...a)};
const down=()=>{ if(!I.keys.has(code)){I.keys.add(code); I.latched.attack=true;} }, up=()=>I.keys.delete(code);
const T0=performance.now(), DUR=(window.FISH_S||300)*1000; let last='', casts=0, bites=0, reels=0;
await new Promise(res=>{ const step=()=>{ const s=F.state; if(s!==last){ log.push([Math.round((performance.now()-T0)/100)/10,s]); if(s==='cast')casts++; if(s==='bite')bites++; if(s==='reel')reels++; last=s; }
 if(s==='ready' && F.waitRelease){ up(); }
 else if(s==='ready'){ __lab.ctrl.facing=window.FACE??-1.514; if(performance.now()-T0<DUR) down(); }
 else if(s==='charge'){ if(F.power>0.55) up(); }
 else if(s==='bite'){ up(); setTimeout(()=>{I.latched.attack=true;},0); }
 else if(s==='reel'){ const g=F.game; if(g){ const mid=g.y+g.B/2; if(g.fy>mid-0.02) I.keys.add(code); else I.keys.delete(code);} }
 else if(s!=='reel') { if(s!=='charge') up(); }
 if(performance.now()-T0<DUR+20000 || s==='reel') requestAnimationFrame(step); else { up(); res(); } }; requestAnimationFrame(step); });
hud.toast=ot; return {code, casts, bites, reels, toasts, bag: __lab.inv.L.bag, skill: __lab.inv.L.skills&&__lab.inv.L.skills.fishing, log: log.slice(0,40)}; })()
