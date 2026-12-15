const algorithmVersion='motionlab-1.1-rc1'
const gravity=9.80665

// Local quadratic regression on measured frame times. Heights are in metres.
function verticalKinematics(samples){
 return samples.map((frame,i)=>{
   const radius=i<4||i>=samples.length-4?.16:.09
   let sums=[0,0,0,0,0],product=[0,0,0],count=0
   function add(f){
     const x=(f.t-frame.t)/.1,y=f.z-frame.z
     let power=1
     for(let k=0;k<5;k++){sums[k]+=power;if(k<3)product[k]+=power*y;power*=x}
     count++
   }
   for(let j=i;j>=0&&frame.t-samples[j].t<=radius;j--)add(samples[j])
   for(let j=i+1;j<samples.length&&samples[j].t-frame.t<=radius;j++)add(samples[j])
   if(count<5)return null
   const matrix=product.map((value,k)=>[...sums.slice(k,k+3),value])
   for(let k=0;k<3;k++){
     const pivot=matrix[k][k]
     if(Math.abs(pivot)<1e-10)return null
     matrix[k]=matrix[k].map(x=>x/pivot)
     for(let j=0;j<3;j++)if(j!==k){
       const multiplier=matrix[j][k]
       matrix[j]=matrix[j].map((x,n)=>x-multiplier*matrix[k][n])
     }
   }
   return {t:frame.t,v:matrix[1][3]*10,a:matrix[2][3]*200}
 })
}
function propulsivePhase(samples){
 const fit=verticalKinematics(samples)
 if(fit.some(x=>!x))return null
 let time=0,distance=0,intervals=[]
 for(let i=1;i<fit.length;i++){
   const p=fit[i-1],q=fit[i]
   if(p.a < -gravity&&q.a < -gravity)continue
   const split=p.a===q.a?0:(-gravity-p.a)/(q.a-p.a)
   const start=p.a>=-gravity?0:split,end=q.a>=-gravity?1:split
   const duration=(end-start)*(q.t-p.t)
   time+=duration
   distance+=duration*(p.v+(q.v-p.v)*(start+end)/2)
   intervals.push([p.t+start*(q.t-p.t),p.t+end*(q.t-p.t)])
 }
 return time>=.12&&distance>0?{mean:distance/time,time,intervals}:null
}
function stickingRegion(samples,peak){
 if(samples.length<13||!(peak>0))return null
 const v=samples.map((f,i)=>{
   const l=samples[Math.max(0,i-2)],r=samples[Math.min(samples.length-1,i+2)]
   return (r.z-l.z)/(r.t-l.t)
 })
 const first=samples[0],distance=samples.at(-1).z-first.z
 for(let i=4;i<v.length-4;i++){
   if(v[i]>v[i-1]||v[i]>=v[i+1]||v[i]<0)continue
   const left=v.slice(1,i-2),right=v.slice(i+3,-1)
   const a=left.indexOf(Math.max(...left))+1,b=right.indexOf(Math.max(...right))+i+3
   if((samples[b].z-first.z)/distance>.95||samples[b].t-samples[a].t<.12||Math.min(v[a],v[b])-v[i]<.16*peak)continue
   const event=k=>({t:samples[k].t,v:v[k],progress:100*(samples[k].z-first.z)/distance,displacement:samples[k].z-first.z,metrics:{...samples[k].m}})
   return {first:event(a),minimum:event(i),second:event(b),duration:samples[i].t-samples[a].t}
 }
 return null
}
function enrichReps(data,reps,c,live){
 const metric=c.lossMetric||'vmp',values=[]
 for(const r of reps){
   const frames=data.filter(f=>f.t>=r.start&&f.t<=r.end)
   const valid=c.scale>0&&Number.isFinite(c.scale)
   r.vmp=null
   if(valid&&c.source==='obj'&&c.axis==='Y'&&+c.sign===1&&c.vmpConfirm&&!live&&r.sampleRate>=25&&r.maxGap<=.05){
     r.propulsion=propulsivePhase(frames)
     r.vmp=r.propulsion?.mean??null
   }
   r.sticking=stickingRegion(frames,r.peak)
   r.lossValue=valid?r[metric]:null
   if(Number.isFinite(r.lossValue))values.push(r.lossValue)
 }
 let best=live?0:Math.max(0,...values)
 for(const r of reps){
   if(live)best=Math.max(best,r.lossValue||0)
   r.loss=best>0&&Number.isFinite(r.lossValue)?100*(1-r.lossValue/best):null
 }
 return reps
}

function fitLoadVelocity(points){
 const n=points.length
 if(n<2)return null
 const mx=points.reduce((s,p)=>s+p.load,0)/n
 const my=points.reduce((s,p)=>s+p.speed,0)/n
 const xx=points.reduce((s,p)=>s+(p.load-mx)**2,0)
 const yy=points.reduce((s,p)=>s+(p.speed-my)**2,0)
 if(!xx||!yy)return null
 const slope=points.reduce((s,p)=>s+(p.load-mx)*(p.speed-my),0)/xx
 if(!(slope<0))return null
 const intercept=my-slope*mx
 const sse=points.reduce((s,p)=>s+(p.speed-intercept-slope*p.load)**2,0)
 return {slope,intercept,r2:n>2?1-sse/yy:null,error:n>2?Math.sqrt(sse/(n-2)):null,n}
}

// Compare angular sequences with user-labelled examples, at equal fractions of a rep.
function patternDescriptor(data,rep){
 const source=data.filter(f=>f.t>=rep.start&&f.t<=rep.end)
 if(source.length<12)return null
 const keys=['Rodilla0','Rodilla1','Cadera0','Cadera1','Codo0','Codo1','Hombro0','Hombro1','Tronco0','Tronco1']
 const description=Array.from({length:16},(_,i)=>{
   const t=rep.start+(rep.end-rep.start)*i/15
   const frame=source.reduce((best,current)=>Math.abs(best.t-t)<Math.abs(current.t-t)?best:current)
   return keys.map(k=>Number.isFinite(frame.m[k])?frame.m[k]:null)
 })
 return description.flat().filter(Number.isFinite).length>=48?description:null
}
function patternDistance(a,b){
 let sum=0,count=0
 for(let i=0;i<a.length;i++)for(let j=0;j<a[i].length;j++){
   if(!Number.isFinite(a[i][j])||!Number.isFinite(b[i][j]))continue
   sum+=(a[i][j]-b[i][j])**2
   count++
 }
 return count>=48?Math.sqrt(sum/count):Infinity
}
