const v=$('v'),layer=$('layer'),g=layer.getContext('2d'),msg=s=>$('status').textContent=s,fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'—'
window.onunhandledrejection=e=>alert('Operación interrumpida. '+e.reason?.message)
const tabs=['Inicio','Nuevo análisis','VBT en directo','Deportistas','Historial','Ejercicios','Comparador','Configuración','Test de rendimiento']
let stream,recorder,busy=false,live=false,blob,url,session,ref,points=[],data=[],reps=[],clock=0,token=0,current=0
function blank(){return {raw:[],marks:[],start:0,end:null,scale:0,ranges:null}}
session=blank()
function go(n){
 if((busy||stream)&&n!=current)return msg('Detén la captura o el análisis antes de salir.')
 $('mobileNav').value=n
 current=n;live=n==2
 document.querySelectorAll('section').forEach(el=>el.hidden=el.id!=['home','lab','lab','catalog','history','catalog','compare','settings','tests'][n])
 document.querySelectorAll('nav button').forEach((el,i)=>el.classList.toggle('active',i==n))
 $('mode').textContent=tabs[n]
 if(n==3||n==5){kind=n==3?'people':'ex';$('ct').textContent=tabs[n];$('query').value='';$('archive').checked=$('fav').checked=false;list()}
 if(n==0||n==4)historyList()
 if(n==6)compare()
 if(n==8)renderTests()
 if(n==7)navigator.storage?.estimate?.().then(x=>$('quota').textContent=fmt(x.usage/1e6,1)+' MB utilizados')
 if(n!=1&&n!=2)v.pause()
 window.scrollTo(0,0)
}
tabs.forEach((s,i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=()=>go(i);document.querySelector('nav').append(b)})
$('mobileNav').innerHTML=tabs.map((label,i)=>opt(i,label)).join('')
$('mobileNav').onchange=e=>{go(+e.target.value);e.target.value=current}
const vars={},purposes=['Vídeo','Análisis','Métrica','Curva','Comparar','Informe','Exportar']
let flags={}
function variable(key,label,group='',defaults=''){
 vars[key]={label,group,defaults};flags[key]=defaults
}
names.forEach((n,i)=>{
 let region=i<11?'cabeza':i<23?'superior':'inferior'
 variable('x'+i,n+' · X px',region,i>=11?'06':'')
 variable('y'+i,n+' · Y px',region,'6')
 $('joint').add(new Option(n,i))
})
edges.forEach(([a,b],i)=>variable('s'+i,names[a]+' → '+names[b],a>=23?'inferior':'superior','0'))
for(let k in joints){
 let group=['Rodilla','Cadera','Tobillo'].includes(k)?'inferior':'superior'
 for(let i of [0,1])for(let prefix of ['','ω','α'])variable(prefix+k+i,prefix+' '+k+(i?' D':' I')+([' °',' °/s',' °/s²'][['','ω','α'].indexOf(prefix)]),group,!prefix&&group=='inferior'?'123456':'')
 variable('Δ'+k,'Δ '+k+' I − D °',group)
}
variable('Pelvis','Inclinación pélvica °')
variable('v','Velocidad','VBT','0123456');variable('a','Aceleración','VBT','36');variable('progress','Recorrido %','VBT','26')
$('source').innerHTML=opt('obj','Carga externa')+$('joint').innerHTML;$('source').value='23'
const enabled=(k,i)=>flags[k]?.includes(String(i)),fields=['vmpConfirm','lossMetric','zone','vmin','vmax','stopAlert','target','order','source','axis','sign','min','smooth','limit','voice','warn','plane']
function config(){return {...session.vector,...Object.fromEntries(fields.map(k=>[k,$(k).type=='checkbox'?$(k).checked:$(k).value])),flags:{...flags}}}
function apply(c){
 if(c.dx!=null)session.vector={dx:c.dx,dy:c.dy}
 for(let k of fields)if(c[k]!=null)$(k)[$(k).type=='checkbox'?'checked':'value']=c[k]
 flags={...c.flags};matrix();calc()
}
function profiles(){
 let old=$('profile').value
 $('profile').innerHTML=lib.profiles.filter(x=>(!x.what||x.what==$('what').value)&&(!x.who||x.who==$('who').value)).map(x=>opt(x.id,x.name)).join('')
 if([...$('profile').options].some(o=>o.value==old))$('profile').value=old
}
$('who').onchange=$('what').onchange=profiles
const selected=()=>lib.profiles.find(x=>x.id==$('profile').value)
$('addProfile').onclick=()=>{
 let name=prompt('Nombre del perfil');if(!name)return
 let id=uid();lib.profiles.push({id,name,what:$('what').value,who:$('who').value,c:config()});persist();profiles();$('profile').value=id
}
$('apply').onclick=()=>{if(selected())apply(selected().c)}
$('overwrite').onclick=()=>{if(selected()&&confirm('¿Actualizar perfil?')){selected().c=config();persist()}}
$('rename').onclick=()=>{if(selected()){selected().name=prompt('Nombre',selected().name)||selected().name;persist();profiles()}}
$('delProfile').onclick=()=>{if(selected()&&confirm('¿Eliminar perfil?')){lib.profiles=lib.profiles.filter(x=>x!==selected());persist();profiles()}}
function visible(k){let s=$('filter').value;return (vars[k].label+' '+vars[k].group).toLowerCase().includes(s.toLowerCase())}
function filterRows(s){$('filter').value=s;matrix()}
$('filter').oninput=matrix
function toggleAll(on){for(let k in vars)if(visible(k))flags[k]=on?'0123456':'';matrix();render()}
$('reset').onclick=()=>{for(let k in vars)flags[k]=vars[k].defaults;filterRows('');render()}
function matrix(){
 $('analysis').textContent=summary(1);
 $('matrix').innerHTML='<table><tr><th>Variable</th>'+purposes.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+Object.keys(vars).filter(visible).map(k=>'<tr><td>'+vars[k].label+'</td>'+purposes.map((x,i)=>'<td><input aria-label="'+vars[k].label+' '+x+'" type="checkbox" data-key="'+k+'" value="'+i+'" '+(enabled(k,i)?'checked':'')+'></td>').join('')+'</tr>').join('')+'</table>'
 let old=$('metric').value
 $('metric').innerHTML=Object.keys(vars).filter(k=>enabled(k,3)).map(k=>opt(k,vars[k].label)).join('')
 if(enabled(old,3)||enabled('v',3))$('metric').value=enabled(old,3)?old:'v'
}
$('matrix').onchange=e=>{let k=e.target.dataset.key,i=e.target.value;flags[k]=e.target.checked?flags[k]+i:flags[k].replace(i,'');matrix();render()}
$('body').innerHTML='<svg viewBox="0 0 240 340"><path d="M120 45V180M65 80H175M65 80L40 137L25 190M175 80L200 137L215 190M83 180H157M83 180L77 248L72 314M157 180L163 248L168 314" fill="none" stroke="#abc3c9" stroke-width="12"/>'+[[120,32,'cabeza'],[120,130,'Tronco'],...[0,1].flatMap(i=>[[65,80,'Hombro'],[40,137,'Codo'],[25,190,'Muñeca'],[83,180,'Cadera'],[77,248,'Rodilla'],[72,314,'Tobillo']].map(([x,y,n])=>[i?240-x:x,y,n+(i?' I':' D')]))].map(([x,y,n])=>'<circle cx="'+x+'" cy="'+y+'" r="15" fill="'+(x>120?'#007f9e':'#c36a21')+'" data-n="'+n+'"><title>'+n+'</title></circle>').join('')+'</svg>'
$('body').onclick=e=>filterRows(e.target.dataset.n||'')
const unit=()=>session.scale?'m':'px',now=()=>stream?clock:v.currentTime
function nearest(a,t){let l=0,r=a.length-1;while(l<r){let i=(l+r)>>1;if(a[i].t<t)l=i+1;else r=i}return l&&Math.abs(a[l-1].t-t)<Math.abs(a[l].t-t)?a[l-1]:a[l]}
function calc(){
 let c=config();c.scale=session.scale
 data=motion(session.raw.filter(f=>f.t>=session.start&&(!session.end||f.t<=session.end)),c)
 data.forEach((f,i)=>edges.forEach(([a,b],j)=>{if(f.p[a]&&f.p[b])f.m['s'+j]=dist(f.p[a],f.p[b])}))
 let before=reps.length
 reps=series(data,session.ranges||phases(data,Math.max(2,+c.min)*(c.scale||1),!!stream))
 pairPhases(data,reps,Math.max(2,+c.min)*(c.scale||1),c.order,!!stream)
 enrichReps(data,reps,c,!!stream)
 showPhases()
 let r=reps.at(-1),u='m/s',speed=n=>fmt(c.scale?n:null)
 if(stream&&r&&before<reps.length&&window.speechSynthesis){
 let text=(c.voice&&r.vmp!=null?fmt(r.vmp).replace('.',','):'')+(c.warn&&r.loss!=null&&r.loss>=+c.limit?' Pérdida alcanzada':'')
 if(c.zone&&c.scale&&c.vmin!==''&&+c.vmax>+c.vmin){
   if(r.lossValue!=null&&r.lossValue<+c.vmin)text+=' Por debajo de zona'
   if(r.lossValue!=null&&r.lossValue>+c.vmax)text+=' Por encima de zona'
 }
 if(c.stopAlert&&reps.length===+c.target)text+=' Objetivo de repeticiones alcanzado'
 if(text){let a=new SpeechSynthesisUtterance(text);a.lang='es-ES';speechSynthesis.speak(a)}
 }
 $('cal').textContent=c.scale?'Escala 2D · '+fmt(c.scale*1000,3)+' mm/px · revisa la perspectiva':'Sin calibrar · velocidades en m/s no disponibles. Usa Calibrar.'
 if(c.axis=='custom'&&c.dx==null)$('cal').textContent='Define la dirección con la herramienta Eje · origen y destino.'
 $('unit').textContent=stream?'Provisional':u
 $('span').textContent=fmt(session.start)+' – '+(session.end?fmt(session.end):'fin')+' s'
 
 $('analysis').textContent=summary(1);$('trajectory').hidden=!data.length;
 $('stats').innerHTML=[['VMP estimada · '+u,speed(r?.vmp)],['Reps',reps.length],['Máxima · '+u,speed(r?.instantPeak)],['Pérdida',r?.loss==null?'—':fmt(r.loss,1)+' %']].map(([n,x])=>'<div>'+n+'<b>'+x+'</b></div>').join('')
 let old=$('rep').value
 $('rep').innerHTML=opt('','Serie')+reps.map((r,i)=>opt(i,'Rep '+(i+1))).join('')
 if(reps[old])$('rep').value=old
 $('reps').innerHTML=reps.length?'<table><tr><th>Rep</th><th>VMP m/s</th><th>Máxima m/s</th><th>Pérdida %</th></tr>'+reps.map((r,i)=>'<tr onclick="choose('+i+')"><td><button>'+(i+1)+'</button></td>'+[c.scale?r.vmp:null,c.scale?r.instantPeak:null,r.loss].map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('')+'</table>':''
 render()
}
for(let k of fields)$(k).onchange=calc
function choose(i){$('rep').value=i;seek(reps[i].start)}
$('rep').onchange=()=>{if($('rep').value)choose(+$('rep').value);else render()}
$('metric').onchange=render
function seek(t){if(!stream&&!busy&&blob){v.pause();v.currentTime=Math.max(0,Math.min(+t,+$('seek').max));render()}}
function chart(id,sets,bars=false){
 let el=$(id),c=el.getContext('2d'),w=el.width,h=el.height
 c.clearRect(0,0,w,h)
 let a=sets.flat().filter(p=>Number.isFinite(p.y)&&Number.isFinite(p.x))
 c.font='24px system-ui';c.fillStyle='#385057'
 if(!a.length){c.fillText('Sin muestras disponibles',20,h/2);el.onclick=null;return}
 let xs=a.map(p=>p.x),ys=a.map(p=>p.y),lo=Math.min(...xs),hi=Math.max(...xs),bottom=Math.min(0,...ys),top=Math.max(.01,...ys)
 let X=x=>90+(w-125)*(x-lo)/(hi-lo||1),Y=y=>20+(h-62)*(top-y)/(top-bottom)
 for(let i=0;i<3;i++){let y=bottom+(top-bottom)*i/2;c.fillText(fmt(y,1),0,Y(y)+6);c.fillStyle='#ced8db';c.fillRect(88,Y(y),w-112,1);c.fillStyle='#385057'}
 sets.forEach((s,j)=>{
 c.lineWidth=4;c.strokeStyle=j?'#cb6323':'#007f9e';c.beginPath();let last
 s.forEach((p,i)=>{
 if(!Number.isFinite(p.y)||!Number.isFinite(p.x)){last=null;return}
 p.px=bars?90+(w-125)*(i+.5)/s.length:X(p.x)
 if(bars){let bw=.65*(w-125)/s.length;c.fillStyle=p.loss>=+$('limit').value?'#b84128':j?'#bd7022':'#007f9e';c.fillRect(p.px-bw/2+j*bw/2,Y(p.y),bw/2,Y(0)-Y(p.y));if(s.length<16)c.fillText(i+1,p.px-8,h-8)}
 else{if(!last||p.t-last.t>.25)c.moveTo(p.px,Y(p.y));else c.lineTo(p.px,Y(p.y));last=p}
 });c.stroke()
 })
 if(!bars){c.fillStyle='#385057';c.fillText(fmt(lo),85,h-6);c.fillText(fmt(hi),w-98,h-6)}
 if(id!='both'){let p=a.reduce((q,b)=>Math.abs(q.t-now())<Math.abs(b.t-now())?q:b);c.fillStyle='#b84128';c.fillRect(p.px-2,8,4,h-42)}
 el.onclick=e=>{let x=e.offsetX*w/el.clientWidth,y=e.offsetY*h/el.clientHeight,d=p=>Math.hypot(p.px-x,bars?0:Y(p.y)-y),p=a.reduce((q,b)=>d(q)<d(b)?q:b)
 if(id=='both')$(p.id).currentTime=p.t
 else if(bars)choose(p.x);else seek(p.t)}
}
function draw(){
 let t=now(),raw=busy?session.raw.at(-1):null,f=raw?bio(raw):nearest(data,t)
 if(f&&Math.abs(f.t-t)>.16)f=null
 $('seek').value=t;$('time').textContent=fmt(t)+' s'
 let m={...f?.m};if(!session.scale){delete m.v;delete m.a}
 $('instant').textContent=enabled('v',2)?'Instantánea · '+fmt(m.v)+' '+unit()+'/s':'';
 $('numbers').innerHTML=Object.keys(vars).filter(k=>enabled(k,2)&&m[k]!=null).map(k=>'<div>'+vars[k].label+'<b>'+fmt(m[k],2)+'</b></div>').join('')
 $('quality').textContent=f?('Visibles o corregidos · '+f.p.filter(Boolean).length+'/33 · confianza mínima 55 %'+(f.o?' · carga localizada':'')):'Sin detección fiable en este instante'
 let w=layer.width,h=layer.height,l=Math.max(2,w/300)
 g.clearRect(0,0,w,h);if(!$('overlay').checked)return
 function line(a,b,color='#ffd166'){if(!a||!b)return;g.strokeStyle=color;g.lineWidth=l;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
 function dot(p,color){if(!p)return;g.fillStyle=color;g.beginPath();g.arc(p.x,p.y,l*2,0,7);g.fill()}
 function text(p,s){g.font='bold '+l*8+'px system-ui';g.lineWidth=l;g.strokeStyle='#111';g.strokeText(s,p.x,p.y);g.fillStyle='white';g.fillText(s,p.x,p.y)}
 if($('mesh').checked)for(let i=1;i<10;i++){line({x:w*i/10,y:0},{x:w*i/10,y:h},'#ffffff55');line({x:0,y:h*i/10},{x:w,y:h*i/10},'#ffffff55')}
 if($('path').checked){let last;for(let item of data){if(item.t>t)break;if(last&&item.t-last.t<.25)line(last.q,item.q,'#d7f667');last=item}}
 if(f){
 edges.forEach(([a,b],i)=>{if($('bones').checked&&enabled('s'+i,0))line(f.p[a],f.p[b],a%2?'#4fe3ff':'#ffb55b')})
 f.p.forEach((p,i)=>{if($('landmarks').checked&&(enabled('x'+i,0)||enabled('y'+i,0)))dot(p,i%2?'#4fe3ff':'#ffb55b')})
 dot(f.o,'#caff41')
 let row=1
 for(let k in m)if(enabled(k,0)&&!/^([xys])\d/.test(k))text({x:10,y:row++*l*10},vars[k].label+' '+fmt(m[k]))
 }
 for(let a of session.marks){
 if(a.t!=null&&Math.abs(a.t-t)>.05)continue
 let [p,q,r]=a.points;line(p,q);line(q,r);dot(p,'#ffd166')
 if(a.label)text(q||p,a.label)
 }
 points.forEach(p=>dot(p,'#fc5'))
 if(ref)dot(ref,'#caff41')
}
function render(){
 draw()
 let r=reps[$('rep').value],k=$('metric').value
 chart('bars',['vmp','instantPeak'].map(key=>reps.map((r,i)=>({x:i,y:session.scale?r[key]:null,loss:r.loss,t:r.start}))),true)
 plotSeries(r,k)
 showAdvanced(r)
}
function reset(){
 session=blank();if($('axis').value=='custom')$('axis').value='Y';$('consent').checked=false;ref=null;points=[];data=[];reps=[];$('notes').value='';$('rep').value='';clock=0
}
function loadVideo(b){
 if(url)URL.revokeObjectURL(url);blob=b;v.srcObject=null;v.src=url=URL.createObjectURL(b);v.playbackRate=+$('rate').value
 $('empty').hidden=true
}
v.onloadedmetadata=()=>{
 layer.width=v.videoWidth;layer.height=v.videoHeight
 $('stage').style.maxWidth=(63*v.videoWidth/v.videoHeight)+'vh'
 $('seek').max=Number.isFinite(v.duration)?v.duration:session.duration||60
 calc()
}
v.onerror=()=>msg('No se pudo leer el vídeo. Prueba MP4 H.264.')
$('fresh').onclick=()=>{if(!busy&&!stream&&confirm('¿Cerrar esta serie? Guarda primero los cambios.')){reset();blob=null;v.removeAttribute('src');v.load();$('empty').hidden=false;calc()}}
$('file').onchange=e=>{let b=e.target.files[0];e.target.value='';if(!b||stream||busy||blob&&!confirm('¿Sustituir la serie abierta?'))return;reset();loadVideo(b);msg('Elige el punto de seguimiento y pulsa Analizar.')}
$('seek').oninput=e=>seek(e.target.value)
$('play').onclick=()=>{if(!stream&&!busy){v.playbackRate=+$('rate').value;v.paused?v.play():v.pause()}}
$('rate').onchange=e=>v.playbackRate=+e.target.value
for(let [id,d] of [['back',-1],['next',1]])$(id).onclick=()=>{
 const t=v.currentTime
 const next=d>0?session.raw.find(f=>f.t>t+.001):session.raw.findLast(f=>f.t<t-.001)
 seek(next?.t??t+d/+$('fps').value)
}
v.ontimeupdate=()=>{if(!stream&&!busy)render()}
v.onseeked=()=>{if(!busy)render()}
$('overlay').onchange=$('mesh').onchange=$('bones').onchange=$('landmarks').onchange=draw
$('from').onclick=()=>{if(!session.end||now()<session.end)session.start=now();calc()}
$('to').onclick=()=>{if(now()>session.start)session.end=now();calc()}
$('full').onclick=()=>{session.start=0;session.end=null;calc()}
$('manual').onclick=()=>{
 let s=prompt('Inicio y fin en segundos, por ejemplo 0.4 1.2, 2 3',reps.map(r=>r.start+' '+r.end).join(', '))
 if(!s)return
 let a=s.split(',').map(p=>p.trim().split(/\s+/).map(Number))
 if(a.some(([x,y],i)=>!(x>=0&&y>x)||i&&x<a[i-1][1]))return alert('Intervalos incorrectos')
 session.ranges=a;calc()
}
$('auto').onclick=()=>{session.ranges=null;calc()}
$('tool').onchange=()=>{points=[];$('joint').style.display=$('tool').selectedIndex==7?'block':'none';draw()}
$('undo').onclick=()=>{
 let a=session.marks.pop()
 if(a?.vector){session.vector=session.marks.filter(m=>m.vector).at(-1)?.vector;if(!session.vector)$('axis').value='Y'}
 if(a?.key=='obj'){let prev=session.marks.filter(m=>m.key=='obj').at(-1);session.anchor=prev?{...prev.points[0],t:prev.t}:null;ref=null}
 if(a?.key){let f=nearest(session.raw,a.t);if(f){if(a.key=='obj')delete f.manual;else if(f.fix)delete f.fix[a.key]}}
 session.scale=session.marks.filter(x=>x.scale).at(-1)?.scale||0;calc()
}
layer.onclick=e=>{
 if(!v.videoWidth||busy)return
 let tool=$('tool').selectedIndex,t=now(),w=layer.width,h=layer.height,p={x:e.offsetX*w/layer.clientWidth,y:e.offsetY*h/layer.clientHeight}
 if(!stream)v.pause()
 if(!tool){let f=nearest(session.raw,t),q=f?.p?.map((a,i)=>({a,i})).sort((a,b)=>dist(p,a.a)-dist(p,b.a))[0];if(q)msg(names[q.i]+' · confianza '+fmt(q.a.visibility*100,1)+' %');return}
 points.push(p);draw()
 if(points.length<[0,2,1,3,2,1,1,1,1,2,1][tool])return
 let a={points,t},[b,c,d]=points;points=[]
 if(tool==1){
 let n=Number(prompt('Distancia real en centímetros','45')?.replace(',','.'))
 if(!(n>0&&Number.isFinite(n)&&dist(b,c)>=10))return msg('Calibración inválida. Separa los puntos al menos 10 px.')
 session.scale=a.scale=n/100/dist(b,c);a.t=null;a.label=n+' cm'
 }
 if(tool==2||tool==7){
 let f=nearest(session.raw,t)
 if(!f||Math.abs(f.t-t)>.02){f={t};session.raw.push(f);session.raw.sort((x,y)=>x.t-y.t)}
 if(tool==2){
 f.manual=p;a.key='obj';$('source').value='obj';session.anchor={...p,t}
 if(stream)ref=track(v,p)
 msg('Carga marcada. Para analizar empieza en este instante o antes.')
 }else{a.key=$('joint').value;f.fix??={};f.fix[a.key]=p}
 }
 if(tool==3)a.label=fmt(angle(b,c,d),1)+'°'
 if(tool==4)a.label=fmt(dist(b,c)*(session.scale||1))+' '+unit()
 if(tool==5||tool==6){a.t=null;a.points=tool==5?[{x:0,y:p.y},{x:w,y:p.y}]:[{x:p.x,y:0},{x:p.x,y:h}]}
 if(tool==9){
   let length=dist(b,c)
   if(length<10)return msg('Separa más los puntos del eje.')
   session.vector=a.vector={dx:(c.x-b.x)/length,dy:(c.y-b.y)/length}
   a.t=null;a.label='Eje +'
   $('axis').value='custom';$('sign').value='1'
 }
 if(tool==10){session.subject={point:p,t};personLock=p;msg('Deportista elegido. Sitúa Inicio aquí si seleccionas en un fotograma posterior.');return}
 if(tool==8)a.label=prompt('Anotación')
 session.marks.push(a);calc()
}
let anchors=[]
function prepareAnchors(){
 anchors=session.marks.filter(m=>m.key=='obj'&&m.t>=session.start).map(m=>({...m.points[0],t:m.t})).sort((a,b)=>a.t-b.t)
 if(!anchors.length&&session.anchor&&session.anchor.t>=session.start)anchors=[session.anchor]
}
function capture(t){
 let f={t},last=session.raw.at(-1)
 if(last&&t<=last.t)return
 if($('ai').checked&&detector&&!poseError)try{f.p=detect(v)}catch(e){poseError=e.message;console.error(e)}
 while(anchors.length&&t>=anchors[0].t-.012){
   const anchor=anchors.shift()
   ref=track(v,anchor)
   if(!ref)msg('Poco contraste en la marca. Selecciona una esquina visible.')
 }
 if(ref){
 ref=track(v,ref)
 if(ref){let {x,y,error}=ref;f.o={x,y,error}}
 else msg('Se perdió la carga. Marca de nuevo el objeto.')
 }
 session.raw.push(f)
}
let poseError=''
async function prepare(){
 poseError='';personLock=session.subject?.point||null;candidates=[]
 if($('ai').checked){msg('Cargando MediaPipe…')
 try{await pose()}catch(e){poseError=e.message;msg('MediaPipe no pudo iniciarse. '+e.message);return !!session.anchor}}
 return true
}
function frames(id){
 let refresh=0,lastProcess=-Infinity
 function loop(ts,meta){
 if(id!=token)return
 let t=meta?.mediaTime??v.currentTime
 if(stream){if(recorder?.state=='recording'&&live){clock=Math.max(0,t-session.offset);if(ts-lastProcess>=($('liveMode').value==='fast'?65:40)){capture(clock);lastProcess=ts}if(ts-refresh>250){calc();refresh=ts}}}
 else if(busy){
 if(t>=(session.end||Infinity)){finish();return}
 if(t>=session.start-.001)capture(t)
 if(ts-refresh>180){draw();msg('Procesando · '+fmt(t)+' s de '+fmt(session.end||+$('seek').max)+' s'+(poseError?' · Error de pose: '+poseError:session.raw.at(-1)?.p?' · Pose localizada':' · Buscando deportista'));refresh=ts}
 }
 if(id==token)(v.requestVideoFrameCallback?.bind(v)||requestAnimationFrame)(loop)
 }
 ;(v.requestVideoFrameCallback?.bind(v)||requestAnimationFrame)(loop)
}
let previous
function finish(cancel=false){
 if(!busy)return
 busy=false;token++;v.pause();$('run').textContent='Analizar'
 if(cancel||poseError&&!session.raw.some(f=>f.p||f.o))session.raw=previous
 else for(let f of previous.filter(x=>x.fix||x.manual||x.p&&!$('ai').checked||x.t<session.start||session.end&&x.t>session.end)){
 let q=nearest(session.raw,f.t)
 if(q&&Math.abs(q.t-f.t)<.02){if(f.fix)q.fix=f.fix;if(f.manual)q.manual=f.manual;if(!q.p&&f.p)q.p=f.p}
 else session.raw.push(f)
 }
 session.raw.sort((a,b)=>a.t-b.t);previous=null;ref=null;calc();seek(session.start)
 msg((cancel?'Cancelado · ':'')+data.length+' muestras · '+data.filter(f=>f.p.some(Boolean)).length+' con pose · '+data.filter(f=>f.o).length+' con carga. '+(poseError?'Error de pose: '+poseError:'Revisa las pérdidas de seguimiento.'))
}
v.onended=()=>{finish();v.playbackRate=+$('rate').value}
$('run').onclick=async()=>{
 if(busy)return finish(true)
 if($('source').value=='obj'&&session.anchor&&session.anchor.t<session.start&&!session.marks.some(m=>m.key=='obj'&&m.t>=session.start))return msg('Marca la carga dentro del intervalo seleccionado.')
 if(!blob||stream)return msg('Importa un vídeo o termina la grabación.')
 if(!$('ai').checked&&!session.anchor)return msg('Marca una carga o activa MediaPipe.')
 v.pause();if(!await prepare())return
 busy=true;previous=session.raw;session.raw=[];prepareAnchors();ref=null
 $('run').textContent='Cancelar';v.currentTime=session.start;v.playbackRate=Math.min(.75,+$('rate').value)
 frames(++token);try{await v.play()}catch{finish(true);msg('Pulsa reproducir y vuelve a analizar.')}
}
function stopCam(){
 token++;stream?.getTracks().forEach(x=>x.stop());stream=null;v.srcObject=null;$('rec').hidden=true;$('cam').textContent='Cámara';$('rec').textContent='● Grabar';ref=null
}
$('cam').onclick=async()=>{
 if(busy)return
 if(stream){if(recorder?.state=='recording')$('rec').click();else{stopCam();$('empty').hidden=false}return}
 if(blob&&!confirm('¿Cerrar la serie actual y abrir la cámara?'))return
 try{
 stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:$('side').value},height:{ideal:+$('res').value},frameRate:{ideal:+$('fps').value}},audio:false})
 reset();blob=null;v.removeAttribute('src');v.srcObject=stream;v.playbackRate=1;await v.play()
 let a=stream.getVideoTracks()[0].getSettings()
 $('actual').textContent=a.width+' × '+a.height+' · '+fmt(a.frameRate,1)+' FPS'
 $('cam').textContent='Cerrar cámara';$('rec').hidden=$('empty').hidden=false;$('empty').hidden=true
 msg('Calibra y marca la carga antes de grabar. Confirma el consentimiento.')
 }catch(e){stopCam();msg('No se pudo abrir la cámara. Revisa HTTPS y permisos. '+e.message)}
}
$('rec').onclick=async()=>{
 if(recorder?.state=='recording'){recorder.stop();return}
 if(live&&!await prepare())msg('Grabación sin detección. Analiza después.')
 if(!stream)return
 let chunks=[]
 recorder=new MediaRecorder(stream)
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 recorder.onstop=()=>{
 session.duration=v.currentTime-session.offset
 let b=new Blob(chunks,{type:recorder.mimeType||chunks[0]?.type})
 stopCam();loadVideo(b);calc();msg('Grabación terminada. Guarda la serie o pulsa Analizar para reprocesarla.')
 }
 session.raw=[];prepareAnchors();session.offset=v.currentTime;clock=0;recorder.start(1000);$('rec').textContent='■ Finalizar';frames(++token);msg(live?'Directo experimental · comprueba el seguimiento':'Grabando · analiza al terminar')
}
$('save').onclick=async()=>{
 if(!blob||busy||stream)return msg('Necesitas una grabación finalizada.')
 let id=session.id||uid(),s={...session,id,c:config(),notes:$('notes').value,schema:2,date:session.date||new Date().toISOString(),algorithm:algorithmVersion,consent:$('consent').checked,who:$('who').value,what:$('what').value,kg:$('kg').value,reps}
 let title=[$('who').selectedOptions[0].text,$('what').selectedOptions[0].text,s.kg?s.kg+' kg':'',reps.length+' reps',new Date().toLocaleString('es')].filter(Boolean).join(' · ')
 let index=[{id,title},...lib.index.filter(x=>x.id!=id)]
 await tx(st=>{st('sessions').put(s,id);st('videos').put(blob,id);st('lib').put({...lib,index},'data')})
 lib.index=index;session.id=id;msg('Serie y vídeo guardados en este dispositivo.');$('save').textContent='Guardado ✓';setTimeout(()=>$('save').textContent='Guardar',1800)
}
async function openSession(id){
 let s=await get('sessions',id),b=await get('videos',id)
 if(blob&&!confirm('¿Cerrar la serie abierta?'))return
 reset();session=s;go(1);loadVideo(b)
 for(let k of ['who','what','kg','notes'])$(k).value=s[k]
 for(let [k,j] of [['who','people'],['what','ex']])if($(k).selectedIndex<0)$(k).add(new Option(lib[j].find(x=>x.id==s[k])?.name||'Ficha eliminada',s[k],true,true))
 $('consent').checked=s.consent;apply(s.c);profiles();msg('Valoración recuperada.')
}
function rows(i){return data.map(f=>({t:f.t,...Object.fromEntries(Object.entries(f.m).filter(([k])=>enabled(k,i)&&(session.scale||!['v','a'].includes(k))))}))}
$('json').onclick=()=>download('seleccion.json',{unit:unit(),source:$('source').selectedOptions[0].text,data:rows(6),reps:enabled('v',6)&&session.scale?reps:[]})
$('all').onclick=()=>download('original.json',{...session,c:config(),reps,notes:$('notes').value})
$('csv').onclick=()=>{let cols=['t',...Object.keys(vars).filter(k=>enabled(k,6))];download('serie.csv',[cols.join(','),...rows(6).map(r=>cols.map(k=>r[k]).join(','))].join('\n'))}
$('plot').onclick=()=>$('curve').toBlob(b=>download('curva.png',b))
$('png').onclick=()=>{let a=document.createElement('canvas');a.width=layer.width;a.height=layer.height;let c=a.getContext('2d');c.drawImage(v,0,0);c.drawImage(layer,0,0);a.toBlob(b=>download('analisis.png',b))}
$('original').onclick=()=>{if(blob)download(blob.name||('serie.'+(blob.type.includes('mp4')?'mp4':'webm')),blob)}
function summary(i){
 return Object.keys(vars).filter(k=>enabled(k,i)).map(k=>{
 let a=data.map(f=>f.m[k]).filter(Number.isFinite)
 if(!a.length)return ''
 return vars[k].label+' · '+fmt(Math.min(...a))+' → '+fmt(Math.max(...a))+' · rango '+fmt(Math.max(...a)-Math.min(...a))
 }).filter(Boolean).join('\n')
}
$('pdf').onclick=()=>{
 let win=open('','_blank');if(!win)return alert('Permite ventanas emergentes para imprimir.')
 let pre=win.document.createElement('pre');pre.style.whiteSpace='pre-wrap';pre.textContent=['ELITE NEXT LEVEL · MOTION LAB',...['who','what','source','plane'].map(k=>$(k).selectedOptions[0]?.text),$('kg').value+' kg · '+unit(),'Estimaciones 2D · mínimo, máximo y rango',summary(5),enabled('v',5)&&session.scale?reps.map((r,i)=>'Rep '+(i+1)+' · media '+fmt(r.mean)+' · pico '+fmt(r.peak)+' '+unit()+'/s').join('\n'):'',$('notes').value].join('\n');win.document.body.append(pre);win.print()
}
let pairUrls=[]
async function compare(){
 pairUrls.forEach(x=>URL.revokeObjectURL(x));pairUrls=[]
 $('pairs').innerHTML=[0,1].map(i=>'<article><select id="pick'+i+'">'+lib.index.map(x=>opt(x.id,x.title)).join('')+'</select><video muted controls playsinline id="vid'+i+'"></video><p id="info'+i+'"></p><select id="which'+i+'"></select></article>').join('')
 if(!lib.index.length)return
 async function refresh(){
 let sets=[],conditions=[]
 for(let i of [0,1]){
 let id=$('pick'+i).value,s=await get('sessions',id),a=motion(s.raw,{...s.c,scale:s.scale}),r=s.reps[$('which'+i).value]
 conditions.push([s.plane||s.c.plane,s.c.source,s.c.axis,s.c.dx,s.c.dy,s.c.sign,!!s.scale].join())
 $('info'+i).textContent=(i?'Naranja':'Azul')+' · '+s.c.plane+' · '+(s.scale?'m/s':'px/s')+' · '+(names[s.c.source]||'Carga')+' · '+fmt(r?.mean)
 if(!r||!s.scale||!enabled('v',4)){sets.push([]);continue}
 let b=a.filter(f=>f.t>=r.start&&f.t<=r.end)
 $('vid'+i).currentTime=r.start;sets.push(b.map(f=>({x:100*(f.z-b[0].z)/r.rom,y:f.m.v,t:f.t,id:'vid'+i})))
 }
 if(conditions[0]!=conditions[1]){$('info1').textContent+=' · Condiciones incompatibles';sets=[]}
 chart('both',sets)
 }
 async function pick(i){
 let id=$('pick'+i).value,s=await get('sessions',id)
 if(pairUrls[i])URL.revokeObjectURL(pairUrls[i])
 $('vid'+i).src=pairUrls[i]=URL.createObjectURL(await get('videos',id))
 $('which'+i).innerHTML=s.reps.map((r,n)=>opt(n,'Rep '+(n+1))).join('')
 }
 for(let i of [0,1]){$('pick'+i).selectedIndex=Math.min(i,lib.index.length-1);$('pick'+i).onchange=async()=>{await pick(i);refresh()};$('which'+i).onchange=refresh;await pick(i)}
 await refresh()
}
$('sync').onclick=()=>{for(let i of [0,1])$('vid'+i).play()}
$('update').onclick=async()=>{let r=await navigator.serviceWorker.getRegistration();await r?.update();if(confirm('Guarda antes los cambios. ¿Recargar?'))location.reload()}
if('serviceWorker'in navigator&&location.protocol!='file:')navigator.serviceWorker.register('./sw.js')
async function init(){
 let saved=await get('lib','data')
 if(saved)lib={...lib,...saved}
 else{
 for(let row of seed.split('\n')){let [group,...items]=row.split('|');items.forEach(name=>lib.ex.push({name,group,id:uid()}))}
 for(let [name,re] of [['Rendimiento y VBT',/^(v|a|progress|Cadera|Rodilla)/],['Movilidad',/^(Cadera|Rodilla|Tronco|Tobillo)/],['Readaptación de rodilla',/Rodilla|Tobillo/]]){
 let c=config();c.source=name.startsWith('Rend')?'obj':'23'
 for(let k in vars)c.flags[k]=re.test(k)?'0123456':/^[xs]/.test(k)?'0':''
 lib.profiles.push({id:uid(),name,c})}
 await persist()
 }
 menus();matrix();go(0)
}
init()

