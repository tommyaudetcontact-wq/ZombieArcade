import {BOWLING_DIMENSIONS as D} from './bowling-dimensions.mjs';
import {BowlingPhysics} from './bowling-physics.mjs?v=16';
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
// Integrate the entire held gesture. Screen aim and hold duration never charge a throw.
export function estimateThrow(samples,held){
 if(samples.length<3)return null;
 let velocity=[0,0,0],path=[0,0,0],peak=0,twist=0;
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i],dt=limit(b.t-a.t,0,.06);
  for(let k=0;k<3;k++){const key=['ax','ay','az'][k];velocity[k]=velocity[k]*Math.exp(-.65*dt)+((a[key]||0)+(b[key]||0))*.5*dt;path[k]+=velocity[k]*dt}
  peak=Math.max(peak,Math.hypot(velocity[1],velocity[2]*.65));twist+=(b.ry||0)*dt;
 }
 const releaseSpeed=Math.hypot(velocity[1],velocity[2]*.65);if(peak<.12||releaseSpeed<.08)return null;
 const forward=Math.max(.15,Math.hypot(velocity[1],velocity[2]));
 const lateral=velocity[0]+path[0]*.15;
 const power=limit(releaseSpeed/4.5,0,1);
 const rollSamples=samples.filter(s=>Number.isFinite(s.roll)&&samples.at(-1).t-s.t<=.08),roll=rollSamples.length?rollSamples.reduce((n,s)=>n+s.roll,0)/rollSamples.length:twist;
 const twistAmount=Math.max(0,(Math.abs(roll)-4)/86);
 const spin=Math.sign(roll)*limit(.55*twistAmount+.55*twistAmount*twistAmount,0,1.4);
 return {speed:3+power*8,angle:limit(Math.atan2(Math.abs(lateral)<.045?0:lateral,forward)*180/Math.PI*.12,-7,7),loft:limit(Math.max(0,velocity[2])*.015,0,.08),spin,position:0,approach:limit(held/1.35,0,1),power};
}
export function isBowlingFlat(q){return Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&Math.abs(1-2*(q[0]*q[0]+q[1]*q[1]))>=Math.cos(25*Math.PI/180)}
// Swing-twist decomposition around the calibrated phone's long (Y) axis.
// Pitching the arm forward and yawing toward the screen do not create wrist spin.
export function bowlingWristRoll(q,base){const [x,y,z,w]=q,[X,Y,Z,W]=base,ry=W*y+X*z-Y*w-Z*x,rw=W*w+X*x+Y*y+Z*z;if(Math.hypot(ry,rw)<1e-5)return 0;let a=2*Math.atan2(ry,rw)*180/Math.PI;return (a+540)%360-180}
// Express motion relative to the phone at press time, independent of television aim.
export function gestureAcceleration(vector,current,start){
 const rotate=(q,v)=>{const [x,y,z,w]=q,[a,b,c]=v,tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]};
 const up=rotate(start,[0,1,0]),back=rotate(start,[0,0,-1]);let f=Math.hypot(up[0],up[1])>.25?up:back;const n=Math.hypot(f[0],f[1])||1;f=[f[0]/n,f[1]/n,0];const v=rotate(current,vector);return [v[0]*f[1]-v[1]*f[0],v[0]*f[0]+v[1]*f[1],v[2]];
}
export function validateThrow(v){if(!v||!['speed','angle','loft','spin','position'].every(k=>Number.isFinite(v[k])))return null;return {speed:limit(v.speed,3,13.5),angle:limit(v.angle,-20,20),loft:limit(v.loft,0,.08),spin:limit(v.spin,-1.4,1.4),position:limit(v.position,-.25,.25),approach:limit(Number.isFinite(v.approach)?v.approach:0,0,1)}}
export function scoreFrames(frames){const flat=frames.flat(),scores=[];let i=0,total=0;for(let f=0;f<10;f++){let points=null;if(flat[i]===undefined){scores.push(null);continue}if(f===9){const frame=frames[9]||[],done=frame.length===3||(frame.length===2&&frame[0]!==10&&frame[0]+frame[1]<10);if(done)points=frame.reduce((a,b)=>a+b,0)}else if(flat[i]===10){if(flat[i+2]!==undefined)points=10+flat[i+1]+flat[i+2];i++}else{if(flat[i+1]!==undefined){if(flat[i]+flat[i+1]===10){if(flat[i+2]!==undefined)points=10+flat[i+2]}else points=flat[i]+flat[i+1]}i+=2}if(points===null){scores.push(null)}else{total+=points;scores.push(scores.slice(0,f).some(s=>s===null)?null:total)}}return scores}
export function recordRoll(player,count){const f=player.frames[player.frame];f.push(count);let complete=false,reset=false;if(player.frame<9){complete=count===10||f.length===2;reset=complete}else if(f.length===1)reset=count===10;else if(f.length===2){const bonus=f[0]===10||f[0]+f[1]===10;complete=!bonus;reset=bonus&&(f[0]!==10||f[1]===10)}else complete=true;if(complete){player.frame++;player.finished=player.frame>=10}return {complete,reset:reset||complete}}
function rack(){const pins=[];for(let row=0;row<4;row++)for(let j=0;j<=row;j++)pins.push({x:(j-row/2)*D.pinSpacing,z:D.headPinDistance+row*D.pinSpacing*Math.sqrt(3)/2,vx:0,vz:0,fallen:false,tilt:0,angle:0});return pins}
export class BowlingGame{
 constructor(seats,options={}){this.bumpers=!!options.bumpers;this.players=seats.map(p=>({id:p.id,slot:p.slot,frames:Array.from({length:10},()=>[]),frame:0,finished:false}));this.turn=0;this.pins=rack();this.ball=null;this.state='ready';this.message='Maintenez, balancez et relâchez. Inutile de viser la télé !';this.timer=0;this.approach=0;this.acc=0;this.rollFallen=0;this.elapsed=0;this.summary=''}
 get active(){return this.players[this.turn]}
 start(id){if(this.state!=='ready'||this.active?.id!==id||this.active.finished)return false;this.state='approach';this.swing={side:0,forward:0,lift:0,tilt:0};this.timer=0;this.approach=0;return true}
 cancel(id){if(this.state==='approach'&&this.active?.id===id){this.state='ready';this.approach=0;this.message='Élan annulé. Vous pouvez recommencer.'}}
 release(id,input){const v=validateThrow(input);if(this.active?.id!==id||this.state!=='approach'||!v)return false;const angle=v.angle*Math.PI/180;this.ball={x:v.position,y:.108+v.loft*.07,z:0,vx:Math.sin(angle)*v.speed,vy:Math.sqrt(2*9.81*v.loft),vz:Math.cos(angle)*v.speed,spin:v.spin,gutter:false};this.rollIntroPlayed=false;this.physics=new BowlingPhysics(this.pins,v,this.bumpers);this.acc=0;this.state='rolling';this.timer=0;this.rollFallen=this.pins.filter(p=>p.fallen).length;this.summary=Math.round(v.speed*3.6)+' km/h · '+v.angle.toFixed(1)+'°';return true}
 update(dt,connectedIds){if(this.state==='finished')return;if(this.state==='approach'){if(!connectedIds.includes(this.active.id)){this.cancel(this.active.id);return}this.timer+=dt;this.approach=Math.min(1,this.timer/1.35);if(this.timer>10)this.cancel(this.active.id);return}if(this.state==='ready'){if(this.active?.finished||!connectedIds.includes(this.active?.id)){const next=this.players.findIndex(p=>!p.finished&&connectedIds.includes(p.id));if(next>=0){if(this.active&&!this.active.finished)this.active.savedPins=this.pins.map(p=>({...p}));this.turn=next;this.pins=this.active.savedPins||rack();this.active.savedPins=null}else this.message='En attente du retour des joueurs restants.'}return}if(this.state==='result'){this.timer+=dt;if(this.timer>2.5){if(this.pendingReset){this.pins=this.active.savedPins||rack();this.active.savedPins=null;this.pendingReset=false}this.state=this.players.every(p=>p.finished)?'finished':'ready';this.message=this.state==='finished'?'Partie terminée !':'Au joueur '+(this.active.slot+1)+' de lancer.'}return}
  this.timer+=dt;this.acc+=Math.min(dt,.1);let steps=0;while(this.acc>=1/120&&steps++<12){this.step(1/120);this.acc-=1/120}
  const b=this.ball;if((b.z>21&&this.timer>4&&this.pins.every(p=>Math.hypot(p.vx,p.vz)<.12))||this.timer>10||(b.vz<.4&&this.timer>3)){this.finishRoll(connectedIds)}
 }
 step(dt){this.physics.step(dt,this.pins,this.ball)}
 setSwing(id,pose){if(this.state!=='approach'||this.active?.id!==id||!pose)return false;const keys=['side','forward','lift','tilt'];if(!keys.every(k=>Number.isFinite(pose[k])))return false;this.swing={side:limit(pose.side,-.4,.4),forward:limit(pose.forward,-.85,1.2),lift:limit(pose.lift,-.35,.9),tilt:limit(pose.tilt,-3.14,3.14),roll:Number.isFinite(pose.roll)?limit(pose.roll,-Math.PI,Math.PI):0};return true}
 finishRoll(ids){const count=this.pins.filter(p=>p.fallen).length-this.rollFallen,player=this.active,frame=player.frame,shot=player.frames[frame].length;const result=recordRoll(player,count);this.message=count===10&&shot===0?'STRIKE !':shot>0&&player.frames[frame].slice(0,2).reduce((a,b)=>a+b,0)===10?'SPARE !':count+' quille'+(count>1?'s':'')+' !';if(result.complete){for(let i=1;i<=this.players.length;i++){const n=(this.turn+i)%this.players.length;if(!this.players[n].finished&&ids.includes(this.players[n].id)){this.turn=n;break}}}this.pendingReset=result.reset;this.swing={side:0,forward:0,lift:0,tilt:0};this.ball=null;this.state='result';this.timer=0}
}

export function createSwingTracker(){return {v:[0,0,0],p:[0,0,0],pitch:0,last:null}}
export function trackSwing(tracker,sample){const dt=tracker.last===null?0:limit(sample.t-tracker.last,0,.06);tracker.last=sample.t;tracker.pitch=limit(tracker.pitch+(sample.rx||0)*Math.PI/180*dt,-2.6,2.6);for(let i=0;i<3;i++){tracker.v[i]=tracker.v[i]*Math.exp(-1.6*dt)+(sample[['ax','ay','az'][i]]||0)*dt;tracker.p[i]=limit(tracker.p[i]+tracker.v[i]*dt,-.75,.75)}return {side:limit(tracker.p[0]*.8,-.4,.4),forward:limit(tracker.p[1]+Math.sin(tracker.pitch)*.55,-.85,1.2),lift:limit(tracker.p[2]+(1-Math.cos(tracker.pitch))*.3,-.35,.9),tilt:tracker.pitch,roll:(Number.isFinite(sample.roll)?sample.roll:0)*Math.PI/180}}
