import assert from 'node:assert/strict';
import {createRagdoll,advanceRagdoll,CORPSE_LIFETIME} from './dist/ragdoll.mjs';
const z={x:.6,y:.6,size:.13,seed:2,depth:.7};
const r=createRagdoll(z,16/9,{x:.58,y:.6});
const initial=r.nodes.map(p=>({x:p.x,y:p.y}));
for(let i=0;i<6;i++)assert.equal(advanceRagdoll(r,1/120),true);
assert.ok(r.nodes.some((p,i)=>p.y<initial[i].y),'shot lifts the zombie before gravity brings it down');
for(let i=0;i<54;i++)assert.equal(advanceRagdoll(r,1/120),true);
assert.ok(r.nodes[0].x>initial[0].x+.02,'shot throws the zombie sideways');
for(let i=0;i<298;i++)assert.equal(advanceRagdoll(r,1/120),true);
assert.ok(r.age>2.98&&r.age<3,'body still exists just before three seconds');
while(r.age<CORPSE_LIFETIME)advanceRagdoll(r,1/120);
assert.equal(advanceRagdoll(r,1/120),false,'body disappears after three seconds');
for(const p of r.nodes){assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));assert.ok(p.y+p.r<=r.floor+.001,'ground collision prevents sinking')}
for(const link of r.links){const p=r.nodes[link.a],q=r.nodes[link.b];assert.ok(Math.abs(Math.hypot(p.x-q.x,p.y-q.y)-link.length)<r.size*.12,'joints stay connected')}
// Fixed simulation produces the same trajectory at 30 Hz and 120 Hz.
const slow=createRagdoll(z,16/9,undefined,()=>.5),fast=createRagdoll(z,16/9,undefined,()=>.5);
for(let i=0;i<60;i++)advanceRagdoll(slow,1/30);
for(let i=0;i<240;i++)advanceRagdoll(fast,1/120);
for(let i=0;i<slow.nodes.length;i++)assert.ok(Math.abs(slow.nodes[i].x-fast.nodes[i].x)<1e-8);
console.log('Ragdoll : projection, articulation, sol, durée de 3 secondes et stabilité à 30/120 Hz : OK.');
