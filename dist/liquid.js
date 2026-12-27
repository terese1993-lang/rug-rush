'use strict'
// Screen-space refraction. Snapshot the floor on the GPU and use it for both the
// corrugated water ridge and the individual airborne drops. No pixel readback.
let renderWater=null;
function createLiquid(g){
 const snapshot=g.createTexture(),buffer=g.createBuffer();
 g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,snapshot);
 for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
 for(const a of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.LINEAR);
 function make(vertex,fragment){
  const pr=g.createProgram();
  for(const [type,source] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
   const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(pr,s)
  }
  g.bindAttribLocation(pr,0,'point');g.bindAttribLocation(pr,1,'detail');
  g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));
  return {pr,screen:g.getUniformLocation(pr,'res'),source:g.getUniformLocation(pr,'scene'),time:g.getUniformLocation(pr,'timing'),dye:g.getUniformLocation(pr,'dye')}
 }
 const vertex=`attribute vec4 point,detail;
 uniform vec3 res;
 varying vec4 param;
 varying vec2 info;
 void main(){
  gl_Position=vec4(point.xy/res.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=point.z*res.z;
  param=detail;info=point.zw;
 }`;
 const common=`precision highp float;
 uniform vec3 res;uniform sampler2D scene;uniform vec2 timing;
 varying vec4 param;varying vec2 info;
 vec3 behind(vec2 offset){
  return texture2D(scene,(gl_FragCoord.xy/res.z+vec2(offset.x,-offset.y))/res.xy).rgb;
 }
 float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }`;
 const beads=make(vertex,common+`
 void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  vec2 longAxis=param.xy,shortAxis=vec2(-param.y,param.x);
  float u=dot(uv,longAxis),v=dot(uv,shortAxis)*param.z;
  v*=1.-.16*u;
  float r=u*u+v*v;
  if(r>1.)discard;
  float z=sqrt(max(.0,1.-r));vec2 n=longAxis*u+shortAxis*v;
  float edge=pow(1.-z,2.);
  vec3 base=behind(-n*info.x*(.62+1.4*z));
  vec3 liquid=base*vec3(.83,.89,.91)+vec3(.102,.127,.149);
  float sky=smoothstep(.04,.71,-n.y-.26*n.x+.11*z);
  liquid=mix(liquid,vec3(.82,.93,.98),sky*.55+edge*.37);
  float arc=smoothstep(.41,.83,r)*smoothstep(.0,.72,n.y);
  float hotspot=exp(-26.*dot(n+vec2(.33,.43),n+vec2(.33,.43)));
  float box=1.-smoothstep(.075,.15,abs(n.y+.56+.29*n.x));
  liquid+=vec3(.9,1.,1.)*(hotspot*1.14+arc*.65+box*(1.-abs(n.x))*.62);
  liquid*=1.-.5*smoothstep(.8,.99,r);
  liquid=mix(liquid,vec3(.97,1.,1.),.64*(1.-smoothstep(2.,5.,info.x)));
  gl_FragColor=vec4(liquid,(1.-smoothstep(.79,1.,r))*param.w);
 }`);
 const crest=make(vertex,common+`
 uniform vec3 dye;
 void main(){
  vec2 uv=param.xy;float t=timing.x,h=param.w;
  vec2 pos=vec2(uv.x*23.,uv.y*4.1);
  float chop=noise(pos*1.64+vec2(t*1.4,-t*5.4));
  float eddy=noise(pos*3.2+1.4*chop+vec2(-t*1.8,-t*8.));
  float lace=noise(pos*8.7+2.*eddy+t*4.);
  float froth=noise(pos*19.+chop*.8-vec2(.0,t*10.));
  float roll=uv.y+.22*(chop-.5)+.12*(eddy-.5)+.05*(lace-.5);
  vec2 normal=vec2(chop-.5+.55*(eddy-.5),sin(roll*6.4)+.75*(eddy-.5));
  vec3 col=behind(normal*timing.y*vec2(.043,.061)*h);
  col=mix(col,dye,param.z*(.27+.30*chop));
  col*=.8+.19*roll;
  col+=vec3(.17,.26,.3)*smoothstep(.27,.94,normal.y);
  float foam=smoothstep(.39,.83,eddy*.27+lace*.28+froth*.25+smoothstep(.35,.96,roll)*.39);
  float shine=pow(max(.0,1.-abs(normal.y-.36)*2.4),7.)+smoothstep(.84,.99,lace);
  float lip=1.-smoothstep(.01,.06,abs(roll-.8));
  col=mix(col,vec3(.92,.96,.98)*(.66+.32*froth+.18*lace),foam);
  col+=vec3(.87,.96,1.)*(shine*.59+lip*.35+.29*smoothstep(.64,.84,froth)*foam);
  float ends=smoothstep(.0,.025,min(uv.x,1.-uv.x));
  gl_FragColor=vec4(col,ends*(1.-smoothstep(.82,1.,roll))*smoothstep(.01,.14,h)*.96);
 }`);
 const data=new Float32Array(8*1536);
 let lastWidth=0,lastHeight=0;
 return function(){
  const amplitude=tool==='wash'?waterHeight():0;
  if(!drops.length&&amplitude<.016)return;
  g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,snapshot);
  if(lastWidth!==pane.width||lastHeight!==pane.height){
   lastWidth=pane.width;lastHeight=pane.height;
   g.texImage2D(g.TEXTURE_2D,0,g.RGB,pane.width,pane.height,0,g.RGB,g.UNSIGNED_BYTE,null)
  }
  g.copyTexSubImage2D(g.TEXTURE_2D,0,0,0,0,0,pane.width,pane.height);
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  g.bindBuffer(g.ARRAY_BUFFER,buffer);
  for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,i*16)}
  let n=0;
  function draw(material,type){
   if(n===0)return;
   g.useProgram(material.pr);g.uniform1i(material.source,4);g.uniform3f(material.screen,W,H,dpr);
   if(material.dye){
    const tint=soil.tint;
    g.uniform3f(material.dye,tint[0]/303,tint[1]/303,tint[2]/303)
   }
   g.uniform2f(material.time,clock,2*bladeRadius()*scale);
   g.bufferData(g.ARRAY_BUFFER,data.subarray(0,n),g.STREAM_DRAW);g.drawArrays(type,0,n/8);n=0
  }
  if(amplitude>.016){
   const [x,y,k]=project(p.x,p.z),b=bladeRadius()*2*k;
   for(let i=0;i<=125;i++){
    const u=i/125-.5,load=waterAt(u);
    const height=waveHeight(u,amplitude)*1.02;
    for(let j=0;j<2;j++){
     const sx=u*(1+j*.06*amplitude);
     data[n++]=x+b*sx;data[n++]=y+b*(sx*tilt-.036-.032*flowDir-flowDir*j*height);
     data[n++]=1;data[n++]=0;data[n++]=u+.5;data[n++]=j;data[n++]=load;data[n++]=amplitude
    }
   }
   draw(crest,g.TRIANGLE_STRIP)
  }
  for(const a of drops){
   const [x,y,k]=project(a.x,a.z,a.h);
   if(k<0||x< -48||x>W+48||y< -48||y>H+48)continue;
   const dx=a.dx-p.vx,dy=-(a.dh*.83+(a.dz-p.vz)*.76);
   const speed=Math.hypot(dx,dy)||.001;
   const radius=clamp(k*a.r,.85,14),stretch=1+Math.min(1.28,speed*k*.0016/radius);
   data[n++]=x;data[n++]=y;data[n++]=radius*2*stretch;data[n++]=0;
   data[n++]=dx/speed;data[n++]=dy/speed;data[n++]=stretch;
   data[n++]=clamp(.47+radius*.19)*clamp(a.h*110+.26)
  }
  draw(beads,g.POINTS);
  g.disable(g.BLEND);g.disableVertexAttribArray(1)
 }
}
