const frameState={image:null,frame:null,config:null,options:[],selected:new Set(),custom:[],pending:null}
const frameStatus=message=>$('frameStatus').textContent=message
const frameLabels={
 Tobillo:['Dorsiflexión','Flexión plantar'],Tibia:['Inclinación tibial'],
 Rodilla:['Flexión de rodilla','Extensión de rodilla · déficit'],RodillaFrontal:['Valgo proyectado','Varo proyectado'],
 CaderaSag:['Flexión de cadera','Extensión de cadera'],CaderaAbd:['Abducción de cadera','Aducción de cadera'],
 Hombro:['Flexión de hombro','Extensión de hombro'],HombroAbd:['Abducción de hombro','Aducción de hombro'],
 Codo:['Flexión de codo','Extensión de codo · déficit'],Muñeca:['Flexión de muñeca','Extensión de muñeca'],
 TroncoSag:['Inclinación anterior','Inclinación posterior'],TroncoLat:['Inclinación lateral']
}
function frameOptions(f,c){
 const options=[]
 const points=(side,ids)=>ids.map(i=>f.p[i+side])
 for(const side of [0,1]){
   const tag=side?'D':'I'
   const [sh,el,wr,hip,knee,ankle,heel,toe,hand]=points(side,[11,13,15,23,25,27,29,31,19])
   const vref=p=>p&&({x:p.x,y:p.y-20})
   const foot=vector(heel,toe)
   const ankleRef=ankle&&validVector(foot)?{x:ankle.x+Math.sign(foot.x)*foot.y,y:ankle.y-Math.abs(foot.x)}:null
   const hipReference=hip&&sh?{x:2*hip.x-sh.x,y:2*hip.y-sh.y}:null
   const rays={Tobillo:[ankleRef,ankle,knee],Tibia:[vref(ankle),ankle,knee],Rodilla:[hip,knee,ankle],RodillaFrontal:[hip,knee,ankle],
     CaderaSag:[hipReference,hip,knee],CaderaAbd:[{x:hip?.x,y:hip?.y+20},hip,knee],Hombro:[hip,sh,el],HombroAbd:[hip,sh,el],
     Codo:[sh,el,wr],Muñeca:[el,wr,hand],TroncoSag:[vref(hip),hip,sh],TroncoLat:[vref(hip),hip,sh]}
   for(const [key,labels] of Object.entries(frameLabels)){
     let value=f.m[key+side]
     if(key==='Muñeca')value=null
     if((key==='Rodilla'||key==='Codo')&&c.plane!=='Sagital')value=null
     labels.forEach((label,i)=>{
       const deficit=(key==='Rodilla'||key==='Codo')&&i===1
       const available=Number.isFinite(value)&&(deficit||labels.length===1||(i===0?value>=0:value<0))
       options.push({id:key+tag+i,label:label+' '+tag,value:available?(['Tobillo','Tibia'].includes(key)?value:Math.abs(value)):null,rays:rays[key],side})
     })
   }
   for(const label of ['Rotación interna de cadera','Rotación externa de cadera','Rotación interna de hombro','Rotación externa de hombro','Desviación radial de muñeca','Desviación cubital de muñeca']){
     options.push({id:label+tag,label:label+' '+tag,value:null})
   }
 }
 const left=f.p[23],right=f.p[24]
 options.push({id:'pelvis',label:'Oblicuidad pélvica',value:f.m.Pelvis,rays:[left&&right?{x:right.x,y:left.y}:null,left,right]})
 options.push({id:'rotation',label:'Rotación de tronco/pelvis',value:null})
 return options
}
async function openFrameExport(){
 if(!blob||stream||busy||v.readyState<2||v.seeking)return msg('Espera al fotograma o termina el análisis.')
 v.pause()
 const time=displayTime??v.currentTime
 const image=document.createElement('canvas')
 image.width=v.videoWidth;image.height=v.videoHeight
 image.getContext('2d').drawImage(v,0,0)
 const source=blob,owner=session,configNow={...angleSettings(),angular:angularConvention}
 const existing=nearest(session.raw,time)
 let sample=existing&&Math.abs(existing.t-time)<.001?existing:previewFrames.get(time)
 if(!sample?.p&&$('ai').checked){
   try{
     await pose()
     if(blob!==source||session!==owner||v.seeking||Math.abs((displayTime??v.currentTime)-time)>=.001)return
     sample={...sample,t:time,p:detect(v)}
   }catch{}
 }
 if(blob!==source||session!==owner||v.seeking||Math.abs((displayTime??v.currentTime)-time)>=.001)return
 const custom=owner.marks.filter(m=>m.points.length===3&&Math.abs(m.t-time)<.001).map((m,i)=>({id:'custom'+i,label:'Ángulo manual '+(i+1),value:angle(...m.points),rays:m.points}))
 startFrameEditor({image,frame:bio(sample||{t:time},configNow),config:configNow,owner,custom,
   info:fmt(time,3)+' s · '+image.width+' × '+image.height+' px · Estimaciones 2D · '+configNow.plane+(owner.angular?'':' · Exportación con convención nueva. Histórico conservado.')})
}
function startFrameEditor({image,frame,config,owner,custom=[],selected,info,photo=false}){
 Object.assign(frameState,{image,frame,config,owner,custom,pending:null,photo})
 frameState.options=frameOptions(frame,config)
 frameState.selected=new Set(selected??frameState.options.filter(x=>x.id.startsWith('Tobillo')&&Number.isFinite(x.value)).map(x=>x.id))
 $('frameDialog').querySelector('h2').textContent=photo?'Análisis de foto':'Exportar fotograma'
 $('photoFields').hidden=!photo
 $('frameHistory').textContent=photo?'Guardar valoración':'Guardar en historial'
 $('frameInfo').textContent=info
 frameStatus(frame.p.some(Boolean)?'Elige los movimientos que quieres incluir.':'Sin puntos fiables. Puedes marcar un punto o dibujar un ángulo de tres puntos.')
 updateFrameFavorites()
 renderFrameChoices()
 if(!$('frameDialog').open)$('frameDialog').showModal()
}

