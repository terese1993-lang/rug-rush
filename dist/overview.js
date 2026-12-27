'use strict'
let selectedSpot=false;
function overview(){
 if(mode!=='play'||settling)return;
 if(waiting){toast('先换上亮起的工具');return}
 panel('atlas',closeBtn+'<h2 id="heading">'+soil.name+'</h2><p>'+rooms[venue].name+' · '+sizeLabel()+' · 点击地毯移动到该处</p><canvas id="atlasMap" width="512" height="1024" aria-label="全毯清洗进度"></canvas><button class="minor" data-do="find">定位漏洗处</button>');
 const card=$('overlay').firstElementChild;card.className='sheet atlas';
 const map=$('atlasMap'),g=map.getContext('2d');
 g.drawImage(cloth,0,0);
 const layer=paper(512,1024),a=layer.getContext('2d');
 a.drawImage(filth,0,0);
 for(let i=0;i<N*M;i++)miniMask.data[i*4+3]=wash[i*4];
 miniCtx.putImageData(miniMask,0,0);a.globalCompositeOperation='destination-in';a.drawImage(mini,0,0,512,1024);
 g.drawImage(layer,0,0);g.globalAlpha=.48;g.drawImage(mini,0,0,512,1024);g.globalAlpha=1;
 const x=(p.x/half+1)*256,y=(1-p.z/lengthZ)*1024,w=bladeRadius()*256/half;
 for(const [color,width] of [['#112733',17],['#80ffde',9]]){
  g.strokeStyle=color;g.lineCap='round';g.lineWidth=width;
  g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.stroke()
 }
 map.onclick=e=>{
  const r=map.getBoundingClientRect();
  p.tx=clamp(((e.clientX-r.left)/r.width*2-1)*half,-limit,limit);
  p.tz=clamp((1-(e.clientY-r.top)/r.height)*lengthZ,0,lengthZ);
  selectedSpot=fastTravel=true;hide()
 };
 card.querySelector('[data-do=find]').onclick=()=>{hide();find()}
}
$('survey').onclick=overview
