const jumpGravity=9.80665
const average=values=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null
function timeQuality(times){
 const gaps=times.slice(1).map((t,i)=>t-times[i]).filter(x=>x>0)
 if(!gaps.length)return null
 const ordered=gaps.slice().sort((a,b)=>a-b),median=ordered[Math.floor(ordered.length/2)]
 return {fps:1/median,maxGap:Math.max(...gaps),irregular:gaps.filter(g=>Math.abs(g-median)>median*.2).length,interval:median}
}
function groundEvents(frames,ground,tolerance,mode,side){
 const events=[]
 const feet=side==='L'?[0]:side==='R'?[1]:[0,1]
 for(const foot of (mode==='jump'?[null]:feet)){
   let state=null,pending=null,count=0
   for(const f of frames){
     const positions=(foot===null?feet:[foot]).map(i=>[f.p[29+i],f.p[31+i]].filter(Boolean))
     if(positions.some(p=>!p.length)){state=null;pending=null;count=0;continue}
     const contact=positions.some(p=>Math.max(...p.map(q=>q.y))>=ground-tolerance)
     if(state===null){state=contact;continue}
     if(contact===state){pending=null;count=0;continue}
     if(pending===null)pending=f.t
     if(++count<2)continue
     events.push({t:pending,type:contact?'contact':'takeoff',side:foot===null?side:foot===0?'L':'R'})
     state=contact;pending=null;count=0
   }
 }
 return events.sort((a,b)=>a.t-b.t)
}
function jumpResults(events,factor=1,horizontal=false,scale=0){
 const sorted=events.slice().sort((a,b)=>a.t-b.t)
 return sorted.flatMap((e,i)=>{
   const landing=sorted.slice(i+1).find(x=>x.type==='contact'||x.type==='takeoff')
   if(e.type!=='takeoff'||landing?.type!=='contact'||landing.t<=e.t||e.side!==landing.side)return []
   const earlier=sorted.slice(0,i)
   const start=earlier.findLast(x=>x.type==='onset'&&x.side===e.side)
   const contact=earlier.findLast(x=>x.type==='contact'&&x.side===e.side)
   const prior=earlier.findLast(x=>x.type==='takeoff'&&x.side===e.side)
   const flight=(landing.t-e.t)*factor
   const height=horizontal?null:jumpGravity*flight**2/8
   const ground=contact&&(!prior||contact.t>prior.t)?(e.t-contact.t)*factor:null
   const onset=start&&(!prior||start.t>prior.t)?(e.t-start.t)*factor:null
   const distance=horizontal&&scale>0&&Number.isFinite(e.x)&&Number.isFinite(landing.x)?Math.abs(landing.x-e.x)*scale:null
   return [{t:e.t,landing:landing.t,side:e.side,flight,height,ground,onset,distance,
     rsi:ground>0&&height!==null?height/ground:null,rsimod:onset>0&&height!==null?height/onset:null}]
 })
}
function runResults(events,factor=1,scale=0){
 const ordered=events.slice().sort((a,b)=>a.t-b.t)
 const contacts=ordered.filter(e=>e.type==='contact')
 return contacts.map((e,i)=>{
   const next=contacts[i+1],cycle=contacts.slice(i+1).find(x=>x.side===e.side)
   const off=ordered.find(x=>x.type==='takeoff'&&x.side===e.side&&x.t>e.t&&(!cycle||x.t<cycle.t))
   const step=next?.side!==e.side&&next?(next.t-e.t)*factor:null
   const length=x=>scale>0&&Number.isFinite(e.x)&&Number.isFinite(x?.x)?Math.abs(x.x-e.x)*scale:null
   return {t:e.t,side:e.side,off:off?.t??null,cycleEnd:cycle?.t??null,step,
     stride:cycle?(cycle.t-e.t)*factor:null,contact:off?(off.t-e.t)*factor:null,
     flight:step&&off&&next.t>off.t?(next.t-off.t)*factor:null,cadence:step>0?60/step:null,
     stepLength:step?length(next):null,strideLength:length(cycle)}
 })
}
const rmFormulas={
 Epley:(w,r)=>w*(1+r/30),Brzycki:(w,r)=>w*36/(37-r),Lombardi:(w,r)=>w*r**.1,
 Mayhew:(w,r)=>100*w/(52.2+41.9*Math.exp(-.055*r)),
 'O’Conner':(w,r)=>w*(1+.025*r),Lander:(w,r)=>100*w/(101.3-2.67123*r)
}
function estimateRM(weight,reps,rir=0){
 if(!(weight>0&&Number.isInteger(reps)&&reps>0&&Number.isInteger(rir)&&rir>=0&&reps+rir<=36))return null
 const r=reps+rir
 return Object.fromEntries(Object.entries(rmFormulas).map(([name,formula])=>[name,r===1?weight:formula(weight,r)]))
}
function plateLoad(target,bar,denominations){
 if(!(bar>=0&&target>=bar))return null
 // Inventory is interpreted as reusable pairs by size, in gram units.
 const capacity=Math.min(300000,Math.floor((target-bar)*500+.00001))
 const sizes=[...new Set(denominations.map(x=>Math.round(x*1000)))].filter(x=>x>0).sort((a,b)=>b-a)
 const previous=new Int32Array(capacity+1)
 previous[0]=-1
 for(let value=0;value<=capacity;value++){
   if(!previous[value])continue
   for(const size of sizes)if(value+size<=capacity&&!previous[value+size])previous[value+size]=size
 }
 let loaded=capacity
 while(!previous[loaded])loaded--
 const plates=[]
 for(let remainder=loaded;remainder>0;remainder-=previous[remainder])plates.push(previous[remainder]/1000)
 return {load:bar+loaded/500,plates:plates.sort((a,b)=>b-a)}
}
