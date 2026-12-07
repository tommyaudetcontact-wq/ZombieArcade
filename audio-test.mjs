import assert from 'node:assert/strict';
let contexts=0,sources=[];
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}});
class Context{constructor(){contexts++;this.currentTime=0;this.state='running';this.destination={}}resume(){return Promise.resolve()}createGain(){return {gain:param(),connect(){},disconnect(){}}}createDynamicsCompressor(){return {threshold:param(),ratio:param(),connect(){}}}decodeAudioData(){return Promise.resolve({duration:1.2262})}createBufferSource(){const s={starts:0,stops:0,connect(){},disconnect(){},start(...args){this.starts++;this.startArgs=args},stop(){this.stops++}};sources.push(s);return s}}
globalThis.window={AudioContext:Context};globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
const {ShotAudio,LoopAudio}=await import('./dist/shot-audio.mjs');
const flame=new LoopAudio('flame.wav');await flame.setEnabled(true);
for(let i=0;i<100;i++)assert.equal(flame.startLoop('player1'),true);
assert.equal(sources.length,1,'held fire must keep one continuous source instead of restarting');assert.equal(sources[0].loop,true);assert.equal(sources[0].loopEnd,1.2262);
flame.startLoop('player2');flame.stopLoop('player1');assert.equal(sources[0].stops,1);assert.equal(sources[1].stops,0,'releasing one player does not cut another player');
await flame.setEnabled(false);assert.equal(sources[1].stops,1);assert.equal(flame.loops.size,0);assert.equal(flame.startLoop('player3'),false);
const gun=new ShotAudio('gun.mp3');await gun.setEnabled(true);gun.play();gun.play();assert.equal(contexts,1,'all weapon banks share one AudioContext');assert.equal(sources.length,4,'shots overlap using independent sources');
console.log('Audio : boucle sans redémarrage, arrêt au relâchement, joueurs indépendants, mute et tirs superposés : OK.');

const roll=new LoopAudio('roll.wav',.22,.76);await roll.setEnabled(true);roll.startLoop('ball');const first=sources.at(-1);assert.equal(first.loopStart,.76);assert.equal(first.startArgs[1],0);for(let i=0;i<30;i++)roll.startLoop('ball');assert.equal(first.starts,1,'initial ground impact plays only once');roll.stopAll();roll.startLoop('ball',true);assert.equal(sources.at(-1).startArgs[1],.76,'resuming starts in rolling segment, skipping the impact');roll.stopAll();console.log('Roulement : introduction unique, boucle après le choc initial et reprise sans répéter le choc : OK.');
