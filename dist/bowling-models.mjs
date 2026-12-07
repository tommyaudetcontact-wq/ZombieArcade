import * as T from './vendor/three.module.js';
// Reconstructed from art/bowling/reference.png. Metres; Y up; +Z down the lane.
export const PIN_PROFILE=[[.025,0],[.037,.008],[.049,.04],[.061,.095],[.06,.14],[.052,.18],[.036,.225],[.022,.26],[.02,.29],[.025,.32],[.028,.345],[.022,.37],[0,.381]];
let collarMaterial;
export function createPinModel(material,detail=32){
 const root=new T.Group();root.name='tenpin';
 const curve=new T.SplineCurve(PIN_PROFILE.map(([r,y])=>new T.Vector2(r,y)));
 const geometry=new T.LatheGeometry(curve.getPoints(detail<24?16:40),detail);geometry.scale(1.07,1,1.07);geometry.translate(0,-.145,0);
 const body=new T.Mesh(geometry,material||new T.MeshPhysicalMaterial({color:0xfff5df,roughness:.19,clearcoat:.6,clearcoatRoughness:.15}));body.name='body-assembly';root.add(body);
 const radiusAt=y=>{let i=1;while(i<PIN_PROFILE.length-1&&PIN_PROFILE[i][1]<y)i++;const [a,b]=[PIN_PROFILE[i-1],PIN_PROFILE[i]],f=(y-a[1])/(b[1]-a[1]);return (a[0]+(b[0]-a[0])*f)*1.07+.0003};
 const red=collarMaterial||=new T.MeshPhysicalMaterial({color:0xbc2028,roughness:.22,clearcoat:.5});
 for(const [id,y]of [['lower-collar',.265],['upper-collar',.292]]){const points=Array.from({length:5},(_,i)=>{const h=y+i*.003;return new T.Vector2(radiusAt(h),h-y)});const collar=new T.Mesh(new T.LatheGeometry(points,detail),red);collar.position.y=y-.145;collar.name=id;root.add(collar)}
 const base=new T.Mesh(new T.CylinderGeometry(.027,.025,.002,32),body.material);base.position.y=-.144;base.name='bearing-base';root.add(base);
 root.userData.sculptRuntime={pivot:[0,.145,0],collider:'compound-lathed-profile',parts:[body.name,'lower-collar','upper-collar','bearing-base'],source:'art/bowling/pin-spec.json'};
 const homes=root.children.map(m=>m.position.clone());root.userData.sculptRuntime.explode=amount=>root.children.forEach((m,i)=>m.position.copy(homes[i]).multiplyScalar(1+Math.max(0,amount)));
 root.userData.sculptRuntime.pick=raycaster=>raycaster.intersectObjects(root.children,false)[0]?.object.name||null;
 return root;
}
export function makeWoodTexture(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=1024;const c=canvas.getContext('2d');c.fillStyle='#d2a86a';c.fillRect(0,0,256,1024);
 for(let i=0;i<900;i++){const x=(Math.sin(i*12.9898)*43758.5453%1+1)%1*256;c.strokeStyle=i%3?'#9c713214':'#fff0cd25';c.lineWidth=i%4===0?2:1;c.beginPath();c.moveTo(x,0);for(let y=0;y<=1024;y+=32)c.lineTo(x+Math.sin(y*.008+i)*1.8,y);c.stroke()}
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,5);t.anisotropy=4;return t;
}
export function makeBallTexture(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d'),d=c.createImageData(512,256);
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){const u=x/512*Math.PI*2,v=y/256*Math.PI,px=Math.cos(u)*Math.sin(v),py=Math.cos(v),pz=Math.sin(u)*Math.sin(v),n=Math.sin(px*9+Math.sin(py*7+pz*5)*2+Math.sin(pz*14)*.6),f=Math.sin(n*3+py*3.5+Math.sin(px*9)*.7);const color=f>.67?[207,232,211]:f>.12?[27,176,183]:f>-.5?[16,92,170]:[12,33,91];const i=(y*512+x)*4;d.data.set([...color,255],i)}c.putImageData(d,0,0);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;
}
export function createBallModel(){
 const group=new T.Group();group.name='marbled-resin-ball';const geo=new T.SphereGeometry(.108,40,24);
 // Actual open finger sockets: discard cap triangles, then add recessed concave cups.
 const dirs=[new T.Vector3(-.22,.46,-1).normalize(),new T.Vector3(.25,.43,-1).normalize(),new T.Vector3(.02,-.2,-1).normalize()];
 const old=Array.from(geo.index.array),keep=[],v=new T.Vector3(),a=geo.attributes.position;
 for(let i=0;i<old.length;i+=3){v.set(0,0,0);for(let k=0;k<3;k++)v.add(new T.Vector3().fromBufferAttribute(a,old[i+k]));v.normalize();if(!dirs.some(d=>v.dot(d)>.989))keep.push(...old.slice(i,i+3))}geo.setIndex(keep);
 const ball=new T.Mesh(geo,new T.MeshPhysicalMaterial({map:makeBallTexture(),roughness:.16,metalness:.08,clearcoat:1,clearcoatRoughness:.12}));ball.name='resin-shell';group.add(ball);
 for(const [i,d]of dirs.entries()){const cup=new T.Mesh(new T.SphereGeometry(.015,16,10),new T.MeshStandardMaterial({color:0x061024,roughness:.4,side:T.BackSide}));cup.position.copy(d.clone().multiplyScalar(.103));cup.name='finger-socket-'+i;group.add(cup);const rim=new T.Mesh(new T.TorusGeometry(.013,.0012,6,20),new T.MeshStandardMaterial({color:0x5987ba,roughness:.2}));rim.position.copy(d.clone().multiplyScalar(.108));rim.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d);rim.name='socket-bevel-'+i;group.add(rim)}
 return group;
}
