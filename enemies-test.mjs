import assert from 'node:assert/strict';
import {makeEnemy,advanceEnemy,isBossDue,specialJoints} from './dist/enemies.mjs';
import {createRagdoll,advanceRagdoll} from './dist/ragdoll.mjs';
assert.equal(isBossDue(5,0),true);assert.equal(isBossDue(5,5),false);assert.equal(isBossDue(10,5),true);assert.equal(isBossDue(6,5),false);
assert.ok(makeEnemy(5,'boss',4).hp>makeEnemy(5,'boss',1).hp);
const f=makeEnemy(4,'flyer',1,()=>.5);advanceEnemy(f,.1,1,4);const x=f.x;advanceEnemy(f,.1,2,4);assert.notEqual(f.x,x);assert.ok(f.y<.5);
for(const kind of ['boss','flyer']){assert.equal(specialJoints(kind).length,13);const z=makeEnemy(5,kind,1,()=>.5);Object.assign(z,{x:.5,y:.4,size:.13,modelJoints:specialJoints(kind)});const r=createRagdoll(z,16/9,{originX:.2,force:1.5},()=>.5);for(let i=0;i<360;i++)advanceRagdoll(r,1/120);assert.ok(r.nodes.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)));for(const bone of r.links){const a=r.nodes[bone.a],b=r.nodes[bone.b];assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-bone.length)<r.size*.25)}}
const z={x:.5,y:.5,size:.1,seed:2};const r1=createRagdoll(z,16/9,{originX:.2},()=>.2),r2=createRagdoll(z,16/9,{originX:.8},()=>.8);assert.notEqual(r1.nodes[11].px,r2.nodes[11].px,'impact direction and random impulse change limb motion');
console.log('Ennemis : boss tous les cinq rounds, difficulté multijoueur, vol mobile et ragdolls articulés variables : OK.');
const {run}=await import('./controller-test.mjs');
run("selectedMode='zombie';phase='playing';paused=false;players=[newPlayer('boss-test')];wave=5;bossClearedThrough=0;bossRound=false;zombies=[];spawnLeft=0;intermission=3;update(.05);");
assert.equal(run("zombies.filter(z=>z.kind==='boss').length"),1);assert.equal(run('wave'),5,'boss is an extra encounter after wave five');
run("damageZombie(zombies.find(z=>z.kind==='boss'),players[0],1)");assert.ok(run("zombies.find(z=>z.kind==='boss').flash")>0,'hits enable the red flash');
run("zombies=[];spawnLeft=0;intermission=3;update(.05)");assert.equal(run('wave'),6);assert.equal(run('bossClearedThrough'),5);
