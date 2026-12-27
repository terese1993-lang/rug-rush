'use strict'
const levels=[
 ['暮橙花窗','浮灰与泥点',1.35,'dust',[148,123,94]],
 ['松间白鹤','茶渍',2,'coffee',[137,93,61]],
 ['奶油方格','泥脚印',3,'boot',[112,85,59]],
 ['锦鲤潮汐','海滩淤泥',3.6,'clay',[101,89,69]],
 ['林间百合','陈年果汁',4,'berry',[116,63,69]],
 ['紫金宫殿','顽固油垢',5,'oil',[59,52,42]],
 ['乐芙丝和双双','三花爪印',4.6,'paw',[97,72,60]],
 ['珊瑚浅湾','潮沙',1.62,'clay',[126,109,75]],
 ['月下雪鸮','咖啡渍',2.5,'coffee',[107,72,46]],
 ['赤金游龙','黑油泥',4.7,'oil',[76,58,43]],
 ['秋林双鹿','雨后脚印',3.2,'boot',[103,87,56]],
 ['玉兔花园','覆盆子汁',3.5,'berry',[142,54,78]],
 ['落日山谷','砂砾浮尘',1.9,'dust',[151,115,80]],
 ['极光雪峰','融雪泥印',2.2,'boot',[113,99,82]],
 ['金羽孔雀','石榴汁',3.7,'berry',[136,57,60]],
 ['秋日列车','机油车辙',4.45,'tracks',[62,54,45]],
 ['沙洲驼铃','风积细沙',1.8,'dunes',[174,129,72]],
 ['樱雨庭院','花瓣染渍',2.85,'petals',[150,73,93]],
 ['星海鲸歌','蓝墨水',3.85,'ink',[41,53,102]]
].map(([name,label,d,type,tint])=>({name,label,d,type,tint}))
let pics=[],thumbs=[],mode='loading',finger=null,lastX=0,lastY=0,keys=new Set(),age=0,meters=0,progress=0,found=0,fastTravel=false,stats={},sound=true,waterAudio=new Audio('wash.wav'),tipTimer;
waterAudio.loop=true;waterAudio.preload='auto';waterAudio.volume=0;
try{stats=JSON.parse(localStorage.getItem('rug-notes-3')||'{}');sound=stats.sound!==false}catch{}
function keep(){try{localStorage.setItem('rug-notes-3',JSON.stringify(stats))}catch{}}
function uiSound(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+(sound?'<path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg>'
 $('sound').title=sound?'关闭水声':'开启水声';$('sound').setAttribute('aria-label',$('sound').title)
}
// Short filtered mechanical and water transients over the existing loop.
let ear,knock,lastTap=-1;
function listen(){
 if(!sound)return;
 if(waterAudio.paused)waterAudio.play().catch(()=>{});
 if(!window.AudioContext)return;
 try{
  if(!ear){
   ear=new AudioContext();knock=ear.createBuffer(1,Math.round(ear.sampleRate*.13),ear.sampleRate);
   const data=knock.getChannelData(0);
   for(let i=0;i<data.length;i++){
    const t=i/ear.sampleRate;
    data[i]=(.46*Math.sin(2*pi*(128*t-220*t*t))*Math.exp(-40*t)+(rand()-.5)*Math.exp(-29*t))*(1-Math.exp(-1200*t))
   }
  }
  if(ear.state==='suspended')ear.resume().catch(()=>{})
 }catch{}
}
function tapImpact(strength){
 if(!sound||!ear||!knock||ear.state!=='running'||clock-lastTap<.115||strength<.21||mode!=='play')return;
 lastTap=clock;
 const tap=ear.createBufferSource(),filter=ear.createBiquadFilter(),gain=ear.createGain();
 tap.buffer=knock;tap.playbackRate.value=.87+rand()*.45;
 filter.type='lowpass';filter.frequency.value=1350+2900*strength;gain.gain.value=.24*strength;
 tap.connect(filter).connect(gain).connect(ear.destination);tap.start()
}
function toast(text,ms=1900){clearTimeout(tipTimer);$('note').textContent=text;$('note').classList.add('show');tipTimer=setTimeout(()=>$('note').classList.remove('show'),ms)}
function setSize(){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2400000/(W*H)));
 for(let a of [pane,fx]){a.width=Math.round(dpr*W);a.height=Math.round(dpr*H)}
}
function stop(){resetDrive();finger=null;keys.clear();fastTravel=false;p.tx=p.x;p.tz=p.z;p.vx=p.vz=0;waterAudio.volume=0}
function hide(){mode='play';$('overlay').hidden=true;$('play').focus({preventScroll:true})}
let finishTimer;
function begin(i,loopMode=false){
 clearTimeout(finishTimer);
 stop();endless=loopMode;order=stats.orders||0;
 if(endless){
  if(!stats.loomSeed)stats.loomSeed=Math.floor(rand()*2147483646)+1;
  const task=rollOrder(order);
  venue=roomOf(task.motif);level=task.level;soil=task.soil;cloth=task.cloth;orderJob=task.job;patternId=task.id;sizeRug(task.width)
 }else{
  venue=roomOf(i);level=i;soil=levels[i];cloth=pics[i];orderJob=null;patternId=i;sizeRug(widths[i]);stats.latest=i
 }
 stats.preferLoop=endless;
 progress=age=meters=found=0;power=impact=0;foam=.1;dir=flowDir=1;boost=false;tilt=lagX=lagZ=0;
 $('mode').setAttribute('aria-pressed','false');$('find').hidden=true;
 $('lv').textContent=endless?'无尽 · 第 '+(order+1)+' 张':String(i+1).padStart(2,'0')+' · '+rooms[venue].name;
 $('name').textContent=soil.name;
 $('infinite').setAttribute('aria-pressed',String(endless));
 $('infinite').title=endless?'无尽模式 · 选择地毯':'无尽模式';
 $('infinite').setAttribute('aria-label',$('infinite').title);
 $('badge').getContext('2d').drawImage(cloth,0,210,512,600,0,0,92,108);
 $('help').classList.toggle('off',endless||level!==0);$('note').classList.remove('show');
 prepareDirt(soil,patternId);
 p.x=p.tx=half-.59;p.z=p.tz=.31;
 drops.length=rings.length=0;setupJob();keep();hide();refresh();
 if(endless)toast((order?'已洗净 '+order+' 张　·　':'无尽模式　·　')+soil.label,2500);
 else if(i>0)toast(i===6?'像素珍藏 · 先为双双的爪印打泡':job.seq.length===1?job.tip:head.prompt,2400)
}
function changeMode(){
 if(settling||mode!=='play')return;
 if(endless||progress>0)menu();else begin(0,true)
}
function step(dt){
 swap=Math.max(0,swap-dt*4.5);
 lift=mix(lift,boost?1:0,1-Math.exp(-dt*18));
 if(settling){
  spray(dt,0,0);settling=Math.max(0,settling-dt);
  if(!settling)passDone();
  return
 }
 if(waiting){spray(dt,0,0);return}
 const vx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),vz=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
 if(vx||vz){
  const reach=.43/Math.hypot(vx,vz);
  p.tx=clamp(p.x+vx*reach,-limit,limit);p.tz=clamp(p.z+vz*reach,-.076,lengthZ+.076);
  $('help').classList.add('off');drive.pressed=true
 }else if(drive.pressed){drive.pressed=false;releaseGrip()}
 const dist=Math.hypot(p.tx-p.x,p.tz-p.z);
 const [dx,dz]=advanceHead(dt,vx||vz);
 const travel=Math.hypot(dx,dz),speed=travel/dt;
 let charge=0,pressing=(finger!==null||keys.has(' '))&&!fastTravel&&tool!=='wash';
 stroke+=travel;pointerPressure=mix(pointerPressure,pressing?1:0,1-Math.exp(-dt*16));
 if(travel>0){
   let count=Math.ceil(travel/.013);
   const arrivalX=p.x+dx,arrivalZ=p.z+dz;
   for(let i=0;i<count;i++){
     p.x+=dx/count;p.z+=dz/count;
     if(!fastTravel)charge+=(tool==='wash'?wipe(p.x,p.z,dx/count,dz/count,speed):footprint(p.x,p.z,dx/count,dz/count,speed,dt/count))/count
   }
   p.x=arrivalX;p.z=arrivalZ;
   if(!fastTravel){
    meters+=travel;if(p.z>=lengthZ-.06&&p.z-dz<lengthZ-.06&&speed>1 ||p.z<=.025&&p.z-dz>.025&&speed>1)impact=1;
    if(meters>.16)$('help').classList.add('off')
   }
 }
 if(travel===0&&pressing)charge=footprint(p.x,p.z,0,0,0,dt);
 if(fastTravel&&dist<.006){p.x=p.tx;p.z=p.tz;fastTravel=false;refresh();if(!selectedSpot)toast('这里还没洗完，向前推一下',1400);selectedSpot=false}
 if(meters>0)age+=dt;
 let motor=fastTravel?0:Math.max(speed,pressing?1.88:0);
 spray(dt,charge,tool==='wash'?motor:motor*.81);
 spin+=(boost?22:14)*dt*power/(1+friction*.38);
 const part=clamp((1-remain/total)/(tool==='wash'?.976:.964));
 progress=(phase+part)/job.seq.length;
 if(part>=1){drainPass();return}
 if(part>.78&&!fastTravel)$('find').hidden=false;
 if(part>.2&&part<.78&&age>12&&found===0){found=1;toast('点左下角小地图，可以找到漏洗处',2600)}
}
const mini=paper(N,M),miniCtx=mini.getContext('2d'),miniMask=miniCtx.createImageData(N,M);
function refresh(){
 const val=Math.min(100,Math.floor(progress*100));
 if($('percent').dataset.v!==String(val)){$('percent').innerHTML=val+'<small>%</small>';$('percent').dataset.v=String(val)}
 $('fill').style.width=progress*100+'%';
 const g=$('map').getContext('2d');g.drawImage(cloth,0,0,140,280);
 // Downsample the whole mask so map coverage remains correct at any field resolution.
 for(let i=0;i<N*M;i++)miniMask.data[i*4+3]=wash[i*4]*.72;
 miniCtx.putImageData(miniMask,0,0);g.drawImage(mini,0,0,140,280);
 const x=(p.x/half+1)*70,y=clamp((lengthZ-p.z)*280/lengthZ,5,275),reach=bladeRadius()*70/half;
 g.lineWidth=3;g.fillStyle='#8affdf';g.strokeStyle='#08232e';g.fillRect(x-reach,y-4,reach*2,8);g.strokeRect(x-reach,y-4,reach*2,8);
 g.beginPath();g.arc(x,y,5,0,pi*2);g.fillStyle='white';g.fill();g.stroke()
}
function find(){
 if(mode!=='play'||waiting||settling)return;
 let top=0,tgt;
 for(let j=0;j<M;j+=18)for(let i=0;i<N;i+=18){
  let z=lengthZ-(j+9)/units,x=(i+9)/units-half,s=0;
  for(let y=0;y<18;y++)for(let k=0;k<18;k++)s+=left[(y+j)*N+i+k];
  if(s>top){top=s;tgt={x,z}}
 }
 if(!tgt)return;
 stop();selectedSpot=false;fastTravel=true;$('help').classList.add('off');p.tx=clamp(tgt.x,-limit,limit);p.tz=clamp(tgt.z-.33,-.076,lengthZ)
}
function nextOrder(){
 // Keep the finished textile in view while the next order is being prepared.
 const sheet=$('handoff'),g=sheet.getContext('2d');
 sheet.width=pane.width;sheet.height=pane.height;g.drawImage(pane,0,0);g.drawImage(fx,0,0);
 sheet.hidden=false;
 begin(0,true);view();drawFloor();drawTools();
 const fade=sheet.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease-in-out'});
 fade.onfinish=()=>{sheet.hidden=true;sheet.width=sheet.height=1}
}
function finish(){
 remain=0;progress=1;for(let i=0;i<N*M;i++)wash[i*4]=0;dirtyFrame=true;refresh();stop();mode='done';impact=.82;
 if(endless){
  stats.orders=order+1;stats.area=Math.round(((stats.area||0)+2*half*lengthZ)*100)/100;keep();
  $('find').hidden=true;toast('洗净 '+stats.orders+' 张　·　累计 '+Number(stats.area.toFixed(1))+' ㎡',1500);
  finishTimer=setTimeout(()=>{if(mode==='done'&&endless)nextOrder()},1480);
  return
 }
 const replay=levels.every((v,i)=>stats['done'+i]);
 stats['done'+level]=1;$('find').hidden=true;
 const all=levels.every((v,i)=>stats['done'+i])&&(!replay||level===levels.length-1);let next=(level+1)%levels.length;
 if(!replay&&!all&&stats['done'+next])next=levels.findIndex((_,i)=>!stats['done'+i]);
 stats.latest=all?0:next;keep();
 finishTimer=setTimeout(()=>{
 if(mode!=='done')return;
 panel('win','<div class="hero" style="background-image:url('+thumbs[level]+')"></div><div class="tag">洁净度 100%　·　'+(all?levels.length+' 张全部洗净':'第 '+(level+1)+' 关')+'</div><h2 id="heading">'+(all?'今天的地毯都洗好了！':'洗干净啦！')+'</h2><p>'+soil.name+'　·　刮洗 '+meters.toFixed(1)+' 米</p><button class="main" data-do="next">'+(all?'再洗一轮':'下一关　'+levels[next].name)+'</button><button class="minor" data-do="menu">查看全部地毯</button>');
 $('overlay').querySelector('[data-do=next]').onclick=()=>begin(all?0:next)
 },720)
}
function panel(m,html){
 stop();mode=m;$('overlay').hidden=false;let d=$('overlay').firstElementChild;d.className='sheet'+(m==='menu'?'':' compact');
 d.innerHTML=html;d.querySelector('button')?.focus({preventScroll:true});d.scrollTop=0
}
const closeBtn='<button class="close" aria-label="关闭" data-do="resume"><svg viewBox="0 0 24 24"><path d="M6 6l12 12m0-12L6 18"/></svg></button>';
function menu(){
 if(mode==='done'||settling)return;
 const cleared=levels.filter((l,i)=>stats['done'+i]).length;
 const record=stats.orders?'已洗净 '+stats.orders+' 张 · '+Number(stats.area.toFixed(1))+' ㎡':'随机拼花和混合污渍，洗完自动换毯';
 panel('menu',closeBtn+'<h2 id="heading">洗毯日记</h2>'+
 '<button class="endlessTile" data-do="endless"><svg viewBox="0 0 34 20"><path d="M17 10C10 0 2 1 2 10s8 10 15 0 15-9 15 0-8 10-15 0Z"/></svg><span><b>无尽模式</b><small>'+record+'</small></span><strong>'+(endless&&progress<1?'继续':stats.orders?'接下一张':'开始')+'</strong></button>'+
 '<div class="sectionTitle">选择地图 <span>已洗净 '+cleared+' / '+levels.length+' 张</span></div>'+
 '<div id="roomTabs" role="group" aria-label="场景筛选">'+[{name:'全部'},...rooms].map((room,i)=>'<button data-room="'+(i-1)+'" aria-pressed="'+(i===0)+'">'+room.name+'</button>').join('')+'</div><div id="rugs"></div>');
 showRugs(-1)
}
function showRugs(n){
 const order=[...levels.keys()].slice(7).reverse().concat([0,1,2,3,4,5,6]);
 for(const btn of $('roomTabs').children)btn.setAttribute('aria-pressed',String(+btn.dataset.room===n));
 $('rugs').innerHTML=order.filter(i=>n===-1||roomOf(i)===n).map(i=>{
  const v=levels[i],label=rooms[roomOf(i)].name;
  const pos=({8:41,9:27,10:43,13:42,14:37,15:47,16:55,17:50,18:39})[i]||50;
  return '<button class="card '+(i===6?'portrait ':'')+(!endless&&i===level?'current':'')+'" data-level="'+i+'" title="'+label+' · '+jobs[i].pile+' · '+jobs[i].seq.map(t=>kit[t].name).join(' → ')+'">'+
   '<div style="background-image:url('+thumbs[i]+');background-position:center '+pos+'%"><span>'+String(i+1).padStart(2,'0')+' · '+label+'</span>'+(stats['done'+i]?'<em>✓</em>':'')+'</div>'+
   '<b>'+v.name+'</b><small>'+v.label+'<i class="spacer"> · </i><span class="measure">'+sizeLabel(widths[i])+'</span></small></button>'
 }).join('')
}
function pause(){
 if(mode!=='play'||settling)return;
 const result=(endless?'无尽模式 · 已完成 '+order+' 张':'第 '+(level+1)+' 关')+' · '+rooms[venue].name;
 panel('pause',closeBtn+'<div class="tag">'+result+'</div><h2 id="heading">'+soil.name+'</h2><p>'+sizeLabel()+' · '+job.pile+' · '+soil.label+'<br>'+job.seq.map(t=>kit[t].name).join(' → ')+'</p><p>拖动或用方向键推拉，点小地图找遗漏。<br>打泡、刷洗和冲水时，长按可定点清理。<br>点击亮起的工具或按空格换工具，按 B 加力。</p><button class="main" data-do="resume">继续清洗</button>'+hapticsControl()+'<button class="minor" data-do="restart">本张重来</button><button class="minor" data-do="menu">选择地毯</button>')
}
$('overlay').onclick=e=>{
 let k=e.target.closest('button');if(!k)return;
 if(k.dataset.room!==undefined){showRugs(+k.dataset.room);return}
 let i=k.dataset.level;if(i!==undefined){if(!endless&&+i===level&&progress<1)hide();else begin(+i);return}
 switch(k.dataset.do){
  case 'resume':if(progress===1&&!settling)begin(level,endless);else hide();break;
  case 'vibration':stats.haptics=stats.haptics===false;keep();k.textContent='触感反馈 · '+(stats.haptics?'开':'关');if(stats.haptics)navigator.vibrate(14);break;
  case 'restart':begin(level,endless);break;
  case 'menu':menu();break;
  case 'endless':if(endless&&progress<1)hide();else begin(0,true);break
 }
}
$('infinite').onclick=changeMode;
$('levels').onclick=$('info').onclick=menu;$('pause').onclick=pause;$('find').onclick=$('mapWrap').onclick=find;
$('sound').onclick=()=>{sound=!sound;stats.sound=sound;keep();uiSound();if(sound)listen();else waterAudio.pause()}
$('mode').onclick=()=>{if(mode!=='play'||waiting||settling)return;boost=!boost;$('mode').setAttribute('aria-pressed',boost);toast(boost?head.boost+'已开启':'切回普通模式',1000);listen()}
const board=$('play');
board.onpointerdown=e=>{
 if(mode!=='play'||settling||finger!==null||e.button>0)return;
 if(waiting){toast('点下方的'+kit[job.seq[phase+1]].name+'继续');return}
 e.preventDefault();if(fastTravel)stop();drive.coasting=false;p.tx=p.x;p.tz=p.z;listen();board.focus({preventScroll:true});finger=e.pointerId;board.setPointerCapture(finger);lastX=e.clientX;lastY=e.clientY
}
function steer(e){
 if(e.pointerId!==finger||mode!=='play')return
 const dx=(e.clientX-lastX)*2.62/Math.min(W,H*1.22),dz=(lastY-e.clientY)*6.8/H;
 if((p.tx-p.x)*dx<0&&Math.abs(dx)>.012)p.tx=p.x;
 if((p.tz-p.z)*dz<0&&Math.abs(dz)>.022)p.tz=p.z;
 p.tx=clamp(clamp(p.tx+dx,p.x-.95,p.x+.95),-limit,limit);
 p.tz=clamp(clamp(p.tz+dz,p.z-1.25,p.z+1.25),-.076,lengthZ+.076);lastX=e.clientX;lastY=e.clientY;
}
board.onpointermove=steer;board.onpointerup=e=>{steer(e);if(e.pointerId===finger){finger=null;releaseGrip()}};board.onpointercancel=board.onlostpointercapture=e=>{if(e.pointerId===finger)stop()}
board.oncontextmenu=e=>e.preventDefault()
window.onkeydown=e=>{
 let k=e.key.toLowerCase();if(mode==='loading'||mode==='done')return;
 if(k==='escape'||k==='p'){
  if(!e.repeat){
   if(mode==='play')pause();
   else if(progress<1||settling)hide();
   else if(mode==='menu')begin(level,endless);
   else menu()
  }
  return
 }
 if(mode!=='play'||settling)return
 if(k==='m'&&!e.repeat){overview();return}
 if(k===' ' ){e.preventDefault();if(!e.repeat){if(waiting)takeTool(phase+1);else{keys.add(' ');listen()}}return}
 if(k>='1'&&k<='4'&&!e.repeat&&Number(k)<=job.seq.length){takeTool(Number(k)-1);return}
 if(waiting)return
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);listen();fastTravel=false}
 if(!e.repeat&&k==='b')$('mode').click()
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase());
window.addEventListener('blur',()=>{if(mode==='play')stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
let prev=0,lastMap=0,rest=0;
function loop(now){
 let dt=Math.min(.047,Math.max(.001,(now-prev)/1000));prev=now;
 if(mode==='play'||mode==='done'){
  clock+=dt;if(mode==='play')step(dt);else spray(dt,0,0);
  settleFilm(dt);
  const follow=1-Math.exp(-dt*10);
  lagX=mix(lagX,clamp(p.vx*.034,-.103,.103),follow);
  lagZ=mix(lagZ,clamp(p.vz*.044,-.149,.149),follow);
  let vol=sound&&mode==='play'?clamp(power*(.48+foam*.26+clamp(drive.water)*.18)+impact*.35):0;
  waterAudio.volume=clamp(mix(waterAudio.volume,vol,1-Math.exp(-dt*14)))
  if(waterAudio.volume>.025)waterAudio.playbackRate=.87+power*.24+(boost?.12:0)-clamp(friction)*.19
  if(now-lastMap>80&&(dirtyFrame||fastTravel||power>.001||mode==='done')){refresh();lastMap=now}
  if(power>.01||drops.length||rings.length||dirtyFrame||fastTravel||swap>0||now-rest>60){view();drawFloor();drawTools();rest=now}
 }
 requestAnimationFrame(loop)
}
async function start(){
 setSize();window.addEventListener('resize',setSize);uiSound()
 let loaded=0;
 const sheets=await Promise.all([1,2,3,4,5,6,7].map(async i=>{
  const im=new Image();im.src='loom'+i+'.png';
  await im.decode();
  $('loading').querySelector('span').textContent='正在铺好地毯　'+(++loaded)+' / 7';
  return im
 }));
 for(let i=0;i<6;i++){
  const pic=texture(sheets[Math.floor(i/3)],i%3);
  pics.push(i===2||i===4?woven(pic,{border:22,layout:0,color:i===2?4:1}):pic)
 }
 let special=paper(512,1024);special.getContext('2d').drawImage(sheets[2],0,0,512,1024);pics.push(special);
 for(let i=0;i<levels.length-7;i++)pics.push(texture(sheets[3+Math.floor(i/3)],i%3));
 thumbs=pics.map(x=>{let c=paper(290,580);c.getContext('2d').drawImage(x,0,0,290,580);return c.toDataURL('image/jpeg',.88)});
 initWater();initSurface();begin(clamp(stats.latest||0,0,levels.length-1),!!stats.preferLoop);$('loading').hidden=true;requestAnimationFrame(loop)
}
start().catch(e=>{console.error(e);$('loading').querySelector('span').textContent='载入失败，请刷新重试。'+e.message.slice(0,110)})
