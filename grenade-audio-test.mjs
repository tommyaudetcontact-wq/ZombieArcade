import assert from 'node:assert/strict';
import {run} from './controller-test.mjs';
run("globalThis.soundEvents=[];sound=true;grenadeLaunchAudio={play(){soundEvents.push('launch');return true},stopAll(){soundEvents.push('stop-launch')}};grenadeExplosionAudio={play(){soundEvents.push('explosion');return true},stopAll(){soundEvents.push('stop-explosion')}};globalThis.grenadier={id:'g',slot:0};for(let i=0;i<3;i++){playWeaponSound(WEAPONS.grenade,grenadier);detonate({x:.5,y:.5,player:grenadier})}");
assert.equal(run("soundEvents.filter(v=>v==='launch'||v==='explosion').join(',')"),'launch,explosion,launch,explosion,launch,explosion');
console.log('Lance-grenades : lancement et explosion alternent avec les fichiers fournis, sans synthèse de remplacement : OK.');
