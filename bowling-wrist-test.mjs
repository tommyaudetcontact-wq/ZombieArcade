import assert from 'node:assert/strict';
import {orientationQuaternion,multiply} from './dist/core.mjs';
import {bowlingWristRoll,isBowlingFlat,estimateThrow,BowlingGame} from './dist/bowling.mjs';
const flat=orientationQuaternion({alpha:73,beta:0,gamma:0});assert.equal(isBowlingFlat(flat),true);assert.equal(isBowlingFlat(orientationQuaternion({beta:65})),false);
for(const sign of [-1,1]){const roll=[0,Math.sin(sign*Math.PI/4),0,Math.cos(Math.PI/4)],q=multiply(flat,roll);assert.ok(Math.abs(bowlingWristRoll(q,flat)-sign*90)<1e-8,'wrist roll independent of compass heading');}
for(const move of [{beta:80},{alpha:75}])assert.ok(Math.abs(bowlingWristRoll(multiply(flat,orientationQuaternion(move)),flat))<1e-8,'pitch and yaw must not add side spin');
for(const alpha of [0,45,120,250])for(const beta of [-75,-40,0,40,75])for(const gamma of [-60,-25,0,25,60]){
 const q=orientationQuaternion({alpha,beta,gamma});
 assert.ok(Math.abs(bowlingWristRoll(q,flat)-gamma)<1e-8,'combined pitch and compass heading must preserve signed wrist bank');
}
const samples=(forward,roll)=>Array.from({length:31},(_,i)=>({t:i/60,ax:0,ay:forward,az:0,rx:0,ry:0,rz:0,roll}));
const straight=estimateThrow(samples(8,0),.5),right=estimateThrow(samples(8,90),.5),left=estimateThrow(samples(8,-90),.5);assert.equal(right.speed,straight.speed);assert.equal(right.angle,straight.angle);assert.ok(right.spin>1);assert.equal(left.spin,-right.spin);assert.ok(estimateThrow(samples(12,0),.5).speed>straight.speed);assert.equal(estimateThrow(samples(0,90),.5),null,'rotating a stationary phone does not launch a ball');
function curve(spin){const g=new BowlingGame([{id:'a',slot:0}]);g.start('a');g.release('a',{speed:9,angle:0,loft:0,spin,position:0});let prior=0;for(let i=0;i<500&&g.ball?.z<17;i++){g.update(1/120,['a']);prior=g.ball.x}return prior}
const xr=curve(.3),xl=curve(-.3),xs=curve(0);assert.ok(xr>xs+.025&&xr<.3,'quarter twist produces a mild visible right curve');assert.ok(xl<xs-.025&&xl>-.3);assert.ok(Math.abs(xr+xl)<.01,'left and right curves mirror each other');
for(const alpha of [35,160,280])for(const beta of [-65,35,70]){
 const displacement=[];
 for(const gamma of [-40,40]){
  const bank=bowlingWristRoll(orientationQuaternion({alpha,beta,gamma}),flat);
  const v=estimateThrow(samples(8,bank),.5);displacement.push(curve(v.spin));
 }
 assert.ok(displacement[0]<0&&displacement[1]>0,'combined gestures must curve to opposite sides on the lane');
 assert.ok(Math.abs(displacement[0]+displacement[1])<.01,'combined gestures produce mirrored ball paths');
}
const fromDegrees=degrees=>estimateThrow(samples(8,degrees),.5);
const lastInstant=samples(8,0);lastInstant.at(-1).roll=90;assert.equal(estimateThrow(lastInstant,.5).spin,fromDegrees(90).spin,'last angle wins even when wrist turns only at release');
assert.ok(fromDegrees(45).spin>fromDegrees(30).spin&&fromDegrees(90).spin>fromDegrees(45).spin,'strong twists keep increasing instead of saturating at a mild hook');
assert.ok(fromDegrees(90).spin-fromDegrees(60).spin>fromDegrees(30).spin-fromDegrees(0).spin,'response steepens for excessive rotation');
function rollDegrees(degrees,bumpers=false,speed=9){const v=fromDegrees(degrees),g=new BowlingGame([{id:'a',slot:0}],{bumpers});g.start('a');g.release('a',{...v,speed});let gutterBeforeImpact=false;for(let i=0;i<1200&&g.state==='rolling';i++){g.update(1/120,['a']);gutterBeforeImpact||=g.physics.gutter&&!g.physics.hit}return {g,gutterBeforeImpact}}
for(const degrees of [-135,-90,90,135]){const {g,gutterBeforeImpact}=rollDegrees(degrees);assert.equal(gutterBeforeImpact,true,'over-rotation should reach gutter before the pins');assert.equal(g.players[0].frames[0][0],0)}
for(const speed of [3,6,13.5])assert.equal(rollDegrees(135,false,speed).gutterBeforeImpact,true,'over-turn is risky at every launch speed');
const mild=rollDegrees(15);assert.equal(mild.gutterBeforeImpact,false);assert.ok(mild.g.players[0].frames[0][0]>0,'small wrist turn remains playable');
assert.equal(rollDegrees(135,true).g.physics.gutter,false,'invisible walls still protect an over-turn');
console.log('Bowling : effet progressif, petites torsions jouables, grandes torsions dans la gouttière et protection par murs : OK.');

