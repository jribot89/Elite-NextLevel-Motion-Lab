let testSessions=[]
const compatible=s=>[s.c.plane,s.c.source,s.c.axis,s.c.sign,s.c.dx,s.c.dy,s.algorithm].join('|')
const testLabel={max:'1RM real',incremental:'Incremental',quick:'Quick Test',two:'Two-Point'}
const meanValue=n=>Number.isFinite(n)?n:null
async function renderTests(){
 for(const [id,items] of [['testWho',lib.people],['testWhat',lib.ex]]){
   const el=$(id),value=el.value||$(id==='testWho'?'who':'what').value
   el.innerHTML=opt('','Selecciona')+items.filter(x=>!x.hidden).map(x=>opt(x.id,x.name)).join('')
   el.value=items.some(x=>x.id===value)?value:''
 }
 await renderTestSeries()
}
async function renderTestSeries(){
 const who=$('testWho').value,what=$('testWhat').value
 testSessions=who&&what?(await Promise.all(lib.index.map(x=>get('sessions',x.id)))).filter(s=>s?.who===who&&s.what===what):[]
 $('testSeries').innerHTML=testSessions.map(s=>'<label class="testrow"><input type="checkbox" value="'+esc(s.id)+'"> '+esc(s.date?.slice(0,10)||'Fecha sin registrar')+' · '+esc(s.kg||'—')+' kg · '+s.reps.length+' reps</label>').join('')||'Guarda valoraciones de este deportista y ejercicio para incorporarlas a un test.'
 const history=(lib.tests||[]).filter(t=>t.who===who&&t.what===what)
 renderRecords(who,what,history)
 $('daily').innerHTML=dailySummary(history).map(([label,value])=>'<p><strong>'+label+'</strong> '+value+'</p>').join('')
 $('testHistory').innerHTML=history.map(t=>'<div class="phase">'+esc(t.date.slice(0,10))+' · '+testLabel[t.type]+
   (t.real?' · '+fmt(t.real,1)+' kg real':'')+(t.estimated?' · '+fmt(t.estimated,1)+' kg estimados':'')+
   (t.profile?' · pendiente '+fmt(t.profile.slope,5):'')+'</div>').join('')||'Sin controles guardados.'
}
$('testWho').onchange=$('testWhat').onchange=renderTestSeries
$('saveTest').onclick=async()=>{
 const out=$('testResult'),show=s=>out.textContent=s
 const selected=new Set([...$('testSeries').querySelectorAll('input:checked')].map(e=>e.value))
 const sessions=testSessions.filter(s=>selected.has(s.id))
 const type=$('testType').value,metric=$('testMetric').value,who=$('testWho').value,what=$('testWhat').value
 if(!sessions.length||sessions.some(s=>!(+s.kg>0)))return show('Selecciona series con carga registrada.')
 const t={id:uid(),date:new Date().toISOString(),who,what,type,metric,condition:compatible(sessions[0]),sources:[...selected],notes:$('testNotes').value,algorithm:algorithmVersion}
 if(type==='max'){
   if(sessions.some(s=>s.reps.length!==1))return show('Selecciona solo intentos de una repetición.')
   t.real=Math.max(...sessions.map(s=>+s.kg))
 }else{
   if(sessions.some(s=>!s.scale||s.c.source!=='obj'||compatible(s)!==t.condition||s.algorithm!==algorithmVersion)){
     return show('Usa series recalculadas con la misma técnica, plano, dirección y métrica, con carga externa calibrada.')
   }
   const best=new Map()
   for(const s of sessions){
     const speed=Math.max(...s.reps.filter(r=>r.sampleRate>=25&&r.maxGap<=.05&&Number.isFinite(r[metric])).map(r=>r[metric]))
     if(!(speed>0))return show('Falta una repetición válida para la métrica seleccionada.')
     const load=+s.kg
     if(speed>(best.get(load)?.speed||0))best.set(load,{load,speed,session:s.id})
   }
   const points=[...best.values()].sort((a,b)=>a.load-b.load)
   const mvt=+$('mvt').value
   t.points=points
   const prior=(lib.tests||[]).filter(x=>x.who===who&&x.what===what&&x.metric===metric&&x.condition===t.condition)
   if(type==='quick'){
     if(sessions.length!==1)return show('Selecciona una única serie de control.')
     const current=points[0]
     const previous=prior.find(x=>x.points?.some(p=>p.load===current.load))
     const reference=previous?.points.find(p=>p.load===current.load)
     const base=prior.find(x=>x.profile&&x.type==='incremental'&&x.points[0].load<=current.load&&x.points.at(-1).load>=current.load)
     if(reference)t.change={ref:reference.speed,absolute:current.speed-reference.speed,percent:100*(current.speed/reference.speed-1)}
     if(base&&mvt>0&&mvt<current.speed){
       t.estimated=current.load+(mvt-current.speed)/base.profile.slope
       t.base=base.id
     }
   }else{
     if(type==='two'&&points.length!==2||type==='incremental'&&points.length<3)return show('Two-Point requiere dos cargas. El incremental requiere al menos tres.')
     t.profile=fitLoadVelocity(points)
     if(!t.profile)return show('La pendiente debe ser negativa. Revisa las cargas y las velocidades.')
     if(mvt>0&&mvt<points.at(-1).speed)t.estimated=(mvt-t.profile.intercept)/t.profile.slope
   }
   if(t.estimated)t.mvt=mvt
   const max=+$('trainingMax').value,step=+$('plates').value,limit=+$('maxChange').value/100
   if(t.estimated&&max>0&&step>0&&limit>=0&&limit<=1){
     t.adjustment=[50,60,70,75,80,85,90,95].map(percent=>{
       const base=max*percent/100,target=t.estimated*percent/100
       const low=Math.ceil(base*(1-limit)/step),high=Math.floor(base*(1+limit)/step)
       return {percent,base,target:low<=high?Math.max(low,Math.min(high,Math.round(target/step)))*step:null}
     })
   }
 }
 lib.tests=[t,...(lib.tests||[])]
 await persist()
 await renderTestSeries()
 out.innerHTML='<p>'+testLabel[type]+(t.real?' · '+fmt(t.real,1)+' kg real':'')+(t.estimated?' · '+fmt(t.estimated,1)+' kg estimados':'')+'</p>'+
   (t.points?.length===1?'<p>'+fmt(t.points[0].speed)+' m/s con '+t.points[0].load+' kg</p>':'')+
   (t.change?'<p>Referencia '+fmt(t.change.ref)+' m/s · cambio '+fmt(t.change.absolute)+' m/s ('+fmt(t.change.percent,1)+' %)</p>':'')+
   (t.profile?'<p>Pendiente '+fmt(t.profile.slope,5)+' · intercepto '+fmt(t.profile.intercept)+' · R² '+fmt(t.profile.r2)+' · error residual '+fmt(t.profile.error,3)+' m/s</p>':'')+
   (t.adjustment?'<p>Cargas orientativas para revisar</p><table><tr><th>%</th><th>Referencia kg</th><th>Propuesta kg</th></tr>'+
     t.adjustment.map(x=>'<tr><td>'+x.percent+'</td><td>'+fmt(x.base,1)+'</td><td>'+fmt(x.target,1)+'</td></tr>').join('')+'</table>':'')
}

