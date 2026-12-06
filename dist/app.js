import {MusicPlayer} from './music.mjs?v=10';
import {ShotAudio,LoopAudio} from './shot-audio.mjs?v=10';
import {clamp,orientationQuaternion,aimFromQuaternion,integrateGyro,hitTarget} from './core.mjs?v=10';
import {scenery,zombie,star,blaster} from './art.mjs?v=10';
import {createRagdoll,advanceRagdoll,drawRagdoll} from './ragdoll.mjs?v=10';
import {WEAPONS,PICKUPS,PLAYER_COLORS,activeWeapon,inBlast,DropDirector,menuTargetAt,originForPlayer} from './weapons.mjs?v=10';
import {THEMES,themeScenery,armoredZombie,drawCursor} from './themes.mjs?v=10';
import {drawSpriteEnemy,drawSpriteCorpse,spriteRagdollJoints} from './sprite-models.mjs?v=10';
const $=id=>document.getElementById(id),colors=PLAYER_COLORS;
const canvas=$('world'),ctx=canvas.getContext('2d'),aimCanvas=$('aimOverlay'),aimCtx=aimCanvas.getContext('2d');let W=0,H=0,t=0,last=performance.now();
function resize(){W=innerWidth;H=innerHeight;canvas.width=W*devicePixelRatio;canvas.height=H*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);aimCanvas.width=canvas.width;aimCanvas.height=canvas.height;aimCtx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}addEventListener('resize',resize);resize();
let peer,connection,room='',host=false,local=false,phase='home',players=[],zombies=[],particles=[],traces=[],wave=0,kills=0,health=100,spawnLeft=0,spawnTimer=0,intermission=0,paused=false,sound=false,audio,musicPlayer,musicTrack='haunted',musicVolume=.65,effectsVolume=.3,shotAudio,flameAudio,grenadeLaunchAudio,grenadeExplosionAudio,shotgunAudio;
let aim={x:.5,y:.5},raw=null,base=null,sensors=false,sensorTime=0,calibrated=false,noticeTimer,netTimer,joinTimer;
let currentQ=null,baseQ=null,gyroQ=[0,0,0,1],orientationTime=0,motionTime=0,fireTimer=null,firePointer=null,screenLock=null;
const pops=[];let corpses=[],pickups=[],projectiles=[],effects=[],gameTime=0,dropDirector=new DropDirector(),theme='family',menuHover=null,mouseHeld=false;let teamPower={type:null,until:0};
try{const saved=localStorage.getItem('zombieTheme');if(THEMES[saved])theme=saved}catch{}
const makeIdentity=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
let identity;try{identity=sessionStorage.dlIdentity||(sessionStorage.dlIdentity=makeIdentity())}catch{identity=makeIdentity()}
function notice(s){$('notice').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',4500)}
function show(id){for(const n of ['home','lobby','hud','controller','ending'])$(n).classList.toggle('hidden',n!==id)}
function tone(freq=120,duration=.08){if(!sound)return;try{audio||=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(35,audio.currentTime+duration);g.gain.setValueAtTime(.045*effectsVolume*effectsVolume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
function prepareWeaponAudio(){const url=file=>new URL('./assets/audio/'+file,location.href).href;
 shotAudio||=new ShotAudio(url('standard-gunshot.mp3'),.35);flameAudio||=new LoopAudio(url('flamethrower-loop.wav'),.22);grenadeLaunchAudio||=new ShotAudio(url('grenade-launch.mp3'),.5);grenadeExplosionAudio||=new ShotAudio(url('grenade-explosion.mp3'),.35);shotgunAudio||=new ShotAudio(url('shotgun.wav'),.35);
 applyEffectsVolume();for(const bank of [shotAudio,flameAudio,grenadeLaunchAudio,grenadeExplosionAudio,shotgunAudio])bank.setEnabled(sound).catch(()=>notice('Un son ne peut pas être chargé. Réessayez le bouton Son.'));
}
$('sound').onclick=()=>{sound=!sound;updateAudioUI();prepareWeaponAudio();prepareMusic();musicPlayer.setEnabled(sound);tone()};
function applyEffectsVolume(){for(const [bank,base] of [[shotAudio,.35],[flameAudio,.22],[grenadeLaunchAudio,.5],[grenadeExplosionAudio,.35],[shotgunAudio,.35]])if(bank)bank.setVolume(base*effectsVolume*effectsVolume)}
function prepareMusic(){if(!musicPlayer)musicPlayer=new MusicPlayer(new URL('./assets/audio/',location.href).href,notice,id=>{musicTrack=id;updateAudioUI();saveAudioSettings()});musicPlayer.setVolume(musicVolume);musicPlayer.setTrack(musicTrack);musicPlayer.setPlaying(!paused&&phase!=='controller');}
function updateAudioUI(){$('sound').textContent='Son : '+(sound?'on':'off');$('mixerSound').textContent=sound?'Couper le son':'Activer le son';$('musicVolume').value=musicVolume;$('effectsVolume').value=effectsVolume;$('musicPercent').textContent=Math.round(musicVolume*100)+' %';$('effectsPercent').textContent=Math.round(effectsVolume*100)+' %';for(const id of ['haunted','shadow'])$('track-'+id).setAttribute('aria-pressed',String(musicTrack===id));}
function saveAudioSettings(){try{localStorage.setItem('zombieAudio',JSON.stringify({musicVolume,effectsVolume,musicTrack}))}catch{}}
function changeVolume(kind,value){if(kind==='music')musicVolume=clamp(value);else effectsVolume=clamp(value);applyEffectsVolume();musicPlayer?.setVolume(musicVolume);updateAudioUI();saveAudioSettings()}
function chooseMusic(id){musicTrack=id;prepareMusic();if(!sound)$('sound').click();else musicPlayer.setEnabled(true);updateAudioUI();saveAudioSettings()}
function initMixer(){try{const saved=JSON.parse(localStorage.getItem('zombieAudio')||'null');if(saved){if(Number.isFinite(saved.musicVolume))musicVolume=clamp(saved.musicVolume);if(Number.isFinite(saved.effectsVolume))effectsVolume=clamp(saved.effectsVolume);if(['haunted','shadow'].includes(saved.musicTrack))musicTrack=saved.musicTrack}}catch{}
 for(const id of ['mix','mixGame'])$(id).onclick=()=>$('audioMixer').classList.toggle('hidden');$('closeMixer').onclick=()=>$('audioMixer').classList.add('hidden');$('mixerSound').onclick=()=>$('sound').click();
 for(const id of ['haunted','shadow'])$('track-'+id).onclick=()=>chooseMusic(id);
 $('musicVolume').oninput=e=>changeVolume('music',+e.target.value);$('effectsVolume').oninput=e=>changeVolume('effects',+e.target.value);
 $('musicDown').onclick=()=>changeVolume('music',musicVolume-.05);$('musicUp').onclick=()=>changeVolume('music',musicVolume+.05);$('effectsDown').onclick=()=>changeVolume('effects',effectsVolume-.05);$('effectsUp').onclick=()=>changeVolume('effects',effectsVolume+.05);updateAudioUI();
}
function stopPlayerFire(p){flameAudio?.stopLoop(p.id);p.lastFlameAt=0}
function stopAllFlames(){flameAudio?.stopAll();for(const p of players)p.lastFlameAt=0}
function playWeaponSound(w,p){if(!sound)return;if(w===WEAPONS.pistol||w===WEAPONS.rapid){if(!shotAudio?.play())tone(180,.055)}else if(w===WEAPONS.flame){p.lastFlameAt=performance.now();flameAudio?.startLoop(p.id)}else if(w===WEAPONS.grenade){if(!grenadeLaunchAudio?.play())tone(150,.055)}else if(w===WEAPONS.shotgun){if(!shotgunAudio?.play())tone(100,.1)}else tone(130,.055)}
$('fullscreen').onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>notice('Plein écran indisponible dans ce navigateur.'));
function newPlayer(id,conn=null){let slot=colors.findIndex((_,i)=>!players.some(p=>p.slot===i));return {id,conn,slot,x:.5,y:.5,score:0,lastShot:0,connected:true,calibrated:false,power:teamPower.until>gameTime?teamPower.type:null,powerUntil:teamPower.until>gameTime?teamPower.until:0,lastMenuShot:-1000}}
function roster(){ $('players').replaceChildren();for(let i=0;i<4;i++){const p=players.find(p=>p.slot===i),el=document.createElement('div');el.className='player';el.style.borderColor=colors[i];el.textContent='';const label=document.createElement('b');label.textContent='J'+(i+1);el.append(label,document.createTextNode(p?(p.connected?(p.calibrated?'Prêt !':'À calibrer'):'Déconnecté'):'Place libre'));$('players').append(el)}$('start').disabled=!players.some(p=>p.connected)}
function send(c,d){try{if(c?.open)c.send(d)}catch{}}
function status(p){const w=activeWeapon(p,gameTime);send(p.conn,{type:'status',slot:p.slot,score:p.score,phase,health,wave,theme,weapon:w.name,infinite:true,bonus:w!==WEAPONS.pistol,seconds:Math.max(0,Math.ceil(p.powerUntil-gameTime)),menu:p.slot===0&&(phase==='lobby'||phase==='ended'||paused)})}
function closeNetwork(){stopFiring();stopAllFlames();clearInterval(netTimer);clearTimeout(joinTimer);peer?.destroy();peer=null;connection=null}
function networkError(e){notice('Connexion : '+(e.type==='peer-unavailable'?'salle introuvable. Vérifiez le code.':e.type==='browser-incompatible'?'WebRTC indisponible. Essayez Chrome ou un ordinateur branché en HDMI.':e.type||e.message));$('create').disabled=false}
function createRoom(){closeNetwork();host=true;local=false;players=[];teamPower={type:null,until:0};room=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');$('create').disabled=true;notice('Création de la salle…');try{peer=new Peer('dl-zombie-'+room);peer.on('error',networkError);peer.on('disconnected',()=>{notice('Signal réseau interrompu. Reconnexion…');peer.reconnect()});peer.on('open',()=>{phase='lobby';show('lobby');$('roomCode').textContent=room;const url=new URL(location.href);url.search='?room='+room;const qr=qrcode(0,'M');qr.addData(url.href);qr.make();$('qr').innerHTML=qr.createImgTag(5,0);roster();$('create').disabled=false});peer.on('connection',c=>{let p=null;c.on('data',d=>{if(!d||typeof d!=='object')return;if(d.type==='hello'){if(typeof d.id!=='string'||d.id.length>80)return;const old=players.find(q=>q.id===d.id);if(old?.connected&&old.conn!==c){send(c,{type:'error',message:'Ce téléphone est déjà connecté.'});return}if(!old&&players.length>=4){send(c,{type:'error',message:'La salle est complète (4 joueurs).'});setTimeout(()=>c.close(),500);return}p=old||newPlayer(d.id,c);p.conn=c;p.connected=true;if(!old)players.push(p);send(c,{type:'welcome',slot:p.slot});status(p);roster()}else if(p){if(d.type==='aim'&&Number.isFinite(d.x)&&Number.isFinite(d.y)){p.x=clamp(d.x);p.y=clamp(d.y)}if(d.type==='calibrate'){p.x=.5;p.y=.5;p.calibrated=true;roster()}if(d.type==='fire')shoot(p);if(d.type==='fire-stop')stopPlayerFire(p);}});c.on('close',()=>{if(p&&p.conn===c){p.connected=false;stopPlayerFire(p);roster()}});c.on('error',()=>{if(p){p.connected=false;stopPlayerFire(p);roster()}})});netTimer=setInterval(()=>players.forEach(status),200)}catch(e){networkError(e)}}
$('create').onclick=createRoom;
$('copy').onclick=async()=>{const u=new URL(location.href);u.search='?room='+room;try{await navigator.clipboard.writeText(u.href);notice('Lien copié.')}catch{notice(u.href)}};
$('joinForm').onsubmit=e=>{e.preventDefault();joinRoom($('code').value.trim().toUpperCase())};
function joinRoom(code){if(!/^[A-Z2-9]{6}$/.test(code)){notice('Entrez les 6 caractères du code.');return}closeNetwork();host=false;local=false;room=code;phase='controller';show('controller');document.body.classList.add('mobile');$('controllerState').textContent='Connexion à la salle '+room+'…';try{peer=new Peer();peer.on('error',networkError);peer.on('open',()=>{connection=peer.connect('dl-zombie-'+room,{reliable:true});connection.on('open',()=>send(connection,{type:'hello',id:identity}));connection.on('data',d=>{if(d.type==='welcome'){clearTimeout(joinTimer);$('playerLabel').textContent=`JOUEUR ${d.slot+1} / SALLE ${room}`;$('controller').style.setProperty('--player-color',colors[d.slot]);notice('Connecté. Calibrez votre visée.')}if(d.type==='error')notice(d.message);if(d.type==='status'){$('ammo').textContent=d.bonus?'∞ · '+d.weapon+' · '+d.seconds+'s':'∞ · Blaster';if(THEMES[d.theme]&&theme!==d.theme)setTheme(d.theme,false);$('controllerState').textContent=d.menu?'Joueur 1 : visez les boutons de la télé et tirez.':d.phase==='playing'?`Vague ${d.wave} · ${d.score} points · Barricade ${Math.ceil(d.health)}%`:d.phase==='ended'?'Partie terminée. Attendez la relance sur la télé.':'En attente du départ sur la télé…'}});connection.on('close',()=>{stopFiring();$('controllerState').textContent='Déconnecté. Touchez RECONNECTER.'});connection.on('error',networkError)});joinTimer=setTimeout(()=>notice('Pas de réponse. Vérifiez le code, le Wi-Fi et les droits d’accès au site.'),15000);netTimer=setInterval(()=>{if(sensors&&performance.now()-sensorTime>1200){stopFiring();$('sensorStatus').textContent='Capteurs interrompus. Revenez au jeu et recalibrez.';}send(connection,{type:'aim',...aim})},33)}catch(e){networkError(e)}}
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
function stopFiring(){if(firePointer!==null)send(connection,{type:'fire-stop'});clearInterval(fireTimer);fireTimer=null;firePointer=null;document.body.classList.remove('firing')}
function firePulse(){if(!connection?.open||!sensors||!calibrated||performance.now()-sensorTime>1200){stopFiring();return}send(connection,{type:'aim',...aim});send(connection,{type:'fire'});navigator.vibrate?.(12)}
$('controller').onpointerdown=e=>{
 if(e.target.closest('button,input,#controllerSettings'))return;
 e.preventDefault();if(firePointer!==null)return;
 if(!sensors){notice('Touchez « Activer ma manette » pour commencer.');return}
 if(!calibrated){notice('Pointez le centre de la télé et touchez « Recalibrer ».');return}
 if(performance.now()-sensorTime>1200){notice('Le gyroscope ne répond plus. Revenez au jeu et recalibrez.');return}
 firePointer=e.pointerId;$('controller').setPointerCapture(e.pointerId);document.body.classList.add('firing');firePulse();if(firePointer!==null)fireTimer=setInterval(firePulse,30);
};
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('controller').addEventListener(event,e=>{if(e.pointerId===firePointer)stopFiring()});
addEventListener('blur',stopFiring);addEventListener('pagehide',stopFiring);
addEventListener('visibilitychange',()=>{if(document.hidden)stopFiring();else if(sensors)navigator.wakeLock?.request('screen').then(lock=>screenLock=lock).catch(()=>{})});
addEventListener('orientationchange',()=>{stopFiring();baseQ=null;calibrated=false;notice('Orientation changée : pointez le centre et recalibrez.')});
$('settingsToggle').onclick=()=>{stopFiring();$('controllerSettings').classList.remove('hidden')};
$('closeSettings').onclick=()=>$('controllerSettings').classList.add('hidden');



function setTheme(id,persist=true){if(!THEMES[id])return;theme=id;document.body.dataset.theme=id;
 const cfg=THEMES[id];$('homeTitle').innerHTML=cfg.title;$('homeIntro').innerHTML=cfg.intro;$('placeLabel').textContent=cfg.place;
 document.querySelectorAll('[data-theme-choice]').forEach(b=>{const on=b.dataset.themeChoice===id;b.setAttribute('aria-pressed',String(on));b.classList.toggle('selected',on)});
 if(persist)try{localStorage.setItem('zombieTheme',id)}catch{}
}
function initThemes(){for(const id of ['homeThemes','lobbyThemes']){const parent=$(id);for(const [key,cfg] of Object.entries(THEMES)){const b=document.createElement('button');b.type='button';b.dataset.themeChoice=key;b.dataset.aimMenu='';b.className='theme-choice theme-'+key;b.innerHTML='<i></i><span>'+cfg.name+'</span>';b.onclick=()=>setTheme(key);parent.append(b)}}setTheme(theme,false)}
function availableMenuButtons(){return Array.from(document.querySelectorAll($('audioMixer').classList.contains('hidden')?'[data-aim-menu]':'#audioMixer [data-aim-menu]')).map(b=>({element:b,disabled:b.disabled,visible:!!b.getClientRects().length,rect:b.getBoundingClientRect()}))}
function aimMenu(p){if(p.slot!==0)return null;return menuTargetAt(availableMenuButtons(),p.x*W,p.y*H)}
function highlightMenu(){const p=players.find(p=>p.slot===0&&p.connected),next=p?aimMenu(p):null;if(menuHover!==next){menuHover?.classList.remove('aim-hover');next?.classList.add('aim-hover');menuHover=next}}
function tryMenuShot(p){const target=aimMenu(p);if(!target)return false;const now=performance.now();if(now-(p.lastMenuShot??-1000)>700){p.lastMenuShot=now;target.click();tone(650,.06)}return true}
function awardPower(p,drop){const item=PICKUPS[drop.type];if(!item||!pickups.includes(drop))return;pickups=pickups.filter(d=>d!==drop);
 if(drop.type==='health'){const before=health;health=Math.min(100,health+item.heal);pops.push({x:drop.x,y:drop.y,text:health>before?'Équipe : +'+(health-before)+' santé !':'Équipe : santé au maximum !',life:2.3,color:'#258556'});effects.push({kind:'heal',x:drop.x,y:drop.y,life:.8,maxLife:.8,color:item.color});}
 else{teamPower={type:drop.type,until:gameTime+item.duration};for(const q of players){q.power=teamPower.type;q.powerUntil=teamPower.until}pops.push({x:drop.x,y:drop.y,text:'Toute l’équipe : '+item.name+' !',life:2.3,color:colors[p.slot]});}
 tone(700,.2);players.forEach(status)
}
function damageZombie(z,p,damage,head=false,blast=false){if(z.hp<=0||!zombies.includes(z))return;z.hp-=damage;z.flash=.2;z.recoil=(Math.sign(z.x-.5)||1)*(blast?.07:.028);z.depth=Math.max(0,z.depth-(blast?.045:.018));
 for(let i=0;i<7;i++)particles.push({x:z.x,y:z.y,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,life:.5,color:colors[p.slot]});
 if(z.hp>0)return;const body=createRagdoll({...z,modelJoints:spriteRagdollJoints(theme)},W/H,{x:p.x,y:p.y});body.theme=theme;
 if(blast)for(const n of body.nodes){n.px=n.x-(n.x-n.px)*2;n.py=n.y-(n.y-n.py)*1.6}
 corpses.push(body);zombies.splice(zombies.indexOf(z),1);p.score+=head?150:100;kills++;pops.push({x:z.x,y:z.y,text:head?'+150 Super !':'+100',life:1,color:colors[p.slot]});
 const type=dropDirector.onKill(gameTime,pickups.length>0||players.some(q=>activeWeapon(q,gameTime)!==WEAPONS.pistol));
 if(type){pickups.push({type,x:clamp(z.x,.09,.91),y:clamp(z.y,.3,.72),until:gameTime+16});pops.push({x:z.x,y:z.y-.08,text:'Bonus rare ! Tirez dessus',life:2.5,color:'#9d5bee'});tone(850,.18)}
}
function detonate(g){effects.push({kind:'blast',x:g.x,y:g.y,life:.65,maxLife:.65,color:WEAPONS.grenade.color});if(sound&&!grenadeExplosionAudio?.play())tone(60,.2);for(const z of [...zombies])if(inBlast(z,g.x,g.y,.3,.34))damageZombie(z,g.player,12,false,true)}
function shoot(p){if(tryMenuShot(p))return;if(phase!=='playing'||paused)return;const now=performance.now(),w=activeWeapon(p,gameTime);if(now-p.lastShot<w.interval*1000)return;
 p.lastShot=now;playWeaponSound(w,p);
 const drop=pickups.find(d=>Math.hypot((p.x-d.x)*W,(p.y-d.y)*H)<Math.max(36,Math.min(W,H)*.055));if(drop){awardPower(p,drop);return}
 const kind=w===WEAPONS.pistol?'pistol':p.power,origin=originForPlayer(p,players);
 if(kind==='grenade'){projectiles.push({x:p.x,y:p.y,origin,player:p,age:0,duration:.34});status(p);return}
 effects.push({kind,x:p.x,y:p.y,origin,life:kind==='flame'?.22:.12,maxLife:kind==='flame'?.22:.12,color:w.color});
 if(kind==='shotgun'||kind==='flame'){for(const z of [...zombies])if(inBlast(z,p.x,p.y,w.radiusX,w.radiusY))damageZombie(z,p,w.damage,false,kind==='shotgun');}
 else {traces.push({x:p.x,y:p.y,origin,life:.12,color:colors[p.slot]});const hits=zombies.map(z=>({z,hit:hitTarget({...z,sizeX:z.size*Math.min(W,H)*1.25/W,sizeY:z.size*Math.min(W,H)*1.25/H},p.x,p.y)})).filter(v=>v.hit).sort((a,b)=>b.z.depth-a.z.depth);if(hits.length){const {z,hit}=hits[0];damageZombie(z,p,w.damage*(hit===2?2:1),hit===2)}}status(p)
}

function begin(){if(!players.some(p=>p.connected))return;$('audioMixer').classList.add('hidden');stopAllFlames();wave=0;kills=0;health=100;zombies=[];corpses=[];particles=[];pops.length=0;pickups=[];projectiles=[];effects=[];gameTime=0;dropDirector=new DropDirector();teamPower={type:null,until:0};paused=false;phase='playing';$('pauseMenu').classList.add('hidden');$('pause').textContent='Pause';document.body.classList.add('playing');show('hud');players.forEach(p=>{p.score=0;p.power=null;p.powerUntil=0;p.lastShot=-1000});nextWave()}
function nextWave(){wave++;spawnLeft=5+wave*3;spawnTimer=1;intermission=0;$('banner').textContent='Vague '+String(wave).padStart(2,'0');setTimeout(()=>{if(phase==='playing'&&!paused)$('banner').textContent=''},2200)}
$('start').onclick=begin;$('again').onclick=begin;$('backLobby').onclick=()=>{stopAllFlames();paused=false;$('pauseMenu').classList.add('hidden');phase='lobby';document.body.classList.remove('playing');show('lobby');roster()};
function togglePause(){paused=!paused;musicPlayer?.setPlaying(!paused);if(paused)stopAllFlames();$('pause').textContent=paused?'Reprendre':'Pause';$('pauseMenu').classList.toggle('hidden',!paused);$('banner').textContent=''}$('pause').onclick=togglePause;$('resume').onclick=()=>{if(paused)togglePause()};$('pauseLobby').onclick=()=>$('backLobby').click();
$('practice').onclick=()=>{closeNetwork();host=true;local=true;players=[newPlayer('mouse')];players[0].calibrated=true;begin();notice('Souris : maintenez le clic pour tirer. Munitions infinies. Échap : pause.')};
canvas.addEventListener('pointermove',()=>{});addEventListener('pointermove',e=>{if(local&&phase==='playing'){players[0].x=e.clientX/W;players[0].y=e.clientY/H}});addEventListener('pointerdown',e=>{if(local&&phase==='playing'&&!e.target.closest('button,a,input')){mouseHeld=true;shoot(players[0])}});
addEventListener('pointerup',()=>{mouseHeld=false;if(local)stopAllFlames()});addEventListener('blur',()=>{mouseHeld=false;stopFiring();stopAllFlames()});
addEventListener('keydown',e=>{if(e.code==='Escape'&&phase==='playing')$('pause').click()});

function update(dt){if(musicPlayer&&musicPlayer.playing===paused)musicPlayer.setPlaying(!paused&&phase!=='controller');for(const p of players)if(p.lastFlameAt&&(!p.connected||phase!=='playing'||paused||activeWeapon(p,gameTime)!==WEAPONS.flame||performance.now()-p.lastFlameAt>250))stopPlayerFire(p);highlightMenu();if(paused)return;if(phase==='playing'||phase==='ended')corpses=corpses.filter(r=>advanceRagdoll(r,dt));if(phase!=='playing')return;
 if(!players.some(p=>p.connected)){$('banner').textContent='Reconnectez un téléphone';return}if($('banner').textContent==='Reconnectez un téléphone')$('banner').textContent='';
 gameTime+=dt;pickups=pickups.filter(d=>gameTime<d.until);for(const g of [...projectiles]){g.age+=dt;if(g.age>=g.duration){detonate(g);projectiles.splice(projectiles.indexOf(g),1)}}
 for(const p of players){if(p.power&&gameTime>=p.powerUntil){p.power=null;status(p)}}
 if(mouseHeld&&local)shoot(players[0]);spawnTimer-=dt;if(spawnLeft>0&&spawnTimer<=0){zombies.push({lane:.12+Math.random()*.76,depth:0,hp:wave>3?3:2,flash:0,seed:Math.random()*10,x:0,y:0,size:0});spawnLeft--;spawnTimer=Math.max(.35,1.2-wave*.06)}
 for(const z of zombies){z.depth+=dt*(.05+wave*.005);z.flash=Math.max(0,z.flash-dt);z.recoil=(z.recoil||0)*Math.exp(-dt*5);z.x=.5+(z.lane-.5)*(.25+z.depth*.9)+z.recoil;z.y=.51+z.depth*.15;z.size=.035+z.depth*.18;if(z.depth>=1){health=Math.max(0,health-12);z.hp=0;tone(50,.3)}}zombies=zombies.filter(z=>z.hp>0);
 if(!spawnLeft&&!zombies.length){intermission+=dt;$('banner').textContent='Bien joué, l’équipe !';if(intermission>3){nextWave()}}
 if(health<=0){phase='ended';mouseHeld=false;stopAllFlames();show('ending');document.body.classList.remove('playing');$('result').textContent=`Vague ${wave} · ${kills} ennemis éliminés · ${players.reduce((s,p)=>s+p.score,0)} points`}
 $('wave').textContent=String(wave).padStart(2,'0');$('health').textContent=Math.ceil(health)+'%';$('healthFill').style.width=health+'%';$('kills').textContent=kills;$('scores').replaceChildren();
 players.forEach(p=>{const el=document.createElement('span'),w=activeWeapon(p,gameTime);el.style.borderColor=colors[p.slot];el.textContent=`J${p.slot+1} ${p.connected?'':'(hors ligne)'} · ${p.score} pts · ${w!==WEAPONS.pistol?w.name+' ∞ '+Math.ceil(p.powerUntil-gameTime)+'s':'Blaster ∞'}`;$('scores').append(el)})
}


function background(){if(theme==='family')scenery(ctx,W,H,t,false);else themeScenery(ctx,W,H,t,theme);if((phase==='home'||phase==='lobby')&&W>850)drawZombie({x:.81,y:.39,size:.21,seed:2,flash:0})}
function drawZombie(z){if(drawSpriteEnemy(ctx,z,W,H,t,theme))return;if(theme==='family')zombie(ctx,z,W,H,t);else armoredZombie(ctx,z,W,H,t,theme)}
function drawPickups(){for(const d of pickups){const w=PICKUPS[d.type],x=d.x*W,y=d.y*H+Math.sin(t*3)*7,r=Math.max(27,Math.min(W,H)*.04);ctx.save();ctx.translate(x,y);ctx.shadowColor=w.color;ctx.shadowBlur=25;ctx.fillStyle=w.color;ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(-r,-r,r*2,r*2,14);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.font='900 24px Nunito,Arial';ctx.textAlign='center';ctx.fillStyle='#111c32';ctx.fillText(w.symbol,0,8);ctx.font='900 15px Nunito,Arial';ctx.lineWidth=5;ctx.strokeStyle='#142032';ctx.strokeText(w.name,0,r+23);ctx.fillStyle='#fff';ctx.fillText(w.name,0,r+23);ctx.font='800 12px Nunito,Arial';ctx.strokeText('Tirez dessus !',0,r+41);ctx.fillText('Tirez dessus !',0,r+41);ctx.restore()}}
function drawEffects(dt){for(const e of effects){if(!paused)e.life-=dt;const age=1-e.life/e.maxLife,x=e.x*W,y=e.y*H;ctx.save();ctx.globalAlpha=Math.max(0,e.life/e.maxLife);if(e.kind==='heal'){ctx.strokeStyle='#68e5aa';ctx.lineWidth=7;ctx.beginPath();ctx.arc(x,y,20+age*100,0,7);ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(x-5,y-18,10,36);ctx.fillRect(x-18,y-5,36,10)}else if(e.kind==='blast'){const r=(.05+age*.3)*Math.min(W,H);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff7cc');g.addColorStop(.3,'#ffce62');g.addColorStop(.65,'#ff833288');g.addColorStop(1,'#ff833200');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.strokeStyle='#ffdc88';ctx.lineWidth=5;ctx.stroke()}else if(e.kind==='flame'){for(let i=0;i<12;i++){const f=(i+1)/12,r=(6+f*43)*(1+age*.3),ox=(e.origin?.x??.5)*W,oy=(e.origin?.y??1.04)*H,fx=ox+(x-ox)*f+Math.sin(i*17+t*10)*r*.35,fy=oy+(y-oy)*f;ctx.fillStyle=i%2?'#ffd05f':'#ff813f';ctx.beginPath();ctx.ellipse(fx,fy,r*.4,r*.7,Math.sin(i),0,7);ctx.fill()}}else if(e.kind==='shotgun'){ctx.strokeStyle='#ffefb0';ctx.lineWidth=3;for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo((e.origin?.x??.5)*W,(e.origin?.y??1.04)*H);ctx.lineTo(x+i*W*.028,y+Math.abs(i)*H*.014);ctx.stroke()}}ctx.restore()}effects=effects.filter(e=>e.life>0);
 for(const g of projectiles){const a=Math.min(1,g.age/g.duration),x=W*((g.origin?.x??.5)+(g.x-(g.origin?.x??.5))*a),y=H*((g.origin?.y??1.04)+(g.y-(g.origin?.y??1.04))*a)-Math.sin(a*Math.PI)*H*.22;ctx.save();ctx.translate(x,y);ctx.rotate(a*9);ctx.fillStyle='#91a76f';ctx.strokeStyle='#102139';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-10,-13,20,26,6);ctx.fill();ctx.stroke();ctx.fillStyle='#fff0b0';ctx.fillRect(-5,-19,10,7);ctx.restore()}
}
function render(now){const dt=Math.min((now-last)/1000,.05);last=now;if(!paused)t+=dt;update(dt);background();aimCtx.clearRect(0,0,W,H);
 if(phase==='playing'||phase==='ended'){
 [...zombies.map(z=>({depth:z.depth,draw:()=>drawZombie(z)})),...corpses.map(r=>({depth:r.depth,draw:()=>{if(!drawSpriteCorpse(ctx,r,H))drawRagdoll(ctx,r,H)}}))].sort((a,b)=>a.depth-b.depth).forEach(item=>item.draw());
 for(const p of players.filter(p=>p.connected)){const origin=originForPlayer(p,players),rotation=Math.atan2((p.x-origin.x)*W,(origin.y-p.y)*H);blaster(ctx,W,H,activeWeapon(p,gameTime).color,origin,rotation,Math.min(.18,.42/players.filter(p=>p.connected).length));}drawPickups();drawEffects(dt);
 for(const v of traces){if(!paused)v.life-=dt;ctx.strokeStyle=v.color;ctx.globalAlpha=Math.max(0,v.life/.12);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo((v.origin?.x??.5)*W,(v.origin?.y??1.04)*H);ctx.lineTo(v.x*W,v.y*H);ctx.stroke()}ctx.globalAlpha=1;traces=traces.filter(v=>v.life>0);
 for(const p of particles){if(!paused){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}star(ctx,p.x*W,p.y*H,4+p.life*7,p.color,t+p.vx*20)}particles=particles.filter(p=>p.life>0)
 }
 for(const p of pops){if(!paused){p.life-=dt;p.y-=dt*.05}ctx.globalAlpha=Math.min(1,Math.max(0,p.life));ctx.font='800 25px "Baloo 2",Arial';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.strokeText(p.text,p.x*W,p.y*H);ctx.fillStyle=p.color;ctx.fillText(p.text,p.x*W,p.y*H)}ctx.globalAlpha=1;ctx.textAlign='start';for(let i=pops.length-1;i>=0;i--)if(pops[i].life<=0)pops.splice(i,1);
 if(!document.body.classList.contains('mobile'))for(const p of players.filter(p=>p.connected))drawCursor(aimCtx,p,W,H,colors[p.slot]);requestAnimationFrame(render)
}
initThemes();initMixer();

const param=new URLSearchParams(location.search).get('room');if(param)joinRoom(param.toUpperCase());requestAnimationFrame(render);
