let photoDraft=null
let photoLoading=false
const photoMessage=text=>$('photoStatus').textContent=text
$('takePhoto').onclick=()=>$('photoCamera').click()
$('importPhoto').onclick=()=>$('photoFile').click()
$('photoResume').onclick=()=>openPhotoEditor()

async function decodePhoto(file){
 const url=URL.createObjectURL(file)
 try{
   const img=new Image()
   await new Promise((resolve,reject)=>{
     img.onload=resolve
     img.onerror=()=>reject(new Error('El navegador no pudo abrir la imagen. Prueba con JPEG o PNG.'))
     img.src=url
   })
   const canvas=document.createElement('canvas')
   // Keep the original file and bound decoded canvas memory on mobile.
   const ratio=Math.min(1,Math.sqrt(12e6/(img.naturalWidth*img.naturalHeight)),4096/Math.max(img.naturalWidth,img.naturalHeight))
   canvas.width=Math.max(1,Math.floor(img.naturalWidth*ratio))
   canvas.height=Math.max(1,Math.floor(img.naturalHeight*ratio))
   const context=canvas.getContext('2d')
   context.drawImage(img,0,0,canvas.width,canvas.height)
   return {canvas,originalWidth:img.naturalWidth,originalHeight:img.naturalHeight}
 }finally{URL.revokeObjectURL(url)}
}

async function ingestPhoto(file){
 if(!file||photoLoading)return
 photoLoading=true
 photoMessage('Abriendo imagen y detectando puntos…')
 try{
   const decoded=await decodePhoto(file)
   let people=[],detectError=false
   try{people=await detectPhoto(decoded.canvas)}
   catch(error){detectError=true;console.warn('Detección fotográfica',error)}
   const {canvas}=decoded
   // First suggestion is the closest visible pelvis to the image centre.
   const centre={x:canvas.width/2,y:canvas.height/2}
   function distance(p){
     const a=p[23],b=p[24]
     return a&&b?dist(centre,{x:(a.x+b.x)/2,y:(a.y+b.y)/2}):Infinity
   }
   people.sort((a,b)=>distance(a)-distance(b))
   photoDraft={...decoded,file,record:{id:uid(),kind:'photo',date:new Date().toISOString(),angular:angularConvention,
     plane:'Sagital',facing:'auto',person:0,people,fixes:{},custom:[],who:'',what:'',notes:'',skeleton:true}}
   $('photoResume').hidden=false
   photoMessage(detectError?'Modelo no disponible. Puedes analizar manualmente.':people.length?'Foto lista.':'Foto lista para medir manualmente. La pose no se pudo localizar.')
   if(current===12)openPhotoEditor()
 }catch(error){photoMessage(error.message)}
 finally{photoLoading=false}
}
for(const id of ['photoCamera','photoFile'])$(id).onchange=e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 if(photoDraft&&!photoDraft.saved&&!confirm('¿Sustituir la foto actual? Sus cambios sin guardar se perderán.'))return
 ingestPhoto(file)
}

function openPhotoEditor(){
 if(!photoDraft)return
 const {record}=photoDraft
 $('photoWho').innerHTML=opt('','Sin asignar')+lib.people.map(x=>opt(x.id,x.name)).join('')
 $('photoWhat').innerHTML=opt('','Sin ejercicio')+lib.ex.map(x=>opt(x.id,x.name)).join('')
 const selected=[['photoWho','who'],['photoWhat','what'],['photoPlane','plane'],['photoFacing','facing'],['photoNotes','notes']]
 for(const [id,key] of selected)$(id).value=record[key]||''
 $('photoSkeleton').checked=record.skeleton!==false
 $('photoPerson').innerHTML=record.people.map((_,i)=>opt(i,'Persona '+(i+1))).join('')||opt(0,'Sin detección')
 $('photoPerson').disabled=record.people.length<2
 $('photoPerson').value=record.person
 $('photoPoint').innerHTML=names.map((name,i)=>opt(i,name)).join('')
 refreshPhotoEditor(record.selected)
}

function refreshPhotoEditor(selected=[...frameState.selected]){
 const {record,canvas,originalWidth,originalHeight}=photoDraft
 const {angular,plane,facing,person}=record
 const config={angular,plane,facing}
 const frame=bio({t:0,p:record.people[person],fix:record.fixes[person]},config)
 const size=canvas.width===originalWidth&&canvas.height===originalHeight?'':' · original '+originalWidth+' × '+originalHeight+' px conservado'
 startFrameEditor({image:canvas,frame,config,owner:record,custom:structuredClone(record.custom),selected,photo:true,
   info:canvas.width+' × '+canvas.height+' px · Estimaciones 2D · '+plane+size})
}

