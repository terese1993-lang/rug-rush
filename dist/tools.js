'use strict'
// Tool sizes are measured at the contact plane. Spray tapers back to the nozzle.
function block(x,y,w,h,r,fill){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}
function oval(x,y,rx,ry,fill){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.fillStyle=fill;c.fill()
}
const rubber=['#112126','#4b5c60','#202e30','#162125','#090e11'];
const brass=['#755323','#f2c68c','#fff4bd','#d6963a','#996432','#392e22'];
const enamel=['#124f52','#29a9a9','#90f4d4','#33b7b1','#12616a','#0a3745'];
function barrel(y,r,h,cols=chrome){
 block(-r,y,r*2,h,r*.13,gradient(-r,0,r,0,cols));
 block(-r,y,r*2,Math.min(h*.16,.004),.001,'#ffffff4f')
}
function brushDeck(x,y,k){
 const b=k*bladeRadius(),oscillate=Math.sin(spin*3)*.008*power;
 c.save();c.translate(x,y);c.scale(b,b);
 oval(.025,.065,1.13,.84,'#111c1e26');oval(0,.03,1.035,.79,'#0b0c0b7c');
 for(let i=0;i<76;i++){
   let a=i/76*2*pi,t=clock+(i%4)*1.1,n=noise(i,t*2.8),s=.11+.12*power*n;
   let r=.94+power*n*.18;
   c.globalAlpha=.68+.3*n;c.drawImage(mist[i%8],Math.sin(a)*r-s,Math.cos(a)*r*.77-s,s*2,s*1.72)
 }
 c.globalAlpha=1;
 oval(0,0,1,.746,'#14242b');
 for(let i=0;i<139;i++){
   let a=spin+i*2*pi/139,cos=Math.cos(a),sin=Math.sin(a);
   let px=cos,py=sin*.747;
   c.lineWidth=.039;c.strokeStyle=i%4===0?'#e1f7e8':i%2?'#64979b':'#344752';
   c.beginPath();c.moveTo(px*.91,py*.96-.13);c.lineTo(px-.054*sin,py+.019*cos);c.stroke()
 }
 const metal=gradient(-1,0,1,.3,chrome);
 oval(0,-.098,.998,.742,'#122125');oval(0,-.154,.997,.749,metal);
 oval(0,-.174,.983,.738,'#2c4245');
 let g=c.createRadialGradient(-.34,-.71,.024,0,-.19,.996);
 g.addColorStop(0,'#e0fffe');g.addColorStop(.18,'#72d8d2');g.addColorStop(.45,'#149c9a');g.addColorStop(.8,'#075462');g.addColorStop(.94,'#0a3745');g.addColorStop(1,'#374e57');
 oval(0,-.203,.948,.70,g);oval(0,-.197,.79,.56,'#021c222c');
 for(let i=0;i<10;i++){
  let a=i*pi/5,px=.87*Math.cos(a),py=.62*Math.sin(a)-.208;
  oval(px,py,.026,.022,'#07313c');oval(px,py-.009,.018,.015,'#c1dddf')
 }
 c.save();c.translate(0,-.19);c.scale(1,.71);
 for(let i=0;i<28;i++){
  c.rotate(pi/14);block(-.034,-.75,.068,.208,.025,'#adf5ed78');block(-.036,-.76,.066,.201,.025,'#082b33')
 }
 c.restore();oval(0,-.216,.53,.39,metal);
 oval(0,-.248,.48,.36,'#13262d');oval(0,-.30,.451,.334,gradient(-.39,-.5,.26,-.07,rubber));
 for(let i=0;i<4;i++){
  let a=spin+i*pi*.5;
  oval(.35*Math.cos(a),-.303+.25*Math.sin(a),.044,.03,i===0?'#ffca66':'#9ecac9')
 }
 for(let i=0;i<57;i++){
  let a=i*2.3,r=(i*13%55)/88+.28;
  oval(r*Math.cos(a),-.19+r*Math.sin(a)*.72,.006+i%4*.005,.006+i%4*.004,'#d9fffd6c')
 }
 c.translate(0,-.26);c.rotate(-Math.atan2(W*.78-x,H-y+b*.35)+oscillate+.045*tilt)
 let l=Math.hypot(W*.78-x,H-y+b*.35)/b;
 barrel(-.12,.219,.56,chrome);barrel(.15,.16,l+1);barrel(.36,.207,.34,rubber);
 for(let i=0;i<6;i++)barrel(.38+i*.052,.211,.026,rubber);
 barrel(.71,.181,.046,brass);barrel(1.06,.175,.16,enamel);
 c.strokeStyle='#14252b';c.lineWidth=.048;c.beginPath();c.moveTo(.27,.09);c.bezierCurveTo(.47,.55,.16,1.2,.22,l+.6);c.stroke();
 c.restore()
}
function sprayFan(x,y,k,soap){
 const width=bladeRadius()*k;
 let nx=x+(W*.71-x)*.38+drive.flexX*k*.041;
 let ny=y+Math.min(H*.288,k*.49)+k*(.038*torque+.017*power+.013*drive.kick);
 const on=clamp(power*1.65);
 c.save();
 if(on>.015){
  // Individual jets have slightly different transit times. As the nozzle moves, the
  // end of a jet still points back to the patch the water was launched towards.
  const delay=soap?.051:.031,flow=clock*(soap?3.15:6.9);
  c.lineCap='round';
  for(let i=0;i<176;i++){
   const u=i/175*2-1,seed=i*2.768,phase=(flow*(.87+.03*(i%11))+seed)%1;
   const r=noise(i,clock*12.6),jitter=(r-.5)*.082;
   const edge=.25+.75*smooth((1-Math.abs(u))/.27);
   const ex=x+(u+jitter)*width-p.vx*delay*k;
   const ey=y+k*(-.079*(1-u*u)+.045*(r-.5)+p.vz*delay*.74);
   const px=t=>mix(nx,ex,t)+Math.sin(seed+t*4)*.0029*k*t;
   const py=t=>mix(ny,ey,t)-k*(soap?.057:.024)*t*(1-t)*4;
   if(!soap){
    c.globalAlpha=(.068+.097*r)*edge*on;c.strokeStyle=i%4?'#dcf4ff':'#98c6d8';c.lineWidth=.0053*k*(.4+r);
    c.beginPath();c.moveTo(nx,ny);c.quadraticCurveTo(px(.5),py(.5),ex,ey);c.stroke()
   }
   const from=Math.max(0,phase-(.083+.32*r));
   c.globalAlpha=on*edge*(.11+r*.51);c.lineWidth=k*(soap?.006:.0026)*(.3+r);
   c.strokeStyle=soap?'#feffff':i%3?'#e9fcff':'#9bcbdb';
   c.beginPath();c.moveTo(px(from),py(from));c.lineTo(px(phase),py(phase));c.stroke();
   if(i%2===0){
    const size=k*(soap?.08:.039)*(.39+r)*on;
    c.globalAlpha=(soap?.71:.22)*on*edge;
    c.drawImage(mist[i%7],ex-size,ey-size*(soap?1:1.65),2*size,2*size)
   }
   if(i%3===0){
    const q=k*(soap?.016:.009)*(.6+1.26*r)*(.42+phase);
    c.globalAlpha=on*(soap?.69:.42)*edge;
    c.drawImage(mist[(i+2)%8],px(phase)-q,py(phase)-q,2*q,2*q)
   }
  }
 }
 c.globalAlpha=1;
 if(on<.14){
   c.lineWidth=2;c.strokeStyle='#ffffff99';c.setLineDash([5,6]);c.beginPath();c.ellipse(x,y,width,k*(soap?.18:.109),0,0,pi*2);c.stroke()
 }
 c.restore();c.save();c.translate(nx,ny);c.scale(k,k);c.rotate(-Math.atan2(W*.84-nx,H-ny+k*.02)+.02*tilt);
 let len=Math.hypot(W*.84-nx,H-ny)/k+.15;
 barrel(-.004,.053,.085,soap?enamel:['#713517','#ffda8e','#f19532','#c65412','#803017']);
 barrel(.065,.046,.078,brass);
 for(let i=0;i<5;i++)barrel(.072+.009*i,.047,.003,brass);
 barrel(.12,.024,len,chrome);
 barrel(.139,.034,.01,rubber);
 if(soap){
  c.save();c.translate(-.012,.23);c.rotate(1.12);
  barrel(-.055,.056,.165,brass);barrel(.087,.084,.063,rubber);
  block(-.127,.145,.254,.34,.047,gradient(-.127,0,.127,0,['#859096','#eee','white','#cfdedb','#859699']));
  block(-.117,.208,.234,.266,.039,gradient(-.117,0,.117,0,['#456868','#78c8c0','#c6f8e4','#6cb6ae','#377172']));
  for(let i=0;i<5;i++)block(-.072,.245+i*.042,i%2?.05:.085,.006,.002,'#f7ffffd2');
  c.restore();barrel(.178,.058,.107,rubber);barrel(.196,.062,.024,enamel)
 }
 barrel(.32,.05,.1,chrome);barrel(.35,.055,.026,brass);barrel(.411,.076,Math.max(.2,len),rubber);
 for(let i=0;i<9;i++)barrel(.425+i*.027,.079,.014,rubber);
 c.restore()
}
function drawTools(){
 if(tool==='wash'){drawWater();return}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 let [x,y,k]=project(p.x,p.z);y+=H*swap*swap*.31;
 if(tool==='brush')brushDeck(x,y,k);else sprayFan(x,y,k,tool==='soap')
 if(tool!=='soap')glints()
}
