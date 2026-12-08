import * as C from './vendor/cannon-es.js';
import {BOWLING_DIMENSIONS as D} from './bowling-dimensions.mjs';
export const BOWLING_BODY_MASS=Object.freeze({ball:7.2,pin:1.2});
// USBC tenpin transverse radius of gyration squared: 13.90 square inches.
// The engine's default uses a solid bounding box, which resists tipping too much.
export const PIN_TIPPING_RG_SQUARED=13.9*.0254*.0254;
export function setPinInertia(body){
 const transverse=body.mass*PIN_TIPPING_RG_SQUARED;
 // Retain axial spin resistance; replace the excessive transverse box inertia.
 const axial=body.inertia.y;
 body.inertia.set(transverse,axial,transverse);
 body.invInertia.set(1/transverse,1/axial,1/transverse);
 body.updateInertiaWorld(true);
}
class BowlingSolver extends C.GSSolver{
 solve(dt,world){
  // Cannon bounds friction impulses using force values. Convert to per-step
  // impulses so the 120 Hz simulation does not make touching objects stick.
  for(const e of world.frictionEquations){e.minForce*=dt;e.maxForce*=dt}
  return super.solve(dt,world);
 }
}
// Metres, kilograms, seconds. Convex stacked sections approximate a regulation tenpin.
export class BowlingPhysics{
 constructor(pins,input,bumpers=false){
  this.bumpers=bumpers;
  this.world=new C.World({gravity:new C.Vec3(0,-9.81,0),allowSleep:true});
  this.world.broadphase=new C.SAPBroadphase(this.world);this.world.solver=new BowlingSolver();this.world.solver.iterations=16;this.world.solver.tolerance=1e-7;
  const lane=new C.Material('lane'),pin=new C.Material('pin'),ball=new C.Material('ball');
  for(const [a,b,friction,restitution]of [[lane,pin,.15,.12],[pin,pin,.12,.32],[ball,pin,.06,.32],[lane,ball,.035,.08]])this.world.addContactMaterial(new C.ContactMaterial(a,b,{friction,restitution,contactEquationStiffness:1e7,contactEquationRelaxation:4}));
  const floor=new C.Body({mass:0,material:lane});floor.addShape(new C.Plane());floor.quaternion.setFromEuler(-Math.PI/2,0,0);floor.updateAABB();this.world.addBody(floor);
  // Gutters are lower channels with side walls; a gutter ball cannot re-enter the deck.
  this.pins=pins.map(p=>{const b=new C.Body({mass:BOWLING_BODY_MASS.pin,material:pin,linearDamping:.10,angularDamping:.12,sleepSpeedLimit:.055,sleepTimeLimit:.65});
   const sections=[[.0254,.05,.04,.022],[.05,.061,.07,.075],[.061,.049,.08,.15],[.049,.021,.085,.2325],[.021,.025,.065,.3075]];
   for(const [r0,r1,h,y]of sections)b.addShape(new C.Cylinder(r1,r0,h,10),new C.Vec3(0,y-.145,0));
   b.addShape(new C.Sphere(.025),new C.Vec3(0,.352-.145,0));b.position.set(p.x,p.fallen?.065:.146,p.z);
   if(p.fallen)b.quaternion.setFromEuler(Math.PI/2,0,p.angle||0);setPinInertia(b);this.world.addBody(b);return b;});
  this.ball=new C.Body({mass:BOWLING_BODY_MASS.ball,material:ball,shape:new C.Sphere(.108),linearDamping:.012,angularDamping:.015});
  const angle=input.angle*Math.PI/180;this.ball.position.set(input.position,.109+input.loft*.08,0);this.ball.velocity.set(Math.sin(angle)*input.speed,Math.sqrt(19.62*input.loft),Math.cos(angle)*input.speed);
  this.ball.angularVelocity.set(this.ball.velocity.z/.108,input.spin*22,-this.ball.velocity.x/.108);this.ball.collisionFilterGroup=2;this.world.addBody(this.ball);this.spin=input.spin;this.gutter=false;this.ball.addEventListener('collide',event=>{if(this.pins.includes(event.body)&&Math.abs(event.contact.getImpactVelocityAlongNormal())>.5)this.hit=true});
  if(bumpers){const wallMaterial=new C.Material('invisible-bumper');this.world.addContactMaterial(new C.ContactMaterial(ball,wallMaterial,{friction:.01,restitution:.72}));for(const sign of [-1,1]){const wall=new C.Body({mass:0,material:wallMaterial,collisionFilterGroup:4,collisionFilterMask:2,shape:new C.Box(new C.Vec3(.025,.35,10))});wall.position.set(sign*(D.laneWidth/2+.025),.25,9.5);wall.updateAABB();this.world.addBody(wall)}}
 }
 step(dt,pins,ball){
  const b=this.ball,channel=D.laneWidth/2+D.gutterWidth/2;if(!this.bumpers&&!this.gutter&&Math.abs(b.position.x)>D.laneWidth/2+.035){this.gutter=true;b.position.x=Math.sign(b.position.x)*channel;b.velocity.x=0;b.collisionFilterMask=0;}
  if(this.gutter){b.position.x=Math.sign(b.position.x||1)*channel;b.position.y=.045;b.velocity.y=0;b.velocity.x=0;}
  // Mild late hook from wrist side-spin, strongest on the dry final third.
  if(!this.gutter&&b.position.y<.13){const speed=Math.hypot(b.velocity.x,b.velocity.z);b.velocity.x+=this.spin*speed*speed*.018*(b.position.z>12?1:.12)*dt;b.angularVelocity.z=-b.velocity.x/D.ballRadius;}
  // A finite flat base resists twisting on the deck. Point contacts alone can
  // leave a fast-spinning pin gyroscopically balanced like a top.
  for(const pin of this.pins){const axis=pin.quaternion.vmult(new C.Vec3(0,1,0)),baseHeight=pin.position.y-axis.y*.143;
   if(axis.y>.5&&baseHeight<.012){const spin=pin.angularVelocity.dot(axis),drag=(2/3)*.15*pin.mass*9.81*.0254/pin.inertia.y*dt;
    pin.angularVelocity.vadd(axis.scale(-Math.sign(spin)*Math.min(Math.abs(spin),drag)),pin.angularVelocity);
   }
  }
  this.world.step(dt);
  this.pins.forEach((body,i)=>{const p=pins[i],q=body.quaternion,up=new C.Vec3();q.vmult(new C.Vec3(0,1,0),up);p.fallen||=up.y<.82||body.position.y<.095;p.x=body.position.x;p.z=body.position.z;p.y=body.position.y;p.q=[q.x,q.y,q.z,q.w];p.vx=body.velocity.x;p.vz=body.velocity.z;p.tilt=Math.acos(Math.max(-1,Math.min(1,up.y)));p.angle=Math.atan2(up.x,up.z);});
  Object.assign(ball,{x:b.position.x,y:b.position.y,z:b.position.z,vx:b.velocity.x,vy:b.velocity.y,vz:b.velocity.z,q:[b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w],gutter:this.gutter});
 }
}
