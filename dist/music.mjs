export const MUSIC_TRACKS={waltz:{name:'The Stately Waltz',file:'stately-waltz.mp3'},bowling:{name:'Deadpan Vamp',file:'deadpan-vamp.mp3'},haunted:{name:'Haunted Arcade',file:'haunted-arcade.mp3'},shadow:{name:"Shadow’s Ascension",file:'shadows-ascension.mp3'}};
export class MusicPlayer{
 constructor(base,onError=()=>{},onTrackChange=()=>{}){this.base=base;this.onError=onError;this.onTrackChange=onTrackChange;this.enabled=false;this.playing=false;this.volume=.65;this.track='haunted';this.element=new Audio();this.element.id='backgroundMusic';this.element.hidden=true;document.body.append(this.element);this.element.loop=false;this.element.preload='metadata';this.element.src=new URL(MUSIC_TRACKS.haunted.file,base).href;this.element.volume=this.volume*this.volume;this.element.addEventListener('error',()=>this.onError('La musique ne peut pas être chargée.'));this.element.addEventListener('ended',()=>{if(this.mode==='wizard'||this.mode==='bowling'){this.element.currentTime=0;this.sync()}else this.setTrack(this.track==='haunted'?'shadow':'haunted')});}
 setMode(mode){this.mode=mode;if(mode==='wizard')this.setTrack('waltz');else if(mode==='bowling')this.setTrack('bowling');else if(['waltz','bowling'].includes(this.track))this.setTrack('haunted')}
 setVolume(value){this.volume=Math.max(0,Math.min(1,value));this.element.volume=this.volume*this.volume}
 setTrack(id){if(!MUSIC_TRACKS[id]||id===this.track)return;this.track=id;this.element.src=new URL(MUSIC_TRACKS[id].file,this.base).href;this.onTrackChange(id);this.sync()}
 setEnabled(value){this.enabled=value;this.sync()}
 setPlaying(value){this.playing=value;this.sync()}
 sync(){if(this.enabled&&this.playing){const promise=this.element.play();promise?.catch(()=>{if(this.enabled&&this.playing)this.onError('Touchez « Son » sur le grand écran pour autoriser la musique.');})}else this.element.pause()}
}
