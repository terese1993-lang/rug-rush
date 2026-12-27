'use strict'
// The work counter measures lifted dirt. The optical film trails the blade independently.
// Red = visible dirt, green = wet pile, blue = displaced suds, alpha = pile direction.
const film=new Float32Array(N*M),froth=new Float32Array(N*M),visible=new Float32Array(N*M);
const active=new Uint32Array(N*M),listed=new Uint8Array(N*M);
let activeCount=0,settling=0;
// Each section of the rubber lip collects its own local mixture of loosened dirt and water.
const channels=36,feed=new Float32Array(channels),capacity=new Float32Array(channels);
const surge=new Float32Array(channels),nextSurge=new Float32Array(channels);
function advanceWater(dt,speed){
 const flow=clamp(speed/2),drain=Math.exp(-dt*(speed<.06?5.1:3.5));
 const spread=1-Math.exp(-dt*12);
 for(let i=0;i<channels;i++){
  const pick=clamp(feed[i]/(capacity[i]+.00001));
  const along=((surge[i-1]||0)+(surge[i+1]||0))*.5;
  const load=mix(surge[i],along,spread);
  nextSurge[i]=mix(load*drain,pick,1-Math.exp(-dt*(6+8*flow)));
 }
 surge.set(nextSurge);feed.fill(0);capacity.fill(0)
}
function waterAt(u){
 const n=clamp((u+.5)*channels-.5,0,channels-1),i=Math.floor(n);
 return mix(surge[i],surge[Math.min(channels-1,i+1)],n-i)
}
function resetFilm(){
 activeCount=settling=0;surge.fill(0);feed.fill(0);capacity.fill(0);listed.fill(0);visible.fill(1);film.fill(0);froth.fill(0)
}
function disturb(i,water,suds,nap=0){
 if(!listed[i]){listed[i]=1;active[activeCount++]=i}
 if(water>film[i])film[i]=water;
 if(suds>froth[i])froth[i]=suds;
 if(nap)wash[4*i+3]=Math.round(mix(wash[4*i+3],128+nap*110,.46))
}
function settleFilm(dt){
 if(!activeCount)return;
 const blend=1-Math.exp(-dt*(tool==='wash'?16:10)),drain=Math.exp(-dt*.88),pop=Math.exp(-dt*3.45);
 let count=0;
 for(let a=0;a<activeCount;a++){
  const i=active[a],k=4*i,goal=left[i]/work[i];
  let display=mix(visible[i],goal,blend);
  if(display-goal<.002)display=goal;
  visible[i]=display;
  film[i]*=drain;froth[i]*=pop;
  wash[k]=Math.round(255*display);wash[k+1]=Math.round(255*film[i]);wash[k+2]=Math.round(255*froth[i]);
  if(wash[k+1]||wash[k+2]||display!==goal)active[count++]=i;
  else listed[i]=0
 }
 activeCount=count;dirtyFrame=true
}
// Feather a contact strip in metres. Its alignment follows the actual rubber lip.
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
function wipe(x,z,dx,dz,speed){
 const span=bladeRadius(),radius=.076,slope=Math.tan(tilt)/.76;
 const advance=dz+dx*slope,side=Math.abs(dx),along=Math.abs(advance),travel=Math.hypot(dx,dz);
 if(!travel)return 0;
 const sign=advance<0?-1:1,forward=along/travel,pressure=1-.23*clamp((speed-1.15)/2.85);
 const amount=(along/(radius*1.47)+side/(span*1.79))*(boost?1.91:1.32)*pressure;
 const lo=Math.max(0,Math.floor((x-span+half)*units)),hi=Math.min(N-1,Math.floor((x+span+half)*units));
 const reach=.172+span*Math.abs(slope);
 const start=Math.max(0,Math.floor((lengthZ-z-reach)*units)),end=Math.min(M-1,Math.floor((lengthZ-z+reach)*units));
 let gain=0,load=0;
 for(let col=lo;col<=hi;col++){
  const u=(col+.5)/units-half-x,edge=smooth((span-Math.abs(u))/.044);
  if(!edge)continue;
  const band=clamp(Math.floor((u/span+1)*channels*.5),0,channels-1);
  const contact=z-u*slope,bead=.77+.23*Math.sin((x+u)*107+Math.sin((x+u)*64)*1.5);
  for(let row=start;row<=end;row++){
   const v=(lengthZ-(row+.5)/units-contact)*sign,i=row*N+col;
   const force=edge*smooth((radius-Math.abs(v))/.044);
   const dirt=left[i]/work[i];
   if(force>0){
    const delta=Math.min(left[i],amount*force);
    left[i]-=delta;remain-=delta;gain+=delta;load+=amount*force;
    feed[band]+=delta;capacity[band]+=amount*force;
    // Wipe the body of the foam away, leaving a comb of fine droplets.
    froth[i]*=Math.exp(-force*amount*5);
    disturb(i,force*(.57+.39*bead),force*(.07+dirt*.25)*bead,force*sign*forward)
   }
   if(v>.024&&v<.164&&forward>.12){
    const roll=smooth((v-.024)/.05)*smooth((.164-v)/.078)*edge*forward;
    const brine=roll*bead*(.16+.84*dirt)*(.47+.53*clamp(speed/1.8));
    if(brine>.008)disturb(i,roll*.67,brine)
   }
  }
 }
 return clamp(gain/(load+.0001))
}
// Drain the small residual fraction before revealing a tool prompt or changing rugs.
function drainPass(){
 settling=.52;stop();$('find').hidden=true;
 for(let i=0;i<left.length;i++){
  if(left[i]>0){left[i]=0;disturb(i,.25,.06)}
 }
 remain=0;progress=(phase+1)/job.seq.length;dirtyFrame=true
}
