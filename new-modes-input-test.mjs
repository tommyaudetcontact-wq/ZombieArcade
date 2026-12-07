import assert from 'node:assert/strict';
import {run,el,events,sent,setNow} from './controller-test.mjs';
import {createSwingTracker,trackSwing} from './dist/bowling.mjs';
run("selectedMode='wizard';phase='controller';phoneGamePhase='playing';phoneMenu=false;sensors=true;calibrated=false;phoneWizard={state:'duel',pair:[identity,'opponent'],eliminated:false};");
const before=sent.filter(p=>p.type==='fire').length;
el('controller').onpointerdown({target:{closest:()=>false},pointerId:123,preventDefault(){}});
assert.equal(sent.filter(p=>p.type==='fire').length,before,'touch in wizard mode never shoots zombie weapon');
let prevented=0,stopped=0;
const touch={preventDefault(){prevented++},stopImmediatePropagation(){stopped++}};
events.click(touch);events.touchstart(touch);assert.equal(prevented,2);assert.equal(stopped,2,'duel captures touches before any menu button handler');
for(const state of ['result','finished','select']){run('phoneWizard.state='+JSON.stringify(state));events.click(touch)}
assert.equal(prevented,2,'buttons unlock after the duel and during selection');
run("phoneWizard.state='duel'");
for(let i=0;i<30;i++){setNow(10000+i*50);events.devicemotion({acceleration:{x:Math.sin(i*1.1)*14,y:0,z:0},rotationRate:{alpha:0,beta:0,gamma:0}})}
assert.ok(sent.filter(p=>p.type==='wizard-shake').length>3,'shaking works without gyro aiming calibration');
run("phoneWizard.eliminated=true");const count=sent.filter(p=>p.type==='wizard-shake').length;for(let i=0;i<10;i++){setNow(12000+i*100);events.devicemotion({acceleration:{x:i%2?15:-15,y:0,z:0},rotationRate:{alpha:0,beta:0,gamma:0}})}assert.equal(sent.filter(p=>p.type==='wizard-shake').length,count,'eliminated spectator cannot push laser');
const tracker=createSwingTracker();trackSwing(tracker,{t:0,ay:0,rx:0});let back;for(let i=1;i<=15;i++)back=trackSwing(tracker,{t:i*.02,ay:-6,rx:-120});let forward;for(let i=16;i<=45;i++)forward=trackSwing(tracker,{t:i*.02,ay:10,az:5,rx:180});assert.ok(back.forward<0,'backswing visibly moves ball backwards');assert.ok(forward.forward>back.forward,'forward swing visibly brings the ball forwards');assert.ok(forward.lift>back.lift,'upward motion lifts the displayed ball');
console.log('Nouveaux modes : contrôle sans calibration, secousses, spectateurs et élan visible arrière/avant/haut : OK.');
