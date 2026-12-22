function decode(raw,ctx,pair=0){
 const v=new DataView(raw),le=v.getUint16(4)===0xfffe,
 u=i=>v.getUint32(i,le),h=i=>v.getUint16(i,le),s=i=>v.getInt16(i,le),b=i=>v.getUint8(i)
 if(v.getUint32(0)!==0x4653544d)throw Error("BFSTM（FSTM）ファイルを選んでください")
 let info,data
 for(let i=20;i<20+h(16)*12;i+=12){
  let off=u(i+4)
  if(h(i)===0x4000&&v.getUint32(off)===0x494e464f)info=off+8
  if(h(i)===0x4002&&v.getUint32(off)===0x44415441)data=off+8
 }
 if(!info||!data)throw Error("INFO または DATA がありません")
 const a=info+u(info+4),codec=b(a),ch=b(a+2),rate=u(a+4),n=u(a+12),blocks=u(a+16),size=u(a+20),count=u(a+24),pad=u(a+36),base=data+u(a+52),table=info+u(info+20)
 if(codec>2)throw Error("未対応の圧縮方式です")
 const bytes=x=>codec===2?Math.floor(x/14)*8+(x%14?1+Math.ceil(x%14/2):0):x*(1+codec)
 let last=n-(blocks-1)*count
 if(!ch||ch>64||pair*2>=ch||rate<8000||rate>96000||!n||n>32000000||!blocks||!count||last<1||last>count||size<bytes(count)&&blocks>1||pad<bytes(last)&&ch>1||base+(blocks-1)*size*ch+pad*(ch-1)+bytes(last)>raw.byteLength)throw Error("音声データの長さ、または形式に対応していません")
 const out=ctx.createBuffer(Math.min(2,ch-2*pair),n,rate)
 for(let j=0;j<out.numberOfChannels;j++){
  const c=pair*2+j,d=out.getChannelData(j)
  let y=0,z=0,k=[],p=0
  if(codec===2){
   let ref=table+u(table+8+c*8),co=ref+u(ref+4)
   for(let i=0;i<16;i++)k.push(s(co+i*2))
   y=s(co+34);z=s(co+36)
  }
  for(let r=0;r<blocks;r++){
   const end=r===blocks-1,lim=p+(end?last:count)
   let pos=base+r*size*ch+c*(end?pad:size)
   if(codec===2)while(p<lim){
    let head=b(pos++),idx=(head>>4)*2,scale=1<<(head&15)
    if(idx>14)throw Error("ADPCM のフレームが不正です")
    for(let i=0;i<14&&p<lim;i++){
     let byte=b(pos+(i>>1)),q=i%2?byte&15:byte>>4
     let x=Math.floor(((q>=8?q-16:q)*scale*2048+1024+y*k[idx]+z*k[idx+1])/2048)
     z=y;y=Math.max(-32768,Math.min(32767,x));d[p++]=y/32768
    }
    pos+=7
   }
   else while(p<lim){d[p++]=codec?s(pos)/32768:v.getInt8(pos)/128;pos+=codec+1}
  }
 }
 return {out,ch,rate,codec:["PCM8","PCM16","DSP ADPCM"][codec],loop:b(a+1)&&u(a+8)<n?u(a+8)/rate:null}
}
