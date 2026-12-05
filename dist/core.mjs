export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const angleDelta=(v,b)=>(v-b+540)%360-180;
export function multiply(a,b){const [x,y,z,w]=a,[X,Y,Z,W]=b;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z]}
export function orientationQuaternion({alpha=0,beta=0,gamma=0}){const r=Math.PI/360,a=alpha*r,b=beta*r,g=gamma*r;return multiply(multiply([0,0,Math.sin(a),Math.cos(a)],[Math.sin(b),0,0,Math.cos(b)]),[0,Math.sin(g),0,Math.cos(g)])}
export function integrateGyro(q,rate,dt){const r=Math.PI/180,wx=(rate.beta||0)*r,wy=(rate.gamma||0)*r,wz=(rate.alpha||0)*r,mag=Math.hypot(wx,wy,wz);if(!mag)return q;const f=Math.sin(mag*dt/2)/mag;const n=multiply(q,[wx*f,wy*f,wz*f,Math.cos(mag*dt/2)]);const len=Math.hypot(...n);return n.map(v=>v/len)}
export function aimFromQuaternion(raw,base,sensitivity=1){const inv=[-base[0],-base[1],-base[2],base[3]],q=multiply(inv,raw);const v=multiply(multiply(q,[0,1,0,0]),[-q[0],-q[1],-q[2],q[3]]);const forward=Math.max(.2,v[1]);return {x:clamp(.5+v[0]/forward*.85*sensitivity),y:clamp(.5-v[2]/forward*1.05*sensitivity)}}
export function aimFromOrientation(raw,base,sensitivity=1){return aimFromQuaternion(orientationQuaternion(raw),orientationQuaternion(base),sensitivity)}
export function hitTarget(z,x,y){const dx=(x-z.x)/(z.sizeX||z.size),dy=(y-z.y)/(z.sizeY||z.size);return (dx/.34)**2+(dy/.42)**2<1?2:Math.abs(dx)<.4&&dy>.22&&dy<1.3?1:0}
