import assert from 'node:assert/strict';
import {orientationQuaternion,multiply} from './dist/core.mjs';
import {bowlingWristRoll,isBowlingFlat,estimateThrow,BowlingGame} from './dist/bowling.mjs';
const flat=orientationQuaternion({alpha:73,beta:0,gamma:0});assert.equal(isBowlingFlat(flat),true);assert.equal(isBowlingFlat(orientationQuaternion({beta:65})),false);
for(const sign of [-1,1]){const roll=[0,Math.sin(sign*Math.PI/4),0,Math.cos(Math.PI/4)],q=multiply(flat,roll);assert.ok(Math.abs(bowlingWristRoll(q,flat)-sign*90)<1e-8,'wrist roll independent of compass heading');}
for(const move of [{beta:80},{alpha:75}])assert.ok(Math.abs(bowlingWristRoll(multiply(flat,orientationQuaternion(move)),flat))<1e-8,'pitch and yaw must not add side spin');
const samples=(forward,roll)=>Array.from({length:31},(_,i)=>({t:i/60,ax:0,ay:forward,az:0,rx:0,ry:0,rz:0,roll}));
const straight=estimateThrow(samples(8,0),.5),right=estimateThrow(samples(8,90),.5),left=estimateThrow(samples(8,-90),.5);assert.equal(right.speed,straight.speed);assert.equal(right.angle,straight.angle);assert.equal(right.spin,.3);assert.equal(left.spin,-.3);assert.ok(estimateThrow(samples(12,0),.5).speed>straight.speed);assert.equal(estimateThrow(samples(0,90),.5),null,'rotating a stationary phone does not launch a ball');
function curve(spin){const g=new BowlingGame([{id:'a',slot:0}]);g.start('a');g.release('a',{speed:9,angle:0,loft:0,spin,position:0});let prior=0;for(let i=0;i<500&&g.ball?.z<17;i++){g.update(1/120,['a']);prior=g.ball.x}return prior}
const xr=curve(.3),xl=curve(-.3),xs=curve(0);assert.ok(xr>xs+.025&&xr<.3,'quarter twist produces a mild visible right curve');assert.ok(xl<xs-.025&&xl>-.3);assert.ok(Math.abs(xr+xl)<.01,'left and right curves mirror each other');
console.log('Bowling : départ à plat, quart de tour du poignet, puissance indépendante et courbe légère gauche/droite : OK. Décalage à 17 m : '+xr.toFixed(3)+' m.');

const {run,events,el,sent,setNow}=await import('./controller-test.mjs');
setNow(20000);run("selectedMode='bowling';phase='controller';phoneGamePhase='playing';phoneMenu=false;phoneRound={activeId:identity,state:'ready'};sensors=true;bowlCalibrationQ=null;calibrated=false;");
events.deviceorientation({alpha:73,beta:60,gamma:0});run('recalibrate()');assert.equal(run('bowlCalibrationQ'),null,'upright phone is not accepted as flat calibration');
events.deviceorientation({alpha:73,beta:0,gamma:0});run('recalibrate()');assert.ok(run('!!bowlCalibrationQ'));
const down={target:{closest:()=>false},pointerId:42,preventDefault(){}};el('controller').onpointerdown(down);assert.equal(sent.at(-1).type,'bowl-start');events.orientationchange();assert.equal(run('bowlHolding'),true,'screen rotation during wrist twist does not cancel swing');
for(let i=1;i<=24;i++){setNow(20000+i*20);events.deviceorientation({alpha:73,beta:0,gamma:i*90/24});events.devicemotion({acceleration:{x:0,y:8,z:0},rotationRate:{alpha:0,beta:0,gamma:187.5}})}el('controller').pointerup({pointerId:42});const packet=sent.filter(p=>p.type==='bowl-release').at(-1);assert.ok(packet.throw.spin>.2);assert.ok(Math.abs(packet.throw.angle)<.01);assert.ok(packet.throw.speed>3);
console.log('Manette : recalibration horizontale requise, roulis capté et lancer non annulé au changement d’orientation : OK.');
