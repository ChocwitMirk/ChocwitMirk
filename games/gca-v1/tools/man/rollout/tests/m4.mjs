import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{const C=__M["app/view/clothes.js"],p=gcaBots.body(gcaBots.deal(1)[0]);'dd-leather dd-vest dd-bomber'.split(' ').forEach((part,k)=>{const g=C.cutPiece(p.body,part,p.body.userData.fullIndex);const m=new THREE.Mesh(g,new THREE.MeshNormalMaterial());m.position.x=(k-1)*1.3;G.S.add(m);const w=new THREE.LineSegments(new THREE.WireframeGeometry(g),new THREE.LineBasicMaterial({color:0}));w.position.x=m.position.x;G.S.add(w);});}0`);
g.save(await g.ev(`G.shot(1900,900,[-1.25,.75,1.1],[-1.25,.72,0],28)`),'m4a');g.save(await g.ev(`G.shot(1900,900,[0,.75,1.1],[0,.72,0],28)`),'m4b');say('ok')}
