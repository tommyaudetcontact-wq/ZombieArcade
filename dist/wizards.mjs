const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const WIZARDS=[
 {name:'Luna',title:'Apprentie lunaire',color:'#c88cff'}, {name:'Éli',title:'Gardien des étoiles',color:'#62ead2'},
 {name:'Sélène',title:'Enchanteresse rubis',color:'#ff6f98'}, {name:'Orion',title:'Maître du givre',color:'#7cbcff'},
 {name:'Aldric',title:'Archimage des astres',color:'#a5aaff'}, {name:'Eldora',title:'Archimage des forêts',color:'#a6f180'},
 {name:'Flamme',title:'Gardienne des braises',color:'#ffbd69'}, {name:'Noctis',title:'Illusionniste du crépuscule',color:'#de9eff'}
];
export class ShakeDetector{
 constructor(){this.last=-100;this.direction=null;this.gravity=[0,0,0]}
 sample(e,time){
  const linear=e.acceleration&&['x','y','z'].every(k=>Number.isFinite(e.acceleration[k])),raw=linear?e.acceleration:e.accelerationIncludingGravity;if(!raw)return 0;
  let a=['x','y','z'].map(k=>raw[k]||0);if(!linear)a=a.map((v,i)=>{this.gravity[i]=this.gravity[i]*.85+v*.15;return v-this.gravity[i]});
  const magnitude=Math.hypot(...a);if(magnitude<3.2||time-this.last<.09)return 0;
  const direction=a.map(v=>v/magnitude);
  if(this.direction&&direction.reduce((dot,v,i)=>dot+v*this.direction[i],0)>-.35)return 0;
  const gap=time-this.last,first=!this.direction;this.direction=direction;this.last=time;
  // Repeated reversals drive magic; amplitude saturates early so large blows
  // cannot compensate for a slow rhythm. A single isolated hit earns little.
  const cadence=first?.15:clamp((.5-gap)/.32,.1,1);
  return cadence*clamp(magnitude/6,.65,1);
 }
}
export class WizardTournament{
 constructor(seats){this.players=seats.map((p,i)=>({id:p.id,slot:p.slot,character:p.character??i%8,computer:!!p.computer,ready:!!p.computer||!!p.wizardReady,charge:0,total:0,lastShake:-10,eliminated:false}));this.state='select';this.elapsed=0;this.timer=0;this.balance=.5;this.round=0;this.winners=[];this.history=[];this.champion=null;this.loser=null;this.impactSerial=0;this.waitingDisconnected=false;this.nextPair=[this.players[0],this.players[1]];this.pair=this.nextPair;}
 choose(id,index){const p=this.players.find(p=>p.id===id);if(!p||!Number.isInteger(index)||!WIZARDS[index]||p.eliminated||p.ready&&this.pair.includes(p)&&this.state!=='select')return false;if(p.character!==index)p.ready=false;p.character=index;return true}
 ready(id){const p=this.players.find(p=>p.id===id);if(!p||p.eliminated)return false;p.ready=true;return true}
 shake(id,power){if(this.state!=='duel'||this.waitingDisconnected||!Number.isFinite(power))return false;const p=this.pair.find(p=>p?.id===id);if(!p||this.elapsed-p.lastShake<.08)return false;p.lastShake=this.elapsed;p.charge=clamp(p.charge+.14+clamp(power)*.15);p.total+=clamp(power,.15,1);return true}
 update(dt,connected){if(this.state==='finished'||this.players.length<2)return;dt=clamp(dt,0,.05);this.elapsed+=dt;this.waitingDisconnected=this.pair.some(p=>!p.computer&&!connected.includes(p.id));if(this.waitingDisconnected)return;
  if(this.state==='select'){if(this.pair.every(p=>p.ready)){this.state='countdown';this.timer=3}return}
  if(this.state==='countdown'){this.timer-=dt;if(this.timer<=0){this.state='duel';this.timer=0;this.balance=.5;for(const p of this.pair){p.charge=0;p.total=0}}return}
  if(this.state==='duel'){this.timer+=dt;for(const p of this.pair){if(p.computer&&this.timer>.25&&this.elapsed-p.lastShake>=.15+.025*Math.sin(this.timer*2))this.shake(p.id,.9);p.charge*=Math.exp(-1.9*dt)}const difference=this.pair[0].charge-this.pair[1].charge;this.balance=clamp(this.balance+difference*.52*dt,0,1);if(this.timer>1.5&&(this.balance<=.01||this.balance>=.99)){this.win(this.balance>.5?0:1)}else if(this.timer>40){const [a,b]=this.pair;if(Math.abs(a.total-b.total)>.1)this.win(a.total>b.total?0:1);else{this.state='countdown';this.timer=3;this.balance=.5}}return}
  if(this.state==='result'){this.timer+=dt;if(this.timer>=4){if(this.nextPair){this.pair=this.nextPair;this.nextPair=null;this.state='select';this.balance=.5;this.loser=null;this.round++}else this.state='finished'}}
 }
 win(index){const winner=this.pair[index],loser=this.pair[1-index];loser.eliminated=true;this.loser=loser;this.winner=winner;this.impactSerial++;this.history.push({winner:winner.id,loser:loser.id});this.state='result';this.timer=0;this.winners.push(winner);
  if(this.players.length===4&&this.history.length===1)this.nextPair=[this.players[2],this.players[3]];
  else if(this.players.length===4&&this.history.length===2)this.nextPair=[this.winners[0],this.winners[1]];
  else if(this.players.length===3&&this.history.length===1)this.nextPair=[winner,this.players[2]];
  else{this.nextPair=null;this.champion=winner}
 }
 get message(){if(this.waitingDisconnected)return 'Duel suspendu : un téléphone est déconnecté.';if(this.state==='select')return 'Choisissez votre personnage sur le téléphone, puis touchez Prêt.';if(this.state==='countdown')return String(Math.max(1,Math.ceil(this.timer)));if(this.state==='duel')return 'Secouez pour repousser le faisceau adverse !';if(this.state==='result')return 'Joueur '+(this.winner.slot+1)+' remporte le duel !';return 'Joueur '+((this.champion?.slot||0)+1)+' remporte le tournoi !'}
}
