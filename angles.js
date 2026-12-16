const angularConvention='functional-2d-v1'
const deg=180/Math.PI
const vector=(a,b)=>a&&b?{x:b.x-a.x,y:b.y-a.y}:null
const validVector=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x,v.y)>=3
const signedTurn=(a,b)=>Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y)*deg
function ankleAngles(knee,ankle,heel,toe){
 const shin=vector(ankle,knee),foot=vector(heel,toe)
 if(!validVector(shin)||!validVector(foot)||Math.abs(foot.x)<.35*Math.hypot(foot.x,foot.y)||shin.y>=0)return null
 const forward=Math.sign(foot.x)
 const tibial=Math.atan2(forward*shin.x,-shin.y)*deg
 const footPitch=Math.atan2(foot.y,Math.abs(foot.x))*deg
 return {ankle:tibial-footPitch,tibial,forward}
}
function shoulderAngle(shoulder,elbow,hip,direction){
 const trunk=vector(shoulder,hip),arm=vector(shoulder,elbow)
 if(!validVector(trunk)||!validVector(arm)||!direction)return null
 const value=-direction*signedTurn(trunk,arm)
 return Math.abs(value)>179.5?180:value
}
function functionalAngles(p,m,c){
 for(let side=0;side<2;side++){
   for(const key of ['Tobillo','Hombro'])delete m[key+side]
   const [shoulder,elbow,hip,knee,ankle,heel,toe]=[11,13,23,25,27,29,31].map(i=>p[i+side])
   if(c.plane==='Sagital'){
     const a=ankleAngles(knee,ankle,heel,toe)
     const foot=vector(heel,toe)
     const direction=c.facing==='left'?-1:c.facing==='right'?1:
       validVector(foot)&&Math.abs(foot.x)>=.35*Math.hypot(foot.x,foot.y)?Math.sign(foot.x):0
     if(a){m['Tobillo'+side]=a.ankle;m['Tibia'+side]=a.tibial}
     const shoulderValue=shoulderAngle(shoulder,elbow,hip,direction)
     if(shoulderValue!==null)m['Hombro'+side]=shoulderValue
     const trunk=vector(hip,shoulder)
     if(validVector(trunk)&&direction)m['TroncoSag'+side]=Math.atan2(direction*trunk.x,-trunk.y)*deg
     const thigh=vector(hip,knee),torso=vector(hip,shoulder)
     if(validVector(thigh)&&validVector(torso)&&direction)m['CaderaSag'+side]=shoulderAngle(hip,knee,{x:hip.x-torso.x,y:hip.y-torso.y},direction)
   }
   if(c.plane==='Frontal'){
     const other=1-side
     const line=vector(p[23+other],hip),shoulderLine=vector(p[11+other],shoulder)
     const outward=v=>validVector(v)&&Math.abs(v.x)>.55*Math.hypot(v.x,v.y)?Math.sign(v.x):0
     const out=outward(line),armOut=outward(shoulderLine)
     const arm=shoulderAngle(shoulder,elbow,hip,armOut)
     if(arm!==null)m['HombroAbd'+side]=arm
     const thigh=vector(hip,knee)
     if(validVector(thigh)&&out)m['CaderaAbd'+side]=Math.atan2(out*thigh.x,thigh.y)*deg
     const shank=vector(knee,ankle)
     if(validVector(thigh)&&validVector(shank)&&out)m['RodillaFrontal'+side]=-out*signedTurn(thigh,shank)
     const trunk=vector(hip,shoulder)
     if(validVector(trunk)&&out)m['TroncoLat'+side]=Math.atan2(out*trunk.x,-trunk.y)*deg
   }
 }
 for(const key of ['Tobillo','Hombro']){
   delete m['Δ'+key]
   if(Number.isFinite(m[key+0])&&Number.isFinite(m[key+1]))m['Δ'+key]=m[key+0]-m[key+1]
 }
 if(c.plane!=='Frontal')delete m.Pelvis
}
