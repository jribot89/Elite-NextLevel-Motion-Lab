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
