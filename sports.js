const protocols={
 jump:['Squat Jump','Countermovement Jump','Abalakov','Drop Jump','CMJ unipodal','Drop Jump unipodal','Saltos reactivos','Pogo Jumps','Salto horizontal','Salto horizontal unipodal','Triple salto','Personalizado'],
 run:['Carrera en cinta','Carrera en campo','Carrera continua','Sprint','Aceleración','Deceleración','Personalizado']
}
const eventName={onset:'Inicio',contact:'Contacto',takeoff:'Despegue',depth:'Máxima flexión',midstance:'Apoyo medio'}
const sideName={B:'Bilateral',L:'Izquierda',R:'Derecha'}
let sportMode='jump',groundPicking=false
function assessment(){
 session.sports??={}
 return session.sports[sportMode]??={mode:sportMode,events:[],protocol:protocols[sportMode][0],factor:1,side:'B'}
}
function openSport(mode){
 sportMode=mode
 const sport=assessment()
 $('sportTitle').textContent=mode==='jump'?'Salto':'Carrera'
 $('sportProtocol').innerHTML=protocols[mode].map(x=>opt(x,x)).join('')
 $('sportWho').innerHTML=$('who').innerHTML
 $('sportWho').value=sport.who??$('who').value
 $('boxLabel').hidden=mode!=='jump';$('beltLabel').hidden=mode!=='run'
 for(const [id,key] of sportFields)$(id).value=sport[key]??({tolerance:8}[key]??'')
 $('timeConfirmed').checked=!!sport.confirmed
 renderSport();sportHistory()
}
const sportFields=[['sportProtocol','protocol'],['sportCustom','custom'],['sportSide','side'],['sportWho','who'],['surface','surface'],['shoes','shoes'],['boxHeight','box'],['belt','belt'],['ground','ground'],['groundTolerance','tolerance'],['timeFactor','factor'],['sportNotes','notes']]
for(const [id,key] of sportFields)$(id).onchange=e=>{
 assessment()[key]=e.target.type==='number'?(e.target.valueAsNumber|| (e.target.value==='0'?0:null)):e.target.value
 renderSport();if(id==='sportWho')sportHistory()
}
$('timeConfirmed').onchange=e=>{assessment().confirmed=e.target.checked;renderSport()}
$('sportClock').textContent=''
$('importSport').onclick=()=>{go(1);$('file').click()}
$('openSportCam').onclick=()=>{go(1);$('cam').click()}
$('markGround').onclick=()=>{groundPicking=true;go(1);msg('Toca el suelo en el plano del pie.')}
function clickSportGround(point){
 if(!groundPicking)return false
 groundPicking=false;assessment().ground=point.y
 go(sportMode==='jump'?9:10)
 return true
}
const sportMsg=value=>$('sportStatus').textContent=value
function frameAt(t){
 const frame=nearest(session.raw,t)
 return frame&&Math.abs(frame.t-t)<=.05?bio(frame,config()):null
}
function footX(t,side){
 const p=frameAt(t)?.p
 if(!p||side==='B')return null
 return p[side==='R'?32:31]?.x??null
}
$('autoEvents').onclick=()=>{
 const sport=assessment()
 if(!Number.isFinite(sport.ground))return sportMsg('Marca el suelo antes de detectar los eventos.')
 if(session.raw.filter(f=>f.p).length<8)return sportMsg('Realiza el análisis completo de puntos corporales desde el vídeo.')
 if(sport.events.some(e=>e.manual)&&!confirm('¿Conservar los eventos manuales y sustituir los automáticos?'))return
 const frames=session.raw.map(f=>bio(f,config()))
 let events=groundEvents(frames,sport.ground,sport.tolerance||8,sportMode,sport.side)
 const manual=sport.events.filter(e=>e.manual)
 events=events.filter(e=>!manual.some(m=>m.type===e.type&&m.side===e.side&&Math.abs(m.t-e.t)<.12))
 sport.events=[...manual,...events.map(e=>({...e,x:footX(e.t,e.side),manual:false}))].sort((a,b)=>a.t-b.t)
 sportMsg('Eventos preliminares. Revisa contacto y despegue fotograma a fotograma.')
 renderSport()
}
$('eventAdd').onclick=()=>{
 if(!blob)return sportMsg('Importa o graba un vídeo.')
 const sport=assessment(),t=v.currentTime
 const side=sportMode==='run'&&sport.side==='B'?'L':sport.side
 sport.events.push({t,type:$('eventType').value,side,x:footX(t,side),manual:true});renderSport()
}
function sportOut(sport,scale){
 const horizontal=/horizontal|Triple/.test(sport.protocol)
 const usableScale=sport.protocol==='Carrera en cinta'?0:scale
 if(!sport.confirmed||!(sport.factor>0))return []
 return sport.mode==='jump'?jumpResults(sport.events,sport.factor,horizontal,usableScale):runResults(sport.events,sport.factor,usableScale)
}
function renderSport(){
 const sport=assessment(),scale=session.scale||0
 $('sportSource').textContent=blob?'Vídeo asociado · '+fmt(v.duration,2)+' s · '+session.raw.length+' muestras analizadas':'Importa o graba para empezar.'
 $('sportClock').textContent='Marcador de vídeo '+fmt(v.currentTime,3)+' s'
 $('customLabel').hidden=sport.protocol!=='Personalizado'
 const events=sport.events.sort((a,b)=>a.t-b.t)
 $('eventRows').replaceChildren()
 events.forEach((event,i)=>{
   const row=document.createElement('div')
   row.className='row eventRow'
   row.innerHTML='<button data-go>Ver '+fmt(event.t,3)+' s</button><select data-type>'+Object.entries(eventName).map(([v,l])=>opt(v,l)).join('')+'</select><select data-side>'+Object.entries(sideName).map(([v,l])=>opt(v,l)).join('')+'</select><label>Tiempo s<input data-time type="number" step=".001" min="0"></label><label>Referencia X px<input data-x type="number" step=".1"></label><button data-remove aria-label="Quitar evento">×</button><small>'+(event.manual?'Manual':'Automático')+'</small>'
   const field=(k)=>row.querySelector('[data-'+k+']')
   field('type').value=event.type;field('side').value=event.side;field('time').value=event.t;field('x').value=event.x??''
   field('go').onclick=()=>{go(1);seek(event.t)}
   field('remove').onclick=()=>{events.splice(i,1);renderSport()}
   for(const [name,key] of [['type','type'],['side','side'],['time','t'],['x','x']])field(name).onchange=e=>{
     const x=e.target.type==='number'?e.target.valueAsNumber:e.target.value
     if(key==='t'&&(!Number.isFinite(x)||x<0||x>(Number.isFinite(v.duration)?v.duration:Infinity)))return renderSport()
     event[key]=Number.isNaN(x)?null:x;event.manual=true
     if(key==='t'||key==='side')event.x=footX(event.t,event.side)
     renderSport()
   }
   $('eventRows').append(row)
 })
 const results=sportOut(sport,scale)
 renderSportBiomech(events,results)
 const quality=timeQuality(session.raw.map(f=>f.t))
 const qualified=quality&&quality.maxGap*sport.factor<=.05
 const values=results.map(r=>sportMode==='jump'?r.height??r.distance:r.cadence).filter(Number.isFinite)
 const label=sportMode==='jump'?(/horizontal|Triple/.test(sport.protocol)?'Distancia m':'Altura m'):'Cadencia pasos/min'
 const fields=sportMode==='jump'?{side:'Lado',flight:'Vuelo s',height:'Altura m',ground:'Contacto s',onset:'Hasta despegue s',rsi:'RSI m/s',rsimod:'RSI mod m/s',distance:'Distancia m'}:
    {side:'Lado',step:'Paso s',stride:'Ciclo s',contact:'Apoyo s',flight:'Vuelo s',cadence:'Cadencia pasos/min',stepLength:'Paso m',strideLength:'Zancada m'}
 const headers=Object.values(fields)
 const n=(v)=>typeof v==='string'?sideName[v]||v:fmt(v,3)
 $('sportResults').innerHTML=(sport.confirmed?'':'<p>Confirma la escala temporal para calcular los resultados.</p>')+
   (qualified?'':'<p>Muestreo de pose insuficiente o discontinuo para eventos breves. Revisa los tiempos en el vídeo.</p>')+
   (sportMode==='run'&&sport.belt>0?'<p>Cinta declarada '+fmt(sport.belt,1)+' km/h</p>':'')+
   (values.length?'<p>'+label+' · máximo '+fmt(Math.max(...values),2)+' · media '+fmt(average(values),2)+'</p>':'')+
   (values.length>1&&average(values)>0?'<p>CV '+fmt(100*Math.sqrt(average(values.map(x=>(x-average(values))**2)))/average(values),1)+' %'+
      (sportMode==='jump'?' · pérdida respecto al mejor '+fmt(100*(1-values.at(-1)/Math.max(...values)),1)+' %':'')+'</p>':'')+
   (results.length?'<div class="tableScroll"><table><tr><th>Evento</th>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+
     results.map((r,i)=>'<tr><td><button data-jump="'+r.t+'">'+(i+1)+'</button></td>'+Object.keys(fields).map(k=>'<td>'+n(r[k])+'</td>').join('')+'</tr>').join('')+'</table></div>':'')
 $('sportResults').querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{go(1);seek(+b.dataset.jump)})
 const c=$('sportChart'),ctx=c.getContext('2d')
 ctx.clearRect(0,0,c.width,c.height)
 if(values.length){
   const maximum=Math.max(.01,...values)
   const gap=(c.width-50)/values.length
   ctx.fillStyle='#78dbe6';ctx.font='16px system-ui';ctx.fillText(label,8,22)
   values.forEach((x,i)=>{const h=160*x/maximum;ctx.fillRect(25+gap*i,210-h,gap*.55,h)})
 }
}
function sportHistory(){
 const who=$('sportWho').value
 $('sportHistory').innerHTML=(lib.sports||[]).filter(s=>s.mode===sportMode&&(!who||s.who===who)).map(s=>'<p><button data-open="'+esc(s.id)+'">'+esc(s.custom||s.protocol)+' · '+esc(s.date.slice(0,10))+' · '+esc(sideName[s.side])+'</button></p>').join('')||'Sin valoraciones guardadas.'
 $('sportHistory').querySelectorAll('[data-open]').forEach(b=>b.onclick=async()=>{
   const saved=lib.sports.find(x=>x.id===b.dataset.open)
   await openSession(saved.sessionId)
   if(session.id!==saved.sessionId)return
   session.sports??={};session.sports[saved.mode]=structuredClone(saved)
   go(saved.mode==='jump'?9:10)
 })
}
$('saveSport').onclick=async()=>{
 if(!blob||busy||stream)return sportMsg('Necesitas un vídeo listo.')
 const sport=assessment(),id=sport.id||uid(),sessionId=session.id||uid()
 if(sport.protocol==='Personalizado'&&!sport.custom?.trim())return sportMsg('Introduce el nombre del protocolo personalizado.')
 const row={...sport,id,sessionId,date:sport.date||new Date().toISOString(),timing:session.timing,scale:session.scale,plane:$('plane').value,results:sportOut(sport,session.scale),method:'v1.2-rc1'}
 const existing=await get('sessions',sessionId)
 const record={...existing,...session,id:sessionId,who:$('who').value||sport.who,what:$('what').value,kg:$('kg').value,notes:$('notes').value,consent:$('consent').checked,c:config(),reps,schema:4,date:existing?.date||row.date,algorithm:algorithmVersion}
 const next={...lib,sports:[row,...(lib.sports||[]).filter(s=>s.id!==id)]}
 if(!next.index.some(s=>s.id===sessionId))next.index=[{id:sessionId,title:(row.custom||row.protocol)+' · '+row.date.slice(0,10)},...next.index]
 await tx(st=>{st('sessions').put(record,sessionId);st('videos').put(blob,sessionId);st('lib').put(next,'data')})
 lib=next;session.id=sessionId;Object.assign(sport,{id,sessionId,date:row.date})
 sportHistory();sportMsg('Valoración y vídeo guardados.')
}
$('sportCsv').onclick=()=>{
 const rows=sportOut(assessment(),session.scale)
 if(!rows.length)return sportMsg('Sin filas calculadas.')
 const columns=Object.keys(rows[0])
 download(sportMode+'.csv',[columns.join(','),...rows.map(r=>columns.map(k=>r[k]??'').join(','))].join('\n'))
}
$('sportJson').onclick=()=>download(sportMode+'.json',{...assessment(),timing:session.timing,scale:session.scale,results:sportOut(assessment(),session.scale),landmarks:session.raw})
$('sportPrint').onclick=()=>{
 const win=open('','_blank');if(!win)return
 win.document.body.innerHTML='<h1>'+esc(assessment().protocol)+'</h1>'+$('sportResults').innerHTML;win.print()
}

