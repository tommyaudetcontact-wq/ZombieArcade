import assert from 'node:assert/strict';
import {BowlingPhysics,PIN_TIPPING_RG_SQUARED} from './dist/bowling-physics.mjs';
function trial(offset,speed=6,box=false){const pins=[{x:0,z:2,fallen:false}],p=new BowlingPhysics(pins,{speed,angle:0,loft:0,spin:0,position:offset}),ball={};if(box)p.pins[0].updateMassProperties();let tilt=0;for(let i=0;i<600;i++){p.step(1/120,pins,ball);tilt=Math.max(tilt,pins[0].tilt)}return {p,pin:pins[0],tilt}}
const old=trial(.13,6,true),fixed=trial(.13);assert.equal(old.pin.fallen,false,'reproduce old box inertia resisting a glancing hit');assert.equal(fixed.pin.fallen,true);assert.ok(fixed.tilt>1.4,'pin visibly tips onto its side');
for(const offset of [-.13,-.06,.06,.13]){const result=trial(offset);assert.ok(result.pin.fallen&&result.tilt>1.4,'off-centre impacts must tip rather than sustain a top spin')}
const miss=trial(.3);assert.equal(miss.pin.fallen,false,'untouched pin stays standing');assert.ok(miss.tilt<.01,'no artificial random toppling');
const body=fixed.p.pins[0];assert.ok(Math.abs(body.inertia.x/body.mass-PIN_TIPPING_RG_SQUARED)<1e-12);assert.equal(body.inertia.x,body.inertia.z);
assert.ok(body.inertia.x<old.p.pins[0].inertia.x*.75,'measured transverse inertia removes excessive box resistance');
console.log('Quilles : inertie USBC, impacts décentrés gauche/droite, basculement visible et stabilité sans choc : OK.');
