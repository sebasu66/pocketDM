import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {makeEditorial,editorialPresets,samples} from '../public/libro/edition/universal/editorial-series.mjs';
import {make} from '../public/libro/edition/universal/demo-design.mjs';
import {resolvePage} from '../public/libro/edition/universal/contract.mjs';
assert.equal(editorialPresets.length,8);assert.equal(new Set(editorialPresets.map(p=>p.template.id)).size,8);
for(const p of samples)for(const response of ['',...Object.values(p.responses??{})]){
 const a=makeEditorial(p,response),b=make(p,response);
 assert.deepEqual(a.content.interaction.options,b.content.interaction.options);
 assert.deepEqual(a.content.interaction.history,b.content.interaction.history);
 assert.deepEqual(a.content.bindings['scene.description'],b.content.bindings['scene.description']);
 for(const view of ['mobile','fold','desktop']){
  const r=resolvePage(a,view);
  assert.equal(r.nodes.filter(n=>n.type==='interaction').length,1);
  assert.ok(r.style.paperTexture);assert.equal(r.nodes.find(n=>n.type==='interaction').style.panelSkin,'');
  const walk=xs=>{for(const x of xs){if(x.type==='image')assert.ok(existsSync(new URL('../public'+x.value.src,import.meta.url)),x.value.src);walk(x.children)}};walk(r.nodes)
 }
}
assert.equal(makeEditorial(samples.find(p=>p.id==='dialogue')).content.bindings['npc.portrait'],'NPC/blacksmith');
console.log('PASS eight independent editorial templates, 11 scenes, exact choices and results, three views and asset paths');
