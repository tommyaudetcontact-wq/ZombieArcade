import assert from 'node:assert/strict';
import {WizardTournament,ShakeDetector,WIZARDS} from './dist/wizards.mjs';
assert.equal(WIZARDS.length,8);
function shakeEnergy(interval,amplitude){const d=new ShakeDetector();let sum=0;for(let i=0;i*interval<5;i++)sum+=d.sample({acceleration:{x:(i%2?1:-1)*amplitude,y:0,z:0}},i*interval);return sum}
assert.ok(shakeEnergy(.12,6)>shakeEnergy(.65,35)*5,'small fast reversals beat large isolated blows');
assert.equal(shakeEnergy(.12,6),shakeEnergy(.12,35),'extra force cannot replace cadence');
const oneWay=new ShakeDetector();oneWay.sample({acceleration:{x:10,y:0,z:0}},0);assert.equal(oneWay.sample({acceleration:{x:0,y:10,z:0}},.15),0,'changing dominant axis is not an opposite shake');
const seats=n=>Array.from({length:n},(_,i)=>({id:String(i),slot:i}));
function begin(g){g.pair.forEach(p=>g.ready(p.id));for(let i=0;i<65;i++)g.update(.05,g.players.map(p=>p.id));assert.equal(g.state,'duel')}
function beat(g,id){for(let i=0;i<300&&g.state==='duel';i++){if(i%3===0)g.shake(id,1);g.update(.05,g.players.map(p=>p.id))}assert.equal(g.state,'result');assert.equal(g.winner.id,id);for(let i=0;i<81;i++)g.update(.05,g.players.map(p=>p.id))}
for(const n of [2,3,4]){const g=new WizardTournament(seats(n));assert.equal(g.choose('0',7),true);assert.equal(g.choose('0',8),false);begin(g);assert.equal(g.shake('not-a-player',1),false);assert.equal(g.shake('0',NaN),false);beat(g,'0');if(n===4){begin(g);beat(g,'2')}if(n>2){begin(g);beat(g,'0')}assert.equal(g.state,'finished');assert.equal(g.champion.id,'0');assert.equal(g.history.length,n-1);assert.equal(g.players.filter(p=>p.eliminated).length,n-1)}
const offline=new WizardTournament(seats(2));begin(offline);offline.update(.05,['0']);const balance=offline.balance;assert.equal(offline.shake('0',1),false);offline.update(.05,['0']);assert.equal(offline.balance,balance,'disconnect suspends the duel');
const detector=new ShakeDetector();let pulses=0;for(let i=0;i<200;i++)pulses+=!!detector.sample({acceleration:{x:Math.sin(i*.5)*12,y:0,z:0}},i*.02);assert.ok(pulses>10&&pulses<40,'alternating physical shakes counted with rate limit');const still=new ShakeDetector();for(let i=0;i<50;i++)assert.equal(still.sample({acceleration:{x:0,y:0,z:0}},i*.02),0);
console.log('Magiciens : huit choix, secousses, anti-spam, duel, déconnexion et tournois à 2/3/4 joueurs : OK.');