function showPhases(){
 const scale=session.scale
 const sel=$('overlayRep'),old=sel.value
 sel.innerHTML=opt('','Sin referencia')+reps.map((r,i)=>opt(i,'Rep '+(i+1))).join('')
 if(reps[old])sel.value=old
 $('phases').innerHTML=reps.map((r,i)=>{
   const e=r.ecc
   const details=scale?'<p>Media concéntrica '+fmt(r.mean)+' m/s · recorrido '+fmt(r.rom)+' m'+(r.propulsion?' · fase propulsiva '+fmt(r.propulsion.time)+' s':'')+'</p>':''
   return '<div class="phase"><strong>Rep '+(i+1)+' · '+r.quality+'</strong>'+
   details+'<p>'+fmt(r.sampleRate,1)+' muestras/s · hueco máximo '+fmt(r.maxGap*1000,0)+' ms</p>'+
   '<button onclick="choose('+i+')">Concéntrica · '+fmt(r.dt)+' s</button> '+
   (e?'<button onclick="seek('+e.start+')">Excéntrica · '+fmt(e.duration)+' s</button>'+
   '<p>Media excéntrica '+fmt(scale?e.mean:null)+' · pico '+fmt(scale?e.instantPeak:null)+' m/s</p><p>Pausa estimada '+fmt(r.pause)+' s · total '+fmt(r.total)+' s</p>':
   '<p>Sin excéntrica completa asociada</p>')+'</div>'
 }).join('')||'Aún no hay repeticiones.'
}
$('repCSV').onclick=()=>{
 if(!session.scale)return msg('Calibra para exportar velocidades de repetición en m/s.')
 if(!enabled('v',6))return msg('Activa Exportar para Velocidad en Variables y perfiles.')
 let rows=['rep,unidad,inicio_s,fin_s,VMP,media_con,pico_con_100ms,pico_con_instantaneo,perdida_pct,recorrido,con_s,exc_s,media_exc,pico_exc_100ms,pico_exc_instantaneo,pausa_s,total_s,muestras_s,hueco_max_s']
 reps.forEach((r,i)=>rows.push([i+1,unit(),r.start,r.end,r.vmp,r.mean,r.peak,r.instantPeak,r.loss,r.rom,r.dt,r.ecc?.duration,r.ecc?.mean,r.ecc?.peak,r.ecc?.instantPeak,r.pause,r.total,r.sampleRate,r.maxGap].join(',')))
 download('repeticiones.csv',rows.join('\n'))
}
function plotSeries(r,k){
 const domain=$('domain').value,refRep=reps[$('overlayRep').value]
 const primary=r||((refRep||domain!='time')?reps.at(-1):null)
 const curves=[primary]
 if(refRep&&primary!==refRep&&enabled(k,4))curves.push(refRep)
 const values=curves.map(rep=>{
   const samples=rep?data.filter(f=>f.t>=rep.start&&f.t<=rep.end):data
   return samples.map(f=>{
     let x=domain=='time'?f.t-(curves.length>1?rep.start:0):
       domain=='distance'?(f.z==null?null:f.z-samples[0]?.z):f.m[domain]
     return {x,t:f.t,y:(!session.scale&&['v','a'].includes(k))?null:f.m[k]}
   })
 })
 $('legend').textContent=curves.map(rep=>rep?'Rep '+(1+reps.indexOf(rep)):'Serie').join(' / ')+
   (domain=='distance'?' · '+unit():'')+(refRep&&!enabled(k,4)?' · activa Comparar para esta variable':'')
 chart('curve',values)
}
$('domain').onchange=$('overlayRep').onchange=render
$('allPoints').onclick=()=>{
 for(let i=0;i<33;i++)if(!enabled('x'+i,0))flags['x'+i]+='0'
 $('landmarks').checked=$('overlay').checked=true
 matrix()
 draw()
}

