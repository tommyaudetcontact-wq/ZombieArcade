import {WIZARDS} from './wizards.mjs';
import {createRagdoll,advanceRagdoll} from './ragdoll.mjs';
import {WizardRigView} from './wizard-rig.mjs';
const J=[[.54,.2],[.54,.34],[.43,.37],[.67,.37],[.55,.62],[.43,.78],[.65,.78],[.41,.97],[.69,.97],[.30,.35],[.77,.46],[.27,.29],[.88,.53]],local=J.map(([x,y])=>[(x-.54)*2.2,(y-.2)*2.2]);
export class WizardView{
 constructor(){this.corpse=null;this.serial=0;this.rig=new WizardRigView()}
 background(c,W,H,t){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#10122d');g.addColorStop(.6,'#242344');g.addColorStop(1,'#090f21');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<80;i++){const x=((i*157.31)%W),y=((i*91.73)%(H*.68));c.globalAlpha=.2+.3*Math.sin(t*.6+i)**2;c.fillStyle='#c4c5f5';c.beginPath();c.arc(x,y,i%4===0?1.5:.8,0,7);c.fill()}c.globalAlpha=1;
  const floor=H*.86;for(const x of [.04,.24,.76,.96]){c.fillStyle='#33344e';c.fillRect(W*x-18,0,36,floor);c.fillStyle='#494457';c.fillRect(W*x-26,floor-13,52,25);c.fillRect(W*x-23,H*.14,46,15)}
  c.strokeStyle='#70648650';c.lineWidth=8;c.beginPath();c.moveTo(W*.24,H*.57);c.lineTo(W*.24,H*.32);c.bezierCurveTo(W*.24,H*.1,W*.5,H*.05,W*.5,H*.05);c.bezierCurveTo(W*.76,H*.1,W*.76,H*.1,W*.76,H*.32);c.lineTo(W*.76,H*.57);c.stroke();
  c.fillStyle='#21273a';c.fillRect(0,floor,W,H-floor);c.strokeStyle='#7a74bd35';c.lineWidth=1;for(let i=-6;i<=6;i++){c.beginPath();c.moveTo(W*.5+i*W*.04,floor);c.lineTo(W*.5+i*W*.2,H);c.stroke()}for(let i=0;i<4;i++){const y=floor+(i*i/9)*(H-floor);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
  for(const x of [.17,.83]){c.save();c.translate(W*x,floor);c.scale(1,.25);c.strokeStyle='#b8a3ff50';c.lineWidth=2;c.beginPath();c.arc(0,0,H*.17,0,7);c.stroke();c.rotate(t*.1);for(let i=0;i<7;i++){c.rotate(Math.PI*2/7);c.fillStyle='#c2b5ff70';c.fillRect(H*.145,-3,8,6)}c.restore()}
 }
 draw(c,W,H,game,t,dt){
  // Each tournament restarts its impact counter. Reset the retained view too,
  // including any corpse left over when replay is requested immediately.
  if(this.game!==game){this.game=game;this.serial=0;this.corpse=null}
  const danger=game?Math.abs(game.balance-.5)*2:0,shake=game?.state==='duel'?Math.max(0,danger-.35)*5:0;
  c.save();c.translate(Math.sin(t*29)*shake,Math.cos(t*23)*shake*.5);this.background(c,W,H,t);if(!game?.pair?.[1]){c.restore();return}
  const [left,right]=game.pair,casting=['duel','countdown'].includes(game.state),size=Math.min(H*.255,W*.21),y=H*.86-(.97-.2)*2.2*size,winnerSide=game.balance>.5?0:1,winning=WIZARDS[game.pair[winnerSide].character].color;
  if(game.impactSerial!==this.serial&&game.loser){this.serial=game.impactSerial;const loser=game.loser,side=loser===left?0:1,x=side?.83:.17,modelJoints=local.map(([a,b])=>[(side?a:-a),b]);this.corpse=createRagdoll({x,y:y/H,size:size/H/1.25,modelJoints,seed:loser.slot,depth:.8},W/H,{originX:side?0:1,force:3.6});Object.assign(this.corpse,{character:loser.character,playerId:loser.id,originX:x*W,originY:y,flip:!side,floor:.92});}
  if(this.corpse&&!advanceRagdoll(this.corpse,dt))this.corpse=null;
  const near=(side)=>casting?.05+(side!==winnerSide?danger*.95:danger*.12):0;
  if(casting){for(const side of [0,1]){const x=W*(side?.83:.17),r=H*(.2+danger*.23),g=c.createRadialGradient(x,y+size*.3,0,x,y+size*.3,r);g.addColorStop(0,winning+'55');g.addColorStop(1,winning+'00');c.globalAlpha=near(side);c.fillStyle=g;c.fillRect(x-r,y+size*.3-r,r*2,r*2)}c.globalAlpha=1}
  this.rig.draw(c,W,H,[game.loser===left?null:left,game.loser===right?null:right],this.corpse,t,casting,{0:near(0),1:near(1),color:winning});
  if(casting){const x1=W*.17+size*.77,x2=W*.83-size*.77,offset=[.20,.18,.15,.15,.12,.15,.16,.14],y1=y+(offset[left.character]-.2)*size*2.2,y2=y+(offset[right.character]-.2)*size*2.2,beamY=(y1+y2)*.5,clash=x1+(x2-x1)*game.balance;
   this.beam(c,x1,clash,y1,beamY,WIZARDS[left.character].color,t,left.charge,winnerSide===0?danger:danger*.45);this.beam(c,x2,clash,y2,beamY,WIZARDS[right.character].color,t+3,right.charge,winnerSide===1?danger:danger*.45);
   c.save();c.globalCompositeOperation='lighter';const radius=24+danger*95+(left.charge+right.charge)*10+Math.sin(t*8)*3,g=c.createRadialGradient(clash,beamY,0,clash,beamY,radius*2.5);g.addColorStop(0,'#ffffff');g.addColorStop(.12,'#fff6e9');g.addColorStop(.3,winning+'cc');g.addColorStop(.65,winning+'35');g.addColorStop(1,winning+'00');c.fillStyle=g;c.fillRect(clash-radius*2.5,beamY-radius*2.5,radius*5,radius*5);
   for(let j=0;j<3;j++){c.strokeStyle=winning;c.globalAlpha=(.1+danger*.25)*(1-j*.23);c.lineWidth=1+danger*3;c.beginPath();c.ellipse(clash,beamY,radius*(.65+j*.35),radius*(.25+j*.15),t*.5+j,0,7);c.stroke()}
   const count=70+Math.floor(danger*170);for(let i=0;i<count;i++){const age=(t*(1.2+danger)+i*.137)%1,a=i*2.399+Math.sin(i)*.4,r=age*(100+danger*260),x=clash+Math.cos(a)*r,yy=beamY+Math.sin(a)*r+age*age*65;c.strokeStyle=i%3?winning:'#fff5ca';c.globalAlpha=(1-age)*(.4+danger*.6);c.lineWidth=(1-age)*(1+danger*2)+.5;c.beginPath();c.moveTo(x,yy);c.lineTo(x-Math.cos(a)*(4+danger*18),yy-Math.sin(a)*(4+danger*18));c.stroke()}
   c.restore();
  }
  if(game.state==='result'&&game.timer<.9){const age=game.timer/.9,side=game.loser===left?0:1,x=W*(side?.83:.17),r=H*(.08+age*1.5),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff4d8');g.addColorStop(.15,winning+'aa');g.addColorStop(.5,winning+'33');g.addColorStop(1,winning+'00');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(1-age)*.75;c.fillStyle=g;c.fillRect(0,0,W,H);c.strokeStyle='#fff2d1';c.lineWidth=5*(1-age);c.beginPath();c.arc(x,y,r*.7,0,7);c.stroke();c.restore()}
  c.restore();
 }
 beam(c,from,to,startY,endY,color,t,power,pressure){c.save();c.globalCompositeOperation='lighter';c.lineCap='round';for(const [width,alpha]of [[30+pressure*105,.07],[17+pressure*65,.12],[8+pressure*30,.35],[3+pressure*13,.9],[1+pressure*4,1]]){c.strokeStyle=width<6?'#fff9ea':color;c.globalAlpha=alpha;c.lineWidth=width;c.beginPath();c.moveTo(from,startY);for(let i=1;i<=35;i++){const f=i/35,x=from+(to-from)*f,base=startY+(endY-startY)*f;c.lineTo(x,base+Math.sin(f*30-t*22)*Math.sin(f*Math.PI)*(2+power*4+pressure*7))}c.stroke()}c.globalAlpha=1;for(let i=0;i<40+pressure*55;i++){const f=(i*.117+t*(.7+power+pressure))%1;c.fillStyle=i%3?color:'#fff3cf';c.beginPath();c.arc(from+(to-from)*f,startY+(endY-startY)*f+Math.sin(i*17+t*6)*(4+pressure*28),i%4===0?2.5:1,0,7);c.fill()}c.restore()}
}
