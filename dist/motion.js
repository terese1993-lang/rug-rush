'use strict'
// The grip drives a sprung head. Contact drag is sampled across the whole lip in world metres.
const drive={coasting:false,pressed:false,drift:0,flexX:0,flexZ:0,roll:0,turn:0,kick:0,load:0,water:0,hit:0};
function resetDrive(){
 oldVX=oldVZ=flux=burst=0;
 Object.assign(drive,{coasting:false,pressed:false,drift:0,flexX:0,flexZ:0,roll:0,turn:0,kick:0,load:0,water:0,hit:0})
}
function releaseGrip(){
 drive.coasting=true;
 // One short response to a flick that began and ended between rendering frames.
 drive.drift=Math.min(.064,.14*Math.hypot(p.tx-p.x,p.tz-p.z))
}
function contactLoad(x,z,dx,dz,dt){
 const sign=Math.abs(dz)>.003?Math.sign(dz):dir;
 let grit=0,load=0,water=0,roll=0;
 for(let j=-5;j<=5;j++){
  const u=x+j*bladeRadius()*.19,v=z+sign*(tool==='brush'?.19:.059);
  if(Math.abs(u)>=half||v<=0||v>=lengthZ)continue;
  const i=Math.floor((lengthZ-v)*units)*N+Math.floor((u+half)*units);
  const dirt=left[i]/work[i],weight=dirt*hard[i];
  load+=dirt;grit+=weight;
  water+=film[i]*.56+waterAt(j*.092)*.79;
  roll+=j*.2*(weight+film[i]*.42)
 }
 const ease=1-Math.exp(-dt*19);
 drive.water=mix(drive.water,water/11,ease);
 drive.load=mix(drive.load,load/11,ease);
 drive.roll=mix(drive.roll,clamp(roll/4,-1,1),ease);
 let drag=(.16+job.drag)*(.36+.44*load/11+.31*grit/11);
 const pile=job.pile;
 if(/长绒|簇绒|天鹅绒/.test(pile))drag*=sign>0?1.54:.65;
 if(pile==='高低圈绒'||pile==='浮雕厚绒'){
  drag*=.6+.92*smooth(.5+Math.sin(z*5.8+Math.sin(3.7*x))*.83)
 }
 if(pile==='粗麻'||pile==='粗织')drag*=1+.17*Math.sin(z*46+x*27);
 if(tool==='wash')drag+=.56*drive.water;
 if(tool==='soap'||tool==='jet')drag*=.16;
 if(tool==='brush')drag*=.85+.09*Math.sin(spin*2);
 friction=mix(friction,clamp(drag*(1-.33*lift),0,2.35),ease)
}
function advanceHead(dt,keyboard){
 const dx=p.tx-p.x,dz=p.tz-p.z,d=Math.hypot(dx,dz);
 if(fastTravel){
  const k=Math.min(1,dt*13/Math.max(.00001,d),1-Math.exp(-dt*24));
  p.vx=p.vz=0;return [dx*k,dz*k]
 }
 if(keyboard)drive.coasting=false;
 const oldSpeed=Math.hypot(p.vx,p.vz);
 const off=drive.coasting&&drive.drift<=0;
 drive.drift=Math.max(0,drive.drift-dt);
 contactLoad(p.x,p.z,off?p.vx:dx,off?p.vz:dz,dt);
 const mass=.79+head.weight+.20*drive.water;
 const viscosity=14+13.6*friction;
 const slide=1.5+friction*5.4;
 const cap=head.speed*(1+.17*lift)/(1+.63*friction);
 const dot=p.vx*dx+p.vz*dz;
 const turning=!off&&d>.046&&oldSpeed>.43&&dot<-.42*d*oldSpeed;
 drive.turn=Math.max(0,drive.turn-dt*5);
 drive.kick*=Math.exp(-dt*13);
 drive.hit=0;
 if(turning&&drive.turn===0){
  drive.turn=1;drive.kick=clamp(oldSpeed/3.2);
  drive.hit=drive.kick*.78;impact=Math.max(impact,.65*drive.kick);
  pulse(drive.hit)
 }
 let x=p.x,z=p.z;
 const sub=Math.ceil(dt*160),h=dt/sub;
 for(let i=0;i<sub;i++){
  const ex=off?0:p.tx-x,ez=off?0:p.tz-z;
  const spring=Math.min(196,87/Math.max(.001,Math.hypot(ex,ez)))*(boost?1.1:1);
  let vx=(p.vx+ex*spring*h/mass)/(1+viscosity*h/mass);
  let vz=(p.vz+ez*spring*h/mass)/(1+viscosity*h/mass);
  const speed=Math.hypot(vx,vz);
  // Coulomb friction sticks at rest. Reduce it near the target for accurate small strokes.
  const resist=slide*(off?1:Math.min(1,Math.hypot(ex,ez)*18));
  const ratio=Math.min(cap,Math.max(0,speed-resist*h/mass))/Math.max(.000001,speed);
  p.vx=vx*ratio;p.vz=vz*ratio;
  const nx=x+p.vx*h,nz=z+p.vz*h;
  x=clamp(nx,-limit,limit);z=clamp(nz,-.076,lengthZ+.076);
  if(x!==nx||z!==nz){
   const kick=clamp(Math.hypot(x!==nx?p.vx:0,z!==nz?p.vz:0)/3.1);
   if(kick>.15){drive.hit=drive.kick=kick;impact=Math.max(impact,kick);pulse(kick)}
   if(x!==nx)p.vx=0;
   if(z!==nz)p.vz=0
  }
 }
 if(off){p.tx=x;p.tz=z}
 if(!off&&Math.hypot(p.tx-x,p.tz-z)<.001&&Math.hypot(p.vx,p.vz)<.025){
  x=p.tx;z=p.tz;p.vx=p.vz=0
 }
 const ease=1-Math.exp(-dt*15),strain=clamp((off?0:d)*2.8);
 torque=mix(torque,strain*friction,ease);
 drive.flexX=mix(drive.flexX,off?0:clamp(dx*2,-1,1),ease);
 drive.flexZ=mix(drive.flexZ,off?0:clamp(dz*2,-1,1),ease);
 return [x-p.x,z-p.z]
}
let lastPulse=-1;
function pulse(strength){
 tapImpact(strength);
 if(strength<.27||clock-lastPulse<.19||stats.haptics===false||finger===null||!navigator.vibrate)return;
 lastPulse=clock;
 try{navigator.vibrate(Math.round(8+strength*15))}catch{}
}
function hapticsControl(){
 return navigator.vibrate?'<button class="minor" data-do="vibration">触感反馈 · '+(stats.haptics===false?'关':'开')+'</button>':''
}
