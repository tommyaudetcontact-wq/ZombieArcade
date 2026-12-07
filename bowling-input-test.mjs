import assert from 'node:assert/strict';
import {run,el,events,sent,setNow} from './controller-test.mjs';
setNow(5000);events.deviceorientation({alpha:40,beta:0,gamma:0});
run("selectedMode='bowling';phase='controller';phoneGamePhase='playing';phoneMenu=false;phoneRound={activeId:identity,state:'ready'};sensors=true;calibrated=false;aim={x:.5,y:.5};");
run('recalibrate()');assert.ok(run('!!bowlCalibrationQ'));
const before=sent.filter(d=>d.type==='fire').length;
el('controller').onpointerdown({target:{closest:()=>false},pointerId:9,preventDefault(){}});
assert.equal(sent.at(-1).type,'bowl-start','holding starts the approach without throwing');
assert.equal(sent.filter(d=>d.type==='bowl-release').length,0);
for(let i=0;i<12;i++){setNow(5020+i*20);events.devicemotion({acceleration:{x:1,y:8,z:3},rotationRate:{alpha:30,beta:150,gamma:10}})}
el('controller').pointerup({pointerId:9});
const packet=sent.find(d=>d.type==='bowl-release');assert.ok(packet);assert.ok(packet.throw.speed>3);assert.equal(packet.throw.position,0);assert.equal(sent.filter(d=>d.type==='fire').length,before,'bowling never sends zombie fire packets');
run("phoneRound={activeId:identity,state:'ready'}");setNow(5500);events.deviceorientation({alpha:40,beta:35,gamma:10});el('controller').onpointerdown({target:{closest:()=>false},pointerId:10,preventDefault(){}});events.blur();assert.ok(sent.some(d=>d.type==='bowl-cancel'),'losing focus cancels rather than launching');
console.log('Manette bowling : approche au maintien, donnÃ©es de mouvement, lancer au relÃ¢chement et annulation : OK.');