function showAdvanced(selected){
 const relevant=selected?[selected]:reps
 $('dip').innerHTML=relevant.filter(r=>r.sticking).map(r=>{
   const s=r.sticking
   return '<div class="phase"><strong>Rep '+(reps.indexOf(r)+1)+' · Estancamiento estimado</strong><p>Del primer pico al mínimo '+fmt(s.duration)+' s</p>'+
   [['Primer pico',s.first],['Mínimo',s.minimum],['Segundo pico',s.second]].map(([label,e])=>'<button onclick="seek('+e.t+')">'+label+' · '+fmt(e.progress,0)+' %'+
   (session.scale?' · '+fmt(e.v)+' m/s':'')+'</button>').join(' ')+'</div>'
 }).join('')||'Sin un patrón claro de desaceleración y recuperación.'
 const first=reps[0],last=reps.at(-1)
 if(!first||first===last){$('fatigue').textContent='Se necesitan dos repeticiones.';return}
 const results=(r)=>{
   const slice=data.filter(f=>f.t>=r.start&&f.t<=r.end)
   const result={VMP:r.vmp,'Tiempo concéntrico':r.dt}
   for(const k in joints)for(const side of [0,1]){
     const key=k+side
     if(!enabled(key,4))continue
     const values=slice.map(f=>f.m[key]).filter(Number.isFinite)
     if(values.length)result['ROM '+vars[key].label]=Math.max(...values)-Math.min(...values)
   }
   return result
 }
 const a=results(first),b=results(last)
 $('fatigue').innerHTML='<table><tr><th>Variable</th><th>Primera</th><th>Última</th><th>Cambio</th></tr>'+
 Object.keys(a).filter(k=>Number.isFinite(a[k])&&Number.isFinite(b[k])).map(k=>'<tr><td>'+k+'</td><td>'+fmt(a[k])+'</td><td>'+fmt(b[k])+'</td><td>'+fmt(b[k]-a[k])+'</td></tr>').join('')+'</table>'
}

