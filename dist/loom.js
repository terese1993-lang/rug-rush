'use strict'
// Width and reach are metres. The blade keeps the same physical width on every rug.
const widths=[5,5.5,6,6.5,7,7.5,7,6,6.5,8,7.5,6,8,7,7.5,7,8.5,6.5,9];
let half=1.5,lengthZ=6,units=N/3,limit=1.3;
function sizeRug(width){
 half=width/2;lengthZ=width*2;units=N/width;limit=half-.145;
}
function sizeLabel(width=half*2){return width+' × '+Number((width*2).toFixed(1))+' 米'}
let lift=0;
function bladeRadius(){return head.wide+.043*lift}

const dyes=[
 ['#132c40','#dcb765','#efe3c2','#ac5038'],
 ['#164440','#d8b36c','#fff0c9','#b65440'],
 ['#54283b','#db9c6b','#ffe8b2','#85344d'],
 ['#282640','#c9984c','#ece4da','#507288'],
 ['#5b301b','#d99155','#f5daa3','#377577'],
 ['#203752','#a9cbd0','#f5f2d5','#448781']
];
// A running border of nested lozenges, tiny leaves and threads, drawn at texture scale.
function selvedge(g,palette,border,style){
 const [ground,gold,flax,accent]=palette;
 function stripe(d,w,color){
  g.lineWidth=w;g.strokeStyle=color;g.strokeRect(d,d,512-2*d,1024-2*d)
 }
 stripe(border/2,border,ground);
 for(let d of [1.5,4,border-4,border-1.5])stripe(d,d%1?1.8:1,d%1?gold:flax);
 for(let side=0;side<4;side++){
  g.save();g.translate([0,512,512,0][side],[0,0,1024,1024][side]);g.rotate(side*pi/2);
  const w=side%2?1024:512,mid=border/2;
  const count=Math.round((w-border)/(border*.98)),step=(w-border)/count;
  for(let i=0;i<count;i++){
   g.save();g.translate(mid+step*i,mid);g.scale(step/24,border/24);
   const diamond=(x,y,a,b,color)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(x-a,y);g.lineTo(x,y-b);g.lineTo(x+a,y);g.lineTo(x,y+b);g.closePath();g.fill()
   }
   diamond(0,0,9.4,7.1,gold);diamond(0,0,7.1,5.3,i%2?ground:accent);
   if(style%2&&i%2){
    for(let s of [-1,1]){diamond(s*3,0,2.8,1.3,flax);diamond(0,s*2.4,1.7,2.2,gold)}
   }else{diamond(0,0,4.5,3.5,flax);diamond(0,0,2,1.8,accent)}
   for(let s of [-1,1])diamond(12,s*3.8,3.5,2.7,s<0?gold:accent);
   diamond(12,0,1.5,1.4,flax);
   g.restore()
  }
  g.restore()
 }
}
// The woven designs are remixed. The pixel portrait stays exclusive to its own job.
function woven(pic,design){
 const mat=paper(512,1024),g=mat.getContext('2d');
 const border=design.border,side=512-2*border,height=1024-2*border;
 g.imageSmoothingQuality='high';
 g.save();g.translate(border,border);
 if(design.flip){g.translate(side,0);g.scale(-1,1)}
 if(design.hue)g.filter='hue-rotate('+design.hue+'deg) saturate(1.09)';
 if(design.layout===0)g.drawImage(pic,0,0,side,height);
 else{
  const cols=design.layout===1?1:2,rows=design.layout===1?2:design.layout===2?2:4;
  let w=side/cols,h=height/rows;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   g.save();g.translate(i*w,j*h);
   if(j%2){g.translate(0,h);g.scale(1,-1)}
   if(i%2){g.translate(w,0);g.scale(-1,1)}
   const crop=rows===cols?1024:512;
   g.drawImage(pic,0,crop===1024?0:design.crop,512,crop,0,0,w+.5,h+.5);g.restore()
  }
 }
 g.restore();
 selvedge(g,dyes[design.color],border,design.layout);
 return mat
}
let endless=false,order=0,patternId=0,orderJob=null;
const variants=['花庭','双璧','锦格','繁花'];
function rollOrder(index){
 const r=seed(((stats.loomSeed||1)^Math.imul(index+1,0x9e3779b1))>>>0);
 const pick=n=>Math.floor(r()*n);
 // Rotate to a different family each time, with a new cut, dye and dirt field.
 const motifs=[7,0,8,1,9,2,10,3,11,4,12,5,13,14,15,16,17,18];
 const motif=motifs[(index+stats.loomSeed%motifs.length)%motifs.length];
 // After three mixed orders, offer one lighter scrape. Adjacent orders use distinct recipes.
 const single=index%4===0;
 const rotation=(stats.loomSeed+Math.floor(index/4)*3)%5;
 const stain=single?0:1+(rotation+index%4-1)%5,base=levels[stain];
 const layout=motif>=7?0:(index+pick(3)+1)%4,color=pick(dyes.length);
 const design={border:23+pick(12),flip:r()<.5,layout,color,hue:motif>=7?pick(7)*10-30:pick(11)*24-120,crop:pick(513)};
 const accents=[[1,3,16,17],[4,17,18],[3,15,16],[2,15,16],[1,17,18],[2,15,18]][stain];
 const soilMix=accents[pick(accents.length)];
 const width=5.5+pick(8)*.5;
 const soil={...base,d:single?1.65:Math.min(5.5,base.d+.08*Math.min(index,8)),
  name:levels[motif].name+' · '+variants[layout],
  label:single?'浮灰与'+levels[soilMix].label:base.label+'与'+levels[soilMix].label,
  extra:levels[soilMix]};
 const job={...jobs[stain],pile:jobs[motif].pile,drag:jobs[motif].drag,tip:single?'慢推吸水，回拉带走污渍':jobs[stain].tip};
 return {motif,level:stain,cloth:woven(pics[motif],design),soil,job,width,id:1+pick(999999)}
}
