import assert from 'node:assert/strict';
import {BOWLING_DIMENSIONS as D} from './dist/bowling-dimensions.mjs';
import {BowlingGame} from './dist/bowling.mjs';
assert.equal(D.laneWidth,1.0541);assert.equal(D.headPinDistance,18.288);assert.equal(D.approachLength,4.572);assert.ok(Math.abs(D.pinSpacing-.3048)<1e-12);assert.equal(D.boards,39);
assert.ok(Math.abs(D.headPinDistance/D.laneWidth-17.3494)<.001,'regulation length-to-width ratio');
const roll=(speed,angle=0,bumpers=false)=>{const g=new BowlingGame([{id:'a',slot:0}],{bumpers});g.start('a');g.release('a',{speed,angle,loft:0,spin:0,position:0});let firstImpact=null,furthest=0,bounce=false,previousVx=0;for(let i=0;i<1200&&g.state==='rolling';i++){g.update(1/120,['a']);if(g.ball&&g.ball.z<=D.pinDeckEnd)furthest=Math.max(furthest,Math.abs(g.ball.x));if(g.physics.hit&&firstImpact===null)firstImpact=i/120;if(previousVx*(g.ball?.vx||0)<0)bounce=true;previousVx=g.ball?.vx||0;}return {g,firstImpact,furthest,bounce}};
for(const speed of [3,6,9,13.5]){const {g,firstImpact}=roll(speed);assert.notEqual(firstImpact,null,'even minimum launch speed reaches headpin');assert.ok(firstImpact>1&&firstImpact<7);assert.ok(g.players[0].frames[0][0]>0);console.log(speed+' m/s : impact à '+firstImpact.toFixed(2)+' s')}
const normal=roll(9,12);assert.equal(normal.g.players[0].frames[0][0],0);assert.equal(normal.g.physics.gutter,true);
const assisted=roll(9,12,true);assert.equal(assisted.g.physics.gutter,false);assert.ok(assisted.bounce,'invisible wall reflects the lateral velocity');assert.ok(assisted.furthest<D.laneWidth/2,'ball remains inside the lane');
console.log('Bowling : proportions USBC, lancers lents/rapides et murs invisibles optionnels : OK.');
