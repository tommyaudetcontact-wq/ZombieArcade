import assert from 'node:assert/strict';
import {WEAPONS,BONUS_TYPES,DropDirector,activeWeapon,inBlast,menuTargetAt,PLAYER_COLORS,originForPlayer} from './dist/weapons.mjs';
import {run,sandbox,setNow} from './controller-test.mjs';
const director=new DropDirector();
for(let i=0;i<11;i++)assert.equal(director.onKill(100,false,()=>0),null,'no drop before twelve eliminations');
assert.equal(director.onKill(100,false,()=>0),'rapid');
for(let i=0;i<50;i++)assert.equal(director.onKill(110,false,()=>0),null,'45-second global cooldown');
assert.equal(director.onKill(150,true,()=>0),null,'no drop while an existing bonus is available/active');
assert.equal(director.onKill(150,false,()=>.9),null,'normal high random roll must not drop');
assert.equal(director.onKill(150,false,()=>0),'rapid');
assert.equal(activeWeapon({power:'minigun',powerUntil:10},9),WEAPONS.minigun);
assert.equal(activeWeapon({power:'minigun',powerUntil:10},10),WEAPONS.pistol);
assert.equal(inBlast({x:.5,y:.5,size:.1},.5,.5,.3,.34),true);
assert.equal(inBlast({x:.9,y:.9,size:.1},.1,.1,.3,.34),false);
assert.equal(PLAYER_COLORS[0],'#168dff');assert.equal(new Set(PLAYER_COLORS).size,4);
const target={};assert.equal(menuTargetAt([{element:target,visible:true,disabled:false,rect:{left:10,right:100,top:10,bottom:80}}],50,50),target);
assert.equal(menuTargetAt([{element:target,visible:false,disabled:false,rect:{left:10,right:100,top:10,bottom:80}}],50,50),null);
// Exercise real host shooting code, not a duplicate implementation.
setNow(10000);run("phase='playing';paused=false;players=[newPlayer('test')];players[0].slot=0;players[0].lastShot=-1000;players[0].power='shotgun';players[0].powerUntil=20;players[0].ammo=0;gameTime=1;zombies=[{x:.5,y:.5,size:.1,depth:.5,hp:3,seed:1},{x:.54,y:.52,size:.1,depth:.5,hp:3,seed:2}];shoot(players[0])");
assert.equal(run('zombies.length'),0,'shotgun clears multiple targets');
assert.equal(run('players[0].ammo'),0,'infinite weapons consume no ammo');
assert.equal(run('corpses.length'),2,'power-weapon kills retain ragdolls');
setNow(11000);run("players[0].power='grenade';players[0].lastShot=-1000;zombies=[{x:.5,y:.5,size:.1,depth:.5,hp:8,seed:1},{x:.7,y:.5,size:.1,depth:.5,hp:8,seed:2},{x:.95,y:.9,size:.1,depth:.5,hp:8,seed:3}];shoot(players[0])");
assert.equal(run('projectiles.length'),1,'grenade launches instead of an instant hitscan');
run('detonate(projectiles.pop())');assert.equal(run('zombies.length'),1,'grenade kills enemies in radius and spares distant enemies');
run("pickups=[{x:.5,y:.5,type:'minigun',until:30}];players[0].lastShot=-1000;shoot(players[0])");
assert.equal(run('players[0].power'),'minigun');assert.equal(run('pickups.length'),0,'shooting pickup equips once');
// Menu activation is restricted to J1, without spending ammunition.
let clicks=0;const button={disabled:false,getClientRects:()=>[{}],getBoundingClientRect:()=>({left:500,right:700,top:300,bottom:500}),click:()=>clicks++};
sandbox.document.querySelectorAll=()=>[button];setNow(20000);
run("phase='lobby';players[0].x=.5;players[0].y=.5;players[0].slot=1;shoot(players[0])");assert.equal(clicks,0);
run('players[0].slot=0;shoot(players[0])');assert.equal(clicks,1);
run('shoot(players[0])');assert.equal(clicks,1,'held fire does not rapidly repeat a menu click');
console.log('Bonus : rareté, temporisation, expiration, dégâts de zone, grenades, récupération et menus J1 : OK.');
sandbox.document.querySelectorAll=()=>[];
run("phase='playing';paused=false;players=[newPlayer('infinite-base')];zombies=[];pickups=[];traces=[];players[0].lastShot=-1000;");
for(let i=0;i<60;i++){setNow(30000+i*200);run('shoot(players[0])')}
assert.equal(run('traces.length'),60,'base weapon fires sixty times without any reload');
assert.equal(WEAPONS.pistol.infinite,true);
assert.equal(run("'reloadAt' in players[0]"),false,'reload state is removed');
console.log('Arme de base : 60 tirs consécutifs sans limite de balles ni rechargement : OK.');
run("players=[newPlayer('team1')];players.push(newPlayer('team2'));players.push(newPlayer('team3'));players.push(newPlayer('team4'));players[3].connected=false;gameTime=10;pickups=[{type:'flame',x:.5,y:.5}];awardPower(players[1],pickups[0]);");
assert.equal(run("players.every(p=>p.power==='flame'&&p.powerUntil===21)"),true,'all players, including disconnected ones, share the weapon and deadline');
assert.equal(run("newPlayer('late').power"),'flame','a player joining during the bonus inherits it');
run("health=50;pickups=[{type:'health',x:.5,y:.5}];awardPower(players[0],pickups[0]);");
assert.equal(run('health'),85,'health kit restores 35 team health');
assert.equal(run("players.every(p=>p.power==='flame'&&p.powerUntil===21)"),true,'healing does not replace the team weapon');
run("pickups=[{type:'health',x:.5,y:.5}];awardPower(players[0],pickups[0]);");assert.equal(run('health'),100,'healing is capped at maximum health');
run("gameTime=22");assert.equal(run("activeWeapon(newPlayer('late-expired'),gameTime)===WEAPONS.pistol"),true,'late join does not revive an expired bonus');
assert.equal(BONUS_TYPES.length,6);
for(let i=0;i<BONUS_TYPES.length;i++){const d=new DropDirector();for(let j=0;j<11;j++)d.onKill(100);let n=0;assert.equal(d.onKill(100,false,()=>n++===0?0:(i+.5)/6),BONUS_TYPES[i],'every bonus occupies an equal selection interval')}
console.log('Équipe : armes synchronisées, reconnexion, soins communs de 35 points et rareté identique des six bonus : OK.');
for(let count=1;count<=4;count++){const ps=Array.from({length:count},(_,slot)=>({id:'p'+slot,slot,connected:true}));for(let i=0;i<count;i++)assert.equal(originForPlayer(ps[i],ps).x,1-(i+.5)/count)}
assert.equal(originForPlayer({id:'solo',slot:0,connected:true},[{id:'solo',slot:0,connected:true}]).x,.5);
run("phase='playing';paused=false;players=[newPlayer('right')];players.push(newPlayer('left'));traces=[];pickups=[];zombies=[];gameTime=100;players.forEach(p=>{p.power=null;p.powerUntil=0;p.lastShot=-1000});shoot(players[0]);shoot(players[1]);");
assert.equal(run('traces[0].origin.x'),.75);assert.equal(run('traces[1].origin.x'),.25);
run("players[0].power='grenade';players[0].powerUntil=150;players[0].lastShot=-1000;shoot(players[0]);");assert.equal(run('projectiles.at(-1).origin.x'),.75);
run("players[1].connected=false;players[0].power=null;players[0].lastShot=-1000;shoot(players[0]);");assert.equal(run('traces.at(-1).origin.x'),.5,'remaining player recenters after a disconnect');
console.log('Départs de tirs : solo au centre, J1 à droite, positions 2/3/4 joueurs, grenades et reconnexion : OK.');
