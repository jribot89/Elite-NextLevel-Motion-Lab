let detector,loading
async function pose(){
 if(detector)return detector
 if(!loading)loading=(async()=>{
 const root='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
 const {PoseLandmarker,FilesetResolver}=await import(root+'/+esm')
 return PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(root+'/wasm'),{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1})
 })()
 try{return detector=await loading}finally{loading=null}
}
let tick=0
function detect(video){
 return detector.detectForVideo(video,tick=Math.max(tick+1,performance.now())).landmarks[0]?.map(p=>({...p,x:p.x*video.videoWidth,y:p.y*video.videoHeight}))
}
const patch=document.createElement('canvas'),ctx=patch.getContext('2d',{willReadFrequently:true})
patch.width=patch.height=65
function track(video,ref){
 let s=Math.max(video.videoWidth,video.videoHeight)/640
 ctx.drawImage(video,ref.x/s*-1+32,ref.y/s*-1+32,video.videoWidth/s,video.videoHeight/s)
 let d=ctx.getImageData(0,0,65,65).data
 function sample(x,y){let a=[]
 for(let i=-6;i<=6;i+=2)for(let j=-6;j<=6;j+=2){
 let n=((y+i)*65+x+j)*4;a.push((d[n]+2*d[n+1]+d[n+2])/4)}
 return a}
 if(!ref.tpl){
 let tpl=sample(32,32)
 return Math.max(...tpl)-Math.min(...tpl)<25?null:{...ref,tpl}
 }
 let error=32,match=null
 for(let i=-24;i<=24;i++)for(let j=-24;j<=24;j++){
 let a=sample(32+i,32+j),e=a.reduce((sum,v,n)=>sum+Math.abs(v-ref.tpl[n]),0)/49+.08*Math.hypot(i,j)
 if(e<error){error=e;match={x:ref.x+i*s,y:ref.y+j*s,tpl:ref.tpl,error}}
 }
 return match
}
