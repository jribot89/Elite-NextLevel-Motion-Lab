const mobileScreen=matchMedia('(max-width: 899px) and (hover: none)')
let mobileTimer,previousScroll=0,previousZoom=false
window.openMobilePlayer=()=>{
 if(!mobileScreen.matches||$('lab').hidden||document.body.classList.contains('motion-player'))return
 previousScroll=window.scrollY
 previousZoom=$('stage').classList.contains('expanded')
 document.body.classList.add('motion-player')
 $('playerBack').hidden=false
 $('playerZoom').hidden=false
 fitMobileVideo()
 showMobileControls()
}
window.closeMobilePlayer=()=>{
 if(!document.body.classList.contains('motion-player'))return
 v.pause()
 clearTimeout(mobileTimer)
 document.body.classList.remove('motion-player','motion-controls-hidden','motion-zoom')
 $('playerBack').hidden=$('playerZoom').hidden=true
 $('stage').classList.toggle('expanded',previousZoom)
 window.scrollTo(0,previousScroll)
}
function showMobileControls(){
 clearTimeout(mobileTimer)
 document.body.classList.remove('motion-controls-hidden')
 if(!v.paused&&document.body.classList.contains('motion-player')){
   mobileTimer=setTimeout(()=>document.body.classList.add('motion-controls-hidden'),2100)
 }
}
function fitMobileVideo(){
 const viewport=$('playerViewport')
 if(!viewport||!v.videoWidth||!document.body.classList.contains('motion-player'))return
 const zoom=document.body.classList.contains('motion-zoom')
 const ratio=v.videoWidth/v.videoHeight
 const width=Math.min(viewport.clientWidth,viewport.clientHeight*ratio)*(zoom?1.35:1)
 $('stage').style.setProperty('--mobile-video-width',width+'px')
}
$('playerBack').onclick=window.closeMobilePlayer
$('playerZoom').onclick=()=>{document.body.classList.toggle('motion-zoom');fitMobileVideo();showMobileControls()}
$('playerViewport').addEventListener('pointerdown',event=>{
 if(document.body.classList.contains('motion-player'))showMobileControls()
},true)
$('playerControls').addEventListener('pointerdown',showMobileControls)
v.addEventListener('play',showMobileControls)
v.addEventListener('pause',showMobileControls)
v.addEventListener('loadedmetadata',fitMobileVideo)
window.addEventListener('resize',fitMobileVideo)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('frameDialog').open)window.closeMobilePlayer()})
$('reopenPlayer').onclick=window.openMobilePlayer
