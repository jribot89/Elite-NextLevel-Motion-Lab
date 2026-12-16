const $=id=>document.getElementById(id),uid=()=>crypto.randomUUID(),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const opt=(v,s)=>'<option value="'+esc(v)+'">'+esc(s)+'</option>'
const db=new Promise((ok,no)=>{let r=indexedDB.open('MotionLab1',1);r.onupgradeneeded=()=>['lib','sessions','videos'].forEach(k=>r.result.createObjectStore(k));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
async function tx(fn){
 let t=(await db).transaction(['lib','sessions','videos'],'readwrite'),r=fn(k=>t.objectStore(k))
 return new Promise((ok,no)=>{t.oncomplete=()=>ok(r?.result);t.onabort=()=>no(t.error)})
}
const get=(k,id)=>tx(s=>s(k).get(id))
let lib={people:[],ex:[],profiles:[],index:[]},kind='people'
function persist(){return tx(s=>s('lib').put(lib,'data'))}
const seed=`Rodilla|Back Squat|Front Squat|Goblet Squat|Overhead Squat|Split Squat|Bulgarian Split Squat|Zancadas|Step Up|Step Up sin apoyo inferior entre repeticiones|Step Down|Single Leg Squat|Pistol Squat|Leg Press|Hack Squat
Cadera|Peso muerto convencional|Peso muerto sumo|Peso muerto rumano|Trap Bar Deadlift|Single Leg RDL|Hip Thrust|Glute Bridge|Good Morning|Kettlebell Swing
Empuje horizontal|Press de banca con barra|Press de banca con mancuernas|Press inclinado|Press declinado|Push Up|Press unilateral
Empuje vertical|Press militar|Press con mancuernas|Push Press|Landmine Press|Fondos en paralelas
Tracción vertical|Pull Up|Chin Up|Dominadas pronas|Dominadas supinas|Dominadas con agarre neutro|Dominadas lastradas|Jalón al pecho|Jalón unilateral
Tracción horizontal|Remo con barra|Remo con mancuerna|Remo en polea|Remo invertido|Remo unilateral|Remo con apoyo de pecho
Rendimiento|CMJ|Squat Jump|Drop Jump|Broad Jump|Saltos unipodales|Saltos repetidos|Landings|Hops|Carrera|Aceleraciones|Desaceleraciones|Cambios de dirección|Ciclismo
Valoración|Toe Touch|Dead Bug|Movilidad de hombro|Rotación interna y externa de hombro|Movilidad de tobillo|Control unipodal|Movimiento personalizado`
function download(name,data){
 let a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([typeof data=='string'?data:JSON.stringify(data)]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function menus(){
 for(let [key,id,label] of [['people','who','Sin asignar'],['ex','what','Análisis libre']]){
 let el=$(id),old=el.value
 el.innerHTML=opt('',label)+lib[key].filter(x=>!x.hidden||x.id==old).sort((a,b)=>a.name.localeCompare(b.name)).map(x=>opt(x.id,x.name)).join('')
 el.value=old; if(el.selectedIndex<0)el.value=''
 }
 profiles()
}
function list(){
 $('items').replaceChildren()
 lib[kind].filter(x=>!!x.hidden==$('archive').checked&&(!$('fav').checked||x.star)&&(x.name+' '+x.group).toLowerCase().includes($('query').value.toLowerCase())).forEach(x=>{
 let a=document.createElement('article')
 a.innerHTML='<h2>'+esc(x.name)+'</h2>'+esc(x.group)+'<p>'+esc(x.desc)+'</p>'
 if(/^https?:\/\//i.test(x.link)){let l=document.createElement('a');l.href=x.link;l.textContent='Ver vídeo ';l.target='_blank';l.rel='noreferrer';a.append(l)}
 for(let [label,fn] of [[x.star?'★':'☆',()=>x.star=!x.star],['Editar',()=>edit(x)],['Duplicar',()=>edit({...x,id:null,name:x.name+' · copia',external:null})],[x.hidden?'Recuperar':'Archivar',()=>x.hidden=!x.hidden],['Historial',()=>{$('search').value=x.name;go(4)}],['Eliminar',()=>{if(confirm('¿Eliminar la ficha? El historial se conserva.'))lib[kind]=lib[kind].filter(y=>y!==x)}]]){
 let b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();persist();menus();list()};a.append(b)}
 $('items').append(a)
 })
 if(!$('items').children.length)$('items').textContent='Sin fichas en esta selección.'
}
function edit(x={}){
 $('et').textContent=kind=='ex'?'Ejercicio':'Deportista'
 $('nm').value=x.name||'';for(let k of ['group','desc','link'])$(k).value=x[k]||''
 $('link').hidden=kind!='ex'
 $('form').onsubmit=async e=>{
 e.preventDefault();let name=$('nm').value.trim()
 if(!name||lib[kind].some(y=>y.id!=x.id&&y.name.toLowerCase()==name.toLowerCase())&&!confirm('Nombre repetido. ¿Guardar igualmente?'))return
 if(!x.id){x.id=uid();lib[kind].push(x)}
 Object.assign(x,{name,group:$('group').value,desc:$('desc').value,link:$('link').value})
 await persist();$('editor').close();menus();list()}
 $('editor').showModal()
}
for(let id of ['query','archive','fav'])$(id).oninput=list
$('out').onclick=()=>download(kind+'.json',lib[kind])
$('import').onchange=async e=>{
 try{
 let j=JSON.parse(await e.target.files[0].text()),a=Array.isArray(j)?j:j.exercises||j.clients||j.ejercicios||j.clientes||j.data
 let n=0
 for(let x of a){
 let name=String(x.name||x.nombre||x.title||[x.firstName,x.lastName].filter(Boolean).join(' ')).trim(),external=x.external||x.id||x._id
 if(!name)continue
 let old=lib[kind].find(y=>external&&(y.external==external||y.id==external)||y.name.toLowerCase()==name.toLowerCase())
 if(old&&!confirm(name+' ya existe. ¿Crear copia separada?'))continue
 lib[kind].push({id:uid(),external,name,group:x.group||x.category?.name||x.category||x.categoria||'',link:x.link||x.videoUrl||x.video_url||x.url||'',desc:x.desc||x.description||'',metadata:x});n++
 }
 await persist();menus();list();alert(n+' fichas añadidas')
 }catch{alert('Revisa el formato JSON de la biblioteca.')}e.target.value=''
}
function historyList(){
 for(let id of ['sessions','recent']){
 let box=$(id);box.replaceChildren()
 for(let item of [...(lib.photos||[]),...lib.index].filter(x=>id=='recent'||x.title.toLowerCase().includes($('search').value.toLowerCase())).slice(0,id=='recent'?3:Infinity)){
 let a=document.createElement('article');a.className='row'
 a.innerHTML='<h2>'+esc(item.title)+'</h2><button>Abrir</button> <button>Fotogramas</button> <button>Eliminar</button>'
 a.querySelector('button').onclick=()=>item.kind==='photo'?openPhotoAssessment(item.id):openSession(item.id)
 const frameButton=a.querySelectorAll('button')[1]
 if(item.kind==='photo')frameButton.remove()
 else frameButton.onclick=()=>showSavedFrames(item.id)
 a.lastChild.onclick=async()=>{if(confirm(item.kind==='photo'?'¿Eliminar valoración y foto?':'¿Eliminar valoración y vídeo?')){
 lib.index=lib.index.filter(x=>x.id!=item.id)
 if(item.kind==='photo')lib.photos=lib.photos.filter(x=>x.id!==item.id)
 await tx(s=>{s('sessions').delete(item.id);s('videos').delete(item.id);s('lib').put(lib,'data')});historyList()}}
 box.append(a)
 }
 if(!box.children.length)box.textContent='Sin valoraciones. Guarda tu primera serie desde el análisis.'
 }
}
$('search').oninput=historyList
$('backup').onclick=async()=>{
 let entries=[]
 for(let {id} of [...lib.index,...(lib.photos||[])]){
 let b=await get('videos',id),reader=new FileReader()
 let url=await new Promise((ok,no)=>{reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(b)})
 entries.push({id,url,s:await get('sessions',id)})}
 download('MotionLab-privado.json',{version:1,lib,entries})
}
$('restore').onchange=async e=>{
 let j=JSON.parse(await e.target.files[0].text())
 if(j.version!==1||!Array.isArray(j.entries)||!confirm('¿Reemplazar las bibliotecas y sesiones locales por esta copia?'))return
 for(let x of j.entries){if(!x.url.startsWith('data:'))throw Error('Copia no válida');x.b=await (await fetch(x.url)).blob()}
 await tx(s=>{s('videos').clear();s('sessions').clear();s('lib').put(j.lib,'data');for(let x of j.entries){s('videos').put(x.b,x.id);s('sessions').put(x.s,x.id)}});location.reload()
}
