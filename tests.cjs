const assert=require('node:assert/strict')
const engine=require('node:fs').readFileSync('engine.js','utf8')
const {angle,series,motion,phases,bio}=new Function(engine+';return {angle,series,motion,phases,bio}')()
assert.equal(angle({x:1,y:0},{x:0,y:0},{x:0,y:1}),90)
let p=[];[23,25,27].forEach((i,j)=>p[i]={x:+(j==0),y:+(j==2),visibility:.99})
assert.equal(bio({p}).m.Rodilla0,90)
p[25].visibility=.2
assert.equal(bio({p}).m.Rodilla0,undefined)
assert.equal(bio({p,fix:{25:{x:0,y:0}}}).m.Rodilla0,90)
assert.equal(p[25].visibility,.2)
for(let [exercise,sign] of Object.entries({'Back Squat':1,'Peso muerto':1,'Split Squat':1,'Step Up':1,'Press barra':1,'Press mancuernas':1,'Dominadas':1,'Fondos':1,'Jalón':-1})){
 for(let fps of [30,60,120]){
 let raw=Array.from({length:fps*4+1},(_,i)=>{let t=i/fps;return {t,o:{x:0,y:300-sign*(t<=1?t*100:t<=2?(2-t)*100:t<=3?(t-2)*80:(4-t)*80)}}})
 let d=motion(raw,{source:'obj',axis:'Y',sign,smooth:0,scale:.005}),r=series(d,phases(d,.15))
 assert.equal(r.length,2)
 assert.ok(Math.abs(r[0].mean-.5)<1e-6&&Math.abs(r[0].peak-.5)<1e-6)
 assert.ok(Math.abs(r[1].loss-20)<1e-6)
 assert.ok(!r[0].dip)
 assert.equal(series(d.filter(f=>f.t<.2||f.t>.6),[[0,1]]).length,0)
 }
 console.log(exercise,'OK')
}
const pair=new Function(engine+';return pairPhases')()
function run(ys,order){
 const raw=ys.map((y,i)=>({t:i/30,o:{x:0,y}}))
 const d=motion(raw,{source:'obj',axis:'Y',smooth:0,sign:1})
 return pair(d,series(d,phases(d,20)),20,order,false)
}
const down=Array.from({length:31},(_,i)=>i*3)
const up=down.slice().reverse()
for(let order of ['before','after']){
 const [a,b]=order=='before'?[down,up]:[up,down]
 const r=run([...a,...Array(15).fill(a.at(-1)),...b.slice(1)],order)[0]
 assert.equal(r.dt,1)
 assert.equal(r.ecc.duration,1)
 assert.equal(r.pause,.5)
 assert.equal(r.total,2.5)
 assert.equal(r.ecc.peak.toFixed(2),'90.00')
}
const raw=down.map((x,i)=>({t:i/30,o:{x:x*.6,y:x*.8}}))
const d=motion(raw,{source:'obj',axis:'custom',dx:.6,dy:.8,smooth:0,sign:1})
assert.equal(series(d,phases(d,20))[0].mean,90)
const turn=run([...up,...Array(6).fill(0),...down.slice(1)],'after')[0]
assert.equal(turn.end,1.1)
assert.equal(turn.ecc.start,1.1)
console.log('Fases, pausas, eje oblicuo y cambio de sentido OK')
const {propulsivePhase,fitLoadVelocity,enrichReps,patternDistance}=new Function(require('node:fs').readFileSync('performance.js','utf8')+';return {propulsivePhase,fitLoadVelocity,enrichReps,patternDistance}')()
const linear=Array.from({length:31},(_,i)=>({t:i/30,z:i/60,m:{}}))
assert.ok(Math.abs(propulsivePhase(linear).mean-.5)<1e-8)
const braking=linear.map(f=>({...f,z:20*f.t-6*f.t*f.t}))
assert.equal(propulsivePhase(braking),null)
const profile=fitLoadVelocity([{load:60,speed:1},{load:80,speed:.8},{load:100,speed:.6}])
assert.ok(Math.abs(profile.slope+.01)<1e-8)
assert.equal(profile.r2,1)
assert.equal(fitLoadVelocity([{load:60,speed:1},{load:100,speed:.6}]).r2,null)
assert.equal(fitLoadVelocity([{load:60,speed:1},{load:100,speed:1.2}]),null)
const trial={start:0,end:1,mean:.5,peak:.5,sampleRate:30,maxGap:.034}
assert.equal(enrichReps(linear,[{...trial}],{scale:.005,axis:'Y',sign:1,source:'23',vmpConfirm:true},false)[0].vmp,null)
assert.equal(enrichReps(linear,[{...trial}],{scale:.005,axis:'Y',sign:1,source:'obj',vmpConfirm:true},true)[0].vmp,null)
assert.ok(enrichReps(linear,[{...trial}],{scale:.005,axis:'Y',sign:1,source:'obj',vmpConfirm:true},false)[0].vmp>.49)
const poses=Array.from({length:16},()=>[10,20,30,40])
assert.equal(patternDistance(poses,poses),0)
console.log('VMP, pérdida condicionada, regresión y plantillas OK')
const sportSource=require('node:fs').readFileSync('sport-engine.js','utf8')
const {estimateRM,plateLoad,jumpResults,runResults,timeQuality,groundEvents}=new Function(sportSource+'\nreturn {estimateRM,plateLoad,jumpResults,runResults,timeQuality,groundEvents}')()
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
near(estimateRM(100,5).Epley,116.66666666666667)
near(estimateRM(100,5).Brzycki,112.5)
near(estimateRM(100,3,2).Lombardi,100*5**.1)
assert.ok(Object.values(estimateRM(100,1)).every(x=>x===100))
assert.equal(estimateRM(100,36,1),null)
assert.deepEqual(plateLoad(31,20,[5,3,2.5]),{load:31,plates:[3,2.5]})
const events=[{type:'contact',t:0,side:'B'},{type:'onset',t:.1,side:'B'},{type:'takeoff',t:.3,side:'B',x:10},{type:'contact',t:.8,side:'B',x:210}]
const jump=jumpResults(events)[0]
near(jump.height,.3064578125);near(jump.ground,.3);near(jump.rsimod,jump.height/.2)
near(jumpResults(events,.5)[0].flight,.25)
near(jumpResults(events,1,true,.005)[0].distance,1)
const strideTest=runResults([{type:'contact',side:'L',t:0,x:0},{type:'takeoff',side:'L',t:.2},{type:'contact',side:'R',t:.3,x:100},{type:'contact',side:'L',t:.6,x:200}],1,.01)[0]
near(strideTest.contact,.2);near(strideTest.flight,.1);near(strideTest.stride,.6);near(strideTest.stepLength,1);near(strideTest.strideLength,2);near(strideTest.cadence,200)
for(const fps of [30,60,120,240])near(timeQuality(Array.from({length:fps+1},(_,i)=>i/fps)).fps,fps)
const make=(t,y)=>{const p=Array(33).fill(null);p[31]={y};p[32]={y};return {t,p}}
const detected=groundEvents([make(0,100),make(.01,99),make(.02,75),make(.03,70),make(.04,100),make(.05,100)],100,5,'jump','B')
assert.deepEqual(detected.map(x=>[x.type,x.t]),[['takeoff',.02],['contact',.04]])
console.log('Salto, carrera, cadencia y RM OK')
const angularSource=require('node:fs').readFileSync('angles.js','utf8')
const angularEngine=new Function(angularSource+engine+'\nreturn {ankleAngles,shoulderAngle,bio}')()
for(const sign of [-1,1]){
 const point=(x,y)=>({x:sign*x,y,visibility:.99})
 const tilt=d=>Math.tan(d*Math.PI/180)*100
 const ankle=point(0,0),heel=point(-20,10),toe=point(80,10)
 for(const degrees of [0,20,-15]){
   const result=angularEngine.ankleAngles(point(tilt(degrees),-100),ankle,heel,toe)
   near(result.ankle,degrees);near(result.tibial,degrees)
 }
 const shoe=angularEngine.ankleAngles(point(0,-100),ankle,point(-20,0),point(80,tilt(5)))
 near(shoe.ankle,-5);near(shoe.tibial,0)
 const shoulder=point(0,0),hip=point(0,100)
 for(const [elbow,expected] of [[point(0,40),0],[point(40,0),90],[point(0,-40),180],[point(-40,0),-90]]){
   near(angularEngine.shoulderAngle(shoulder,elbow,hip,sign),expected)
 }
 near(angularEngine.shoulderAngle(shoulder,point(10,30),point(20,60),sign),0)
 const p=Array(33)
 for(let side=0;side<2;side++){
   for(const [index,value] of [[11,shoulder],[13,point(40,0)],[23,hip],[25,point(0,-100)],[27,ankle],[29,heel],[31,toe]])p[index+side]=value
 }
 const newMetrics=angularEngine.bio({p},{angular:'functional-2d-v1',plane:'Sagital'}).m
 near(newMetrics.Tobillo0,0);near(newMetrics.Tobillo1,0);near(newMetrics.Hombro0,90);near(newMetrics.Hombro1,90)
 assert.equal(angularEngine.bio({p},{angular:'functional-2d-v1',plane:'Oblicuo'}).m.Tobillo0,undefined)
 assert.notEqual(angularEngine.bio({p}).m.Tobillo0,0)
 p[29]={...p[29],visibility:.2}
 assert.equal(angularEngine.bio({p},{angular:'functional-2d-v1',plane:'Sagital'}).m.Tobillo0,undefined)
}
console.log('Convención funcional, vista reflejada y compatibilidad histórica OK')
const frontal=Array(33)
for(const side of [0,1]){
 const out=side?-1:1
 for(const [i,x,y] of [[11,out*20,0],[23,out*20,60],[13,out*70,0],[25,out*12,105],[27,out*22,150]])frontal[i+side]={x,y,visibility:.99}
}
const frontMetrics=angularEngine.bio({p:frontal},{angular:'functional-2d-v1',plane:'Frontal'}).m
near(frontMetrics.HombroAbd0,90);near(frontMetrics.HombroAbd1,90)
assert.ok(frontMetrics.RodillaFrontal0>0&&frontMetrics.RodillaFrontal1>0)
assert.equal(frontMetrics.Hombro0,undefined)
