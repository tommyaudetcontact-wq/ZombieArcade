import {BOWLING_DIMENSIONS as D} from './bowling-dimensions.mjs';
import * as T from './vendor/three.module.js';
import {createPinModel,createBallModel,makeWoodTexture} from './bowling-models.mjs';
export class BowlingView{
 constructor(canvas){
  this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});this.ratio=Math.min(devicePixelRatio||1,1.5);this.renderer.setPixelRatio(this.ratio);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;
  this.scene=new T.Scene();this.scene.background=new T.Color('#111c22');this.scene.fog=new T.Fog('#18252a',22,42);this.camera=new T.PerspectiveCamera(48,1,.03,65);this.camera.position.set(.18,1.5,-3.6);this.target=new T.Vector3(0,.35,9);this.smoothTarget=this.target.clone();this.pose=new T.Vector3(.24,.55,-.75);this.frameTimes=[];this.lastTime=0;this.lowFrames=0;
  this.scene.add(new T.HemisphereLight(0xffead1,0x263746,1.15));const key=new T.DirectionalLight(0xffedd5,2.2);key.position.set(-3,6,-1);this.scene.add(key);const fill=new T.DirectionalLight(0x94e9f1,.35);fill.position.set(4,2,17);this.scene.add(fill);
  const envScene=new T.Scene();envScene.background=new T.Color('#5e6268');for(const [x,y,z,w,h,color]of [[0,5,2,4,9,'#fff2d9'],[-4,2,0,2,5,'#ffdc99'],[4,3,0,2,4,'#b3f0ff']]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envScene.add(m)}const pmrem=new T.PMREMGenerator(this.renderer);this.environment=pmrem.fromScene(envScene,.08);this.scene.environment=this.environment.texture;pmrem.dispose();
  // Physics/input X is player-right. A camera facing +Z otherwise displays it left.
  
  this.makeAlley();this.batchArchitecture();this.scene.scale.x=-1;this.pinTemplate=createPinModel();this.pins=Array.from({length:10},()=>{const p=this.pinTemplate.clone();this.scene.add(p);return p});this.ball=createBallModel();this.scene.add(this.ball);this.qAxis=new T.Vector3();this.qDelta=new T.Quaternion();this.lastBall=null;
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true});this.canvas.addEventListener('webglcontextrestored',()=>{this.lost=false});
 }
 box(w,h,d,x,y,z,mat){let geometry;if(Math.min(w,h,d)>.16&&h<1){const r=Math.min(.055,w*.1,h*.12,d*.1),shape=new T.Shape();shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);geometry=new T.ExtrudeGeometry(shape,{depth:d-2*r,bevelEnabled:true,bevelSize:r*.5,bevelThickness:r,bevelSegments:3,steps:1,curveSegments:4});geometry.translate(0,0,-d/2+r)}else geometry=new T.BoxGeometry(w,h,d);const mesh=new T.Mesh(geometry,mat);mesh.position.set(x,y,z);this.scene.add(mesh);return mesh}
 batchArchitecture(){this.scene.updateMatrixWorld(true);const groups=new Map();this.scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent){if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(o)}});for(const [material,meshes]of groups){if(meshes.length<2)continue;const parts=meshes.map(m=>{const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone());g.applyMatrix4(m.matrixWorld);return g}),merged=new T.BufferGeometry();for(const key of ['position','normal','uv']){if(parts.some(g=>!g.attributes[key]))continue;const arrays=parts.map(g=>g.attributes[key].array),data=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));let offset=0;for(const a of arrays){data.set(a,offset);offset+=a.length}merged.setAttribute(key,new T.BufferAttribute(data,parts[0].attributes[key].itemSize))}const mesh=new T.Mesh(merged,material);mesh.name='batched-architecture';this.scene.add(mesh);for(const m of meshes)m.removeFromParent();for(const g of parts)g.dispose()}}
 makeAlley(){
  const mat=(color,roughness=.6,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});const walnut=mat('#573b2c',.45),dark=mat('#15252b'),brass=mat('#bf995a',.25,.65),teal=mat('#1d5660',.85),ivory=mat('#d7c6a0');walnut.map=makeWoodTexture();walnut.map.repeat.set(5,1);const glow=new T.MeshBasicMaterial({color:'#ffd999'}),cyan=new T.MeshBasicMaterial({color:'#69dcd8'});
  this.box(13,.2,30,0,-.22,9,dark);this.box(13,4,.2,0,1.9,21.2,walnut);this.box(.15,4,28,-6,1.9,8,walnut);this.box(.15,4,28,6,1.9,8,walnut);this.box(13,.15,28,0,4,8,mat('#232a2b'));
  const wood=makeWoodTexture(),geom=new T.BoxGeometry(D.laneWidth/D.boards,.08,D.pinDeckEnd+D.approachLength),material=new T.MeshStandardMaterial({map:wood,roughness:.25,metalness:.05});const boards=new T.InstancedMesh(geom,material,D.boards*3),dummy=new T.Object3D();let i=0;
  for(const lane of [-2.2,0,2.2]){
   for(let b=0;b<D.boards;b++){dummy.position.set(lane-D.laneWidth/2+(b+.5)*D.laneWidth/D.boards,-.045,(D.pinDeckEnd-D.approachLength)/2);dummy.updateMatrix();boards.setMatrixAt(i,dummy.matrix);boards.setColorAt(i++,new T.Color().setHSL(.105,.4,.72+(b%4)*.025))}
   for(const side of [-1,1]){const gutter=new T.Mesh(new T.CylinderGeometry(D.gutterWidth/2,D.gutterWidth/2,D.pinDeckEnd+D.approachLength,12,1,true,0,Math.PI),mat('#40494a',.22,.65));gutter.rotation.x=Math.PI/2;gutter.rotation.z=Math.PI;gutter.position.set(lane+side*(D.laneWidth/2+D.gutterWidth/2),-.025,(D.pinDeckEnd-D.approachLength)/2);this.scene.add(gutter);this.box(.035,.1,23,lane+side*.81,.015,9,brass);this.box(.012,.007,22,lane+side*.8,.07,9,cyan)}
   this.box(1.75,.75,.6,lane,.34,20.2,dark);this.box(1.7,.04,.08,lane,.75,19.89,brass);this.box(1.5,.018,.025,lane,.7,19.84,cyan);this.box(D.laneWidth,.002,.025,lane,.002,0,ivory);
   for(let a=-3;a<=3;a++){const shape=new T.Shape();shape.moveTo(-.018,0);shape.lineTo(.018,0);shape.lineTo(0,.07);shape.closePath();const arrow=new T.Mesh(new T.ShapeGeometry(shape),mat('#68492e'));arrow.rotation.x=-Math.PI/2;arrow.position.set(lane+a*.125,.002,4.65);this.scene.add(arrow)}
   if(lane!==0)for(let row=0;row<4;row++)for(let j=0;j<=row;j++){const p=createPinModel(ivory,12);p.position.set(lane+(j-row/2)*D.pinSpacing,.145,D.headPinDistance+row*D.pinSpacing*Math.sqrt(3)/2);this.scene.add(p)}
  }this.scene.add(boards);
  // Repeated wall battens and suspended fixtures, kept as simple shared materials.
  for(let x=-5.7;x<=5.7;x+=.32)this.box(.035,3.6,.035,x,1.9,21.05,brass);
  for(let k=-4;k<=4;k++){const h=1.9-Math.abs(k)*.23;this.box(.52,h,.12,k*.55,1+h/2,20.9,ivory);this.box(.54,.02,.16,k*.55,1+h,20.8,brass)}
  for(let z=-1;z<20;z+=4.5){this.box(7,.055,.14,0,3.4,z,brass);this.box(6.85,.012,.12,0,3.365,z,glow);for(const x of [-2.8,2.8])this.box(.012,.6,.012,x,3.7,z,brass)}
  for(const x of [-4.5,4.5])for(const z of [-.7,3,7]){this.box(1,.4,1.9,x,.23,z,teal);this.box(.18,.65,1.9,x+Math.sign(x)*.5,.48,z,teal);for(let k=0;k<6;k++)this.box(.018,.12,1.8,x-.4+k*.16,.45,z,walnut);this.box(.9,.04,1.7,x,.04,z,brass)}
  const glass=new T.MeshBasicMaterial({color:'#3c7382'}),leafMat=mat('#386a46',.7);
  for(const side of [-1,1])for(const z of [1.5,7.5,13.5]){
   const arch=new T.Shape();arch.moveTo(-.7,-1.1);arch.lineTo(-.7,.45);arch.absarc(0,.45,.7,Math.PI,0,true);arch.lineTo(.7,-1.1);arch.closePath();const pane=new T.Mesh(new T.ShapeGeometry(arch),glass);pane.rotation.y=-side*Math.PI/2;pane.position.set(side*5.9,1.8,z);this.scene.add(pane);
   const line=new T.BufferGeometry().setFromPoints(arch.getPoints(24).map(v=>new T.Vector3(v.x,v.y,0))),frame=new T.Line(line,new T.LineBasicMaterial({color:'#d2b578'}));frame.rotation.y=pane.rotation.y;frame.position.copy(pane.position);frame.position.x-=side*.01;this.scene.add(frame);
   this.box(.04,2.1,.04,side*5.87,1.7,z,brass);this.box(.08,.5,.12,side*5.7,1.8,z-1.2,glow);
  }
  for(const x of [-3.5,3.5]){const pot=new T.Mesh(new T.CylinderGeometry(.2,.15,.4,16),brass);pot.position.set(x,.2,10);this.scene.add(pot);for(let k=0;k<9;k++){const leaf=new T.Mesh(new T.SphereGeometry(1,8,6),leafMat);leaf.scale.set(.08,.48,.025);leaf.position.set(x+Math.sin(k*2.4)*.17,.65+(k%3)*.13,10+Math.cos(k*2.4)*.17);leaf.rotation.set(Math.cos(k)*.6,0,Math.sin(k)*.6);this.scene.add(leaf)}}
  this.shadowMaterial=new T.MeshBasicMaterial({color:'#1a1a21',transparent:true,opacity:.18,depthWrite:false});this.pinShadows=Array.from({length:10},()=>{const m=new T.Mesh(new T.CircleGeometry(.09,16),this.shadowMaterial);m.rotation.x=-Math.PI/2;m.position.y=.003;this.scene.add(m);return m});this.ballShadow=new T.Mesh(new T.CircleGeometry(.12,20),this.shadowMaterial);this.ballShadow.rotation.x=-Math.PI/2;this.scene.add(this.ballShadow);
 }
 render(game,W,H,time,dt){
  if(this.lost)return false;if(this.width!==W||this.height!==H){this.width=W;this.height=H;this.renderer.setSize(W,H,false);this.camera.aspect=W/H;this.camera.fov=W/H<.9?62:48;this.camera.updateProjectionMatrix()}
  const fallback=Array.from({length:10},(_,i)=>{const row=i<1?0:i<3?1:i<6?2:3,j=i-[0,1,3,6][row];return {x:(j-row/2)*.305,z:18.288+row*.264,y:.145}}),pins=game?.pins||fallback;
  for(let i=0;i<10;i++){const p=pins[i],m=this.pins[i];m.visible=!!p;this.pinShadows[i].visible=!!p;if(!p)continue;m.position.set(p.x,p.y??.145,p.z);if(p.q)m.quaternion.fromArray(p.q);else{m.rotation.set(0,0,0);if(p.fallen)m.rotation.set(p.tilt||Math.PI/2,0,p.angle||0)}const shadow=this.pinShadows[i];shadow.position.set(p.x,.003,p.z);shadow.scale.set(p.fallen?1.7:1,1,1)}
  const b=game?.ball,held=game?.state==='approach',pose=game?.swing||{side:0,forward:0,lift:0,tilt:0};
  this.ball.visible=!!b||!game||['ready','approach'].includes(game.state);
  if(b){this.ball.position.set(b.x,b.y,b.z);if(b.q)this.ball.quaternion.fromArray(b.q);else if(this.lastBall){const dx=b.x-this.lastBall.x,dz=b.z-this.lastBall.z,d=Math.hypot(dx,dz);if(d){this.qAxis.set(dz,0,-dx).normalize();this.qDelta.setFromAxisAngle(this.qAxis,d/.108);this.ball.quaternion.premultiply(this.qDelta)}}this.lastBall={x:b.x,z:b.z};}
  else{this.lastBall=null;this.pose.lerp(new T.Vector3(.24+pose.side,.52+pose.lift,-.7+pose.forward),1-Math.exp(-18*dt));this.ball.position.copy(this.pose);this.ball.rotation.set(pose.tilt||0,time*.06,pose.roll||0)}
  this.ballShadow.visible=this.ball.visible;this.ballShadow.position.set(this.ball.position.x,.004,this.ball.position.z);
  let desired=new T.Vector3(.18,1.45,-3.6),target=new T.Vector3(0,.25,9);
  if(b){const z=Math.min(b.z,17.3);desired.set(-b.x*.4+.26,1.2,z-2.7);target.set(-b.x*.4,.18,Math.max(9,z+3))}else if(game?.state==='result'){desired.set(1.2,1.45,15.8);target.set(0,.15,18.7)}
  this.camera.position.lerp(desired,1-Math.exp(-4*dt));this.smoothTarget.lerp(target,1-Math.exp(-5*dt));this.camera.lookAt(this.smoothTarget);this.renderer.render(this.scene,this.camera);
  const info=this.renderer.info;this.canvas.dataset.drawCalls=String(info.render.calls);this.canvas.dataset.triangles=String(info.render.triangles);this.canvas.dataset.pixelRatio=String(this.ratio);
  if(dt>0&&dt<.1&&time>4){this.frameTimes.push(dt);if(this.frameTimes.length>=180){const avg=this.frameTimes.reduce((a,b)=>a+b,0)/this.frameTimes.length;this.canvas.dataset.frameMs=(avg*1000).toFixed(1);if(avg>.035&&this.ratio>1){this.ratio=Math.max(1,this.ratio-.25);this.renderer.setPixelRatio(this.ratio)}this.frameTimes=[]}}
  return true;
 }
}
