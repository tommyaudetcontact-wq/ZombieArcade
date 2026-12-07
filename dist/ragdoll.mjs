// Articulated 2D Verlet ragdoll, in screen-height units, fixed 120 Hz.
export const CORPSE_LIFETIME=3;
export function createRagdoll(z,aspect,impact={x:z.x,y:z.y},rng=Math.random){
 const s=z.size*Math.min(aspect,1)*1.25,x=z.x*aspect,y=z.y;
 const local=z.modelJoints||[[0,0],[0,.4],[-.28,.43],[.28,.43],[0,.93],[-.2,1.15],[.2,1.15],[-.23,1.43],[.23,1.43],[-.56,.68],[.56,.68],[-.65,.83],[.65,.83]];
 const direction=Math.sign(z.x-(impact.originX??.5))||(rng()<.5?-1:1),force=(impact.force??1)*(z.kind==='boss'?.72:1),twist=direction*(1.4+rng()*2.4)+(z.x-(impact.x??z.x))*10,up=.38+rng()*.21,side=direction*(.13+rng()*.2);
 const nodes=local.map(([lx,ly],i)=>{const nx=x+lx*s,ny=y+ly*s,vx=(side+twist*(.7-ly)*s+(rng()-.5)*.1)*force,vy=(-up+twist*lx*s+(rng()-.5)*.09-(i===0?.04:0))*force;return {x:nx,y:ny,px:nx-vx/120,py:ny-vy/120,rx:nx,ry:ny,r:s*(i===0?.29:i===4?.17:.08)}});
 const bones=[[0,1],[1,2],[1,3],[2,3],[1,4],[2,4],[3,4],[4,5],[4,6],[5,7],[6,8],[2,9],[9,11],[3,10],[10,12]];
 const links=bones.map(([a,b])=>({a,b,length:Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y)}));
 return {nodes,links,size:s,seed:z.seed,depth:z.depth,age:0,accumulator:0,floor:Math.min(.97,y+s*(Math.max(local[7][1],local[8][1])+.13)),aspect};
}
function fixedStep(r){const dt=1/120;
 for(const p of r.nodes){const vx=(p.x-p.px)*.995,vy=(p.y-p.py)*.995;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+1.55*dt*dt;}
 for(let pass=0;pass<8;pass++){
  for(const {a,b,length} of r.links){const p=r.nodes[a],q=r.nodes[b],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1,correction=(d-length)/d*.5;p.x+=dx*correction;p.y+=dy*correction;q.x-=dx*correction;q.y-=dy*correction;}
  for(const p of r.nodes){const floor=r.floor-p.r;if(p.y>floor){const vx=p.x-p.px,vy=p.y-p.py;p.y=floor;p.py=p.y+Math.max(0,vy)*.12;p.px=p.x-vx*.75;}p.x=Math.max(p.r,Math.min(r.aspect-p.r,p.x));}
 }
}
export function advanceRagdoll(r,dt){r.age+=dt;r.accumulator+=Math.min(dt,.1);let steps=0;while(r.accumulator>=1/120&&steps++<12){for(const p of r.nodes){p.rx=p.x;p.ry=p.y}fixedStep(r);r.accumulator-=1/120}return r.age<CORPSE_LIFETIME}
export function drawRagdoll(c,r,H){const a=Math.min(1,r.accumulator*120),points=r.nodes.map(p=>({x:(p.rx+(p.x-p.rx)*a)*H,y:(p.ry+(p.y-p.ry)*a)*H})),s=r.size*H,shirt=['#9273cd','#f29c62','#61b9c6'][Math.floor(r.seed)%3];
 c.save();c.globalAlpha=Math.min(1,(CORPSE_LIFETIME-r.age)/.22);const mid=points[4];c.fillStyle='#476f6830';c.beginPath();c.ellipse(mid.x,r.floor*H,s*.95,s*.09,0,0,7);c.fill();
 const bone=(a,b,color,width)=>{c.strokeStyle=color;c.lineWidth=s*width;c.lineCap='round';c.beginPath();c.moveTo(points[a].x,points[a].y);c.lineTo(points[b].x,points[b].y);c.stroke()};
 for(const [a,b] of [[4,5],[5,7],[4,6],[6,8]])bone(a,b,'#555b86',.2);
 for(const i of [7,8]){c.fillStyle='#fff7e8';c.beginPath();c.ellipse(points[i].x,points[i].y,s*.17,s*.1,0,0,7);c.fill()}
 bone(1,4,'#495271',.66);bone(1,4,shirt,.6);for(const [a,b] of [[2,9],[3,10]])bone(a,b,shirt,.22);for(const [a,b] of [[9,11],[10,12]])bone(a,b,'#91d489',.19);
 for(const i of [11,12]){c.fillStyle='#a2dd8f';c.beginPath();c.arc(points[i].x,points[i].y,s*.12,0,7);c.fill()}
 const head=points[0],neck=points[1],angle=Math.atan2(neck.y-head.y,neck.x-head.x)-Math.PI/2;
 c.translate(head.x,head.y);c.rotate(angle);c.scale(s,s);const fill=c.createLinearGradient(-.4,-.3,.4,.4);fill.addColorStop(0,'#b5e58a');fill.addColorStop(1,'#66bb80');c.fillStyle=fill;c.strokeStyle='#4d856b';c.lineWidth=.025;c.beginPath();c.roundRect(-.46,-.43,.92,.83,.23);c.fill();c.stroke();
 // Closed, dizzy eyes keep the impacts playful and blood-free.
 c.strokeStyle='#426a58';c.lineWidth=.035;c.lineCap='round';for(const side of [-1,1]){c.beginPath();c.moveTo(side*.2-.08,-.12);c.lineTo(side*.2+.08,-.02);c.moveTo(side*.2-.08,-.02);c.lineTo(side*.2+.08,-.12);c.stroke()}
 c.beginPath();c.moveTo(-.18,.22);c.quadraticCurveTo(0,.31,.2,.19);c.stroke();c.fillStyle='#fff8df';c.fillRect(.02,.24,.09,.09);c.fillStyle='#ffdc85';c.beginPath();c.roundRect(-.47,-.43,.94,.1,.03);c.fill();c.restore();
}
