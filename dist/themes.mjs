export const THEMES={
 family:{name:'Quartier cartoon',title:'Les voisins<br>sont des zombies !',intro:'Prenez vos téléphones, visez la télé<br>et sauvez le quartier en famille.',place:'Le quartier'},
 bunker:{name:'Bunker',title:'Tenez la ligne.<br>Jusqu’à l’aube.',intro:'Un bunker abandonné. Une horde qui approche.<br>Restez ensemble et résistez.',place:'La barricade'},
 orbital:{name:'Station orbitale',title:'Alerte à bord.<br>Défendez la station.',intro:'L’infection a traversé le sas.<br>Visez juste. Protégez votre escouade.',place:'Le bouclier'}
};
const poly=(c,p,color)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill()};
export function themeScenery(c,W,H,t,theme){
 if(theme==='bunker'){
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#141c25');g.addColorStop(.55,'#56605e');g.addColorStop(1,'#151e20');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='#cbd4ba';c.beginPath();c.arc(W*.79,H*.2,31,0,7);c.fill();
  for(let i=0;i<9;i++){const x=i*W/8,h=H*(.15+(Math.sin(i*19)+1)*.06);c.fillStyle=i%2?'#252d2f':'#303b3d';c.fillRect(x,H*.51-h,W*.14,h);c.fillStyle='#df8d5140';for(let j=0;j<3;j++)c.fillRect(x+19,H*.51-h+18+j*24,8,12)}
  c.fillStyle='#303a38';c.fillRect(0,H*.53,W,H*.47);poly(c,[[W*.4,H*.5],[W*.6,H*.5],[W*.94,H],[W*.06,H]],'#444d49');
  for(const side of [-1,1]){poly(c,[[W*(.5+side*.15),H*.5],[W*(.5+side*.35),H*.26],[W*(.5+side*.59),H*.16],[W*(.5+side*.59),H]],side<0?'#222d2e':'#283334');c.strokeStyle='#7b8174';c.lineWidth=4;c.beginPath();c.moveTo(W*(.5+side*.29),H*.42);c.lineTo(W*(.5+side*.54),H*.28);c.stroke();for(let j=0;j<4;j++){const y=H*(.49+j*.1),x=W*(.5+side*(.29+j*.045));c.fillStyle='#4e594b';c.beginPath();c.roundRect(x-50,y,100,27,12);c.fill();c.strokeStyle='#313a33';c.lineWidth=2;c.stroke()}}
  c.strokeStyle='#d49f5044';c.lineWidth=2;for(let i=0;i<7;i++){c.beginPath();c.moveTo(W*(.37+i*.04),H*.55);c.lineTo(W*(.07+i*.14),H);c.stroke()}
  for(let i=0;i<6;i++){const x=((i*.193+t*.008)%1)*W;c.fillStyle='#c3cbb80b';c.beginPath();c.ellipse(x,H*(.5+i*.055),W*.35,15+i*5,0,0,7);c.fill()}
  c.fillStyle='#ff7849';for(const x of [.12,.88]){c.shadowColor='#ff7849';c.shadowBlur=18;c.fillRect(W*x,H*.39,8,22)}c.shadowBlur=0;
 }else{
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#08152f');g.addColorStop(.55,'#184663');g.addColorStop(1,'#0d203a');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<85;i++){c.fillStyle=i%3?'#9ce7ff80':'#fff';c.fillRect((Math.sin(i*127.1)*.5+.5)*W,(Math.cos(i*39.7)*.5+.5)*H*.55,i%3?1:2,2)}
  c.strokeStyle='#9bd9fa';c.lineWidth=15;c.beginPath();c.ellipse(W*.72,H*.19,W*.2,H*.27,-.6,Math.PI*.25,Math.PI*1.7);c.stroke();c.strokeStyle='#55ffe9';c.lineWidth=3;c.stroke();
  const planet=c.createRadialGradient(W*.82,H*.28,1,W*.82,H*.28,H*.16);planet.addColorStop(0,'#c5e6fe');planet.addColorStop(.7,'#5da1ca');planet.addColorStop(1,'#173b68');c.fillStyle=planet;c.beginPath();c.arc(W*.82,H*.28,H*.14,0,7);c.fill();
  poly(c,[[0,H*.53],[W,H*.53],[W,H],[0,H]],'#254157');poly(c,[[W*.4,H*.49],[W*.6,H*.49],[W*.87,H],[W*.13,H]],'#3e5b70');
  for(const side of [-1,1]){poly(c,[[W*(.5+side*.18),H*.49],[W*(.5+side*.31),H*.05],[W*(.5+side*.6),0],[W*(.5+side*.6),H]],'#152c47');for(let i=0;i<5;i++){const d=i/5;c.strokeStyle='#4290b6';c.lineWidth=3;c.beginPath();c.moveTo(W*(.5+side*(.19+d*.3)),H*(.5-d*.38));c.lineTo(W*(.5+side*(.19+d*.3)),H);c.stroke()}c.strokeStyle='#72ffee';c.shadowColor='#42efff';c.shadowBlur=12;c.lineWidth=4;c.beginPath();c.moveTo(W*(.5+side*.1),H*.54);c.lineTo(W*(.5+side*.38),H);c.stroke();c.shadowBlur=0}
  for(let i=0;i<8;i++){const d=i/8,y=H*(.55+d*d*.45);c.strokeStyle='#7bd6f540';c.lineWidth=2;c.beginPath();c.moveTo(W*(.4-d*.28),y);c.lineTo(W*(.6+d*.28),y);c.stroke()}
 }
}
export function armoredZombie(c,z,W,H,t,theme){const s=z.size*Math.min(W,H)*1.25,x=z.x*W,y=z.y*H;c.save();c.translate(x,y);c.scale(s,s);c.rotate(Math.sin(t*4+z.seed)*.025);const sci=theme==='orbital',armor=sci?'#437f91':'#5b6651',dark=sci?'#183c55':'#303e34';
 c.fillStyle='#0004';c.beginPath();c.ellipse(0,1.57,.62,.12,0,0,7);c.fill();
 const rect=(x,y,w,h,color,r=.06)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.strokeStyle=dark;c.lineWidth=.025;c.stroke()};
 for(const side of [-1,1]){const step=Math.sin(t*4+z.seed+side)*.06;rect(side*.2-.12,.83,.24,.55+step,dark);rect(side*.23-.18,1.28+step,.38,.2,armor);c.save();c.translate(side*.33,.38);c.rotate(side*(-.5+Math.sin(t*4)*.08));rect(-.14,0,.28,.43,armor);rect(-.1,.32,.2,.42,sci?'#83afa0':'#87927b');rect(-.14,.66,.28,.14,dark);c.restore()}
 rect(-.38,.29,.76,.7,armor);rect(-.28,.37,.56,.34,dark);rect(-.21,.43,.42,.08,sci?'#79fff1':'#b1b89a',.02);for(const side of [-1,1])rect(side*.25-.08,.81,.16,.16,dark,.02);
 rect(-.46,-.43,.92,.8,z.flash?'#fff4be':sci?'#91b2a0':'#8b9e80',.16);rect(-.5,-.5,1,.27,dark,.12);rect(-.39,-.35,.78,.12,armor,.02);
 if(sci){rect(-.4,-.16,.8,.26,'#ebb95f',.08);rect(-.34,-.12,.66,.065,'#ffe6a0',.02);rect(-.2,.22,.4,.12,dark,.04)}else{for(const side of [-1,1]){c.fillStyle='#f6a24f';c.shadowColor='#ff7d27';c.shadowBlur=8;c.beginPath();c.ellipse(side*.2,-.02,.105,.07,0,0,7);c.fill()}c.shadowBlur=0;rect(-.24,.23,.48,.07,'#273a2d',.02);rect(-.07,.23,.08,.1,'#cbd4ba',.01)}c.restore()}
export function drawCursor(c,p,W,H,color){const x=p.x*W,y=p.y*H;c.save();c.lineJoin='round';c.lineCap='round';c.beginPath();c.arc(x,y,17,0,7);for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){c.moveTo(x+dx*10,y+dy*10);c.lineTo(x+dx*29,y+dy*29)}c.strokeStyle='#111723';c.lineWidth=10;c.stroke();c.strokeStyle='#fff';c.lineWidth=7;c.stroke();c.strokeStyle=color;c.lineWidth=4;c.stroke();c.fillStyle=color;c.beginPath();c.arc(x,y,3,0,7);c.fill();c.font='900 17px Nunito,Arial';c.textAlign='left';c.strokeStyle='#111723';c.lineWidth=5;c.strokeText('J'+(p.slot+1),x+25,y-24);c.fillStyle='#fff';c.fillText('J'+(p.slot+1),x+25,y-24);c.restore()}