for(const [id,key] of [['photoWho','who'],['photoWhat','what'],['photoNotes','notes']])$(id).onchange=e=>{
 photoDraft.record[key]=e.target.value
 photoDraft.saved=false
}
for(const [id,key] of [['photoPlane','plane'],['photoFacing','facing'],['photoPerson','person']])$(id).onchange=e=>{
 const record=photoDraft.record
 record[key]=key==='person'?+e.target.value:e.target.value
 record.custom=structuredClone(frameState.custom)
 photoDraft.saved=false
 refreshPhotoEditor()
}
$('photoSkeleton').onchange=e=>{photoDraft.record.skeleton=e.target.checked;photoDraft.saved=false;paintFrame()}
$('photoFix').onclick=()=>{
 frameState.pending='photo-point'
 frameStatus('Toca la nueva posición de '+names[+$('photoPoint').value]+'.')
}
function applyPhotoPoint(point){
 const {record}=photoDraft
 const corrections=record.fixes[record.person]??={}
 corrections[+$('photoPoint').value]=point
 record.custom=structuredClone(frameState.custom)
 photoDraft.saved=false
 refreshPhotoEditor()
 frameStatus('Punto corregido. Se han recalculado los ángulos disponibles.')
}
$('photoUndo').onclick=()=>{
 const {record}=photoDraft
 if(!record.fixes[record.person])return
 delete record.fixes[record.person][+$('photoPoint').value]
 record.custom=structuredClone(frameState.custom)
 photoDraft.saved=false
 refreshPhotoEditor()
}

$('frameDialog').addEventListener('close',()=>{
 if(!frameState.photo||!photoDraft)return
 const record=photoDraft.record
 const selected=[...frameState.selected]
 if(JSON.stringify(record.custom)!==JSON.stringify(frameState.custom)||JSON.stringify(record.selected)!==JSON.stringify(selected))photoDraft.saved=false
 record.custom=structuredClone(frameState.custom)
 record.selected=selected
})
async function savePhotoAssessment(){
 if(!photoDraft||frameState.owner!==photoDraft.record)return
 const draft=photoDraft,{record,file,originalWidth,originalHeight}=draft
 const button=$('frameHistory')
 button.disabled=true
 try{
   const selected=[...frameState.selected]
   const values=[...frameState.options,...frameState.custom].filter(x=>selected.includes(x.id)&&Number.isFinite(x.value))
     .map(({id,label,value})=>({id,label,value}))
   const saved={...record,selected,custom:structuredClone(frameState.custom),values,
     originalWidth,originalHeight,width:draft.canvas.width,height:draft.canvas.height}
   const title=['Foto',lib.people.find(x=>x.id===record.who)?.name,lib.ex.find(x=>x.id===record.what)?.name,record.plane,
     new Date(record.date).toLocaleDateString('es')].filter(Boolean).join(' · ')
   const photos=[{id:record.id,title,kind:'photo'},...(lib.photos||[]).filter(x=>x.id!==record.id)]
   await tx(st=>{st('sessions').put(saved,record.id);st('videos').put(file,record.id);st('lib').put({...lib,photos},'data')})
   lib.photos=photos
   if(photoDraft===draft){
     Object.assign(record,saved)
     draft.saved=true
     frameStatus('Foto original y valoración guardadas en el historial.')
   }
 }catch(error){frameStatus('No se pudo guardar la valoración. '+error.message)}
 finally{button.disabled=false}
}
async function openPhotoAssessment(id){
 if(photoLoading)return
 if(photoDraft?.record.id===id){go(12);openPhotoEditor();return}
 if(photoDraft&&!photoDraft.saved&&!confirm('¿Abrir otra valoración? Los cambios sin guardar se perderán.'))return
 photoLoading=true
 try{
   const [record,file]=await Promise.all([get('sessions',id),get('videos',id)])
   if(record?.kind!=='photo'||!file)throw new Error('No se encontró la foto original.')
   const decoded=await decodePhoto(file)
   if(decoded.canvas.width!==record.width||decoded.canvas.height!==record.height){
     const output=document.createElement('canvas')
     output.width=record.width;output.height=record.height
     output.getContext('2d').drawImage(decoded.canvas,0,0,record.width,record.height)
     decoded.canvas=output
   }
   go(12)
   if(current!==12)return
   photoDraft={...decoded,record,file,saved:true}
   $('photoResume').hidden=false
   photoMessage('Valoración fotográfica recuperada.')
   openPhotoEditor()
 }catch(error){alert(error.message)}
 finally{photoLoading=false}
}

$('photoOriginal').onclick=()=>{
 if(!photoDraft)return
 const file=photoDraft.file
 const extension=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'
 download(file.name||('MotionLab-original.'+extension),file)
}