$('rmMethod').innerHTML=opt('average','Media de las fórmulas')+Object.keys(rmFormulas).map(x=>opt(x,x)).join('')
function openRM(){
 for(const [id,source] of [['rmWho','who'],['rmWhat','what']]){
   const value=$(id).value||$(source).value
   $(id).innerHTML=$(source).innerHTML;$(id).value=value
 }
 renderRM()
}
function rmCalculation(){
 const weight=$('rmLoad').valueAsNumber,reps=$('rmReps').valueAsNumber,rir=$('rmRir').value===''?0:$('rmRir').valueAsNumber
 const values=estimateRM(weight,reps,rir),method=$('rmMethod').value
 if(!values)return null
 return {weight,reps,rir,values,method,estimate:method==='average'?average(Object.values(values)):values[method]}
}
function renderRM(){
 const result=rmCalculation()
 $('rmResults').innerHTML=result?'<p><strong>'+fmt(result.estimate,1)+' kg</strong> estimados'+
   (result.rir?' con '+(result.reps+result.rir)+' repeticiones potenciales':'')+'</p>'+
   '<p>'+Object.entries(result.values).map(([k,x])=>k+' '+fmt(x,1)+' kg').join(' · ')+'</p>'+
   (result.reps+result.rir>10||result.rir>=3?'<p>La incertidumbre aumenta con muchas repeticiones o con un RIR difícil de estimar.</p>':''):
   '<p>Introduce una carga positiva, repeticiones enteras y hasta 36 repeticiones potenciales.</p>'
 const max=$('rmMax').valueAsNumber,bar=$('rmBar').valueAsNumber
 const known=$('rmKnown').valueAsNumber,percent=$('rmPercent').valueAsNumber
 const validPercent=percent>=1&&percent<=100
 $('rmInverse').textContent=[
   max>0&&known>0?fmt(100*known/max,1)+' % del 1RM':null,
   max>0&&validPercent?fmt(max*percent/100,2)+' kg a esa intensidad':null,
   known>0&&validPercent?fmt(100*known/percent,2)+' kg de 1RM implícito':null
 ].filter(Boolean).join(' · ')
 const step=$('rmStep').valueAsNumber
 const list=step>=1&&step<=100?[...new Set([...Array.from({length:Math.floor(100/step)},(_,i)=>(i+1)*step),100])]:$('rmPctList').value.split(/[\s;]+/).map(x=>+x.replace(',','.')).filter(x=>x>=1&&x<=100)
 const plates=$('rmPlates').value.split(/[\s;]+/).map(x=>+x.replace(',','.')).filter(x=>x>0)
 $('rmPercentages').innerHTML=max>0?'<div class="tableScroll"><table><tr><th>Intensidad</th><th>Objetivo kg</th><th>Redondeado kg</th><th>Discos por lado</th></tr>'+
   list.map(x=>{const target=max*x/100,load=plateLoad(target,bar,plates);return '<tr><td>'+x+' %</td><td>'+fmt(target,2)+'</td><td>'+fmt(load?.load,2)+'</td><td>'+ (load?load.plates.map(p=>fmt(p,2)).join(' + ')||'Solo barra':'—')+'</td></tr>'}).join('')+'</table></div>':''
 const who=$('rmWho').value,what=$('rmWhat').value
 const matches=x=>(!who||x.who===who)&&(!what||x.what===what)
 const rows=[...(lib.rm||[]).filter(matches).map(x=>({date:x.date,value:x.estimate,label:'Estimación por repeticiones'})),
   ...(lib.tests||[]).filter(matches).flatMap(x=>x.real?[{date:x.date,value:x.real,label:'1RM real'}]:x.estimated?[{date:x.date,value:x.estimated,label:x.type==='quick'?'1RM diario estimado':'1RM estimado por VBT'}]:[])]
 rows.sort((a,b)=>b.date.localeCompare(a.date))
 $('rmHistory').innerHTML=rows.map(x=>'<p>'+esc(x.date.slice(0,10))+' · '+x.label+' · '+fmt(x.value,1)+' kg</p>').join('')||'Sin resultados guardados.'
}
for(const id of ['rmLoad','rmReps','rmRir','rmMethod','rmMax','rmBar','rmPlates','rmPctList','rmStep','rmKnown','rmPercent','rmWho','rmWhat'])$(id).onchange=renderRM
$('rmUse').onclick=()=>{const r=rmCalculation();if(r){$('rmMax').value=r.estimate.toFixed(2);renderRM()}}
$('rmSave').onclick=async()=>{
 const result=rmCalculation()
 if(!result)return
 lib.rm=[{...result,id:uid(),date:new Date().toISOString(),who:$('rmWho').value,what:$('rmWhat').value},...(lib.rm||[])]
 await persist();renderRM()
}

