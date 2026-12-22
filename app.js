const $=id=>document.getElementById(id)
const paths={help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01',folder:'M2 18V5h7l2 3h9v3M2 19l3-8h17l-3 8Z',play:'M7 4L20 12 7 20Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',back:'M5 5v14M19 5L8 12l11 7Z',stop:'M5 5h14v14H5Z',loop:'M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4v1m4 11-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-1',volume:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 6q6 6 0 12',mute:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5'}
function icon(el,i){el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>'+el.textContent}
document.querySelectorAll('[data-i]').forEach(el=>icon(el,el.dataset.i))
function scene(){
 const g=$('art').getContext('2d'),rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),w,h)}
 let seed=13,r=()=> (seed=seed*16807%2147483647)/2147483647
 let grad=g.createLinearGradient(0,0,0,220)
 ;['#121632','#30256a','#754099','#ef759a','#ffab85','#453981','#181b39'].forEach((c,i)=>grad.addColorStop(i/6,c))
 rect(grad,0,0,540,220)
 for(let i=0;i<245;i++){
  let x=r()*540,y=r()*116
  rect('#ffedff99',x,y,1,1)
  if(i%19===0){rect('#fff3fe',x-2,y,5,1);rect('#fff3fe',x,y-2,1,5)}
 }
 for(let i=0;i<55;i++){let x=r()*540,y=76+r()*64;for(let j=0;j<5;j++)rect('#ffa4dc33',x+r()*28,y+r()*6,3+Math.floor(r()*34),1+Math.floor(r()*2))}
 for(let i=-48;i<49;i++){let w=Math.round(Math.sqrt(2304-i*i));if(i<0||i%6>1)rect(i<0?'#ffb791':'#ffdf93',270-w,140+i,2*w,1)}
 for(let layer=0;layer<3;layer++){
  let noise=0
  for(let x=0;x<540;x++){
   noise=noise*.94+r()*3-1.5
   let y=Math.floor(165-(Math.abs(x-270)/270)*(68+18*Math.sin(x*.06+layer*4))+layer*12+noise+7*Math.cos(x*.11+layer))
   if(y<166)rect(['#71418c','#472e79','#261e54'][layer],x,y,1,166-y)
  }
 }
 for(let i=0;i<650;i++){let y=r()*54,x=r()*540;rect(Math.abs(x-270)<20+y*r()?'#ffad9aaa':'#bd95ff66',x,166+y,2+Math.floor(r()*17),1)}
 for(let side of [0,1])for(let i=0;i<225;i++){
  let x=side?539-i:i,y=Math.floor(138+i*.38+6*Math.sin(i*.052)+4*r())
  rect('#10152d',x,y,1,100)
  if(r()<.26){let h=Math.floor((1-i/225)*(10+r()*65));for(let j=0;j<h;j++){let w=Math.floor(j*.14*(.5+(j%9)/12));rect('#10152d',x-w,y-h+j,2*w+1,2)}}
 }
}
scene()
let ctx,gain,raw,song,src,start=0,pos=0,repeat=false,peaks=[],oldVol=75,seq=0
const play=$('play'),seek=$('seek'),vol=$('vol'),pair=$('pair'),fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function position(){
 if(!src)return pos
 let t=ctx.currentTime-start,l=song.loop||0,d=song.out.duration
 return repeat&&t>=d?l+(t-l)%(d-l):Math.min(t,d)
}
function halt(t){
 if(src){src.onended=null;src.stop();src.disconnect();src=null}
 pos=t;icon(play,'play');play.title='再生';draw()
}
function makeSource(context,track,enabled){
 const node=context.createBufferSource()
 node.buffer=track.out
 node.loopStart=track.loop??0
 node.loopEnd=track.out.length/track.out.sampleRate
 node.loop=enabled
 return node
}
const testLoop=document.createElement('button')
testLoop.className='on'
testLoop.textContent='ループ位置を検証'
testLoop.hidden=true
const result=document.createElement('div')
result.setAttribute('role','status')
const form=document.querySelector('dialog form')
form.before(testLoop,result)
testLoop.onclick=async()=>{
 const track=song,{out,rate}=track
 const first=Math.round(rate*(track.loop??0))
 const span=Math.min(2048,out.length-first)
 testLoop.disabled=true
 try{
  const offline=new OfflineAudioContext(out.numberOfChannels,span*2,rate)
  const node=makeSource(offline,track,true)
  node.connect(offline.destination)
  node.start(0,(out.length-span)/rate)
  const audio=await offline.startRendering()
  if(song!==track)return
  let max=0
  for(let c=0;c<out.numberOfChannels;c++){
   const a=audio.getChannelData(c),b=out.getChannelData(c)
   for(let i=0;i<span;i++)max=Math.max(max,Math.abs(a[i]-b[out.length-span+i]),Math.abs(a[i+span]-b[first+i]))
  }
  result.textContent=max<0.0001?'ループ前後の波形が一致しました（戻り先 '+first+' サンプル目・0始まり）':'ループ前後の波形が一致しませんでした。'
 }catch{result.textContent='このブラウザでは検証できませんでした。'}
 finally{testLoop.disabled=false}
}
function run(){
 ctx.resume();src=makeSource(ctx,song,repeat);src.connect(gain)
 if(pos>=song.out.duration)pos=0
 start=ctx.currentTime-pos;src.onended=()=>halt(0);src.start(0,pos);icon(play,'pause');play.title='一時停止'
}
function jump(t){let resume=src;halt(t);if(resume)run()}
function draw(){
 let t=position(),g=$('wave').getContext('2d')
 seek.value=t;$('now').textContent=fmt(t);g.clearRect(0,0,1640,104)
 for(let i=0;i<205;i++){
  let h=peaks[i]||Math.round(3+15*(1+Math.cos(i*.22))*Math.abs(Math.sin(i*1.91)))
  g.fillStyle=song?(i/205<t/song.out.duration?'#70f5cf':'#767e9c'):'#43495e'
  g.fillRect(i*8,52-h,5,2*h)
 }
}
function tick(){if(src)draw();requestAnimationFrame(tick)}
draw();tick()
function volume(){if(gain)gain.gain.value=vol.value/100;icon($('mute'),+vol.value?'volume':'mute');$('mute').title=+vol.value?'ミュート':'ミュート解除'}
vol.oninput=volume;$('mute').onclick=()=>{if(+vol.value){oldVol=vol.value;vol.value=0}else vol.value=oldVol;volume()}
function loopUI(){$('repeat').classList.toggle('on',repeat);$('repeat').setAttribute('aria-pressed',repeat)}
$('repeat').onclick=()=>{let t=position();repeat=!repeat;loopUI();jump(t)}
play.onclick=()=>src?halt(position()):run()
$('back').onclick=()=>jump(0);$('stop').onclick=()=>halt(0);seek.oninput=()=>jump(+seek.value)
function render(){
 testLoop.hidden=false;result.textContent=''
 let d=song.out.getChannelData(0)
 peaks=Array.from({length:205},(_,i)=>{
  let m=0;for(let j=Math.floor(i*d.length/205);j<(i+1)*d.length/205;j+=3)m=Math.max(m,Math.abs(d[j]))
  return 2+Math.round(48*Math.sqrt(m))
 })
 draw()
}
function error(e){$('msg').textContent=e instanceof RangeError?'ファイルが壊れているか、データが不足しています。':e.message}
pair.onchange=()=>{try{let next=decode(raw,ctx,+pair.value),t=position(),resume=src;halt(t);song=next;render();if(resume)run()}catch(e){error(e)}}
async function loadFile(f){
 if(!f)return
 let id=++seq
 try{
  if(f.size>256*1024*1024)throw Error('256 MB 以下のファイルを選んでください')
  if(!ctx){ctx=new AudioContext();gain=ctx.createGain();gain.connect(ctx.destination);volume()}
  $('msg').textContent='読み込み中…'
  let data=await f.arrayBuffer();if(id!==seq)return
  let next=decode(data,ctx);halt(0);song=next;raw=data
  $('title').textContent=f.name.replace(/\.bfstm$/i,'');$('title').title=f.name
  $('meta').textContent=[song.codec,song.rate+' Hz',song.ch+' ch',song.loop===null?'':'Loop '+song.loop.toFixed(3)+' – '+song.out.duration.toFixed(3)+' s'].filter(Boolean).join('  ·  ')
  repeat=song.loop!==null;loopUI();pair.replaceChildren()
  for(let i=0;i<song.ch;i+=2)pair.add(new Option('Ch '+(i+1)+(i+1<song.ch?' + '+(i+2):''),i/2))
  pair.hidden=song.ch<=2;seek.max=song.out.duration;$('total').textContent=fmt(song.out.duration)
  document.querySelectorAll('[disabled]').forEach(el=>el.disabled=false);render();$('msg').textContent=''
 }catch(e){error(e)}
}
$('help').onclick=()=>document.querySelector('dialog').showModal()
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''}
window.ondragover=e=>{e.preventDefault();document.querySelector('section').classList.add('drag')}
window.ondragleave=()=>document.querySelector('section').classList.remove('drag')
window.ondrop=e=>{e.preventDefault();window.ondragleave();loadFile(e.dataTransfer.files[0])}
window.onkeydown=e=>{if(e.code==='Space'&&!e.repeat&&!document.querySelector('dialog').open&&e.target.tagName!=='SELECT'&&song){e.preventDefault();play.click()}}
