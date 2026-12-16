async function openCamera(mode,facing,height){
 const rates=mode==='auto'?[240,120,60]:[+mode]
 const constraints={facingMode:{ideal:facing},height:{ideal:height}}
 for(const rate of rates){
   try{return await navigator.mediaDevices.getUserMedia({video:{...constraints,frameRate:{exact:rate}},audio:false})}
   catch(error){if(!['OverconstrainedError','NotFoundError'].includes(error.name))throw error}
 }
 return navigator.mediaDevices.getUserMedia({video:{...constraints,frameRate:{ideal:rates[0]}},audio:false})
}
let audioContext,playedReps=new Set()
function armAudio(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return
 audioContext??=new Context()
 return audioContext.resume()
}
function zoneState(speed,c){
 if(!Number.isFinite(speed)||c.vmin===''||c.vmax===''||!(+c.vmax>+c.vmin))return ''
 return speed<+c.vmin?'below':speed>+c.vmax?'above':'inside'
}
function playRepTones(results,c){
 if(!c.sound||audioContext?.state!=='running')return
 for(const rep of results){
   const key=rep.start.toFixed(3)
   if(playedReps.has(key)||!Number.isFinite(rep.vmp))continue
   playedReps.add(key)
   const state=zoneState(rep.vmp,c)
   const targetReached=c.stopAlert&&Number(c.target)>0&&rep===reps[+c.target-1]
   if(!(c.zone&&(state==='below'&&c.toneLow||state==='above'&&c.toneHigh)||c.warn&&Number.isFinite(rep.loss)&&rep.loss>=+c.limit||targetReached))continue
   const hz=state==='below'?280:state==='above'?900:480
   const time=audioContext.currentTime
   const oscillator=audioContext.createOscillator(),gain=audioContext.createGain()
   oscillator.connect(gain);gain.connect(audioContext.destination)
   oscillator.frequency.setValueAtTime(hz,time)
   oscillator.frequency.exponentialRampToValueAtTime(state==='below'?170:hz,time+.13)
   gain.gain.setValueAtTime(.0001,time)
   gain.gain.exponentialRampToValueAtTime(Math.max(.0001,+c.volume*.002),time+.015)
   gain.gain.exponentialRampToValueAtTime(.0001,time+.16)
   oscillator.start();oscillator.stop(time+.17)
   break // Review of a full clip never plays a sequence of retrospective beeps.
 }
}

// Read the timing table of the video track in a regular MP4/MOV container.
async function mp4Timing(file){
 async function boxes(start,end){
   const list=[]
   while(start+8<=end){
     const bytes=new DataView(await file.slice(start,start+16).arrayBuffer())
     let size=bytes.getUint32(0),head=8
     if(size===1){if(bytes.byteLength<16)break;size=Number(bytes.getBigUint64(8));head=16}
     if(size===0)size=end-start
     if(size<head||size>end-start)break
     const type=String.fromCharCode(...new Uint8Array(bytes.buffer,4,4))
     list.push({type,start:start+head,end:start+size})
     start+=size
   }
   return list
 }
 const children=box=>box?boxes(box.start,box.end):[]
 const child=async(box,type)=>(await children(box)).find(x=>x.type===type)
 const view=async(box,limit=box.end-box.start)=>new DataView(await file.slice(box.start,Math.min(box.end,box.start+limit)).arrayBuffer())
 const movie=(await boxes(0,file.size)).find(x=>x.type==='moov')
 for(const track of (await children(movie)).filter(x=>x.type==='trak')){
   const media=await child(track,'mdia'),handler=await child(media,'hdlr'),header=await child(media,'mdhd')
   if(!handler||!header)continue
   const h=await view(handler,12)
   if(h.byteLength<12||h.getUint32(8)!==0x76696465)continue
   const m=await view(header,24),scale=m.getUint32(m.getUint8(0)?20:12)
   const table=await child(await child(await child(media,'minf'),'stbl'),'stts')
   if(!table||table.end-table.start>2000000||!scale)return null
   const t=await view(table),entries=t.getUint32(4)
   if(entries*8+8>t.byteLength)return null
   let count=0,ticks=0,min=Infinity,max=0
   for(let i=0;i<entries;i++){
     const n=t.getUint32(8+i*8),duration=t.getUint32(12+i*8)
     if(!n||!duration)continue
     count+=n;ticks+=n*duration;min=Math.min(min,duration);max=Math.max(max,duration)
   }
   if(ticks>0)return {fps:count*scale/ticks,variable:max-min>Math.max(1,min*.05),samples:count,source:'MP4/MOV stts'}
 }
 return null
}
let previewFrame=null,previewPending=null,previewEpoch=0,displayTime=null,lastChartDraw=0
const previewFrames=new Map()
function clearPreview(){
 previewEpoch++;previewFrame=null;previewPending=null;displayTime=null;previewFrames.clear()
}
async function previewPose(time){
 if(!blob||stream||busy||!$('ai').checked||v.readyState<2||v.seeking)return
 const stored=nearest(session.raw,time)
 const entry=stored&&Math.abs(stored.t-time)<.001?stored:previewFrames.get(time)
 if(entry){previewFrame=entry;return draw()}
 if(previewPending)return
 const epoch=previewEpoch
 const requested=previewPending={epoch,time}
 try{
   await pose()
   if(epoch!==previewEpoch||busy||stream||v.seeking||Math.abs(time-(displayTime??v.currentTime))>.001)return
   if(previewFrame&&Math.abs(previewFrame.t-time)>.3)personLock=session.subject?.point||null
   previewFrame={t:time,p:detect(v)}
   previewFrames.set(time,previewFrame)
   if(previewFrames.size>600)previewFrames.delete(previewFrames.keys().next().value)
   draw()
 }catch(error){if(epoch===previewEpoch)msg('Detección preliminar no disponible. '+error.message)}
 finally{if(previewPending===requested)previewPending=null}
}
function followVideo(){
 if(!v.requestVideoFrameCallback)return
 v.requestVideoFrameCallback((ts,meta)=>{
   displayTime=meta.mediaTime
   onVideoPlayback(displayTime)
   if(!busy&&!stream&&!$('lab').hidden){
     previewPose(displayTime)
     if(ts-lastChartDraw>90){render();lastChartDraw=ts}
   }
   followVideo()
 })
}
async function readFileTiming(file){
 const owner=session
 try{
   const signature=new Uint8Array(await file.slice(0,4).arrayBuffer())
   const timing=signature[0]===0x1a?await webmTiming(file):await mp4Timing(file)
   if(owner!==session)return
   session.timing={...session.timing,file:timing}
   showTiming()
 }catch{if(owner===session)showTiming()}
}
function captureFrameStats(meta){
 if(!meta?.presentedFrames)return
 const timing=session.timing??={}
 const previous=timing.lastFrame
 if(previous&&meta.presentedFrames>previous)timing.skippedCallbacks=(timing.skippedCallbacks||0)+Math.max(0,meta.presentedFrames-previous-1)
 timing.lastFrame=meta.presentedFrames
}
function showTiming(){
 const track=session.timing?.track,file=session.timing?.file
 const sampled=timeQuality(session.raw.map(f=>f.t))
 $('actual').textContent=[
   track?'Pista de cámara '+fmt(track,1)+' FPS':null,
   file?'Archivo '+fmt(file.fps,2)+' FPS codificados · '+fmt(1000/file.fps,2)+' ms'+(file.variable?' · cadencia variable':''):'Cadencia del archivo sin verificar',
   sampled?'Muestreo de análisis '+fmt(sampled.fps,1)+' muestras/s · hueco máx. '+fmt(sampled.maxGap*1000,1)+' ms':null,
   session.timing?.skippedCallbacks?'Saltos entre callbacks de vídeo '+session.timing.skippedCallbacks:null,
   track&&track<119?'Para 120/240 FPS, prueba Cámara lenta del iPhone e importa el original.':null
 ].filter(Boolean).join(' · ')
}

