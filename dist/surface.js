'use strict'
const $=id=>document.getElementById(id),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,rand=Math.random,pi=Math.PI;
function paper(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const N=432,M=N*2;
let W=0,H=0,dpr=1,scale,cam,cy,depth,kz,skew,clock=0;
const p={x:0,z:0,tx:0,tz:0,vx:0,vz:0},wash=new Uint8ClampedArray(N*M*4),hard=new Float32Array(N*M),left=new Float32Array(N*M);
let total,remain,wasCleaned,soil,cloth,filth,floorTex,kind,level,dirtyFrame=true,boost=false,live=false;
const noiseR=seed(1003),table=Float32Array.from({length:65536},noiseR);
function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);let t=(i&255)+(j&255)*256;return mix(mix(table[t],table[t+1&65535],u),mix(table[t+256&65535],table[t+257&65535],u),v)}
function grain(x,y){return .45*noise(x,y)+.26*noise(x*2.2,y*2.2)+.16*noise(x*4.7,y*4.7)+.08*noise(x*9,y*9)+.05*noise(x*19,y*19)}
function texture(im,col){let c=paper(512,1024);c.getContext('2d').drawImage(im,im.width*col/3+2,0,im.width/3-4,im.height,0,0,512,1024);return c}
function floorMap(){
 const c=paper(1024,1024),g=c.getContext('2d'),map=g.createImageData(1024,1024),d=map.data,R=seed(904)
 for(let j=0,b=0;j<1024;j++)for(let i=0;i<1024;i++,b+=4){
 let n=grain(i*.012,j*.012),s=grain(i*.056,j*.056),foam=grain(i*.018+3*s,j*.026+1.6*n),fine=R();
 let edge=Math.min(i%256,j%256,256-i%256,256-j%256);
 let l=83+n*43+32*(s-.5)+(fine-.5)*14+Math.sin(5*Math.floor(i/256)+2*Math.floor(j/256))*7;
 if(edge<2.3)l*=.63;
 if(edge===3)l+=17;
 let f=clamp((foam-.64)*14)*clamp(3*s-.58);
 l=mix(l,206+36*fine,f*.76);d[b]=l*.92;d[b+1]=l*.98;d[b+2]=l+4;d[b+3]=255
 }
 g.putImageData(map,0,0);
 for(let i=0;i<1800;i++){let x=R()*1024,y=R()*1024;if(grain(x*.018+1.5,y*.026+.8)<.55)continue;g.fillStyle='rgba(240,250,255,'+(.15+R()*.56)+')';g.beginPath();g.arc(x,y,1+R()**3*7,0,2*pi);g.fill()}
 return c
}
function patches(type,idx){
 const c=paper(512,1024),g=c.getContext('2d'),R=seed(731+idx*15);
 const spot=(x,y,r,a=1,stretch=1)=>{g.save();g.translate(x,y);g.scale(1,stretch);let grad=g.createRadialGradient(0,0,r*.07,0,0,r);grad.addColorStop(0,'rgba(0,0,0,'+a+')');grad.addColorStop(.57,'rgba(0,0,0,'+a*.88+')');grad.addColorStop(1,'#0000');g.fillStyle=grad;g.fillRect(-r,-r,r*2,r*2);g.restore()};
 for(let i=0;i<14+idx%10;i++){let x=R()*520,y=R()*1024,r=28+R()*91;spot(x,y,r,.3,.75);for(let j=0;j<12;j++)spot(x+(R()-.5)*r*2,y+(R()-.5)*r*2,1+R()**3*26,.27)}
 if(type==='dust'){
  for(let i=0;i<7;i++){
   const cx=R()*475+20,cy=i*143+R()*75+50;
   for(let j=0;j<80;j++){
    let t=R()*pi*2,r=R()**.7;
    spot(cx+Math.cos(t)*r*66,cy+Math.sin(t)*r*40,1.1+R()**4*10,.84,.55+R()*.88)
   }
  }
 }
 const path=R()*5,center=207+92*R();
 if(type==='paw'||type==='boot')for(let i=0;i<12;i++){
   g.save();g.translate(center+117*Math.sin(.54*i+path)+(i%2?51:-51),986-i*82);g.rotate(.53*Math.cos(i*.54+path)+(i%2?.14:-.14))
   g.fillStyle='#000d';
   if(type==='paw'){spot(0,9,25,.94,.84);for(let j=0;j<4;j++)spot(-22+j*15,Math.abs(j-1.5)*8-23,9,.99,1.32)}
   else {for(let a=-5;a<=4;a++)for(let k of [-1,1]){g.save();g.translate(k*12,a*9);g.rotate(k*.31);g.fillRect(-10,-3,19-Math.abs(a),6);g.restore()}spot(0,-4,41,.53,1.73)}
   g.restore()
 }
 if(type==='coffee'||type==='berry')for(let i=0;i<6;i++){
  let x=45+R()*420,y=i*163+R()*110;
  spot(x,y,63+R()*31,.88,1.14);
  for(let k=0;k<46;k++)spot(x+R()*136-60,y+R()*153-85,2+R()**3*30,.81);
  g.strokeStyle='#000b';g.lineWidth=5;g.beginPath();g.arc(x-32,y+24,42,0,pi*1.92);g.stroke()
 }
 if(type==='tracks'){
  for(let row=0;row<2;row++)for(let y=-20;y<1050;y+=22){
   const x=107+row*284+47*Math.sin(.008*y);
   spot(x,y,61,.43,1.32);
   for(let side of [-1,1]){
    g.save();g.translate(x+side*21,y);g.rotate(-.33*Math.cos(y*.008)+side*.37);
    g.fillStyle='rgba(0,0,0,'+(.62+R()*.35)+')';g.fillRect(-19,-6,38,13);g.restore()
   }
   for(let i=0;i<8;i++)spot(x+R()*172-86,y+R()*18,1+R()**3*8,.89)
  }
 }
 if(type==='dunes'){
  for(let j=0;j<17;j++){
   const y0=j*65+R()*15,phase=R()*2;
   for(let x=0;x<512;x+=4){
    const y=y0+19*Math.sin(.023*x+phase)+14*Math.cos(.011*x+phase);
    const a=.55+.42*Math.sin(.012*x+j*6);
    spot(x,y,7+R()*8,a*.56,.94);
    for(let k=0;k<4;k++)spot(x+R()*4,y+R()**2*32-7,1+R()*2,a)
   }
  }
 }
 if(type==='petals'){
  for(let i=0;i<220;i++){
   const y=R()*1024,x=250+141*Math.sin(y*.012)+(R()-.5)*236,r=6+R()*19;
   g.save();g.translate(x,y);g.rotate(2*pi*R());spot(0,0,1.45*r,.58,.74);
   g.scale(r,r);g.fillStyle='#000b';g.beginPath();g.moveTo(-1,0);
   g.bezierCurveTo(.05,-1.1,1.34,-.48,.68,.04);g.bezierCurveTo(1.32,.57,.07,1.02,-1,0);g.fill();g.restore()
  }
 }
 if(type==='ink'){
  for(let j=0;j<12;j++){
   const x=42+430*R(),y=1024*R(),r=24+R()*54;
   spot(x,y,r*1.56,.96);spot(x,y,r,.93);
   for(let i=0;i<80;i++){
    const angle=R()*2*pi,d=r*(.52+1.65*R()**2);
    spot(x+d*Math.cos(angle),y+d*Math.sin(angle),.73+R()**3*(.30*r),.92)
   }
  }
 }
 if(type==='oil'||type==='clay')for(let j=0;j<12;j++){
  let x=R()*512,y=R()*1024;for(let k=0;k<15;k++){spot(x,y,15+R()*35,.61,1.46);x+=R()*34-15;y-=R()*18}
 }
 return g.getImageData(0,0,512,1024).data
}
function prepareDirt(desc,idx){
 const R=seed(idx*711+44),base=cloth.getContext('2d').getImageData(0,0,512,1024),d=base.data,pattern=patches(desc.type,idx),strength=desc.d;
 filth=paper(512,1024);const pigment=desc.tint,extra=desc.extra?patches(desc.extra.type,idx+77):null;
 total=remain=0;wasCleaned=0;dirtyFrame=true;
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
   let a=j*N+i,x=i*512/N,y=j*1024/M,ink=pattern[(Math.floor(y)*512+Math.floor(x))*4+3]/255;
   if(extra)ink=Math.max(ink,.82*extra[(Math.floor(y)*512+Math.floor(x))*4+3]/255);
   let k=clamp((grain(x*.012+idx,y*.012)-.37)*1.9);
   hard[a]=.63+strength*.11+strength*.1*k+ink*(.75+strength*.2);left[a]=hard[a];total+=hard[a];
   wash[4*a]=255;wash[4*a+1]=0;wash[4*a+2]=0;wash[4*a+3]=128
 }
 remain=total;
 for(let j=0,b=0;j<1024;j++)for(let i=0;i<512;i++,b+=4){
   let x=i*.014,y=j*.014,n=grain(x+idx,y),s=grain(x*4,y*4),grit=(R()-.5)*38,stain=pattern[b+3]/255;
   const second=extra?extra[b+3]/255:0;
   stain=Math.max(stain,second*.85);
   let cloud=grain(i*.024+s*1.8,j*.032+n*1.7+idx),bubble=clamp((cloud-.56)*11)*(1-stain*.84);
   let dye=clamp(.23+.11*strength+.86*(n-.31)+.48*(s-.5)+stain*.9,.14,.98);
   let lum=(d[b]*.3+d[b+1]*.55+d[b+2]*.15),light=grit+(s-.52)*70+(n-.5)*33+(lum-115)*.2;
   for(let a=0;a<3;a++){
    let mud=second?mix(pigment[a],desc.extra.tint[a],second):pigment[a];
    let stained=mix(d[b+a]*.67+lum*.33,mud*(1-stain*.55)+light,dye);
    let soap=(.045+.09*n+bubble*.66)*(1-stain*.84);
    d[b+a]=mix(stained,216+grit+s*20+a*4,soap);
   }
 }
 filth.getContext('2d').putImageData(base,0,0)
}
let pane=$('world'),gl=pane.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true}),ctx2,drawFloor;
function initSurface(){
 floorTex=roomFloor(venue)
 if(!gl){initFallback();return}
 const program=gl.createProgram();
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 shader(gl.VERTEX_SHADER,`attribute vec2 v;varying vec2 screen;void main(){gl_Position=vec4(v,0.,1.);screen=vec2((v.x+1.)*.5,(1.-v.y)*.5);}`);
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 screen;
 uniform sampler2D rug,soilMap,tiles,mask;
 uniform float room;uniform vec4 u;uniform vec4 camera;uniform vec2 size;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),v.x),v.y);}
 void main(){
  vec2 px=screen*u.xy;float dy=camera.y-px.y;
  float dz=dy/max(.08,u.z*.76-camera.z*dy);float shrink=1.+dz*camera.z;
  vec2 w=vec2(camera.x+(px.x-u.x*.5)*shrink/u.z,u.w+dz);
  vec2 uv=vec2(.5+w.x/(2.*size.x),1.-w.y/size.y);
  float t=camera.w;
  float q=noise(w*vec2(19.,35.)+vec2(.14*t,-.21*t)),q2=noise(w*vec2(44.,61.)+q*1.3+.18*t);
  float speck=hash(floor(w*900.));
  float across=size.x-abs(w.x),end=min(w.y,size.y-w.y),edge=min(across,end);
  vec3 col;float wet;
  if(edge>=0.){
    // The weave stays fixed in world space. Only the water moves over it.
    float tuft=hash(floor(w*vec2(310.,126.)));
    float fibre=hash(floor(w*vec2(613.,255.)+tuft));
    vec2 ripple=vec2(tuft-.5,fibre-.5)*.006+vec2(q2-.5,q-.5)*.003;
    vec4 mark=texture2D(mask,uv+ripple/vec2(size.x*2.,size.y));
    vec3 clean=texture2D(rug,uv).rgb,dirty=texture2D(soilMap,uv).rgb;
    float damp=mark.g,nap=(mark.a-.502)*2.;
    // Modulate the fibre knots at a finer scale than the base artwork.
    vec2 knot=fract(w*vec2(193.,162.)+vec2(tuft*.24+.12*nap,fibre*.085))-.5;
    float loop=1.-smoothstep(.18,.52,length(knot*vec2(.92,1.08)));
    float amount=clamp(mark.r+(tuft-.5)*.39*mark.r*(1.-mark.r),0.,1.);
    col=mix(clean,dirty,amount);
    float thread=sin(w.x*928.+tuft*1.15+nap*.9)*cos(w.y*553.+tuft);
    float tuftEdge=abs(fract(w.y*126.+fibre*.21+nap*.31)-.5);
    thread+=.87-smoothstep(.14,.46,tuftEdge)*1.53;
    float pile=(tuft-.5)*.145+(fibre-.5)*.122+thread*.074+(speck-.5)*.099+(loop-.38)*.16;
    col*=1.+pile*(1.-.26*damp)+.085*nap;
    wet=.05+.94*damp+.24*amount;
    col*=1.-damp*(.25+.075*tuft);
    float streak=noise(vec2(w.x*104.,w.y*5.6+tuft*.24));
    float sheen=smoothstep(.46,.96,streak*.58+q2*.42)*damp;
    col+=vec3(.085,.112,.13)*(sheen+wet*pow(q2,4.));
    // Displaced lather pools ahead of the lip, leaving beads which break up as it drains.
    float suds=smoothstep(.07,.84,mark.b*(.72+q*.5+q2*.5+speck*.26));
    float lace=smoothstep(.12,.58,mark.b)*smoothstep(.62,.79,q2*.6+tuft*.4);
    col=mix(col, mix(vec3(.94,.97,.975),vec3(.62,.54,.43),amount*.64)
        *(.77+.19*q+.18*speck), clamp(suds*.87+lace*.51,0.,1.));
    col+=vec3(.08,.086,.09)*lace;
    col*=.72+.28*smoothstep(.001,.019,edge);
    if(edge<.006)col*=.6+speck*.68;
  }else{
    vec2 warp=vec2(q-.5,q2-.5)*(room==0.?.017:.006);
    col=texture2D(tiles,fract((w+warp)/3.8+vec2(.14,.17))).rgb;
    float rip=noise(w*vec2(6,3)+q);
    float nearEdge=1.-smoothstep(.01,.21,-edge);
    float foam=smoothstep(.56,.71,q*.32+q2*.28+rip*.4+nearEdge*.15+speck*.035);
    col=mix(col,vec3(.85,.895,.91)+speck*.08,foam*(room==0.?.78:.40));
    float frame=abs(fract((w.x+.13+warp.x)*1.34)-.5);
    float window=(1.-smoothstep(.30,.41,frame))*smoothstep(.3,.64,rip);
    col+=vec3(.20,.22,.25)*window*(.34+q2)*(1.-foam*.66);
    col*=1.-.45*exp(edge*60.);
    wet=.86;
    if(end<0.&&end>-.092&&across>0.){
      float cord=w.x*144.+sin(w.x*120.+end*6.)*.34+end*1.65+end*11.*sin(w.x*57.);
      float tail=hash(vec2(floor(cord),1.));
      float strand=fract(cord);
      col*=.86+.14*smoothstep(.03,.093,-end);
      if(-end<.043+.034*tail && strand<.77)
        col=vec3(.86,.79,.63)*(.47+.17*speck+.32*sin(strand*4.)+.15*tail+.087*sin(39.*strand+end*643.));
    }
    float drain=min(abs(w.y-size.y-.29),abs(abs(w.x)-size.x-.63));
    if(room==0.&&drain<.094){float bars=fract((w.y+w.x)*28.);col=vec3(.29,.32,.33)*(.7+.34*q);if(drain<.075&&bars>.29)col*=.26;if(drain>.088)col*=1.7;}
  }
  float reflection=pow(max(0.,sin(w.x*5.+w.y*1.4+q*.65)),7.)*.095;
  col+=vec3(.74,.87,1.)*wet*(reflection+smoothstep(.79,1.,q2)*.20);
  ${roomLight}
  col*=.95+.10*screen.x+.035*sin(3.*w.y);
  col=mix(col,vec3(.81,.86,.87),smoothstep(1.0,4.,dz)*.22);
  gl_FragColor=vec4(col,1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program)
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const v=gl.getAttribLocation(program,'v');gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,2,gl.FLOAT,false,0,0)
 let loc=name=>gl.getUniformLocation(program,name),u=loc('u'),room=loc('room'),camera=loc('camera'),size=loc('size'),done;
 let textures=['rug','soilMap','tiles','mask'].map((n,i)=>{
    gl.uniform1i(loc(n),i);gl.activeTexture(gl.TEXTURE0+i);let a=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,a);
    for(let dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i===3?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);return a
 })
 let upload=(i,c)=>{gl.activeTexture(gl.TEXTURE0+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)}
 upload(2,floorTex);gl.activeTexture(gl.TEXTURE3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,M,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 const buf=new Uint8Array(wash.buffer);
 try{renderWater=createLiquid(gl)}catch(err){console.warn('Canvas water fallback',err)}
 drawFloor=()=>{
   gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,2,gl.FLOAT,false,0,0);
   if(done!==filth){
    const tile=roomFloor(venue);
    if(tile!==floorTex){floorTex=tile;upload(2,tile)}
    gl.uniform1f(room,venue);
    upload(0,target);upload(1,filth);done=filth}
   if(dirtyFrame){gl.activeTexture(gl.TEXTURE3);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,M,gl.RGBA,gl.UNSIGNED_BYTE,buf);dirtyFrame=false}
   gl.viewport(0,0,pane.width,pane.height);gl.uniform2f(size,half,lengthZ);gl.uniform4f(u,W,H,scale,p.z);gl.uniform4f(camera,cam,cy,depth,clock);gl.drawArrays(gl.TRIANGLES,0,3);if(renderWater)renderWater()
 }
}
function initFallback(){
 ctx2=pane.getContext('2d');let blend=paper(512,1024),g=blend.getContext('2d'),m=paper(N,M),a=m.getContext('2d'),v=a.createImageData(N,M);
 drawFloor=()=>{
  if(dirtyFrame){for(let i=3;i<v.data.length;i+=4)v.data[i]=wash[i-3];a.putImageData(v,0,0);
  g.globalCompositeOperation='copy';g.drawImage(filth,0,0);g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,512,1024);
  g.globalCompositeOperation='destination-over';g.drawImage(target,0,0);
  for(let i=0;i<v.data.length;i+=4){
   const wet=wash[i+1]*.25,suds=wash[i+2]*.81,t=suds/(wet+suds+.01);
   v.data[i]=13+214*t;v.data[i+1]=23+211*t;v.data[i+2]=28+206*t;v.data[i+3]=suds+wet
  }
  a.putImageData(v,0,0);g.globalCompositeOperation='source-over';g.drawImage(m,0,0,512,1024);dirtyFrame=false}
  floorTex=roomFloor(venue);const c=ctx2;c.setTransform(dpr,0,0,dpr,0,0)
  for(let y=0;y<H;y+=2){let dy=cy-y,dz=dy/Math.max(.01,scale*.76-depth*dy),z=p.z+dz,k=scale/(1+dz*depth),sx=W/2-cam*k;
   let width=k*3.8,ox=sx-Math.ceil(sx/width)*width;
   for(let xx=ox;xx<W;xx+=width)c.drawImage(floorTex,0,((z*.262+10)%1)*1020,1024,2,xx,y,width+1,2.45)
   if(z>=0&&z<=lengthZ)c.drawImage(blend,0,Math.min(1022,(lengthZ-z)*1024/lengthZ),512,2,sx-half*k,y,2*half*k,2.45)
  }
 }
}
let lagX=0,lagZ=0;
function view(){
 scale=Math.min(W*.89,H*.98);
 const safe=Math.max(0,.474*W/scale-bladeRadius()*(tool==='brush'?1.15:1));
 cam=p.x-clamp(clamp(p.x*.24,-.2,.2)+lagX,-safe,safe);
 cy=H*(.54-.19*clamp((p.z-lengthZ+.88)/.91))-.76*scale*lagZ+.003*H*Math.sin(clock*10)*Math.min(1,Math.abs(p.vz));
 depth=scale/H*.855;
}
function project(x,z,h=0){let diff=z-p.z,k=scale/(1+depth*diff);return [W/2+(x-cam)*k,cy-k*(.76*diff+h*.83),k]}
