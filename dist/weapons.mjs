export const PLAYER_COLORS=['#168dff','#ff45a0','#a16bff','#ff8733'];
export function originForPlayer(player,players){const active=players.filter(p=>p.connected).sort((a,b)=>a.slot-b.slot);const index=active.findIndex(p=>p.id===player.id);return {x:index<0?.5:1-(index+.5)/active.length,y:1.04}}
export const WEAPONS={
 pistol:{name:'Blaster',symbol:'',interval:.175,damage:1,infinite:true,color:'#e49b76'},
 rapid:{name:'Tir turbo',symbol:'∞',interval:.085,damage:2,infinite:true,duration:16,color:'#45bfff'},
 flame:{name:'Lance-flammes',symbol:'F',interval:.1,damage:1.3,infinite:true,duration:11,color:'#ff813f',radiusX:.12,radiusY:.18},
 shotgun:{name:'Méga shotgun',symbol:'SG',interval:.36,damage:6,infinite:true,duration:13,color:'#e970e8',radiusX:.12,radiusY:.15},
 minigun:{name:'Minigun',symbol:'MG',interval:.06,damage:3,infinite:true,duration:12,color:'#67dfb8'},
 grenade:{name:'Lance-grenades',symbol:'GL',interval:.42,damage:12,infinite:true,duration:11,color:'#ffbc52',radiusX:.3,radiusY:.34}
};
export const PICKUPS={...WEAPONS,health:{name:'Trousse de soins',symbol:'+',color:'#6fe3a1',heal:35}};
export const BONUS_TYPES=[...Object.keys(WEAPONS).filter(k=>k!=='pistol'),'health'];
export function activeWeapon(p,time){return p.power&&time<p.powerUntil?WEAPONS[p.power]:WEAPONS.pistol}
export function inBlast(z,x,y,rx,ry){return ((z.x-x)/rx)**2+((z.y+z.size*.3-y)/ry)**2<=1}
export class DropDirector{
 constructor(){this.sinceDrop=0;this.lastDrop=-45;this.total=0}
 onKill(time,busy=false,rng=Math.random){this.total++;this.sinceDrop++;if(this.total<8||this.sinceDrop<12||time-this.lastDrop<45||busy)return null;if(rng()>=.045)return null;this.sinceDrop=0;this.lastDrop=time;return BONUS_TYPES[Math.min(BONUS_TYPES.length-1,Math.floor(rng()*BONUS_TYPES.length))]}
}
export function menuTargetAt(buttons,x,y){return buttons.find(b=>!b.disabled&&b.visible&&x>=b.rect.left&&x<=b.rect.right&&y>=b.rect.top&&y<=b.rect.bottom)?.element||null}