// Inspect block timestamps for single-frame WebM video blocks, including MediaRecorder output.
async function webmTiming(file){
 if(file.size>64*1024*1024)return null
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(bytes[0]!==0x1a||bytes[1]!==0x45||bytes[2]!==0xdf||bytes[3]!==0xa3)return null
 const view=new DataView(bytes.buffer)
 function vint(at,strip){
   if(at>=bytes.length||bytes[at]===0)return null
   let mask=128,length=1
   while(!(bytes[at]&mask)){mask>>=1;length++}
   if(at+length>bytes.length||(!strip&&length>4))return null
   let value=strip?bytes[at]&(mask-1):bytes[at],unknown=strip&&value===mask-1
   for(let i=1;i<length;i++){value=value*256+bytes[at+i];unknown=unknown&&bytes[at+i]===255}
   return {value,length,unknown}
 }
 function* children(begin,end){
   while(begin<end){
     const key=vint(begin,false)
     if(!key)return
     const size=vint(begin+key.length,true)
     if(!size)return
     const start=begin+key.length+size.length,finish=size.unknown?end:start+size.value
     if(finish>end||finish<start)return
     yield {id:key.value,start,end:finish}
     begin=finish
   }
 }
 function uint(box){
   let value=0
   for(let i=box.start;i<box.end;i++)value=value*256+bytes[i]
   return value
 }
 const segment=[...children(0,bytes.length)].find(x=>x.id===0x18538067)
 if(!segment)return null
 let scale=1000000,videoTrack
 const stamps=[]
 function block(box,origin){
   const track=vint(box.start,true)
   if(!track||track.value!==videoTrack)return
   const pos=box.start+track.length
   if(pos+3>box.end||(bytes[pos+2]&6))return
   stamps.push(origin+view.getInt16(pos))
 }
 for(const element of children(segment.start,segment.end)){
   if(element.id===0x1549a966){
     const info=[...children(element.start,element.end)].find(x=>x.id===0x2ad7b1)
     if(info)scale=uint(info)
   }
   if(element.id===0x1654ae6b)for(const tr of children(element.start,element.end)){
     const entries=[...children(tr.start,tr.end)]
     if(entries.some(x=>x.id===0x83&&uint(x)===1)){
       const number=entries.find(x=>x.id===0xd7)
       if(number)videoTrack=uint(number)
     }
   }
   if(element.id===0x1f43b675&&videoTrack!==undefined){
     let start=0
     for(const item of children(element.start,element.end)){
       if(item.id===0xe7)start=uint(item)
       if(item.id===0xa3)block(item,start)
       if(item.id===0xa0)for(const entry of children(item.start,item.end))if(entry.id===0xa1)block(entry,start)
     }
   }
 }
 const times=[...new Set(stamps)].sort((a,b)=>a-b).map(t=>t*scale/1e9)
 const quality=timeQuality(times)
 return quality?{fps:(times.length-1)/(times.at(-1)-times[0]),variable:quality.irregular>0,samples:times.length,source:'WebM timestamps'}:null
}
