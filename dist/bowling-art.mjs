// A quiet, elevated lane view: no avatar, no targeting reticle.
export function drawBowling(c,W,H,game,time,colors){
 c.fillStyle='#18343c';c.fillRect(0,0,W,H);
 const top=H*.24,bottom=H*.91,height=bottom-top,near=Math.min(W*.23,H*.32),far=near*.73;
 const project=(x,z,y=0)=>{const t=Math.max(0,Math.min(1,z/21));const half=near+(far-near)*t;return {x:W*.5+x/.75*half,y:bottom-t*height-y*H*.12,s:half/.75}};
 const strip=(a,b,color)=>{c.fillStyle=color;c.beginPath();for(const [i,[x,z]]of [[a,0],[b,0],[b,21],[a,21]].entries()){const p=project(x,z);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)}c.closePath();c.fill()};
 strip(-.78,.78,'#0c242b');strip(-.7,.7,'#526163');strip(-.56,.56,'#c29357');
 for(let i=0;i<28;i++)strip(-.525+i*.0375,-.525+(i+1)*.0375,['#ddb77b','#e5c38c','#d8b074','#e2bd83'][i%4]);
 c.strokeStyle='#aa804d55';c.lineWidth=1;for(let z=1;z<21;z+=1.8){const a=project(-.525,z),b=project(.525,z);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}
 const f=project(-.525,.3),g=project(.525,.3);c.strokeStyle='#f8ede0';c.lineWidth=3;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(g.x,g.y);c.stroke();
 for(let i=-3;i<=3;i++){const p=project(i*.125,4.6);c.fillStyle='#7d643e';c.beginPath();c.moveTo(p.x,p.y-5);c.lineTo(p.x-3,p.y+3);c.lineTo(p.x+3,p.y+3);c.fill()}
 c.font='700 13px Arial';c.textAlign='center';c.fillStyle='#9ab8bd';c.fillText('B O W L I N G',W*.5,top-18);
 for(const pin of [...(game?.pins||[])].sort((a,b)=>b.z-a.z)){
  const p=project(pin.x,pin.z),r=p.s*.058,h=p.s*.29;
  c.save();c.translate(p.x,p.y);c.fillStyle='#10242e35';c.beginPath();c.ellipse(r*.3,r*.3,r*1.3,r*.55,0,0,7);c.fill();
  if(pin.fallen)c.rotate(pin.tilt*(Math.sin(pin.angle)>=0?1:-1));
  c.fillStyle='#fffdf5';c.strokeStyle='#a8b4b5';c.lineWidth=1.2;c.beginPath();c.moveTo(-r,0);c.bezierCurveTo(-r*1.5,-h*.3,-r*.3,-h*.5,-r*.4,-h*.68);c.bezierCurveTo(-r*1.1,-h*1.06,r*1.1,-h*1.06,r*.4,-h*.68);c.bezierCurveTo(r*.3,-h*.5,r*1.5,-h*.3,r,0);c.closePath();c.fill();c.stroke();
  c.fillStyle='#dc4547';c.fillRect(-r*.46,-h*.65,r*.92,h*.065);c.fillRect(-r*.5,-h*.54,r,h*.055);c.restore();
 }
 const ball=game?.ball||((game?.state==='ready'||game?.state==='approach')?{x:0,z:.7,y:.108}:null);
 if(ball){const p=project(ball.x,ball.z,ball.y),r=p.s*.108;c.fillStyle='#122c3440';c.beginPath();c.ellipse(p.x+3,p.y+r*.35,r*1.05,r*.5,0,0,7);c.fill();const g=c.createRadialGradient(p.x-r*.35,p.y-r*.4,1,p.x,p.y,r);g.addColorStop(0,'#a4d7f0');g.addColorStop(.4,colors[game?.active?.slot||0]);g.addColorStop(1,'#153454');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();c.fillStyle='#132e42';for(const [x,y]of [[-.18,-.25],[.18,-.2],[0,.1]]){c.beginPath();c.arc(p.x+x*r,p.y+y*r,r*.095,0,7);c.fill()}}
 c.textAlign='start';
}
