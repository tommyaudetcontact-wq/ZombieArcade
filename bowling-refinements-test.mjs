import assert from 'node:assert/strict';
import {BowlingGame,estimateThrow} from './dist/bowling.mjs';
import {BowlingPhysics} from './dist/bowling-physics.mjs';
const gesture=a=>estimateThrow(Array.from({length:31},(_,i)=>({t:i/60,ax:0,ay:a,az:0,roll:0})),.5);
const slow=gesture(.3),medium=gesture(5),fast=gesture(16);
assert.ok(slow.speed<2&&medium.speed>slow.speed*2&&fast.speed>medium.speed*1.5,'slow and fast gestures produce clearly distinct launch speeds');
const g=new BowlingGame([{id:'p',slot:0}]);g.start('p');g.release('p',slow);let impactAt=null;for(let i=0;i<2300&&g.state==='rolling';i++){g.update(1/120,['p']);if(g.physics.hit&&impactAt===null)impactAt=i/120}assert.ok(impactAt>9&&impactAt<18,'very slow ball remains slow and can finish the lane');
const next=new BowlingGame([{id:'p',slot:0}]);next.pins[0].fallen=true;next.pins[1].fallen=true;next.rollFallen=0;next.finishRoll(['p']);assert.equal(next.pins.length,10,'fallen pins stay visible during result');for(let i=0;i<310;i++)next.update(1/120,['p']);assert.equal(next.state,'ready');assert.equal(next.pins.length,8);assert.ok(next.pins.every(p=>!p.fallen),'fallen pins removed before second shot');assert.equal(next.players[0].frames[0][0],2);
next.start('p');next.release('p',{speed:9,angle:0,loft:0,spin:0,position:0});assert.equal(next.physics.pins.length,8,'removed pins cannot collide during next shot');
// A falling pin can transfer momentum into its standing neighbour.
const pins=[{x:0,z:0,fallen:false},{x:0,z:.3048,fallen:false}],p=new BowlingPhysics(pins,{speed:3,angle:0,loft:0,spin:0,position:0}),ball={};p.ball.position.z=-20;p.ball.velocity.set(0,0,0);for(let i=0;i<120;i++)p.step(1/120,pins,ball);
p.pins[0].wakeUp();p.pins[0].angularVelocity.x=8;p.pins[0].velocity.z=1;
for(let i=0;i<360;i++)p.step(1/120,pins,ball);
assert.ok(pins[1].fallen,'falling pin can topple its neighbour without a direct ball hit');
console.log('Bowling : vrais lancers lents, vitesses distinctes, quilles retirées au prochain lancer et chute en chaîne : OK.');
