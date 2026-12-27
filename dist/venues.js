'use strict'
// Groups use permanent save indices. Endless orders follow the motif, not the stain.
const rooms=[
 {name:'工坊',levels:[0,2,6,15]},
 {name:'花庭',levels:[1,4,10,17]},
 {name:'水岸',levels:[3,7,12]},
 {name:'夜空',levels:[8,11,13,18]},
 {name:'王庭',levels:[5,9,14,16]}
];
let venue=0;
function roomOf(i){return rooms.findIndex(r=>r.levels.includes(i))}
function roomFloor(n){
 const room=rooms[n];
 if(room.floor)return room.floor;
 if(n===0)return room.floor=floorMap();
 const tile=paper(1024,1024),g=tile.getContext('2d'),R=seed(612+n*13);
 const choose=a=>a[Math.floor(R()*a.length)];
 const ring=(x,y,r,color,width)=>{
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,pi*2);g.stroke()
 };
 function star(x,y,tips,r,s,fill,stroke,width){
  g.beginPath();
  for(let k=0;k<2*tips;k++){
   const a=k*pi/tips,len=k%2?s:r;g.lineTo(x+len*Math.cos(a),y+len*Math.sin(a))
  }
  g.closePath();g.fillStyle=fill;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 if(n===1){
  // Slate slabs, fine seams, fallen leaves and blossoms.
  g.fillStyle='#28392e';g.fillRect(0,0,1024,1024);
  for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
   const x=i*256+(j%2)*128,y=j*128;
   g.fillStyle=choose(['#758777','#7a8980','#70877e','#61756a','#8a9682','#677770']);
   g.fillRect(x+2,y+2,252,124);g.fillStyle='#e0e1b953';g.fillRect(x+3,y+2,250,1.8)
  }
  for(let i=0;i<182;i++){
   const leaf=R()<.32,size=leaf?12+R()*19:4+R()*10;
   g.save();g.translate(32+R()*960,32+R()*960);g.rotate(R()*pi*2);g.scale(size,size);
   g.fillStyle=leaf?choose(['#c9a244','#8b502d','#b6ac48','#638039']):choose(['#fccac3','#fff7db','#efa6a3']);
   g.shadowBlur=2;g.shadowOffsetY=2;g.shadowColor='#001908a8';g.beginPath();
   g.moveTo(-1,0);g.bezierCurveTo(-.57,-.58,.57,-.66,1,0);g.bezierCurveTo(.75,.47,-.43,.8,-1,0);g.fill();
   g.shadowBlur=g.shadowOffsetY=0;g.strokeStyle='#fff7bd85';g.lineWidth=.055;g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(-.32,.14,.86,0);g.stroke();g.restore()
  }
 }else if(n===2){
  g.fillStyle='#b4d5cb';g.fillRect(0,0,1024,1024);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const x=i*64,y=j*64,border=(i%8===0||j%8===0);
   g.fillStyle=border?'#1c6671':choose(['#5fabb0','#4096a4','#6eb5b6','#4bafad','#408fa2','#4999a7']);
   g.fillRect(x+1,y+1,62,62);g.fillStyle='#dfffffa6';g.fillRect(x+2,y+2,60,1.7);
   if(border)star(x+32,y+32,4,21,10,'#d5eddd','#91c9c3',2)
  }
 }else if(n===3){
  g.fillStyle='#172341';g.fillRect(0,0,1024,1024);
  for(let i=0;i<16;i++){
   const x=i%4*256+128,y=Math.floor(i/4)*256+128;
   g.fillStyle=choose(['#283559','#293457','#223565','#232754']);g.fillRect(x-127,y-127,254,254);
   ring(x,y,106,'#727198',1.4);ring(x,y,101,'#a6936f',1.6);ring(x,y,67,'#656a87',1);
   const gold='#ddbf7e';
   star(x,y,8,88,22,'#35396b','#c9a571',2);star(x,y,4,74,12,'#af915d',gold,2);
   ring(x,y,11,gold,3);
   for(let j=0;j<8;j++)star(x+Math.cos(j*pi/4+.39)*84,y+Math.sin(j*pi/4+.39)*84,4,8,3,gold)
  }
  for(let i=0;i<2000;i++)star(1024*R(),1024*R(),4,1+R()**4*6,.86,'#fff3cbbb')
 }else{
  g.fillStyle='#70493a';g.fillRect(0,0,1024,1024);
  for(let i=0;i<64;i++){
   const x=(i%8)*128+64,y=Math.floor(i/8)*128+64;
   g.fillStyle=choose(['#bf784d','#ab6444','#cc8a59','#b07150']);g.fillRect(x-62,y-62,124,124);
   const glaze=(i+Math.floor(i/8))%2===0;
   star(x,y,8,62,43,glaze?'#196568':'#8f402e','#ecc687',3);
   star(x,y,8,43,20,'#edc888','#fbe5b1',1.5);
   star(x,y,8,31,13,glaze?'#723929':'#20616a');
   ring(x,y,7,'#ffe6a4',3)
  }
 }
 const data=g.getImageData(0,0,1024,1024),d=data.data;
 for(let y=0,k=0;y<1024;y++)for(let x=0;x<1024;x++,k+=4){
  const lum=(noise(x*.033,y*.033)-.5)*22+(R()-.5)*24;
  d[k]+=lum;d[k+1]+=lum;d[k+2]+=lum
 }
 g.putImageData(data,0,0);return room.floor=tile
}
// Reflected light falls on the textile as well as the exposed floor.
const roomLight=`
  if(room==1.){
    vec2 b=w*2.3+vec2(.034*sin(t*.83+w.y),.031*sin(t*.37+w.x));
    float sun=smoothstep(.38,.59,noise(b)*.53+noise(b*3.5)*.34+noise(b*8.)*.13);
    col*=mix(vec3(.79,.88,.84),vec3(1.11,1.06,.97),sun);
  }else if(room==2.){
    vec2 b=w*9.+vec2(.52*t,-.23*t);
    float lens=sin(b.x+.94*sin(1.28*b.y))+.76*sin(b.y+.94*sin(b.x+.6*t));
    float caustic=pow(max(0.,1.-abs(lens)*.82),3.);
    col*=vec3(.94,1.035,1.055);
    col+=vec3(.58,1.,1.)*caustic*(edge<0.?.235:.027+.049*wet);
  }else if(room==3.){
    float glow=sin(2.5*w.x+1.7*w.y+.84*cos(w.y*4.+t*.35));
    col*=vec3(.84,.88,1.04);
    col+=vec3(.11,.13,.28)*(.18+.36*wet)*(.55+.45*glow);
  }else if(room==4.){
    float shade=smoothstep(.58,.92,cos(w.x*5.8-w.y*3.4));
    col*=vec3(1.12,1.025,.90)*(1.-.148*shade);
  }
`