async function buildWorkbook(sessions,tests,person){
 if(!window.ExcelJS)await new Promise((ok,no)=>{
   const script=document.createElement('script')
   script.src='./vendor/exceljs.min.js';script.onload=ok;script.onerror=no
   document.head.append(script)
 })
 const book=new ExcelJS.Workbook()
 book.creator='Elite Next Level Motion Lab'
 function sheet(name,headers,rows,formats={}){
   const tab=book.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]})
   tab.columns=headers.map(h=>({header:h,width:Math.max(14,h.length+4)}))
   tab.addRows(rows)
   tab.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,tab.rowCount),column:headers.length}}
   const head=tab.getRow(1)
   head.font={bold:true,color:{argb:'FFFFFFFF'}}
   head.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF16667B'}}
   for(const [col,format] of Object.entries(formats))tab.getColumn(col).numFmt=format
   return tab
 }
 sheet('Dashboard',['Deportista','Valoraciones','Tests'],[[person,sessions.length,tests.length]])
 const ex=id=>lib.ex.find(x=>x.id===id)?.name||id
 sheet('Historial',['ID','Fecha ISO','Ejercicio','Carga kg','Reps','Plano'],sessions.map(s=>[s.id,s.date,ex(s.what),meanValue(+s.kg),s.reps.length,s.c.plane]))
 const vbt=sheet('VBT',['ID','Rep','VMP m/s','Velocidad máxima m/s','Media conc m/s','Pérdida %','Concéntrica s','Excéntrica s','Recorrido m','Muestras/s','Hueco máximo s'],
   sessions.flatMap(s=>s.reps.map((r,i)=>[s.id,i+1,s.scale?r.vmp:null,s.scale?r.instantPeak:null,s.scale?r.mean:null,s.scale?r.loss:null,r.dt,r.ecc?.duration,s.scale?r.rom:null,r.sampleRate,r.maxGap])),
   {C:'0.00',D:'0.00',E:'0.00',F:'0.0',G:'0.00',H:'0.00',I:'0.00'})
 if(vbt.rowCount>1)vbt.addConditionalFormatting({ref:'F2:F'+vbt.rowCount,rules:[{type:'colorScale',cfvo:[{type:'min'},{type:'max'}],color:[{argb:'FFE0F3F4'},{argb:'FFF5AE89'}]}]})
 const biomech=sessions.flatMap(s=>s.reps.flatMap((r,i)=>{
   const frames=s.raw.filter(f=>f.t>=r.start&&f.t<=r.end).map(f=>bio(f,s.c))
   return Object.keys(s.c.flags||{}).filter(k=>s.c.flags[k]?.includes('6')&&/^(Rodilla|Cadera|Tobillo|Tibia|Tronco|Codo|Hombro|Pelvis)/.test(k)).flatMap(k=>{
     const x=frames.map(f=>f.m[k]).filter(Number.isFinite)
     return x.length?[[s.id,i+1,vars[k]?.label||k,Math.min(...x),Math.max(...x),null,s.c.angular||'legacy']]:[]
   })
 }))
 const angles=sheet('Biomecánica',['ID','Rep','Variable','Mínimo °','Máximo °','ROM °','Convención angular'],biomech,{D:'0.00',E:'0.00',F:'0.00'})
 biomech.forEach((r,i)=>angles.getCell('F'+(i+2)).value={formula:'E'+(i+2)+'-D'+(i+2),result:r[4]-r[3]})
 sheet('Sticking Region',['ID','Rep','Mínimo s','Recorrido %','Duración s'],sessions.flatMap(s=>s.reps.flatMap((r,i)=>r.sticking?[[s.id,i+1,r.sticking.minimum.t,r.sticking.minimum.progress,r.sticking.duration]]:[])))
 const columns=['Fecha ISO','Ejercicio','ID test','Real kg','Estimado kg','Métrica','Pendiente','Intercepto','R²','Error m/s','Notas','IDs valoraciones']
 const testRows=items=>items.map(t=>[t.date,ex(t.what),t.id,t.real,t.estimated,t.metric,t.profile?.slope,t.profile?.intercept,t.profile?.r2,t.profile?.error,t.notes,t.sources.join(', ')])
 for(const [name,type] of [['Test 1RM','max'],['Carga-velocidad','incremental'],['Quick Test','quick'],['Two-Point','two']])sheet(name,columns,testRows(tests.filter(t=>t.type===type)))
 sheet('1RM estimado',columns,testRows(tests.filter(t=>t.estimated)))
 sheet('Autorregulación',['ID test','Intensidad %','Referencia kg','Propuesta kg'],tests.flatMap(t=>(t.adjustment||[]).map(x=>[t.id,x.percent,x.base,x.target])))
 sheet('Objetivos',['Ejercicio','Variable','Inicial','Objetivo','Dirección','Inicio ISO','Fecha objetivo'],(lib.goals||[]).filter(g=>g.who===$('testWho').value).map(g=>[ex(g.what),g.name,g.start,g.target,g.direction,g.date,g.deadline]))
 const who=$('testWho').value
 const from=$('excelFrom').value,to=$('excelTo').value
 const inPeriod=x=>x.who===who&&(!from||x.date.slice(0,10)>=from)&&(!to||x.date.slice(0,10)<=to)
 for(const [mode,title] of [['jump','Salto'],['run','Carrera']]){
   const out=(lib.sports||[]).filter(s=>s.mode===mode&&inPeriod(s))
   const metrics=[...new Set(out.flatMap(s=>s.results.flatMap(r=>Object.keys(r))))]
   sheet(title,['ID','Fecha','Protocolo','ID vídeo','Factor temporal','Cadencia archivo FPS',...metrics],
     out.flatMap(s=>s.results.map(r=>[s.id,s.date,s.protocol,s.sessionId,s.factor,s.timing?.file?.fps,...metrics.map(k=>r[k])])))
 }
 sheet('RM por repeticiones',['Fecha','Ejercicio','Carga kg','Reps','RIR','Método','Estimada kg'],
   (lib.rm||[]).filter(inPeriod).map(r=>[r.date,ex(r.what),r.weight,r.reps,r.rir,r.method,r.estimate]))
 sheet('Metadatos',['ID','m por px','Fuente','Eje','Algoritmo','Calibración'],sessions.map(s=>[s.id,s.scale||null,s.c.source,s.c.axis,s.algorithm||'Histórico',JSON.stringify((s.marks||[]).filter(m=>m.scale))]))
 return addExcelChart(await book.xlsx.writeBuffer(),tests)
}
$('excel').onclick=async()=>{
 const who=$('testWho').value
 const person=lib.people.find(x=>x.id===who)
 if(!person)return $('testResult').textContent='Selecciona deportista para exportar.'
 const from=$('excelFrom').value,to=$('excelTo').value,what=$('testWhat').value
 const match=s=>s?.who===who&&($('excelAll').checked||!what||s.what===what)&&(!from||s.date?.slice(0,10)>=from)&&(!to||s.date?.slice(0,10)<=to)
 const sessions=(await Promise.all(lib.index.map(x=>get('sessions',x.id)))).filter(match)
 const result=await buildWorkbook(sessions,(lib.tests||[]).filter(match),person.name)
 download(person.name.replace(/[^\p{L}\p{N}-]+/gu,'_')+'_MotionLab.xlsx',new Blob([result],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
}

// ExcelJS creates the sheets. Attach a native OOXML scatter plot of estimated maxima.
async function addExcelChart(buffer,tests){
 const points=tests.filter(x=>x.estimated).sort((a,b)=>a.date.localeCompare(b.date))
 if(!points.length)return buffer
 if(!window.JSZip)await new Promise((ok,no)=>{
   const script=document.createElement('script')
   script.src='./vendor/jszip.min.js';script.onload=ok;script.onerror=no
   document.head.append(script)
 })
 const zip=await JSZip.loadAsync(buffer)
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
 const pkg='http://schemas.openxmlformats.org/package/2006/relationships'
 const drawing='http://schemas.openxmlformats.org/drawingml/2006'
 const chart=drawing+'/chart'
 const sheetName='xl/worksheets/sheet1.xml'
 const sheet=await zip.file(sheetName).async('string')
 const last=points.length+4
 const rows=points.map((p,i)=>'<row r="'+(i+5)+'"><c r="A'+(i+5)+'"><v>'+((Date.parse(p.date)/86400000)+25569)+'</v></c><c r="B'+(i+5)+'"><v>'+p.estimated+'</v></c></row>').join('')
 const header='<row r="4"><c r="A4" t="inlineStr"><is><t>Fecha (serie Excel)</t></is></c><c r="B4" t="inlineStr"><is><t>1RM estimado kg</t></is></c></row>'
 zip.file(sheetName,sheet.replace(/<dimension ref="[^"]+"\/>/,'<dimension ref="A1:C'+last+'"/>')
   .replace('</sheetData>',header+rows+'</sheetData>').replace('</worksheet>','<drawing r:id="rIdMotionChart"/></worksheet>'))
 const relations='<Relationships xmlns="'+pkg+'"><Relationship Id="rIdMotionChart" Type="'+rel+'/drawing" Target="../drawings/drawing1.xml"/></Relationships>'
 zip.file('xl/worksheets/_rels/sheet1.xml.rels',relations)
 const coordinate=(tag,col,row)=>'<xdr:'+tag+'><xdr:col>'+col+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+row+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:'+tag+'>'
 zip.file('xl/drawings/drawing1.xml','<xdr:wsDr xmlns:xdr="'+drawing+'/spreadsheetDrawing" xmlns:a="'+drawing+'/main" xmlns:r="'+rel+'"><xdr:twoCellAnchor>'+
   coordinate('from',4,1)+coordinate('to',12,18)+'<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Evolución 1RM"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="'+chart+'"><c:chart xmlns:c="'+chart+'" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>')
 zip.file('xl/drawings/_rels/drawing1.xml.rels','<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/chart" Target="../charts/chart1.xml"/></Relationships>')
 const axis=(id,other,side,date)=>'<c:valAx><c:axId val="'+id+'"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="'+side+'"/>'+
   (date?'<c:numFmt formatCode="dd/mm/yyyy" sourceLinked="0"/>':'')+'<c:crossAx val="'+other+'"/><c:crosses val="autoZero"/></c:valAx>'
 zip.file('xl/charts/chart1.xml','<c:chartSpace xmlns:c="'+chart+'" xmlns:a="'+drawing+'/main"><c:chart><c:plotArea><c:layout/><c:scatterChart><c:scatterStyle val="lineMarker"/>'+
   '<c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>1RM estimado kg</c:v></c:tx><c:xVal><c:numRef><c:f>Dashboard!$A$5:$A$'+last+'</c:f></c:numRef></c:xVal><c:yVal><c:numRef><c:f>Dashboard!$B$5:$B$'+last+'</c:f></c:numRef></c:yVal></c:ser>'+
   '<c:axId val="1"/><c:axId val="2"/></c:scatterChart>'+axis(1,2,'b',true)+axis(2,1,'l',false)+'</c:plotArea><c:legend><c:legendPos val="b"/></c:legend><c:plotVisOnly val="1"/></c:chart></c:chartSpace>')
 const types=await zip.file('[Content_Types].xml').async('string')
 zip.file('[Content_Types].xml',types.replace('</Types>','<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>'))
 return zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'})
}

function dailySummary(history){
 const measured=history.filter(t=>t.real)
 const quick=history.find(t=>t.type==='quick'&&t.points?.length)
 const result=measured.length?[
   ['Último 1RM real',fmt(measured[0].real,1)+' kg'],
   ['1RM real histórico',fmt(Math.max(...measured.map(t=>t.real)),1)+' kg']
 ]:[]
 if(!quick)return result
 const {load}=quick.points[0]
 result.push(['Último Quick Test',fmt(quick.points[0].speed)+' m/s con '+load+' kg'+(quick.estimated?' · '+fmt(quick.estimated,1)+' kg estimados':'')])
 const compatibleTests=history.filter(t=>t.type==='quick'&&t.metric===quick.metric&&t.condition===quick.condition&&t.points[0]?.load===load)
 for(const days of [7,14,28]){
   const elapsed=x=>Date.parse(quick.date)-Date.parse(x.date)
   const speeds=compatibleTests.filter(t=>elapsed(t)>=0&&elapsed(t)<=days*86400000).map(t=>t.points[0].speed)
   const mean=speeds.reduce((sum,v)=>sum+v,0)/speeds.length
   if(speeds.length)result.push(['Media '+days+' días',fmt(mean)+' m/s · '+speeds.length+' controles comparables'])
 }
 return result
}

function renderRecords(who,what,history){
 const attempts=history.filter(t=>t.real).sort((a,b)=>b.real-a.real)
 const estimates=history.filter(t=>t.estimated).sort((a,b)=>b.estimated-a.estimated)
 $('records').innerHTML=[['1RM real',attempts[0],attempts[0]?.real],['1RM estimado',estimates[0],estimates[0]?.estimated]].filter(x=>x[1]).map(([label,t,v])=>'<p>'+label+' · '+fmt(v,1)+' kg · '+esc(t.date.slice(0,10))+'</p>').join('')||'Sin récords registrados para este ejercicio.'
 $('goals').innerHTML=(lib.goals||[]).filter(g=>g.who===who&&g.what===what).map(g=>'<p>'+esc(g.name)+' · '+esc(g.direction)+' · '+fmt(g.start)+' → '+fmt(g.target)+' · '+esc(g.deadline||'Sin fecha objetivo')+'</p>').join('')
}
$('saveGoal').onclick=async()=>{
 const who=$('testWho').value,what=$('testWhat').value,name=$('goalName').value.trim(),target=$('goalTarget').valueAsNumber
 if(!who||!what||!name||!Number.isFinite(target))return $('testResult').textContent='Selecciona deportista y ejercicio e indica variable y objetivo.'
 const goal={id:uid(),who,what,name,start:meanValue($('goalStart').valueAsNumber),target,direction:$('goalDirection').value,date:new Date().toISOString(),deadline:$('goalDate').value}
 lib.goals=[goal,...(lib.goals||[])]
 await persist()
 await renderTestSeries()
}
