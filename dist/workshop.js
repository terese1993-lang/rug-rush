'use strict'
// Each pass treats a real area of the rug. The next tool acts on the previous surface.
const jobs=[
 ['平织','慢推带走浮灰，深色泥点再回拉一次',.12,'wash'],
 ['短绒','用泡沫溶开茶渍',.27,'soap wash'],
 ['长绒','逆毛阻力大，回拉更省力',.48,'brush wash'],
 ['粗织','先冲散泥沙，再刷底层',.61,'jet brush wash'],
 ['密绒','起泡后把果渍刷出来',.64,'soap brush wash'],
 ['厚绒','油垢黏手，放慢速度',.97,'soap brush jet wash'],
 ['簇绒','洗掉爪印，露出合影',.81,'soap brush jet wash'],
 ['圈绒','慢推聚水，急停甩出水珠',.41,'wash'],
 ['天鹅绒','逆绒慢推，顺绒回拉',.57,'soap wash'],
 ['浮雕厚绒','先刷松龙鳞上的油泥',.93,'brush jet wash'],
 ['粗麻','用水枪冲掉泥脚印',.62,'jet wash'],
 ['羊毛长绒','逆绒阻力大，回拉省力',.78,'brush wash'],
 ['高低圈绒','遇到厚绒带，放慢推速',.84,'wash'],
 ['短绒','从雪地的脚印开始冲洗',.33,'jet wash'],
 ['天鹅绒','打泡后顺绒刷走果汁',.68,'soap brush wash'],
 ['粗织','沿着车辙刷掉机油',.83,'brush jet wash'],
 ['平织','推开沙脊，回拉收水',.22,'wash'],
 ['羊毛长绒','先浸透散落的花瓣印',.74,'soap wash'],
 ['高低圈绒','先起泡，再把蓝墨水冲淡',.86,'soap jet wash']
].map(([pile,tip,drag,seq])=>({pile,tip,drag,seq:seq.split(' ')}));
const kit={
 wash:{name:'刮吸器',action:'刮吸',wide:.326,speed:4.4,weight:.26,boost:'增强刮吸',prompt:'推走积水，回拉也能刮干净',icon:'M2 4h20v5H2zM10 9v4l5 8h4l-5-9V9'},
 jet:{name:'高压水枪',action:'冲泥',wide:.405,speed:3.7,weight:.11,boost:'加大水压',prompt:'扇形水柱冲开污水，横扫也能清',icon:'M12 11l7 7-3 3-7-7zM8 10 3 6m9 1-1-5M6 14l-4-1'},
 brush:{name:'圆盘刷',action:'刷洗',wide:.353,speed:2.92,weight:.83,boost:'加速旋刷',prompt:'慢慢推移，按住不动可以定点刷洗',icon:'M3 11a9 6 0 0 0 18 0 9 6 0 0 0-18 0M3 11v4c0 8 18 8 18 0v-4M9 8V3h6v5M8 17v3m8-3v3'},
 soap:{name:'泡沫枪',action:'打泡',wide:.445,speed:4.1,weight:.08,boost:'浓密泡沫',prompt:'喷上白色泡沫，深色处再补一下',icon:'M3 14a6 6 0 1 0 12 0 6 6 0 0 0-12 0M12 7a5 5 0 1 1 4 7M4 5a1 1 0 1 0 2 0 1 1 0 0 0-2 0M19 19h1'}
};
let job,phase,tool,head,waiting=false,target,sourceDirt,friction=0,torque=0,spin=0,shudder=0,stroke=0,swap=0;
let passImages={},previousTool='',pointerPressure=0;
const toolAudio={soap:new Audio('soap.wav'),brush:new Audio('brush.wav'),jet:new Audio('jet.wav')};
for(let a of Object.values(toolAudio)){a.loop=true;a.preload='auto';a.volume=0}
function selectAudio(){
 if(!toolAudio.wash)toolAudio.wash=waterAudio;
 if(toolAudio[tool]!==waterAudio){waterAudio.volume=0;waterAudio.pause();waterAudio=toolAudio[tool]}
}
function treatment(t){
 if(t==='wash')return cloth;
 if(passImages[t])return passImages[t];
 const mat=paper(512,1024),g=mat.getContext('2d'),img=cloth.getContext('2d').getImageData(0,0,512,1024),pix=img.data;
 const dirt=sourceDirt.getContext('2d').getImageData(0,0,512,1024).data;
 let R=seed(51+patternId),isSoap=t==='soap',isBrush=t==='brush',isFirst=phase===0;
 for(let y=0,b=0;y<1024;y++)for(let x=0;x<512;x++,b+=4){
  const v=noise(x*.08+y*.003,y*.1),u=noise(x*.041+v,y*.036+v),grain=R()-.5;
  let swirls=0;
  if(isBrush){
   const cx=(x+45*Math.sin(y*.012))%149-74,cy=(y+44*Math.sin(x*.011))%124-62;
   let r=Math.hypot(cx,cy);swirls=Math.sin(r*.57+v*.85)*.5+Math.sin(r*1.4+v)*.25+Math.sin(r*.24)*.25
  }
  let suds=isSoap?clamp(.81+(u-.5)*.52+grain*.19,.5,.985):isBrush?clamp(.38+u*.45+swirls*.17):clamp(.14*u+.13*noise(x*.08+v,y*.006));
  for(let k=0;k<3;k++){
   const base=isSoap?dirt[b+k]:mix(pix[b+k],dirt[b+k],isBrush?.53:isFirst?.71:.16);
   const l=isSoap?224+k*4+v*15+grain*30:isBrush?157+v*34+grain*35+swirls*26+soil.tint[k]*.34:177+24*k+grain*30;
   pix[b+k]=mix(base*(t==='jet'?.76:1),l,suds)
  }
 }
 g.putImageData(img,0,0);
 for(let i=0;i<(isSoap?8600:isBrush?3600:1450);i++){
  let x=R()*512,y=R()*1024,r=.35+R()**3*(isSoap?5.8:3.2);
  g.lineWidth=.65;g.strokeStyle=isSoap?'#7b9baf69':'#fff7';g.beginPath();g.ellipse(x,y,r,t==='jet'?r*2:r,0,0,pi*2);g.stroke();
  if(isSoap){g.fillStyle='#fffC';g.beginPath();g.arc(x-.3*r,y-.49*r,r*.38,0,pi*2);g.fill()}
 }
 return passImages[t]=mat
}
function setupJob(){
 job=orderJob||jobs[level];phase=0;resetFilm();previousTool='';sourceDirt=filth;passImages={};beginPass()
}
function beginPass(){
 waiting=false;tool=job.seq[phase];head=kit[tool];friction=torque=shudder=stroke=pointerPressure=0;
 resetDrive();swap=phase?1:0;boost=false;lift=0;fastTravel=false;
 selectAudio();$('mode').setAttribute('aria-pressed','false');$('mode').querySelector('span').textContent=head.boost;
 $('mode').title='切换'+head.boost;$('find').hidden=true;
 filth=phase?target:sourceDirt;target=treatment(tool);total=0;
 for(let i=0;i<left.length;i++){
  let base=hard[i];
  let resist=tool==='soap'?.58+base*.12:tool==='jet'?.55+base*.20:tool==='brush'?.57+base*(level===5?.41:.30):phase?.64+base*.22:base;
  left[i]=resist;work[i]=resist;total+=left[i];
  wash[i*4]=255;visible[i]=1
 }
 remain=total;dirtyFrame=true;drops.length=rings.length=0;power=impact=0;
 $('dirt').textContent=sizeLabel();
 updateSteps();refresh()
}
const work=new Float32Array(N*M);
function updateSteps(){
 $('steps').parentElement.classList.toggle('multi',job.seq.length>1);
 const el=$('steps');el.hidden=job.seq.length===1;
 el.innerHTML=job.seq.map((t,i)=>{
  let active=i===phase&&!waiting,done=i<phase||i===phase&&waiting,now=i===phase+1&&waiting;
  return '<button class="'+(done?'past':active?'using':now?'pick':'locked')+'" data-step="'+i+'" '+(done?'disabled':'')+'><svg viewBox="0 0 24 24"><path d="'+(done?'M5 12l4 5L20 6':kit[t].icon)+'"/></svg><span>'+(now?'换':'')+kit[t].name+'</span></button>'
 }).join('');
 $('phase').hidden=job.seq.length===1;
 $('phase').textContent=waiting?'换上'+kit[job.seq[phase+1]].name:(phase+1)+' / '+job.seq.length+' · '+head.action;
 $('phase').classList.toggle('ready',waiting);$('mode').hidden=waiting;
 $('guide').hidden=job.seq.length===1;$('guide').textContent=waiting?'点击下方亮起的工具':soil.label+' · '+(phase?head.prompt:job.tip);
 $('guide').classList.toggle('ready',waiting)
}
function takeTool(i){
 if(mode!=='play'||settling)return
 if(waiting&&i===phase+1){
   stop();previousTool=tool;phase++;beginPass();listen();toast(head.prompt,2100);return
 }
 if(waiting){toast('这一遍洗好了，换上'+kit[job.seq[phase+1]].name);return}
 toast(i===phase?head.prompt:'先用'+head.name+'把这一遍做完')
}
$('steps').onclick=e=>{let btn=e.target.closest('button');if(btn)takeTool(+btn.dataset.step)}
$('guide').onclick=()=>takeTool(phase+(waiting?1:0));
$('phase').onclick=$('guide').onclick;
function passDone(){
 if(phase===job.seq.length-1){finish();return}
 stop();waiting=true;impact=.48;progress=(phase+1)/job.seq.length;remain=0;
 for(let i=0;i<left.length;i++){left[i]=0;wash[i*4]=0}
 dirtyFrame=true;refresh();$('find').hidden=true;updateSteps();
 toast(head.action+'完成，换上'+kit[job.seq[phase+1]].name,2600)
}
function footprint(x,z,dx,dz,speed,dt){
 const width=bladeRadius(),radius=tool==='brush'?width:tool==='jet'?.114:.185;
 const travel=Math.abs(dz)/(2*radius)+Math.abs(dx)/(2*width);
 const amount=(tool==='brush'?travel*.63+dt*3.6:travel*.89+dt*(tool==='soap'?2.6:3.2))*(boost?1.55:1);
 if(!amount)return 0;
 let acc=0,num=0;
 let top=Math.max(0,Math.floor((lengthZ-z-radius)*units)),bottom=Math.min(M-1,Math.ceil((lengthZ-z+radius)*units));
 for(let j=top;j<=bottom;j++){
  const v=Math.abs(lengthZ-(j+.5)/units-z)/radius;if(v>=1)continue;
  let span=width*(tool==='brush'?Math.sqrt(1-v*v):1-v*v*.12);
  let start=Math.max(0,Math.floor((x+half-span)*units)),end=Math.min(N-1,Math.ceil((x+half+span)*units));
  for(let i=start;i<=end;i++){
   let a=j*N+i;
   let u=(i+.5)/units-half-x;
   let f=smooth((span-Math.abs(u))/(tool==='jet'?.05:.078))*smooth((1-v)*3.8);
   if(tool==='brush')f*=.89+.11*Math.cos(66*Math.hypot(u,v*radius)+spin);
   if(f<=0)continue;
   num+=f;
   let d=Math.min(left[a],amount*f);
   acc+=d;remain-=d;left[a]-=d;
   disturb(a,f*(tool==='jet'?1:.51),f*(tool==='soap'?.76:tool==='brush'?.48:.19),tool==='brush'?f*u/width:0)
  }
 }
 if(acc)dirtyFrame=true;return clamp(acc/(num*amount+.0001))
}