$('cycleJoint').onchange=renderSport
function renderSportBiomech(events,results){
 const variables=['Rodilla','Cadera','Tobillo','Tronco']
 const dataRows=events.map(event=>{
   const frame=frameAt(event.t)
   const metric=(key)=>fmt(frame?.m[key],1)
   return '<tr><td>'+eventName[event.type]+' '+fmt(event.t,3)+' s</td>'+
     variables.map(key=>'<td>'+metric(key+'0')+' / '+metric(key+'1')+'</td>').join('')+'</tr>'
 })
 $('sportBiomech').innerHTML=dataRows.length?'<p>Ángulos proyectados I / D, en grados. Revisa el plano y la visibilidad.</p><div class="tableScroll"><table><tr><th>Evento</th>'+
   variables.map(v=>'<th>'+v+'</th>').join('')+'</tr>'+dataRows.join('')+'</table></div>':''
 const c=$('cycleChart'),g=c.getContext('2d')
 g.clearRect(0,0,c.width,c.height)
 if(sportMode!=='run')return
 g.font='16px system-ui';g.fillStyle='#cee5eb'
 g.fillText('Ciclo 0–100 % · izquierda / derecha',10,20)
 for(const side of ['L','R']){
   const cycle=results.find(r=>r.side===side&&r.cycleEnd>r.t)
   if(!cycle)continue
   const frames=session.raw.filter(f=>f.t>=cycle.t&&f.t<=cycle.cycleEnd).map(f=>bio(f,config()))
   const key=$('cycleJoint').value+(side==='L'?'0':'1')
   let previous=null
   g.strokeStyle=side==='L'?'#ffbf6a':'#6defff';g.lineWidth=2;g.beginPath()
   for(const frame of frames){
     const y=frame.m[key]
     if(!Number.isFinite(y)){previous=null;continue}
     const x=18+680*(frame.t-cycle.t)/(cycle.cycleEnd-cycle.t)
     const py=210-Math.max(-30,Math.min(180,y))*.92
     if(previous&&frame.t-previous.t<=.1)g.lineTo(x,py)
     else g.moveTo(x,py)
     previous=frame
   }
   g.stroke()
 }
}