function renderFrameChoices(){
 const container=$('frameChoices');container.replaceChildren()
 for(const choice of [...frameState.options,...frameState.custom]){
   const label=document.createElement('label'),check=document.createElement('input'),name=document.createElement('small')
   check.type='checkbox';check.checked=frameState.selected.has(choice.id)
   check.disabled=!Number.isFinite(choice.value)
   check.dataset.angle=choice.id
   name.textContent=choice.label+(check.disabled?' · no disponible':'')
   check.onchange=()=>{if(check.checked)frameState.selected.add(choice.id);else frameState.selected.delete(choice.id);paintFrame()}
   label.append(check,name);container.append(label)
 }
 paintFrame()
}
function paintFrame(){
 const target=$('framePreview'),source=frameState.image
 if(!source)return
 target.width=source.width;target.height=source.height
 const ctx=target.getContext('2d'),size=Math.max(14,target.width*.024)
 ctx.drawImage(source,0,0)
 const p=frameState.frame.p
 function line(a,b,color){
   if(!a||!b)return
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineWidth=Math.max(2,size*.12);ctx.strokeStyle=color;ctx.stroke()
 }
 if(!frameState.photo||$('photoSkeleton').checked){
 edges.forEach(([a,b])=>line(p[a],p[b],a%2?'#4fe3ff':'#ffb55b'))
 p.forEach((q,i)=>{
   if(!q)return
   ctx.fillStyle=i%2?'#4fe3ff':'#ffb55b';ctx.beginPath();ctx.arc(q.x,q.y,size*.17,0,2*Math.PI);ctx.fill()
 })
 }
 const selected=[...frameState.options,...frameState.custom].filter(a=>frameState.selected.has(a.id)&&Number.isFinite(a.value))
 const font=Math.min(size,Math.max(5,(target.height-18)/(selected.length+1)-4))
 ctx.font='600 '+font+'px system-ui'
 for(const [i,item] of selected.entries()){
   const [a,b,c]=item.rays||[],color=item.side?'#4fe3ff':'#ffb55b'
   if(a&&b&&c){
     const x=Math.atan2(a.y-b.y,a.x-b.x),y=Math.atan2(c.y-b.y,c.x-b.x)
     const delta=Math.atan2(Math.sin(y-x),Math.cos(y-x))
     ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,size*.1)
     ctx.arc(b.x,b.y,size*(.55+i%3*.16),x,x+delta,delta<0);ctx.stroke()
   }
   const text=item.label+' '+fmt(item.value,1)+'°',x=6,y=(i+1)*(font+4)
   ctx.fillStyle='#06121eea';ctx.fillRect(x,y-font,ctx.measureText(text).width+8,font+4)
   ctx.fillStyle=color;ctx.fillText(text,x+4,y)
 }
}
function updateFrameFavorites(){
 $('frameFavorite').innerHTML=opt('','Favoritas')+(lib.frameFavorites||[]).map(x=>opt(x.id,x.name)).join('')
}
$('playerExport').onclick=$('png').onclick=openFrameExport
$('frameClose').onclick=()=>$('frameDialog').close()
$('frameAll').onclick=()=>{
 frameState.selected=new Set([...frameState.options,...frameState.custom].filter(x=>Number.isFinite(x.value)).map(x=>x.id));renderFrameChoices()
}
$('frameNone').onclick=()=>{frameState.selected.clear();renderFrameChoices()}
$('frameSaveFavorite').onclick=async()=>{
 const name=prompt('Nombre de la configuración favorita')?.trim()
 if(!name)return
 const ids=[...frameState.selected].filter(id=>!id.startsWith('custom'))
 lib.frameFavorites=[...(lib.frameFavorites||[]),{id:uid(),name,ids}]
 await persist();updateFrameFavorites()
}
$('frameFavorite').onchange=e=>{
 const favorite=lib.frameFavorites?.find(x=>x.id===e.target.value)
 if(favorite){frameState.selected=new Set(favorite.ids);renderFrameChoices()}
}
$('frameCustom').onclick=()=>{frameState.pending=[];frameStatus('Toca primer extremo, vértice y segundo extremo.')}
$('framePreview').onclick=e=>{
 if(!frameState.pending)return
 const c=$('framePreview'),r=c.getBoundingClientRect()
 const point={x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}
 if(frameState.pending==='photo-point')return applyPhotoPoint(point)
 frameState.pending.push(point)
 if(frameState.pending.length!==3)return
 const rays=frameState.pending,value=angle(...rays),id='custom'+frameState.custom.length
 frameState.pending=null
 if(value==null)return frameStatus('Elige tres puntos que definan dos segmentos.')
 frameState.custom.push({id,label:'Ángulo manual '+(frameState.custom.length+1),value,rays})
 frameState.selected.add(id);renderFrameChoices();frameStatus('Ángulo personalizado añadido.')
}
$('frameDownload').onclick=()=>$('framePreview').toBlob(blob=>{if(blob)download(frameState.photo?'MotionLab-foto.png':'MotionLab-fotograma.png',blob)},'image/png')
$('frameHistory').onclick=async()=>{
 if(frameState.photo)return savePhotoAssessment()
 const owner=frameState.owner
 if(owner!==session||!owner.id||!await get('sessions',owner.id))return frameStatus('Guarda primero la valoración en el panel de análisis.')
 const record=await get('sessions',owner.id)
 const frame={id:uid(),t:frameState.frame.t,angular:angularConvention,plane:frameState.config.plane,facing:frameState.config.facing,
   values:[...frameState.options,...frameState.custom].filter(x=>frameState.selected.has(x.id)&&Number.isFinite(x.value)).map(({id,label,value})=>({id,label,value})),
   image:$('framePreview').toDataURL('image/png')}
 const snapshots=[...(record.snapshots||[]),frame]
 await tx(st=>st('sessions').put({...record,snapshots},record.id))
 owner.snapshots=snapshots
 frameStatus('Fotograma guardado en el historial de esta valoración.')
}
async function showSavedFrames(id){
 const record=await get('sessions',id)
 if(!record?.snapshots?.length)return alert('Esta valoración todavía no tiene fotogramas guardados.')
 const framePicker=$('savedFrameDialog')
 const list=$('savedFrameList');list.replaceChildren()
 for(const frame of record.snapshots){
   if(!frame.image.startsWith('data:image/png;base64,'))continue
   const a=document.createElement('a')
   a.href=frame.image;a.download='MotionLab-'+fmt(frame.t,3)+'s.png'
   a.textContent='Descargar fotograma · '+fmt(frame.t,3)+' s'
   const li=document.createElement('li');li.append(a);list.append(li)
 }
 framePicker.showModal()
}
