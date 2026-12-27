'use strict'
const fx=$('fx'),c=fx.getContext('2d'),drops=[],rings=[],mist=[],wall=[];
let power=0,foam=.18,dir=1,impact=0,flowDir=1,tilt=0,flare=0,jump=0;
const R=seed(643);
function initWater(){
 for(let n=0;n<8;n++){
  let spr=paper(100,100),g=spr.getContext('2d'),pixels=g.createImageData(100,100),a=pixels.data;
  for(let y=0,b=0;y<100;y++)for(let x=0;x<100;x++,b+=4){
    let u=x/50-1,v=y/50-1,r=Math.hypot(u,v),bubbles=grain(x*.124+8*n,y*.108),density=clamp((1-r+.94*(bubbles-.475))*2.5),shine=R();
    let l=213-26*v+48*(bubbles-.5)+shine*20;
    a[b]=l-6;a[b+1]=l+2;a[b+2]=l+7;a[b+3]=230*density*(.45+.55*shine)
  }
  g.putImageData(pixels,0,0);g.lineWidth=1;
  for(let i=0;i<175;i++){let a=R()*pi*2,r=Math.sqrt(R())*45,x=50+r*Math.cos(a),y=50+r*Math.sin(a),k=R()**3*3+.25;g.strokeStyle='rgba(255,255,255,'+R()*.74+')';g.beginPath();g.arc(x,y,k,3,6.2);g.stroke()}
  mist.push(spr)
 }
 for(let i=0;i<63;i++)wall.push({x:i/62-.5,q:R()*18,r:R(),s:Math.floor(R()*8)})
}
// A wave sheds water along the rubber edge. At a stop the accumulated water
// retains its momentum. Flying beads then travel independently of the tool.
let oldVX=0,oldVZ=0,burst=0,flux=0;
function waterHeight(){
 const speed=Math.hypot(p.vx,p.vz);
 return clamp((power*(.29+.52*foam)+.42*drive.water)*(.31+.69*Math.abs(p.vz)/(speed+.03))+impact*.48)
}
function waveHeight(u,high){
 return high*(.061+.077*noise(u*13,clock*3.1)+.052*noise(u*35,clock*5.6)
  +.017*Math.sin(27*u+clock*6))*(.54+waterAt(u)*.91)
}
function leak(x,z,h,dx,dz,dh,r,baby=false){
 if(drops.length<860)drops.push({x,z,h,dx,dz,dh,r,baby})
}
function land(a){
 const rug=Math.abs(a.x)<half&&a.z>0&&a.z<lengthZ;
 const force=clamp(-a.dh*.52)*clamp(a.r*144);
 if(rug){
  const row=Math.floor((lengthZ-a.z)*units),col=Math.floor((a.x+half)*units);
  if(row<M&&col<N)disturb(row*N+col,force*.82,force*.29)
 }
 if(a.baby||force<.24)return;
 if(rings.length<96&&rand()<(rug?.25:.9))rings.push({x:a.x,z:a.z,t:0,r:a.r,force,rug});
 if(force>.55&&rand()<(rug?.27:.7)){
  const count=2+Math.floor(rand()*4);
  for(let j=0;j<count;j++){
   const ang=j*2*pi/count+rand(),s=.19+rand()*.52;
   leak(a.x,a.z,.003,a.dx*.25+s*Math.cos(ang),a.dz*.25+s*Math.sin(ang),force*(.23+.64*rand()),a.r*(.17+.27*rand()),true)
  }
 }
}
function spray(dt,removed,speed){
 if(tool==='wash')advanceWater(dt,speed);
 const wet=clamp(removed),run=clamp(speed/3),moved=speed>.04;
 power=mix(power,moved?clamp(.15+run*.72+wet*.2+(boost?.12:0)):0,1-Math.exp(-dt*(moved?16:9)));
 foam=mix(foam,moved?.09+.82*wet:.025,1-Math.exp(-dt*5));
 const washHead=tool==='wash',jet=tool==='jet';
 const brake=clamp((Math.hypot(oldVX,oldVZ)-speed)/Math.max(.004,dt)/46);
 const dump=washHead&&!fastTravel?brake*clamp(.25+drive.water+foam*.53):0;
 impact=Math.max(dump*.49,impact-dt*3.15);
 if(Math.abs(p.vz)>.14)dir=Math.sign(p.vz);
 flowDir=mix(flowDir,dir,1-Math.exp(-dt*20));
 const strain=-.069*drive.flexX+.067*drive.roll+.027*drive.kick*Math.sin(clock*44);
 tilt=mix(tilt,strain+power*(.005+.005*friction)*Math.sin(stroke*32),1-Math.exp(-dt*14));
 const amp=clamp(power*(.27+.47*foam+.48*drive.water)+impact*.52);
 burst=Math.max(0,burst-dt);
 if(dump>.25&&burst===0){burst=.14;flux+=Math.round(28*dump);pulse(.9*dump)}
 const rate=washHead?685:jet?1020:tool==='brush'?326:140;
 flux+=dt*(rate*amp+impact*230);
 const count=Math.min(110,Math.floor(flux));flux-=count;
 const vertex=bladeRadius(),prior=dump>.21;
 for(let j=0;j<count;j++){
  const side=rand()<(washHead?.57:jet?.09:.34),sign=rand()<.5?-1:1;
  const u=side?sign*(.89+.11*rand()):rand()*2-1;
  const vx=prior?oldVX:p.vx,vz=prior?oldVZ:p.vz;
  const lead=washHead?flowDir*(.038+.065*rand())-vertex*u*tilt/.76:jet?.05*(1-u*u):0;
  const time=rand()*dt;
  let x=p.x+u*vertex-vx*time,z=p.z+lead-vz*time;
  if(tool==='brush'){const theta=spin+rand()*2*pi;x=p.x+vertex*Math.sin(theta);z=p.z+vertex*Math.cos(theta)}
  const load=washHead?waterAt(u*.5):wet;
  const kick=clamp(.12+amp*.71+.28*load+dump*.44+(jet?.24:0),.08,1.36);
  const scatter=(side?sign*(.68+1.47*rand()):(rand()-.5)*1.6)*kick;
  const drift=washHead?(prior?Math.sign(vz):flowDir):jet?1:rand()*2-1;
  const fwd=drift*(.19+rand()*(jet?2:1.02))*kick;
  const dh=(.42+rand()**1.55*(side?2.22:2.85))*kick;
  const r=(.00115+.0074*rand()**2.7)*(side?1.22:1)*(1+.36*dump);
  leak(x,z,.012+rand()*.038*kick,vx*(.51+.54*rand())+scatter,vz*(.67+.42*rand())+fwd,dh,r)
 }
 oldVX=p.vx;oldVZ=p.vz;
 for(let i=drops.length-1;i>=0;i--){
  const a=drops[i],drag=Math.exp(-dt*(.52+.0027/a.r));
  a.x+=a.dx*dt;a.z+=a.dz*dt;a.h+=a.dh*dt-4.905*dt*dt;
  a.dx*=drag;a.dz*=drag;a.dh=a.dh*drag-9.81*dt;
  if(a.h<=0||Math.abs(a.x-p.x)>2.1||a.z-p.z<-.84){
   drops[i]=drops[drops.length-1];drops.pop();
   if(a.h<=0)land(a)
  }
 }
 for(let i=rings.length-1;i>=0;i--)if((rings[i].t+=dt)>(rings[i].rug?.18:.41))rings.splice(i,1)
}
function lowerWater(){
 for(const a of rings){
  const [x,y,k]=project(a.x,a.z),life=a.t/(a.rug?.18:.41);
  if(k<=0||y>H+45)continue;
  const s=k*(a.r*.65+Math.sqrt(life)*(a.rug?.019:.067));
  c.save();c.globalAlpha=(1-life)*a.force*.63;c.lineWidth=Math.max(.6,k*.0016);
  c.strokeStyle='#e1faff';c.beginPath();c.ellipse(x,y,s,s*.52,0,.3,4.96);c.stroke();
  c.strokeStyle='#0c263477';c.beginPath();c.ellipse(x,y+1,s,s*.52,0,.5,5.18);c.stroke();c.restore()
 }
 const [x,y,k]=project(p.x,p.z),b=2*bladeRadius()*k;
 c.save();c.translate(x,y);c.rotate(tilt);
 const shadow=c.createLinearGradient(0,0,0,.075*b);shadow.addColorStop(0,'#0d1011bd');shadow.addColorStop(1,'#110d0800');
 c.fillStyle=shadow;c.fillRect(-b*.51,-.005*b,b*1.02,b*.083);c.restore()
}
function waterfront(x,y,b){
 const high=waterHeight();if(high<.02)return;
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(b,b);
 for(let i=0;i<112;i++){
  const u=i/111-.5,top=waveHeight(u,high);
  const depth=.44+.54*noise(19*i,clock*4.7);
  const v=-.036-flowDir*(.032+top*depth),size=.006+high*.023*noise(i,clock*2);
  c.globalAlpha=high*(renderWater?.54:.9)*(.18+.74*depth);
  c.drawImage(mist[i%8],u-size,v-size*.67,2*size,size*1.4)
 }
 c.restore()
}
// Short accelerating filaments shed from the corners. Their tips break up into beads.
function sideJets(x,y,b){
 const strength=clamp(power*.56+drive.water*.62+impact*.46);
 if(strength<.055)return;
 for(const sign of [-1,1]){
  const force=strength*clamp(.49+.58*waterAt(sign*.46)+sign*p.vx*.26);
  if(force<.07)continue;
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(sign*b,b);
  for(let j=0;j<8;j++){
   const t=clock*(3.5+j*.26+sign*.23)+j*5.54+sign*11.24,wet=noise(j+14*sign,Math.floor(t)),phase=t-Math.floor(t);
   const u=.47+.024*wet,v=-.036-flowDir*(.04+.05*wet);
   const dx=force*(.109+.29*wet)*phase,h=force*(.043+.106*wet);
   const dy=-4*h*phase*(1-phase)-flowDir*.07*phase*force;
   c.lineWidth=(.004+.010*wet)*force*(1-phase*.77);
   c.globalAlpha=(1-phase*.94)*force*.79;
   c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+dx*.5,v-2*h*phase-.035*flowDir*phase*force,u+dx,v+dy);
   c.strokeStyle='#4b74879c';c.stroke();c.lineWidth*=.48;c.strokeStyle='#efffff';c.stroke()
  }
  c.restore()
 }
}
function glints(){
 if(renderWater)return;
 for(const a of drops){
  const [x,y,k]=project(a.x,a.z,a.h);
  if(k<=0||x<0||x>W||y<0||y>H)continue;
  let r=clamp(a.r*k,.78,11);
  c.beginPath();c.ellipse(x,y,r,r*1.18,0,0,2*pi);c.fillStyle='#a4dbed66';c.fill();
  c.strokeStyle='#e4ffff9c';c.lineWidth=.75;c.stroke();
  c.beginPath();c.arc(x-r*.28,y-r*.38,r*.4,0,2*pi);c.fillStyle='#f6ffffdd';c.fill()
 }
}
function gradient(x,y,x1,y1,colors){
 let g=c.createLinearGradient(x,y,x1,y1);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
const chrome=['#4e5553','#d7dcda','#87918f','#f8faf7','#c4cecd','#798080','#343b3d','#7c878a','#eef2f0','#a6aeac','#3e4645'];
function handle(x,y,b){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(b,b)
 const draw=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
 draw(-.5,-.061,1,.076,.007,'#2f393a');
 const lip=.011+Math.min(.026,torque*.019);
 draw(-.498,-.011,.996,.012+lip,.006,'#1d2123');
 c.beginPath();c.moveTo(-.496,lip);c.quadraticCurveTo(0,lip*(1+drive.flexZ),.496,lip);c.lineWidth=.004;c.strokeStyle='#b8d5dbac';c.stroke();
 const g=gradient(-.5,0,.5,0,['#b9c9cd','#e1e2da','#c0c3ba','#777f7b','#606b69','#aab6b1','#706f66','#e5ecea','#8f9791'])
 draw(-.5,-.081,1,.079,.008,g);
 draw(-.499,-.075,.998,.069,.005,gradient(0,-.077,0,0,['#ffffff8f','#ffffff34','#68747331','#21221e53']));
 draw(-.497,-.083,.994,.006,.003,'#ffffffef');draw(-.496,-.009,.992,.004,.001,'#ffffffa8');
 for(let s of [-1,1]){
 draw(s*.493-.005,-.079,.01,.084,.003,'#445054');
 for(let i of [.069,.373,.466]){
  c.fillStyle='#525956';c.beginPath();c.arc(s*i,-.041,.008,0,pi*2);c.fill();c.fillStyle='#e1e9e7';c.beginPath();c.arc(s*i,-.043,.0058,0,pi*2);c.fill()
 }
 }
 for(let e of wall){let r=.0012+e.r*.0038;c.fillStyle='#ffffff70';c.beginPath();c.arc(e.x*.94,-.011-e.r*.053,r,0,pi*2);c.fill()}
 draw(-.063,-.083,.126,.092,.012,gradient(-.06,0,.06,0,chrome));draw(-.057,-.076,.114,.052,.007,'#4b5856')
 draw(-.053,-.071,.106,.044,.007,gradient(0,-.075,0,-.02,chrome));c.restore()
 const reach=H-y+b*(.16+.14*drive.flexZ),offset=(W*(.71+.17*clamp(H/W-1))-x)+drive.flexX*b*.21+drive.kick*b*.026*Math.sin(clock*54);
 let len=Math.hypot(offset,reach),a=-Math.atan2(offset,reach);
 c.save();c.translate(x,y-b*.05);c.rotate(a)
 const rad=Math.max(.026*b,6),end=rad*2.26;
 function shaft(y1,y2,r1,r2,cols){
   let mid=(y1+y2)/2;
   let slope=(r2-r1)/(y2-y1),g=gradient(-r1,y1,r1,y1-2*r1*slope,cols);
   c.fillStyle=g;c.beginPath();c.moveTo(-r1,y1);c.lineTo(-r2,y2);c.quadraticCurveTo(0,y2+r2*.26,r2,y2);c.lineTo(r1,y1);c.quadraticCurveTo(0,y1-r1*.4,-r1,y1);c.fill()
   c.fillStyle=gradient(-r2,mid,r2,mid,['#171e2450','#ffffff00','#efffff18','#ffffff00','#1b272955']);c.fill()
 }
 c.save();c.translate(rad*.7,rad*.52);c.filter='blur(5px)';shaft(0,len*1.16,rad,end,['#08110f59','#11141540']);c.restore()
 shaft(0,len*1.16,rad,end,chrome)
 shaft(1,rad*1.94,rad*1.24,rad*1.29,['#474947','#e1dfd2','#c3cac6','#798283','#c5c6bc','#464b48'])
 let band=len*(.61-.082*drive.flexZ),rb=rad+(end-rad)*.61/1.16;
 shaft(band,band+rb*.41,rb*1.15,rb*1.15,['#252426','#565755','#141a1d'])
 shaft(band+rb*.23,band+rb*.58,rb*1.18,rb*1.18,chrome)
 shaft(band+rb*.55,len*1.14,rb*1.14,end*1.3,['#363a3b','#9aa3a1','#e1eae9','#899699','#e5e7db','#828b88','#444b4a','#757979','#373d3b'])
 for(let i=0;i<42;i++){let yy=(i*.618%1)*len,xx=Math.sin(i*644)*rad*(1+yy/len)*.82,s=.45+(i%6)*rad*.022;c.fillStyle='#26373180';c.beginPath();c.arc(xx,yy,s,0,pi*2);c.fill();c.fillStyle='#ffffffa9';c.beginPath();c.arc(xx-.35*s,yy-.35*s,s*.6,0,pi*2);c.fill()}
 c.restore()
}
function drawWater(){
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 let [x,y,k]=project(p.x,p.z);const b=k*2*bladeRadius();
 c.save();
 c.globalAlpha=1-swap*swap;c.translate(0,H*swap*swap*.25);
 lowerWater();waterfront(x,y,b);sideJets(x,y,b);handle(x,y,b);glints();
 c.restore()
}