const {run,events,el,sent,setNow}=await import('./controller-test.mjs');
setNow(20000);run("selectedMode='bowling';phase='controller';phoneGamePhase='playing';phoneMenu=false;phoneRound={activeId:identity,state:'ready'};sensors=true;bowlCalibrationQ=null;calibrated=false;");
events.deviceorientation({alpha:73,beta:60,gamma:0});run('recalibrate()');assert.equal(run('bowlCalibrationQ'),null,'upright phone is not accepted as flat calibration');
events.deviceorientation({alpha:73,beta:0,gamma:0});run('recalibrate()');assert.ok(run('!!bowlCalibrationQ'));
const down={target:{closest:()=>false},pointerId:42,preventDefault(){}};el('controller').onpointerdown(down);assert.equal(sent.at(-1).type,'bowl-start');events.orientationchange();assert.equal(run('bowlHolding'),true,'screen rotation during wrist twist does not cancel swing');
for(let i=1;i<=24;i++){setNow(20000+i*20);events.deviceorientation({alpha:73,beta:0,gamma:i*90/24});events.devicemotion({acceleration:{x:0,y:8,z:0},rotationRate:{alpha:0,beta:0,gamma:187.5}})}el('controller').pointerup({pointerId:42});const packet=sent.filter(p=>p.type==='bowl-release').at(-1);assert.ok(packet.throw.spin>.2);assert.ok(Math.abs(packet.throw.angle)<.01);assert.ok(packet.throw.speed>3);
console.log('Manette : recalibration horizontale requise, roulis capté et lancer non annulé au changement d’orientation : OK.');
run("phoneRound={activeId:identity,state:'ready'}");setNow(22000);events.deviceorientation({alpha:73,beta:0,gamma:0});run('recalibrate()');el('controller').onpointerdown({...down,pointerId:43});for(let i=1;i<=24;i++){setNow(22000+i*20);events.devicemotion({acceleration:{x:0,y:8,z:0},rotationRate:{alpha:0,beta:0,gamma:0}})}setNow(22490);events.deviceorientation({alpha:73,beta:0,gamma:90});el('controller').pointerup({pointerId:43});assert.ok(sent.filter(p=>p.type==='bowl-release').at(-1).throw.spin>1,'release reads newest orientation even without another motion sample');
const masses=new BowlingGame([{id:'a',slot:0}]);masses.start('a');masses.release('a',{speed:9,angle:0,loft:0,spin:0,position:0});assert.equal(masses.physics.ball.mass,7.2);assert.equal(masses.physics.pins[0].mass,1.2);assert.equal(masses.physics.ball.mass/masses.physics.pins[0].mass,6);
console.log('Bowling : angle exact au relâchement et boule six fois plus massive qu’une quille : OK.');
