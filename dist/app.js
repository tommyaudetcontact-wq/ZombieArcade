import {clamp,orientationQuaternion,aimFromQuaternion,integrateGyro,hitTarget} from './core.mjs?v=3';
import {scenery,zombie,star,blaster} from './art.mjs?v=3';
import {createRagdoll,advanceRagdoll,drawRagdoll} from './ragdoll.mjs?v=3';
const $=id=>document.getElementById(id),colors=['#976029','#277c9d','#b74d84','#6e55b2'];
const canvas=$('world'),ctx=canvas.getContext('2d');let W=0,H=0,t=0,last=performance.now();
function resize(){W=innerWidth;H=innerHeight;canvas.width=W*devicePixelRatio;canvas.height=H*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}addEventListener('resize',resize);resize();
let peer,connection,room='',host=false,local=false,phase='home',players=[],zombies=[],particles=[],traces=[],wave=0,kills=0,health=100,spawnLeft=0,spawnTimer=0,intermission=0,paused=false,sound=false,audio;
let aim={x:.5,y:.5},raw=null,base=null,sensors=false,sensorTime=0,calibrated=false,noticeTimer,netTimer,joinTimer;
let currentQ=null,baseQ=null,gyroQ=[0,0,0,1],orientationTime=0,motionTime=0,fireTimer=null,firePointer=null,screenLock=null;
const pops=[];let corpses=[];
const makeIdentity=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
let identity;try{identity=sessionStorage.dlIdentity||(sessionStorage.dlIdentity=makeIdentity())}catch{identity=makeIdentity()}
function notice(s){$('notice').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',4500)}
function show(id){for(const n of ['home','lobby','hud','controller','ending'])$(n).classList.toggle('hidden',n!==id)}
function tone(freq=120,duration=.08){if(!sound)return;try{audio||=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(35,audio.currentTime+duration);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
$('sound').onclick=()=>{sound=!sound;$('sound').textContent='Son : '+(sound?'on':'off');tone()};
$('fullscreen').onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>notice('Plein écran indisponible dans ce navigateur.'));
function newPlayer(id,conn=null){let slot=colors.findIndex((_,i)=>!players.some(p=>p.slot===i));return {id,conn,slot,x:.5,y:.5,ammo:12,reloadAt:0,score:0,lastShot:0,connected:true,calibrated:false}}
function roster(){ $('players').replaceChildren();for(let i=0;i<4;i++){const p=players.find(p=>p.slot===i),el=document.createElement('div');el.className='player';el.style.borderColor=colors[i];el.textContent='';const label=document.createElement('b');label.textContent='J'+(i+1);el.append(label,document.createTextNode(p?(p.connected?(p.calibrated?'Prêt !':'À calibrer'):'Déconnecté'):'Place libre'));$('players').append(el)}$('start').disabled=!players.some(p=>p.connected)}
function send(c,d){try{if(c?.open)c.send(d)}catch{}}
function status(p){send(p.conn,{type:'status',slot:p.slot,ammo:p.ammo,reloading:p.reloadAt>performance.now(),score:p.score,phase,health,wave})}
function closeNetwork(){stopFiring();clearInterval(netTimer);clearTimeout(joinTimer);peer?.destroy();peer=null;connection=null}
function networkError(e){notice('Connexion : '+(e.type==='peer-unavailable'?'salle introuvable. Vérifiez le code.':e.type==='browser-incompatible'?'WebRTC indisponible. Essayez Chrome ou un ordinateur branché en HDMI.':e.type||e.message));$('create').disabled=false}
function createRoom(){closeNetwork();host=true;local=false;players=[];room=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');$('create').disabled=true;notice('Création de la salle…');try{peer=new Peer('dl-zombie-'+room);peer.on('error',networkError);peer.on('disconnected',()=>{notice('Signal réseau interrompu. Reconnexion…');peer.reconnect()});peer.on('open',()=>{phase='lobby';show('lobby');$('roomCode').textContent=room;const url=new URL(location.href);url.search='?room='+room;const qr=qrcode(0,'M');qr.addData(url.href);qr.make();$('qr').innerHTML=qr.createImgTag(5,0);roster();$('create').disabled=false});peer.on('connection',c=>{let p=null;c.on('data',d=>{if(!d||typeof d!=='object')return;if(d.type==='hello'){if(typeof d.id!=='string'||d.id.length>80)return;const old=players.find(q=>q.id===d.id);if(old?.connected&&old.conn!==c){send(c,{type:'error',message:'Ce téléphone est déjà connecté.'});return}if(!old&&players.length>=4){send(c,{type:'error',message:'La salle est complète (4 joueurs).'});setTimeout(()=>c.close(),500);return}p=old||newPlayer(d.id,c);p.conn=c;p.connected=true;if(!old)players.push(p);send(c,{type:'welcome',slot:p.slot});status(p);roster()}else if(p){if(d.type==='aim'&&Number.isFinite(d.x)&&Number.isFinite(d.y)){p.x=clamp(d.x);p.y=clamp(d.y)}if(d.type==='calibrate'){p.x=.5;p.y=.5;p.calibrated=true;roster()}if(d.type==='fire')shoot(p);if(d.type==='reload')reload(p)}});c.on('close',()=>{if(p&&p.conn===c){p.connected=false;roster()}});c.on('error',()=>{if(p){p.connected=false;roster()}})});netTimer=setInterval(()=>players.forEach(status),200)}catch(e){networkError(e)}}
$('create').onclick=createRoom;
$('copy').onclick=async()=>{const u=new URL(location.href);u.search='?room='+room;try{await navigator.clipboard.writeText(u.href);notice('Lien copié.')}catch{notice(u.href)}};
$('joinForm').onsubmit=e=>{e.preventDefault();joinRoom($('code').value.trim().toUpperCase())};
function joinRoom(code){if(!/^[A-Z2-9]{6}$/.test(code)){notice('Entrez les 6 caractères du code.');return}closeNetwork();host=false;local=false;room=code;phase='controller';show('controller');document.body.classList.add('mobile');$('controllerState').textContent='Connexion à la salle '+room+'…';try{peer=new Peer();peer.on('error',networkError);peer.on('open',()=>{connection=peer.connect('dl-zombie-'+room,{reliable:true});connection.on('open',()=>send(connection,{type:'hello',id:identity}));connection.on('data',d=>{if(d.type==='welcome'){clearTimeout(joinTimer);$('playerLabel').textContent=`JOUEUR ${d.slot+1} / SALLE ${room}`;$('controller').style.setProperty('--player-color',colors[d.slot]);notice('Connecté. Calibrez votre visée.')}if(d.type==='error')notice(d.message);if(d.type==='status'){$('ammo').textContent=d.reloading?'RECHARGEMENT…':d.ammo+' / 12';$('controllerState').textContent=d.phase==='playing'?`Vague ${d.wave} · ${d.score} points · Barricade ${Math.ceil(d.health)}%`:d.phase==='ended'?'Partie terminée. Attendez la relance sur la télé.':'En attente du départ sur la télé…'}});connection.on('close',()=>{stopFiring();$('controllerState').textContent='Déconnecté. Touchez RECONNECTER.'});connection.on('error',networkError)});joinTimer=setTimeout(()=>notice('Pas de réponse. Vérifiez le code, le Wi-Fi et les droits d’accès au site.'),15000);netTimer=setInterval(()=>{if(sensors&&performance.now()-sensorTime>1200){stopFiring();$('sensorStatus').textContent='Capteurs interrompus. Revenez au jeu et recalibrez.';}send(connection,{type:'aim',...aim})},33)}catch(e){networkError(e)}}
$('reconnect').onclick=()=>joinRoom(room);

function applySensor(q){currentQ=q;sensorTime=performance.now();if(!sensors)return;
 $('sensorStatus').textContent=calibrated?'Visée gyroscopique active. Regardez la télé !':'Capteurs prêts. Pointez le centre et recalibrez.';
 if(baseQ){const a=aimFromQuaternion(currentQ,baseQ,+$('sensitivity').value);aim.x+=(a.x-aim.x)*.55;aim.y+=(a.y-aim.y)*.55;}
}
addEventListener('deviceorientation',e=>{if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;orientationTime=performance.now();gyroQ=orientationQuaternion(e);applySensor(gyroQ)});
// Browser orientation normally fuses gyro + accelerometer. If unavailable,
// integrate the gyroscope directly; recalibration resets its relative origin.
addEventListener('devicemotion',e=>{const now=performance.now(),dt=motionTime?Math.min((now-motionTime)/1000,.1):0;motionTime=now;
 if(now-orientationTime<500||!e.rotationRate||![e.rotationRate.alpha,e.rotationRate.beta,e.rotationRate.gamma].every(Number.isFinite))return;
 gyroQ=integrateGyro(gyroQ,e.rotationRate,dt);applySensor(gyroQ);
});
async function enableSensors(){try{
 if(!isSecureContext)throw Error('Les capteurs nécessitent HTTPS. Ouvrez le site GitHub Pages.');
 const Orientation=window.DeviceOrientationEvent,Motion=window.DeviceMotionEvent;
 if(!Orientation&&!Motion)throw Error('Ce navigateur ne fournit pas les capteurs. Essayez Chrome sur le téléphone.');
 const permissions=[];
 if(typeof Orientation?.requestPermission==='function')permissions.push(Orientation.requestPermission());
 if(typeof Motion?.requestPermission==='function')permissions.push(Motion.requestPermission());
 if((await Promise.all(permissions)).some(p=>p!=='granted'))throw Error('Autorisez les mouvements dans les réglages du navigateur, puis réessayez.');
 sensors=true;$('sensorStatus').textContent='Recherche du gyroscope…';
 $('enable').classList.add('hidden');$('readyHint').classList.remove('hidden');
 setTimeout(()=>{if(!currentQ||performance.now()-sensorTime>1200){sensors=false;$('enable').classList.remove('hidden');$('readyHint').classList.add('hidden');$('sensorStatus').textContent='Aucune donnée. Vérifiez les permissions de mouvement dans Chrome.';}},2500);
 try{screenLock=await navigator.wakeLock?.request('screen')}catch{}
 }catch(e){notice(e.message)}
}
$('enable').onclick=enableSensors;
function recalibrate(){stopFiring();
 if(!sensors||!currentQ||performance.now()-sensorTime>1200){notice('Activez les capteurs avant de recalibrer.');return}
 baseQ=[...currentQ];aim={x:.5,y:.5};calibrated=true;
 send(connection,{type:'calibrate'});send(connection,{type:'aim',...aim});
 $('calStatus').textContent='Visée recentrée ! Le bouton reste disponible en bas à droite.';
 navigator.vibrate?.(35);
}
$('calibrate').onpointerdown=e=>{e.preventDefault();e.stopPropagation();recalibrate()};
$('calibrate').onclick=e=>{e.stopPropagation();if(e.detail===0)recalibrate()};
function stopFiring(){clearInterval(fireTimer);fireTimer=null;firePointer=null;document.body.classList.remove('firing')}
function firePulse(){if(!connection?.open||!sensors||!calibrated||performance.now()-sensorTime>1200){stopFiring();return}send(connection,{type:'aim',...aim});send(connection,{type:'fire'});navigator.vibrate?.(12)}
$('controller').onpointerdown=e=>{
 if(e.target.closest('button,input,#controllerSettings'))return;
 e.preventDefault();if(firePointer!==null)return;
 if(!sensors){notice('Touchez « Activer ma manette » pour commencer.');return}
 if(!calibrated){notice('Pointez le centre de la télé et touchez « Recalibrer ».');return}
 if(performance.now()-sensorTime>1200){notice('Le gyroscope ne répond plus. Revenez au jeu et recalibrez.');return}
 firePointer=e.pointerId;$('controller').setPointerCapture(e.pointerId);document.body.classList.add('firing');firePulse();if(firePointer!==null)fireTimer=setInterval(firePulse,175);
};
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('controller').addEventListener(event,e=>{if(e.pointerId===firePointer)stopFiring()});
addEventListener('blur',stopFiring);addEventListener('pagehide',stopFiring);
addEventListener('visibilitychange',()=>{if(document.hidden)stopFiring();else if(sensors)navigator.wakeLock?.request('screen').then(lock=>screenLock=lock).catch(()=>{})});
addEventListener('orientationchange',()=>{stopFiring();baseQ=null;calibrated=false;notice('Orientation changée : pointez le centre et recalibrez.')});
$('settingsToggle').onclick=()=>{stopFiring();$('controllerSettings').classList.remove('hidden')};
$('closeSettings').onclick=()=>$('controllerSettings').classList.add('hidden');
$('reload').onclick=()=>send(connection,{type:'reload'});

function reload(p){if(p.ammo===12||p.reloadAt>performance.now())return;p.reloadAt=performance.now()+1200;status(p)}
function shoot(p){const now=performance.now();if(phase!=='playing'||paused||now-p.lastShot<150||p.reloadAt>now)return;if(!p.ammo){reload(p);return}p.lastShot=now;p.ammo--;tone(180);traces.push({x:p.x,y:p.y,life:.16,color:colors[p.slot]});const hits=zombies.map(z=>({z,hit:hitTarget({...z,sizeX:z.size*Math.min(W,H)*1.25/W,sizeY:z.size*Math.min(W,H)*1.25/H},p.x,p.y)})).filter(v=>v.hit).sort((a,b)=>b.z.depth-a.z.depth);if(hits.length){const {z,hit}=hits[0];z.hp-=hit;z.flash=.2;z.recoil=(Math.sign(z.x-.5)||1)*.028;z.depth=Math.max(0,z.depth-.018);for(let i=0;i<12;i++)particles.push({x:p.x,y:p.y,vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25,life:.5,color:hit===2?colors[p.slot]:'#78b872'});if(z.hp<=0){corpses.push(createRagdoll(z,W/H,{x:p.x,y:p.y}));zombies.splice(zombies.indexOf(z),1);p.score+=hit===2?150:100;kills++;pops.push({x:z.x,y:z.y,text:hit===2?'+150 Super !':'+100',life:1,color:colors[p.slot]});tone(400,.12)}}status(p)}
function begin(){if(!players.some(p=>p.connected))return;wave=0;kills=0;health=100;zombies=[];corpses=[];particles=[];pops.length=0;paused=false;phase='playing';document.body.classList.add('playing');show('hud');players.forEach(p=>{p.score=0;p.ammo=12;p.reloadAt=0});nextWave()}
function nextWave(){wave++;spawnLeft=5+wave*3;spawnTimer=1;intermission=0;$('banner').textContent='Vague '+String(wave).padStart(2,'0');setTimeout(()=>{if(phase==='playing'&&!paused)$('banner').textContent=''},2200)}
$('start').onclick=begin;$('again').onclick=begin;$('backLobby').onclick=()=>{phase='lobby';document.body.classList.remove('playing');show('lobby');roster()};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Reprendre':'Pause';$('banner').textContent=paused?'Petite pause !':''};
$('practice').onclick=()=>{closeNetwork();host=true;local=true;players=[newPlayer('mouse')];players[0].calibrated=true;begin();notice('Souris : viser et tirer. R : recharger. Échap : pause.')};
canvas.addEventListener('pointermove',()=>{});addEventListener('pointermove',e=>{if(local&&phase==='playing'){players[0].x=e.clientX/W;players[0].y=e.clientY/H}});addEventListener('pointerdown',e=>{if(local&&phase==='playing'&&!e.target.closest('button,a,input'))shoot(players[0])});
addEventListener('keydown',e=>{if(local&&e.code==='KeyR')reload(players[0]);if(e.code==='Escape'&&phase==='playing')$('pause').click()});
function update(dt){if(paused)return;if(phase==='playing'||phase==='ended')corpses=corpses.filter(r=>advanceRagdoll(r,dt));if(phase!=='playing')return;if(!players.some(p=>p.connected)){$('banner').textContent='RECONNECTEZ UN TÉLÉPHONE';return}if($('banner').textContent==='RECONNECTEZ UN TÉLÉPHONE')$('banner').textContent='';for(const p of players)if(p.reloadAt&&performance.now()>=p.reloadAt){p.ammo=12;p.reloadAt=0}spawnTimer-=dt;if(spawnLeft>0&&spawnTimer<=0){zombies.push({lane:.12+Math.random()*.76,depth:0,hp:wave>3?3:2,flash:0,seed:Math.random()*10,x:0,y:0,size:0});spawnLeft--;spawnTimer=Math.max(.35,1.2-wave*.06)}for(const z of zombies){z.depth+=dt*(.05+wave*.005);z.flash=Math.max(0,z.flash-dt);z.recoil=(z.recoil||0)*Math.exp(-dt*5);z.x=.5+(z.lane-.5)*(.25+z.depth*.9)+z.recoil;z.y=.51+z.depth*.15;z.size=.035+z.depth*.18;if(z.depth>=1){health=Math.max(0,health-12);z.hp=0;tone(50,.3)}}zombies=zombies.filter(z=>z.hp>0);if(!spawnLeft&&!zombies.length){intermission+=dt;$('banner').textContent='Bien joué, l’équipe !';if(intermission>3){players.forEach(p=>{p.ammo=12;p.reloadAt=0});nextWave()}}if(health<=0){phase='ended';show('ending');document.body.classList.remove('playing');$('result').textContent=`Vague ${wave} · ${kills} zombies éliminés · ${players.reduce((s,p)=>s+p.score,0)} points`}$('wave').textContent=String(wave).padStart(2,'0');$('health').textContent=Math.ceil(health)+'%';$('healthFill').style.width=health+'%';$('kills').textContent=kills;$('scores').replaceChildren();players.forEach(p=>{const el=document.createElement('span');el.style.color=colors[p.slot];el.textContent=`J${p.slot+1} ${p.connected?'':'(hors ligne)'} · ${p.score} PTS · ${p.reloadAt?'RECHARGE':p.ammo+'/12'}`;$('scores').append(el)})}
function background(){scenery(ctx,W,H,t,phase==='home'||phase==='lobby'||phase==='ended')}
function drawZombie(z){zombie(ctx,z,W,H,t)}
function render(now){const dt=Math.min((now-last)/1000,.05);last=now;t+=dt;update(dt);background();if(phase==='playing'||phase==='ended'){[...zombies.map(z=>({depth:z.depth,draw:()=>drawZombie(z)})),...corpses.map(r=>({depth:r.depth,draw:()=>drawRagdoll(ctx,r,H)}))].sort((a,b)=>a.depth-b.depth).forEach(item=>item.draw());blaster(ctx,W,H,'#ee9b7c');for(const p of players.filter(p=>p.connected)){const x=p.x*W,y=p.y*H;ctx.strokeStyle=colors[p.slot];ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,15,0,7);ctx.moveTo(x-24,y);ctx.lineTo(x-9,y);ctx.moveTo(x+9,y);ctx.lineTo(x+24,y);ctx.moveTo(x,y-24);ctx.lineTo(x,y-9);ctx.moveTo(x,y+9);ctx.lineTo(x,y+24);ctx.stroke();ctx.fillStyle=colors[p.slot];ctx.font='bold 14px Arial';ctx.fillText('J'+(p.slot+1),x+20,y-18)}for(const v of traces){v.life-=dt;ctx.strokeStyle=v.color;ctx.globalAlpha=Math.max(0,v.life/.16);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W*.5,H);ctx.lineTo(v.x*W,v.y*H);ctx.stroke()}ctx.globalAlpha=1;traces=traces.filter(v=>v.life>0);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.fillStyle=p.color;star(ctx,p.x*W,p.y*H,4+p.life*7,p.color,t+p.vx*20)}particles=particles.filter(p=>p.life>0)}for(const p of pops){p.life-=dt;p.y-=dt*.05;ctx.globalAlpha=Math.max(0,p.life);ctx.font='800 28px \"Baloo 2\",Arial';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.strokeText(p.text,p.x*W,p.y*H);ctx.fillStyle=p.color;ctx.fillText(p.text,p.x*W,p.y*H)}ctx.globalAlpha=1;ctx.textAlign='start';for(let i=pops.length-1;i>=0;i--)if(pops[i].life<=0)pops.splice(i,1);requestAnimationFrame(render)}
const param=new URLSearchParams(location.search).get('room');if(param)joinRoom(param.toUpperCase());requestAnimationFrame(render);
