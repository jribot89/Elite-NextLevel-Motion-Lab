const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function angle(a,b,c){
 if(!a||!b||!c||!dist(a,b)||!dist(b,c))return null
 return Math.acos(Math.max(-1,Math.min(1,((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/(dist(a,b)*dist(b,c)))))*180/Math.PI
}
const names='Nariz,Ojo int I,Ojo I,Ojo ext I,Ojo int D,Ojo D,Ojo ext D,Oreja I,Oreja D,Boca I,Boca D,Hombro I,Hombro D,Codo I,Codo D,Muñeca I,Muñeca D,Meñique I,Meñique D,Índice I,Índice D,Pulgar I,Pulgar D,Cadera I,Cadera D,Rodilla I,Rodilla D,Tobillo I,Tobillo D,Talón I,Talón D,Punta I,Punta D'.split(',')
const edges=[[11,12],[23,24],...[0,1].flatMap(i=>[[11,13],[13,15],[15,17],[15,19],[15,21],[11,23],[23,25],[25,27],[27,29],[29,31],[27,31]].map(pair=>pair.map(n=>n+i)))]
const joints={Rodilla:[23,25,27],Cadera:[11,23,25],Tobillo:[25,27,31],Codo:[11,13,15],Hombro:[13,11,23],Tronco:[11,23],Muñeca:[13,15,19],Cuello:[7,11,23]}
function bio(f,c){
 let p=names.map((_,i)=>f.fix?.[i]??(f.p?.[i]?.visibility>=.55?f.p[i]:null)),m={}
 p.forEach((v,i)=>{if(v){m['x'+i]=v.x;m['y'+i]=v.y}})
 for(let [k,ids] of Object.entries(joints)){
 for(let i of [0,1]){
 let [a,b,c]=ids.map(n=>p[n+i])
 let d=angle(a,b,k=='Tronco'&&b?{x:b.x,y:b.y-1}:c)
 if(d!=null)m[k+i]=k=='Tobillo'?90-d:['Hombro','Tronco'].includes(k)?d:180-d
 }
 if(m[k+0]!=null&&m[k+1]!=null)m['Δ'+k]=m[k+0]-m[k+1]
 }
 if(p[23]&&p[24])m.Pelvis=Math.atan2(p[24].y-p[23].y,Math.abs(p[24].x-p[23].x))*180/Math.PI
 if(c?.angular==='functional-2d-v1')functionalAngles(p,m,c)
 return {p,m,t:f.t,o:f.manual||f.o}
}
function motion(raw,c){
 let data=raw.map(f=>bio(f,c)),scale=c.scale||1,prev
 for(let f of data){
 let q=c.source=='obj'?f.o:f.p[+c.source],dt=f.t-prev?.t
 if(dt>0&&dt<.25)for(let k of Object.keys(joints))for(let i of [0,1])for(let prefix of ['','ω']){
 let key=prefix+k+i
 if(f.m[key]!=null&&prev.m[key]!=null){
   const delta=f.m[key]-prev.m[key]
   if(c.angular!=='functional-2d-v1'||prefix||Math.abs(delta)<=180)f.m[(prefix?'α':'ω')+k+i]=delta/dt
 }
 }
 if(q){
 f.q=q
 const projection=c.axis=='custom'?q.x*c.dx+q.y*c.dy:c.axis=='X'?q.x:-q.y
 if(!Number.isFinite(projection)){prev=f;continue}
 let z=scale*projection*c.sign
 f.z=prev?.z!=null&&dt<.25?z*(1-c.smooth)+prev.z*c.smooth:z
 if(prev?.z!=null&&dt>0&&dt<.25){
 f.m.v=(f.z-prev.z)/dt
 if(prev.m.v!=null)f.m.a=(f.m.v-prev.m.v)/dt
 }
 }
 prev=f
 }
 return data
}
// A short plateau around a turnaround may come from pixel quantization.
// Pick its central sample. Long holds finish at the first maximum.
function phases(data,min,live=false,direction=1){
 const ranges=[]
 let low,base,high,plateau,active=false,last
 const pos=f=>direction*f.z
 function close(){
   if(active){
     const t=plateau.at(-1).t-high.t<=.24
       ?plateau[Math.floor(plateau.length/2)].t:high.t
     const start=low.t-base[0].t<=.24?base[Math.floor(base.length/2)].t:low.t
     if(t-start>=.12)ranges.push([start,t])
   }
   low=high=null
   active=false
 }
 for(const f of data){
   if(last&&f.t-last.t>=.25||f.z==null){low=high=null;active=false}
   last=f
   if(f.z==null)continue
   if(!low||!active&&pos(f)<=pos(low)){
     base=low&&pos(f)==pos(low)?[...base.slice(-60),f]:[f]
     low=high=f
     plateau=[f]
     continue
   }
   if(pos(f)>pos(high)){high=f;plateau=[f]}
   else if(Math.abs(pos(f)-pos(high))<1e-8)plateau.push(f)
   if(pos(high)-pos(low)>=min)active=true
   if(active&&(pos(high)-pos(f)>min*.25||f.t-high.t>.32)){
     close()
     base=[f]
     low=high=f
     plateau=[f]
   }
 }
 if(!live)close()
 return ranges
}
// Use the measured timestamps even when the browser drops frames.
function windowPeak(samples,sign){
 let peak=-Infinity,left=0
 for(let right=1;right<samples.length;right++){
   const end=samples[right]
   while(left+1<right&&end.t-samples[left+1].t>=.099999)left++
   const dt=end.t-samples[left].t
   if(dt>=.099999)peak=Math.max(peak,sign*(end.z-samples[left].z)/dt)
 }
 return Number.isFinite(peak)?peak:null
}
function pairPhases(data,reps,min,order,live,manual){
 const descents=manual||phases(data,min,live,-1)
 const before=order!='after'
 for(let i=0;i<reps.length;i++){
   const r=reps[i]
   const candidates=descents.filter(([start,end])=>before?
     end<=r.start&&start>=(reps[i-1]?.end??0):
     start>=r.end&&end<=(reps[i+1]?.start??Infinity))
   const range=before?candidates.at(-1):candidates[0]
   if(!range)continue
   const [start,end]=range
   const pause=before?r.start-end:start-r.end
   if(pause>3)continue
   const points=data.filter(f=>f.t>=Math.min(start,r.start)&&f.t<=Math.max(end,r.end))
   if(points.some((f,j)=>!f.q||j&&f.t-points[j-1].t>=.25))continue
   const segment=points.filter(f=>f.t>=start&&f.t<=end)
   const duration=end-start
   const distance=segment[0].z-segment.at(-1).z
   r.ecc={start,end,duration,distance,mean:distance/duration,peak:windowPeak(segment,-1),instantPeak:Math.max(...segment.slice(1).map(f=>-f.m.v))}
   r.pause=pause
   r.total=duration+pause+r.dt
 }
 return reps
}
function series(data,ranges){
 let best=0
 return ranges.map(([start,end])=>{
 let a=data.filter(f=>f.t>=start&&f.t<=end),first=a[0],last=a.at(-1),dt=last?.t-first?.t
 if(!(dt>0)||first.z==null||a.slice(1).some((f,i)=>f.m.v==null||f.t-a[i].t>=.25)||last.z<=first.z)return null
 let rom=last.z-first.z,mean=rom/dt,peak=windowPeak(a,1),instantPeak=Math.max(...a.slice(1).map(f=>f.m.v)),dip
 best=Math.max(mean,best)
 a.forEach(f=>f.m.progress=100*(f.z-first.z)/rom)
 // Compare windowed speeds, excluding the terminal slowdown.
 let speed=a.map((f,i)=>{
 let l=a[Math.max(0,i-2)],r=a[Math.min(a.length-1,i+2)]
 return (r.z-l.z)/(r.t-l.t)
 })
 for(let i=4;i<a.length-4;i++){
 let v=speed[i],margin=.16*peak
 if(a[i].m.progress<90&&v>=0&&v<=speed[i-1]&&v<speed[i+1]&&
 Math.max(...speed.slice(1,i-2))-v>margin&&Math.max(...speed.slice(i+3,-1))-v>margin){dip=a[i].t;break}
 }
 const gaps=a.slice(1).map((f,i)=>f.t-a[i].t)
 const sampleRate=gaps.length/dt
 const maxGap=Math.max(...gaps)
 const quality=sampleRate<15||maxGap>.1?'Revisar':'Sin huecos grandes'
 return {start,end,dt,rom,mean,peak,instantPeak,sampleRate,maxGap,quality,loss:100*(1-mean/best),dip}
 }).filter(Boolean)
}
