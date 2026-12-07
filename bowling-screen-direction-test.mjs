import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from './dist/vendor/three.module.js';
import {gestureAcceleration,estimateThrow,bowlingWristRoll,BowlingGame} from './dist/bowling.mjs';
import {orientationQuaternion} from './dist/core.mjs';
const source=fs.readFileSync('./dist/bowling-3d.mjs','utf8');
assert.ok(source.includes('this.batchArchitecture();this.scene.scale.x=-1;'));
assert.ok(source.includes('desired.set(-b.x*.4+.26')&&source.includes('target.set(-b.x*.4,'));
const camera=new T.PerspectiveCamera(48,16/9,.03,65);camera.position.set(.18,1.5,-3.6);camera.lookAt(0,.35,9);camera.updateMatrixWorld();
const screenX=x=>new T.Vector3(-x,.108,12).project(camera).x;
const baseline=screenX(0);
for(const degrees of [-4,-2,0,2,4]){
 const s=Array.from({length:31},(_,i)=>({t:i/60,ax:0,ay:8,az:0,roll:degrees}));
 assert.equal(Math.abs(estimateThrow(s,.5).spin),0,'light central dead zone keeps wrist effect neutral');
}
for(const direction of [-1,1]){
 const effect=degrees=>estimateThrow(Array.from({length:31},(_,i)=>({t:i/60,ax:0,ay:8,az:0,roll:direction*degrees})),.5).spin;
 assert.ok(effect(5)*direction>0,'effect starts immediately beyond four degrees');
 assert.ok(Math.abs(effect(5))<Math.abs(effect(25))&&Math.abs(effect(25))<Math.abs(effect(60)),'bank intensity increases on either side');
}
for(const direction of [-1,1]){
 const base=orientationQuaternion({alpha:0,beta:0,gamma:0});
 const a=gestureAcceleration([direction*1.2,8,0],base,base);
 const samples=Array.from({length:31},(_,i)=>({t:i/60,ax:a[0],ay:a[1],az:a[2],roll:0}));
 const launch=estimateThrow(samples,.5);assert.equal(launch.spin,0,'translation does not introduce wrist spin');
 for(const v of [launch,{...launch,angle:0,spin:estimateThrow(samples.map(s=>({...s,roll:bowlingWristRoll(orientationQuaternion({alpha:0,beta:45,gamma:direction*40}),base)})),.5).spin}]){
  const g=new BowlingGame([{id:'p',slot:0}]);g.start('p');g.release('p',v);
  for(let i=0;i<1000&&g.ball.z<12;i++)g.update(1/120,['p']);
  assert.ok((screenX(g.ball.x)-baseline)*direction>0,'translation and wrist bank must both move toward the intended screen side');
 }
}
const {run,events,el,setNow}=await import('./controller-test.mjs');
setNow(35000);run("selectedMode='bowling';phase='controller';phoneGamePhase='playing';phoneMenu=false;phoneRound={activeId:identity,state:'ready'};sensors=true");
events.deviceorientation({alpha:20,beta:0,gamma:0});run('recalibrate()');
events.deviceorientation({alpha:75,beta:0,gamma:12});
el('controller').onpointerdown({target:{closest:()=>false},pointerId:81,preventDefault(){}});
assert.ok(Math.abs(run('bowlingWristRoll(currentQ,bowlStartQ)'))<1e-8,'each press records its own neutral orientation');
events.blur();
console.log('Bowling : translation et roulis gauche/droite vérifiés dans la projection écran, référence au toucher : OK.');