$('patternSave').onclick=async()=>{
 const out=$('patternResult'),rep=reps[$('rep').value]||reps[0],what=$('what').value
 const description=rep&&patternDescriptor(data,rep)
 if(!session.id||!what||!description){out.textContent='Guarda una valoración con ejercicio y suficientes puntos visibles.';return}
 const saved=await get('sessions',session.id)
 if(saved.what!==what){out.textContent='Guarda primero la etiqueta elegida en la valoración.';return}
 const id=session.id+'-'+rep.start
 lib.patterns=[{id,what,session:session.id,plane:$('plane').value,description},...(lib.patterns||[]).filter(x=>x.id!==id)]
 await persist()
 out.textContent='Ejemplo guardado para '+$('what').selectedOptions[0].text
}
$('patternFind').onclick=()=>{
 const out=$('patternResult'),rep=reps[$('rep').value]||reps[0],description=rep&&patternDescriptor(data,rep)
 if(!description){out.textContent='Hace falta una repetición con suficientes puntos corporales.';return}
 const choices=(lib.patterns||[]).filter(x=>x.plane===$('plane').value&&x.session!==session.id&&lib.ex.some(e=>e.id===x.what&&!e.hidden))
 const best=new Map()
 for(const x of choices){
   const distance=patternDistance(description,x.description)
   if(distance<(best.get(x.what)??Infinity))best.set(x.what,distance)
 }
 out.replaceChildren()
 const ranking=[...best].sort((a,b)=>a[1]-b[1]).slice(0,3)
 if(!ranking.length){out.textContent='Sin ejemplos comparables para este plano.';return}
 for(const [id,distance] of ranking){
   const button=document.createElement('button')
   button.textContent=lib.ex.find(e=>e.id===id).name+' · diferencia angular '+fmt(distance,1)+'°'
   button.onclick=()=>{$('what').value=id;profiles();out.textContent='Ejercicio seleccionado. Guarda la valoración para conservar el cambio.'}
   out.append(button)
 }
}
