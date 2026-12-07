// Decode once, create independent voices for overlapping players and rapid fire.
let sharedContext;
export class ShotAudio{
 constructor(url,volume=.35){this.url=url;this.volume=volume;this.enabled=false;this.context=null;this.buffer=null;this.loading=null;this.voices=new Set()}
 setVolume(value){this.volume=Math.max(0,Math.min(1,value));if(this.bus&&this.enabled)this.bus.gain.setValueAtTime(this.volume,this.context.currentTime)}
 async setEnabled(enabled){this.enabled=enabled;if(!enabled){if(this.bus)this.bus.gain.setValueAtTime(0,this.context.currentTime);return}
  if(!this.context){const Context=window.AudioContext||window.webkitAudioContext;sharedContext||=new Context();this.context=sharedContext;this.bus=this.context.createGain();this.bus.gain.value=this.volume;this.compressor=this.context.createDynamicsCompressor();this.compressor.threshold.value=-16;this.compressor.ratio.value=5;this.bus.connect(this.compressor);this.compressor.connect(this.context.destination)}
  this.bus.gain.setValueAtTime(this.volume,this.context.currentTime);await this.context.resume();
  if(!this.loading)this.loading=fetch(this.url).then(r=>{if(!r.ok)throw Error('Chargement du son impossible');return r.arrayBuffer()}).then(data=>this.context.decodeAudioData(data)).then(buffer=>this.buffer=buffer).catch(e=>{this.loading=null;throw e});
  await this.loading;
 }
 stopAll(){for(const voice of this.voices){try{voice.stop()}catch{}}this.voices.clear()}
 play(){if(!this.enabled||!this.buffer||this.context.state!=='running')return false;
  if(this.voices.size>=16){const oldest=this.voices.values().next().value;oldest.stop();this.voices.delete(oldest)}
  const voice=this.context.createBufferSource();voice.buffer=this.buffer;voice.connect(this.bus);this.voices.add(voice);voice.onended=()=>{this.voices.delete(voice);voice.disconnect()};voice.start();return true;
 }
}
export class LoopAudio extends ShotAudio{
 constructor(url,volume=.22,loopStart=0){super(url,volume);this.loops=new Map();this.loopStart=loopStart}
 async setEnabled(enabled){if(!enabled)this.stopAll();return super.setEnabled(enabled)}
 startLoop(key,skipIntro=false){if(this.loops.has(key))return true;if(!this.enabled||!this.buffer||this.context.state!=='running')return false;
  const voice=this.context.createBufferSource(),gain=this.context.createGain();voice.buffer=this.buffer;voice.loop=true;voice.loopStart=this.loopStart;voice.loopEnd=this.buffer.duration;gain.gain.setValueAtTime(0,this.context.currentTime);gain.gain.linearRampToValueAtTime(1,this.context.currentTime+.018);voice.connect(gain);gain.connect(this.bus);const entry={voice,gain};this.loops.set(key,entry);voice.onended=()=>{if(this.loops.get(key)===entry)this.loops.delete(key);voice.disconnect();gain.disconnect()};voice.start(0,skipIntro?this.loopStart:0);return true;
 }
 stopLoop(key){const entry=this.loops.get(key);if(!entry)return;this.loops.delete(key);const now=this.context.currentTime;entry.gain.gain.cancelScheduledValues(now);entry.gain.gain.setValueAtTime(entry.gain.gain.value,now);entry.gain.gain.linearRampToValueAtTime(0,now+.025);entry.voice.stop(now+.03)}
 stopAll(){for(const key of [...this.loops.keys()])this.stopLoop(key)}
}
