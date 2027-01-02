import mn from './mn.mjs';
export default async(g,say)=>{process.env.VW='k';process.env.P='db';await mn(g,say);
say(JSON.stringify(await g.ev(`(()=>{const o=[];B.root.traverse(m=>{if(m.isMesh||m.isPoints||m.isSkinnedMesh)o.push([m.name,m.type,m.visible,m.layers.mask,m.material.type||m.material.length,m.geometry.attributes.position.count])});return o})()`)));
await g.ev(`MAN.parts.body.visible=false;0`);g.save(await g.ev(`G.shot(800,800,[1.6,.7,2],[.3,.55,.05],9)`),'dbk2')}
