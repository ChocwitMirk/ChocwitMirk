import sys
p=sys.argv[1]; s=open(p).read()
def R(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
HID=lambda k,v:"Object.defineProperty(%s, '%s', { value: %s, writable: true, configurable: true, enumerable: false })"%(k[0],k[1],v)
R("  attachBody(mesh) {\n","  attachBody(mesh) {\n    "+HID(("mesh.userData","gcaLook"),"this")+";   // v1.0.318: for gcaSkin\n")
R("  function skin(body, color) { for","  function skin(body, color) { "+HID(("body.userData","gcaSkinC"),"color")+"; for")
R("    if (c) gcaFace.dress(model, gcaFace.townFace(who), c.clone().multiply(BASE));","    if (c) { const k = c.clone().multiply(BASE); "+HID(("body.userData","gcaSkinC"),"k")+"; gcaFace.dress(model, gcaFace.townFace(who), k); }")
R("    const f = clean(face), h = f.hairColor || hair || HAIR, key = JSON.stringify([f, h, fine, mode]);\n","    const f = clean(face), h = f.hairColor || hair || HAIR, key = JSON.stringify([f, h, fine, mode]);\n    "+HID(("model.userData","gcaWho"),"{ face: f, hair: hair || h, mode }")+"; if (window.gcaSkin && gcaSkin.on) return find(model);   // v1.0.318: the new people have faces of their own\n")
R("  function shut(model, on) { const g = find(model)","  function shut(model, on) { if (window.gcaSkin) gcaSkin.shut(model, on); const g = find(model)")
R("  return { cloth, set, mute, parts,","  return { cloth, set, mute, uni: m => UNI.get(m), parts,")
R("if (s.part) sm.userData.partOf = s.part; sm.frustumCulled","if (s.part) sm.userData.partOf = s.part; sm.userData.what = id; sm.frustumCulled")
R("  patternCache.set(kind, t);","  t.name = kind; patternCache.set(kind, t);")
R("  function set(model, L, R) { const p = pair(model);","  function set(model, L, R) { if (window.gcaSkin && gcaSkin.on) { gcaSkin.ask(model); if (gcaSkin.hands(model, L, R)) return; } const p = pair(model);")
R("  function tick(dt) {\n    gcaFace.tick(dt);\n","  function tick(dt) {\n    gcaFace.tick(dt); gcaSkin.tick(dt);\n")
R("!m.isSkinnedMesh || m.userData.gcaWound || !m.geometry.index","!m.isSkinnedMesh || m.userData.gcaWound || gcaSkin.isGone(m) || !m.geometry.index")
R("    const walk = o => {\n      if (!o.visible) return; let q = null;\n      if (o.isSkinnedMesh &&","    const walk = o => {\n      if (!o.visible) return; let q = null;\n      if (gcaSkin.isGone(o)) q = null; else if (o.isSkinnedMesh &&")
R("build: +s.build || 0, skin: String(s.skin || SKINS[2]) }, p.model);","build: +s.build || 0, muscle: +s.muscle || 0, skin: String(s.skin || SKINS[2]) }, p.model);")
R("    p.model.traverse(o => { if (o.isMesh) o.castShadow = false; if (o.isSkinnedMesh) { o.boundingSphere = BALL; o.frustumCulled = true; } });\n","    p.model.traverse(o => { if (o.isMesh) o.castShadow = false; if (o.isSkinnedMesh) { o.boundingSphere = BALL; o.frustumCulled = true; } }); yield; yield* gcaSkin.steps(p.model);\n")
# not everybody is a muscle man
s=s.replace("build: +Math.max(-1, Math.min(1, build() + rnd(-.12, .12))).toFixed(2), height","build: +Math.max(-1, Math.min(1, build() + rnd(-.12, .12))).toFixed(2), muscle: fit(), height")
R("build: +Math.max(-1, Math.min(1, D.build() + rnd(-.12, .12))).toFixed(2), height","build: +Math.max(-1, Math.min(1, D.build() + rnd(-.12, .12))).toFixed(2), muscle: elder ? 0 : fit(), height")
R("  // faces are sculpted when first seen, so a session","  // v1.0.318 (owner: \"the skinny people need to look skinny instead of everyone being muscle men\"): about one in seven trains\n  const fit = () => Math.random() < .15 ? 1 : Math.random() < .3 ? .4 : 0;\n  // faces are sculpted when first seen, so a session")
R("    if(!civ){dressHead(model,copTpl.height,soldier);gcaBody.finish(model);}","    if(!civ){dressHead(model,copTpl.height,soldier);gcaBody.finish(model);model.userData.gcaKind={build:[-.3,0,.2,.55,0][cops.length%5],muscle:soldier?1:[.2,.6,0,0,1][cops.length%5]};}")
R("    if(!civ)gcaBody.finish(model,{female,elder});","    if(!civ){gcaBody.finish(model,{female,elder});model.userData.gcaKind={build:Math.random()*1.6-.9,muscle:0};}")
R("hero.load('assets/characters/leafling/leafling.glb', (e) => {","gcaSkin.load().catch(e => console.warn('GCA new people', e));\nhero.load('assets/characters/leafling/leafling.glb', (e) => {")
R("g.name = 'gca-hair'; F().toBone","g.name = 'gca-hair'; g.userData.style = k; F().toBone")
R("p.height = 1.7 * p.look.values.height;","p.height = 1.7 * p.look.values.height; p.model.userData.gcaKind = { build: +s.build || 0, muscle: +s.muscle || 0, female: !!(L && L.female), elder: !!(L && L.elder) };")
R("      return { look: { skin: s, build:","      return { female, look: { skin: s, build:")
R("   // (.25: on heavy people the shirt swells more than the skin under it) let t = 0;","   /* (.25: on heavy people the shirt swells more than the skin under it) */ let t = 0;")
R("  headTable(body, anchor) {\n","  headTable(body, anchor) {\n    anchor.updateMatrix();   // v1.0.318: a holder made this very moment had no size yet, and the ninja's mask ended up inside the head\n")
R("pos: [-0.01, 0.115, 0],  rot: [0, 0, 0], note: 'sword, staff, wand (blade on +Z)'","pos: [-0.044, 0.106, -0.006],  rot: [0, 0, 0], note: 'sword, staff, wand (blade on +Z)'")
assert s.count("(d.pistol ? 1.3 : 1.15)")==2; s=s.replace("(d.pistol ? 1.3 : 1.15)","(d.pistol ? 1 : 1.06)")   # the new hands are smaller
R("at(.44, -.08, .08);","at(.37, -.08, .08);"); R("at(.44, -.04, .08);","at(.37, -.04, .08);"); R("off(.44, -.05, .08), pos = low","off(.37, -.05, .08), pos = low")   # elbows bent, and the left hand reaches further along the gun
R("V().set(.016, -.022, .012).multiplyScalar(K)","V().set(-.024, -.03, .014).multiplyScalar(K)"); R("new THREE.Vector3(.016, -.022, .012).multiplyScalar(tpK)","new THREE.Vector3(-.024, -.03, .014).multiplyScalar(tpK)")
assert s.count("[-.01, .115, 0]")==4; s=s.replace("[-.01, .115, 0]","GRIP_R")
R("  const smooth = t => t * t * (3 - 2 * t);\n  // ---- v1.0.114 first-person viewmodel","""  // v1.0.318: where a handle lies in the new, smaller hands. The left one comes from below: the palm up, the thumb along the barrel
  const GRIP_R = [-.044, .106, -.006], UNDER = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-.5, .866, 0), new THREE.Vector3(-.866, -.5, 0), new THREE.Vector3(0, 0, 1)));
  const leftQ = (q, pose) => Q().copy(q).multiply(pose === 'cup' ? UNDER : HAND_R);
  const smooth = t => t * t * (3 - 2 * t);\n  // ---- v1.0.114 first-person viewmodel""")
R("off = sockOffset(C2, hq, gcaBody.sock(hold))","lq = leftQ(q, hold), off = sockOffset(C2, lq, gcaBody.sock(hold))")
R("addScaledVector(R, -.6).addScaledVector(F, -.2), hq);   // v1.0.137: the palm on the handguard, not the wrist","addScaledVector(R, -.6).addScaledVector(F, -.2), lq);   // v1.0.137: the palm on the handguard, not the wrist")
R("o2 = sockOffset(C2, hq, gcaBody.sock(L))","lq = leftQ(q, L), o2 = sockOffset(C2, lq, gcaBody.sock(L))")
R("ik(A2, B2, C2, w, V().copy(SL).addScaledVector(up, -1).addScaledVector(R, -.6).addScaledVector(F, -.2), hq);","ik(A2, B2, C2, w, V().copy(SL).addScaledVector(up, -1).addScaledVector(R, -.6).addScaledVector(F, -.2), lq);")
R("sock = pose => SOCK[pose] || [.01, GRIP, 0];","old = pose => SOCK[pose] || [.01, GRIP, 0], sock = pose => gcaSkin.sock(pose);")
s=s.replace("sock(pose)[0], sock(pose)[1], sock(pose)[2]","old(pose)[0], old(pose)[1], old(pose)[2]")
s=s.replace("position.set(-.01,.115,0)","position.set(-.044,.106,-.006)"); R("baton.position.set(-.01,.1,0)","baton.position.set(-.044,.106,-.006)")
R("    const w = o.hand.getWorldPosition(new THREE.Vector3()).addScaledVector(dir, .06); root.worldToLocal(w);","    const w = o.hand.localToWorld(new THREE.Vector3(-.044, .106, -.006)); root.worldToLocal(w);")
R("cane.scale.set(1/ws.x,1/ws.y,1/ws.z);hand.add(cane);","cane.scale.set(1/ws.x,1/ws.y,1/ws.z);cane.position.set(-.044,.106,-.006);hand.add(cane);")
R("g.position.set(0, .1 / s.y, .035 / s.z); h.add(g);","g.position.set(-.04, .115, .02); h.add(g);")
R("stump.position.copy(head.position); stump.position.y += .07; const ws = neck.getWorldScale(V()).x || 1; stump.scale.set(.093, .05, .093).multiplyScalar(k / ws);","const ws = neck.getWorldScale(V()).x || 1; if (gcaSkin.on) { gcaSkin.nod(head); stump.position.copy(gcaSkin.neck()); stump.position.y -= .026; stump.scale.set(.092, .056, .09).multiplyScalar(k / ws); } else { stump.position.copy(head.position); stump.position.y += .07; stump.scale.set(.093, .05, .093).multiplyScalar(k / ws); }")
# the Locker's Body tab
R("    if (!/^#[0-9a-f]{6}$/i.test(v.skin)) v.skin = APPEARANCE_DEFAULTS.skin;","    if (!/^#[0-9a-f]{6}$/i.test(v.skin)) v.skin = APPEARANCE_DEFAULTS.skin;\n    if (v.muscle !== undefined && !(+v.muscle >= 0 && +v.muscle <= 1)) delete v.muscle; v.female = v.female === true;   // v1.0.318")
R("const DD_TABS=[['hair','Hair'],","const DD_TABS=[['body','Body'],['hair','Hair'],")
R("if(ddTab==='face')faceMenu(list);if(ddTab==='ink')","if(ddTab==='body')bodyMenu(list);if(ddTab==='face')faceMenu(list);if(ddTab==='ink')")
R("function faceMenu(list){","""// v1.0.318: man or woman, how thin or heavy, how strong, how tall, and the skin. Saved with your look and sent to everybody online
function bodyMenu(list){
  const V=settings.data.look||APPEARANCE_DEFAULTS,head=t=>{const h=document.createElement('h4');h.textContent=t;list.appendChild(h);},put=o=>{setLook({...(settings.data.look||APPEARANCE_DEFAULTS),...o});document.querySelectorAll('#cr-build button').forEach(b=>{const on=Math.abs(+b.dataset.build-(+settings.data.look.build||0))<.1;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});const y=list.scrollTop;renderDD();list.scrollTop=y;};
  const pick=(title,choices,is)=>{head(title);for(const [name,o] of choices){const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(is(o)));b.onclick=()=>put(o);list.appendChild(b);}};
  const m=V.muscle===undefined?(V.female?.5:1):+V.muscle,w=+V.build||0;
  pick('Man or woman',[['Man',{female:false}],['Woman',{female:true}]],o=>!!V.female===o.female);
  pick('Build',[['Skinny',{build:-.85}],['Slim',{build:-.5}],['Average',{build:0}],['Stocky',{build:.5}],['Heavy',{build:.85}]],o=>Math.abs(w-o.build)<.18);
  if(Math.abs(w)<.3)pick('Muscles',[['None',{muscle:0}],['Fit',{muscle:.5}],['Strong',{muscle:1}]],o=>Math.abs(m-o.muscle)<.25);
  const l=document.createElement('label'),i=document.createElement('input');l.className='face-slide';i.type='range';i.min=.9;i.max=1.1;i.step=.01;i.value=V.height||1;i.oninput=()=>setLook({...(settings.data.look||APPEARANCE_DEFAULTS),height:+i.value},false);i.onchange=()=>setLook({...(settings.data.look||APPEARANCE_DEFAULTS),height:+i.value});l.append('Height',i);list.appendChild(l);
  head('Skin');const row=document.createElement('div');row.className='face-colours';for(const c of ['#ffe0c4','#ffcc99','#e8b080','#d09060','#a8683c','#7c4a2a','#5a3420','#3e2416']){const b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('aria-label','Skin '+c);b.setAttribute('aria-pressed',String((V.skin||'').toLowerCase()===c));b.onclick=()=>put({skin:c});row.appendChild(b);}
  const a=document.createElement('label'),q=document.createElement('input');q.type='color';q.value=V.skin||'#ffcc99';q.oninput=()=>setLook({...(settings.data.look||APPEARANCE_DEFAULTS),skin:q.value},false);q.onchange=()=>put({skin:q.value});a.append('Any colour ',q);row.appendChild(a);list.appendChild(row);
}
function faceMenu(list){""")
# hands on handlebars and wheels
R("for(const n of ['spine001','spine002'].concat(","for(const n of ['spine001','spine002','spine004'].concat(")
R("""    for(const g of B.g)g.put.copy(g.b.quaternion);
    return true;}""","""    if(gcaSkin.on){const at=s=>S.bar.localToWorld(new THREE.Vector3(S.grip[0]*s,S.grip[1],S.grip[2])),r=rt.clone();gcaSkin.grab(N,R,{L:at(1),R:at(-1)},{L:r.clone().negate(),R:r},fwd.clone(),up.clone(),{lean:.5,slide:0});}   // v1.0.318
    for(const g of B.g)g.put.copy(g.b.quaternion);
    return true;}""")
R("""    for(const b of list){const g=B.guard.get(b);if(g)g.w.copy(b.quaternion);}
    // sit on the seat, follow the lean and heading""","""    // sit on the seat, follow the lean and heading""")
R("""    hero.root.position.copy(_v).addScaledVector(up,-B.hipH+.06);
  }""","""    hero.root.position.copy(_v).addScaledVector(up,-B.hipH+.06);
    // v1.0.318: both fists round the handlebar
    const rt=new THREE.Vector3(1,0,0).applyQuaternion(_q),bar=s=>P.L.localToWorld(new THREE.Vector3(s*.32,P.bars.y,P.bars.z));
    if(gcaSkin.on)gcaSkin.grab(N,hero.root,{L:bar(1),R:bar(-1)},{L:rt.clone().negate(),R:rt},new THREE.Vector3(0,0,1).applyQuaternion(_q),up);
    for(const b of list){const g=B.guard.get(b);if(g)g.w.copy(b.quaternion);}
  }""")
R("'forearmL','forearmR','spine001','spine'].map(n=>N[n]).filter(Boolean);\n    for(const b of list){const g=B.guard","'forearmL','forearmR','handL','handR','spine004','spine001','spine'].map(n=>N[n]).filter(Boolean);\n    for(const b of list){const g=B.guard")
R("'forearmL', 'forearmR', 'spine001', 'spine'];","'forearmL', 'forearmR', 'handL', 'handR', 'spine004', 'spine001', 'spine'];")
R("""    for (const b of L) K.g.get(b).w.copy(b.quaternion);
    root.visible = true;""","""    root.visible = true;""")
R("root.position.copy(sv).addScaledVector(up, (-K.hip + .09) * S); root.updateMatrixWorld(true);","""root.position.copy(sv).addScaledVector(up, (-K.hip + .09) * S); root.updateMatrixWorld(true);
    if (gcaSkin.on && P.wheel) { const at = s => P.wheel.localToWorld(V(s * .15, 0, .01)), fw = V(0, -.95, .3).normalize().applyQuaternion(P.wheel.getWorldQuaternion(new THREE.Quaternion())), side = s => V(s * .25, 0, 1).applyQuaternion(P.wheel.getWorldQuaternion(new THREE.Quaternion())).negate(); gcaSkin.grab(K.N, root, { L: at(1), R: at(-1) }, { L: side(1), R: side(-1) }, V(0, 0, 1).applyQuaternion(sq), up); }   // v1.0.318: hands on the wheel
    for (const b of L) K.g.get(b).w.copy(b.quaternion);""")
open(p,'w').write(s)
