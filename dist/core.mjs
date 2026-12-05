export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const angleDelta=(v,b)=>(v-b+540)%360-180;
export function aimFromOrientation(raw,base,sensitivity=1){return {x:clamp(.5-angleDelta(raw.alpha,base.alpha)/60*sensitivity),y:clamp(.5-(raw.beta-base.beta)/45*sensitivity)}}
export function hitTarget(z,x,y){const dx=(x-z.x)/(z.sizeX||z.size),dy=(y-z.y)/(z.sizeY||z.size);return (dx/.34)**2+(dy/.42)**2<1?2:Math.abs(dx)<.4&&dy>.22&&dy<1.3?1:0}
