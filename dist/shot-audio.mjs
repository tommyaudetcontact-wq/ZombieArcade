// Decode once, create independent voices for overlapping players and rapid fire.
export class ShotAudio{
 constructor(url){this.url=url;this.enabled=false;this.context=null;this.buffer=null;this.loading=null;this.voices=new Set()}
 async setEnabled(enabled){this.enabled=enabled;if(!enabled){if(this.bus)this.bus.gain.setValueAtTime(0,this.context.currentTime);return}
  if(!this.context){const Context=window.AudioContext||window.webkitAudioContext;this.context=new Context();this.bus=this.context.createGain();this.bus.gain.value=.35;this.compressor=this.context.createDynamicsCompressor();this.compressor.threshold.value=-16;this.compressor.ratio.value=5;this.bus.connect(this.compressor);this.compressor.connect(this.context.destination)}
  this.bus.gain.setValueAtTime(.35,this.context.currentTime);await this.context.resume();
  if(!this.loading)this.loading=fetch(this.url).then(r=>{if(!r.ok)throw Error('Chargement du son impossible');return r.arrayBuffer()}).then(data=>this.context.decodeAudioData(data)).then(buffer=>this.buffer=buffer).catch(e=>{this.loading=null;throw e});
  await this.loading;
 }
 play(){if(!this.enabled||!this.buffer||this.context.state!=='running')return false;
  if(this.voices.size>=16){const oldest=this.voices.values().next().value;oldest.stop();this.voices.delete(oldest)}
  const voice=this.context.createBufferSource();voice.buffer=this.buffer;voice.connect(this.bus);this.voices.add(voice);voice.onended=()=>{this.voices.delete(voice);voice.disconnect()};voice.start();return true;
 }
}
