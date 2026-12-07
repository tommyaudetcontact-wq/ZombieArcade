// Articulated 2D models authored from assets/enemy-atlas.png.
// Source polygons, pivots and proportions are explicit reconstruction data.
const atlas=new Image();atlas.src=new URL('./assets/enemy-atlas.png',import.meta.url).href;
let hitAtlas;
function hitTexture(){if(!hitAtlas){hitAtlas=document.createElement('canvas');hitAtlas.width=atlas.width;hitAtlas.height=atlas.height;const c=hitAtlas.getContext('2d');c.drawImage(atlas,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(255,40,35,.32)';c.fillRect(0,0,hitAtlas.width,hitAtlas.height)}return hitAtlas}
const COL=1754/3;
const specs={
 family:{column:0,head:[292,218],neck:[292,392],hip:[292,575],shoulders:[[213,414],[373,414]],elbows:[[158,501],[428,501]],hands:[[128,589],[458,589]],knees:[[235,691],[349,691]],feet:[[214,817],[371,817]],headBox:[137,44,310,331],torso:[[211,370],[374,370],[388,576],[199,576]],leftUpper:[[202,391],[234,437],[178,528],[127,489]],leftLower:[[127,484],[181,512],[188,605],[143,648],[76,626],[75,552]],leftThigh:[[205,565],[293,571],[283,706],[171,706]],leftShin:[[171,691],[283,691],[287,871],[139,871]]},
 bunker:{column:1,head:[292,179],neck:[292,317],hip:[292,540],shoulders:[[202,338],[382,338]],elbows:[[143,451],[442,451]],hands:[[111,578],[474,578]],knees:[[231,663],[352,663]],feet:[[218,818],[366,818]],headBox:[155,35,274,282],torso:[[204,296],[381,296],[420,547],[164,547]],leftUpper:[[189,313],[231,360],[166,480],[105,443]],leftLower:[[106,436],[169,463],[164,594],[134,641],[52,634],[48,546]],leftThigh:[[192,526],[293,528],[282,689],[164,689]],leftShin:[[164,659],[282,659],[284,875],[125,875]]},
 orbital:{column:2,head:[292,161],neck:[292,294],hip:[292,492],shoulders:[[182,315],[402,315]],elbows:[[131,434],[453,434]],hands:[[104,573],[480,573]],knees:[[222,642],[362,642]],feet:[[206,818],[378,818]],headBox:[155,28,283,255],torso:[[184,279],[401,279],[389,500],[196,500]],leftUpper:[[147,280],[232,293],[173,465],[83,445]],leftLower:[[80,423],[177,452],[161,586],[117,643],[34,627],[32,541]],leftThigh:[[190,476],[293,477],[275,666],[145,666]],leftShin:[[142,626],[275,628],[284,879],[108,879]]}
};
const mirror=points=>points.map(([x,y])=>[584-x,y]);
function paintPart(c,spec,poly,pivot,dx,dy,angle=0,scale=1){c.save();c.translate(dx,dy);c.rotate(angle);c.scale(.0025*scale,.0025*scale);c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x-pivot[0],y-pivot[1]):c.moveTo(x-pivot[0],y-pivot[1]));c.closePath();c.clip();c.drawImage(atlas,spec.column*COL,0,COL,897,-pivot[0],-pivot[1],COL,897);c.restore()}
function bonePart(c,spec,poly,a,b,A,B){const sourceAngle=Math.atan2(b[1]-a[1],b[0]-a[0]),destAngle=Math.atan2(B.y-A.y,B.x-A.x),len=Math.hypot(b[0]-a[0],b[1]-a[1])*.0025;paintPart(c,spec,poly,a,A.x,A.y,destAngle-sourceAngle,Math.hypot(B.x-A.x,B.y-A.y)/len)}
function poseModel(c,points,theme){const spec=specs[theme]||specs.family;
 // Legs and arms first, torso hides their attachment seams, head comes last.
 for(let side=0;side<2;side++){
  const map=poly=>side?mirror(poly):poly,k=side?6:5,f=side?8:7,shoulder=side?3:2,elbow=side?10:9,hand=side?12:11;
  const hip=spec.hip;
  bonePart(c,spec,map(spec.leftThigh),hip,spec.knees[side],points[4],points[k]);
  bonePart(c,spec,map(spec.leftShin),spec.knees[side],spec.feet[side],points[k],points[f]);
  bonePart(c,spec,map(spec.leftUpper),spec.shoulders[side],spec.elbows[side],points[shoulder],points[elbow]);
  bonePart(c,spec,map(spec.leftLower),spec.elbows[side],spec.hands[side],points[elbow],points[hand]);
 }
 bonePart(c,spec,spec.torso,spec.neck,spec.hip,points[1],points[4]);
 const [x,y,w,h]=spec.headBox,headPoly=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],angle=Math.atan2(points[1].y-points[0].y,points[1].x-points[0].x)-Math.PI/2;
 paintPart(c,spec,headPoly,spec.head,points[0].x,points[0].y,angle);
}
export function spriteRagdollJoints(theme){const s=specs[theme]||specs.family;return [s.head,s.neck,...s.shoulders,s.hip,...s.knees,...s.feet,...s.elbows,...s.hands].map(([x,y])=>[(x-s.head[0])*.0025,(y-s.head[1])*.0025])}
export function drawSpriteEnemy(c,z,W,H,time,theme){if(!atlas.complete||!atlas.naturalWidth)return false;const spec=specs[theme]||specs.family,s=z.size*Math.min(W,H)*1.25,bob=Math.sin(time*4+z.seed);
 c.save();c.translate(z.x*W,z.y*H);c.scale(s,s);c.fillStyle='#10252d26';c.beginPath();c.ellipse(0,(865-spec.head[1])*.0025,.61,.1,0,0,7);c.fill();c.rotate(bob*.025);c.translate(0,-Math.abs(bob)*.025);c.scale(1+Math.abs(bob)*.012,1-Math.abs(bob)*.008);c.drawImage(z.flash>0?hitTexture():atlas,spec.column*COL,0,COL,897,-spec.head[0]*.0025,-spec.head[1]*.0025,COL*.0025,897*.0025);c.restore();return true}
export function drawSpriteCorpse(c,r,H){if(!atlas.complete||!atlas.naturalWidth)return false;const alpha=Math.min(1,r.accumulator*120),s=r.size,p=r.nodes.map(n=>({x:(n.rx+(n.x-n.rx)*alpha)/s,y:(n.ry+(n.y-n.ry)*alpha)/s}));c.save();c.globalAlpha=Math.min(1,Math.max(0,(3-r.age)/.22));c.scale(s*H,s*H);poseModel(c,p,r.theme||'family');c.restore();return true}
export const MODEL_SPECS=specs;
