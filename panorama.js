// The order within each sweep follows the original footage. The hall joins the sweeps.
const stops=[
 ['hall','Зал музея'],['entrance','Японские миниатюры'],['japan'],['fans','Веера и драконы'],['festival'],['gate'],['armour','Самурайские доспехи'],['samurai'],['spirit'],['kappa','Каппа и талисманы'],['luck'],['catshelf','Кокэси и фигурки кошек'],
 ['tales'],['royal','Герои европейских сказок'],['knights'],['dolls'],['fantasy','Стойкий оловянный солдатик'],['steamwide','Русский стимпанк'],['wood','Деревянные куклы'],['writers','Мир литературы'],['porcelain','Фарфоровые миниатюры'],['snow'],['birds','Хозяин птиц'],['horses']
].map(([key,title])=>{
 const scene=scenes.find(s=>s.file===key),photo=['wood','writers','porcelain'].includes(key)
 const dir=scene?(scene.clip?'tour':'media'):['hall','birds'].includes(key)?'media':'route'
 return {key,title:title||scene.name,img:dir+'/'+key+'.jpg',video:dir!=='media'&&!photo?dir+'/'+key+'.mp4':null,pins:exhibits.filter(p=>p.scene===key)}
})
const pano=$('#pano'),screenP=$('#lens'),ctxP=screenP.getContext('2d',{alpha:false})
let hallOrigin=-1,stopIndex=0,sourceP=null,travel=0,panX=.5,panY=.5,mag=1,frameP=null
const fingers=new Map()
function closePano(){
 const back=enterFromHall;enterFromHall=false
 travel++;pano.hidden=true;fingers.clear();$('main').inert=false;document.body.style.overflow=''
 if(location.hash.startsWith('#panorama'))history.replaceState(null,'',location.pathname+location.search)
 if(back){if(tour()&&stopIndex!==hallOrigin&&stopIndex)approach(bays[stopIndex])}else $('.intro .gold').focus()
}
function explore(index=0,focus=null){
 if(modal.open)modal.close()
 if(!stage.hidden){enterFromHall=true;hallOrigin=index;leave()}
 const ticket=++travel
 index=(index+stops.length)%stops.length
 const to=stops[index],im=new Image()
 pano.hidden=false;$('main').inert=true;document.body.style.overflow='hidden'
 $('#statusP').hidden=false;$('#statusP').textContent='Загружаем вид…'
 im.onload=()=>{
  if(ticket!==travel)return
  stopIndex=index;sourceP=im;fingers.clear()
  mag=focus?1.55:1;panX=focus?.x??({japan:.31,spirit:.31,tales:.42,dolls:.62,gate:.52,festival:.52}[to.key]??.5);panY=focus?.y??.5
  $('#statusP').hidden=true
  if(!focus&&innerWidth<innerHeight){
   panX=({hall:.641,japan:.32,gate:.727,samurai:.278,spirit:.167,luck:.735,tales:.61,dolls:.85,snow:.632})[to.key]??panX
  }
  $('#aisleP').hidden=index!==0
  $('#numberP').textContent=String(index+1).padStart(2,'0')+' / '+stops.length
  $('#titleP').textContent=to.title
  $('#prevP span').textContent=stops.at(index-1).title
  $('#nextP span').textContent=stops[(index+1)%stops.length].title
  $('#clipP').hidden=!to.video
  $('#pPins').replaceChildren()
  for(const p of to.pins){
   const b=document.createElement('button');b.className='pin';b.textContent='+'
   b.title=toys[p.toy][1];b.setAttribute('aria-label',b.title);b.onclick=()=>detail(p.toy)
   $('#pPins').append(b)
  }
  history.replaceState(null,'','#panorama-'+to.key)
  renderP()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)screenP.animate([{opacity:.44,transform:'scale(1.055)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
  for(const n of [1,-1]){const next=new Image();next.fetchPriority='low';next.src=stops[(index+n+stops.length)%stops.length].img}
 }
 im.onerror=()=>{if(ticket===travel)$('#statusP').textContent='Не удалось загрузить вид. Выберите другую точку маршрута.'}
 im.src=to.img
}
// Render a rectilinear window into each bounded cylindrical sweep. Never wrap
// the two ends of the recording. The same transform anchors the exhibit pins.
function renderP(){
 if(!sourceP||pano.hidden)return
 const im=sourceP,W=innerWidth,H=innerHeight,D=Math.min(2,devicePixelRatio,2600/Math.max(W,H))
 const w=Math.round(W*D),h=Math.round(H*D),a=im.width/im.height
 if(screenP.width!==w||screenP.height!==h){screenP.width=w;screenP.height=h}
 const fit=mag===0
 const span=fit?0:Math.min(3.35,a*.84)
 const px=fit?Math.min(w/a,h):Math.max(Math.min(w/a,h)*1.03,Math.min(w/a,h*1.52),Math.min(w/a*1.28,h*.95))*mag
 const scale=fit?1:Math.max(px,h*mag)
 const f=fit?1e6:scale*a/span
 const half=fit?1e6:Math.min(span/2,Math.atan(w/(2*f)))
 const width=fit?px*a:Math.min(w,2*f*Math.tan(half))
 const visibleH=fit?px:Math.min(scale,h)
 const xLimit=fit?.5:half/span,yLimit=fit?.5:visibleH/(2*scale)
 panX=clamp(panX,xLimit,1-xLimit);panY=clamp(panY,yLimit,1-yLimit)
 frameP={f,span,D,scale,width,w,h}
 if(width<w||visibleH<h||fit){
  ctxP.fillStyle='#061316';ctxP.fillRect(0,0,w,h)
 }
 if(fit)ctxP.drawImage(im,(w-width)/2,(h-px)/2,width,px)
 else{
  // Cylindrical reprojection in narrow columns, also works from file://.
  const start=Math.ceil((w-width)/2),end=w-start
  for(let i=start;i<end;i+=4){
   const j=Math.min(i+4,end),t=Math.atan((i-w/2)/f),t2=Math.atan((j-w/2)/f)
   const height=scale/Math.cos((t+t2)*.5)
   ctxP.drawImage(im,(panX+t/span)*im.width,0,(t2-t)*im.width/span,im.height,i,h/2-panY*height,j-i,height)
  }
 }
 stops[stopIndex].pins.forEach(({x,y},i)=>{
  const t=(x-panX)*span,dx=fit?(x-.5)*width:f*Math.tan(t),dy=(y-panY)*(fit?px:scale/Math.cos(t))
  const b=$('#pPins').children[i]
  b.hidden=Math.abs(t)>1.54||Math.abs(dx)>w/2-18*D||Math.abs(dy)>h/2-18*D
  b.style.left=(w/2+dx)/D+'px';b.style.top=(h/2+dy)/D+'px'
 })
 const mini=$('#panGuide')
 mini.hidden=fit||width>=w&&xLimit>.486
 if(!mini.hidden){
  if(mini.dataset.key!==stops[stopIndex].key){
   mini.dataset.key=stops[stopIndex].key;mini.style.backgroundImage='url("'+im.src+'")'
  }
  const rect=mini.firstElementChild
  Object.assign(rect.style,{left:(panX-xLimit)*100+'%',top:(panY-yLimit)*100+'%',width:200*xLimit+'%',height:200*yLimit+'%'})
 }
 $('#fitP').textContent=fit?'Вернуться':'Целиком'
}
function enlargeP(k,x=innerWidth/2,y=innerHeight/2){
 if(!frameP)return
 const off=()=>{const {span,D,f,scale}=frameP,t=Math.atan((x-innerWidth/2)*D/f);return [span?t/span:0,(y-innerHeight/2)*D*Math.cos(t)/scale]}
 const [u,v]=off(),oldX=panX,oldY=panY
 mag=clamp((mag||.85)*k,1,4.5);renderP()
 const [a,b]=off();panX=oldX+u-a;panY=oldY+v-b;renderP()
}
function routeP(){
 show('Маршрут по музею','<p>Потяните кадр, чтобы осмотреться. Приближайте детали колёсиком или двумя пальцами. Метки «+» открывают рассказы об игрушках.</p><div class="rooms">'+stops.map((s,i)=>'<button onclick="explore('+i+')" '+(i===stopIndex?'aria-current="true"':'')+'><img loading="lazy" src="'+s.img+'" alt="">'+(i+1)+' · '+s.title+'</button>').join('')+'</div>')
}
function clipP(){
 const s=stops[stopIndex]
 if(!s.video)return
 $('article').innerHTML='<video controls playsinline muted autoplay aria-label="'+s.title+'" src="'+s.video+'"></video>';modal.showModal()
}
function visitModel(){
 const from=enterFromHall
 enterFromHall=false;closePano()
 if(tour()&&stopIndex&&(!from||hallOrigin!==stopIndex))approach(bays[stopIndex])
}
screenP.onpointerdown=e=>{
 if(!frameP)return
 screenP.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])
}
screenP.onpointermove=e=>{
 const last=fingers.get(e.pointerId)
 if(!last||!frameP)return
 const x=e.clientX,y=e.clientY
 fingers.set(e.pointerId,[x,y])
 if(fingers.size===2){
  const [u,v]=[...fingers.entries()].find(([id])=>id!==e.pointerId)[1]
  enlargeP(Math.hypot(u-x,v-y)/Math.max(1,Math.hypot(u-last[0],v-last[1])),(u+x)/2,(v+y)/2);return
 }
 const {span,D,f,scale}=frameP
 if(!span)return
 panX+=(Math.atan((last[0]-innerWidth/2)*D/f)-Math.atan((x-innerWidth/2)*D/f))/span
 panY-=(y-last[1])*D/scale;renderP()
}
screenP.onlostpointercapture=screenP.onpointercancel=screenP.onpointerup=e=>fingers.delete(e.pointerId)
screenP.onwheel=e=>{e.preventDefault();enlargeP(Math.exp(-e.deltaY*.0017),e.clientX,e.clientY)}
screenP.ondblclick=e=>enlargeP(mag>1.5?.4:2,e.clientX,e.clientY)
window.addEventListener('resize',renderP)
window.addEventListener('keydown',e=>{
 if(pano.hidden||modal.open)return
 if(e.key==='Escape')closePano()
 else if(['ArrowUp','ArrowDown'].includes(e.key))explore(stopIndex+(e.key==='ArrowUp'?1:-1))
 else if(['ArrowLeft','ArrowRight'].includes(e.key)){panX+=e.key==='ArrowLeft'?-.07:.07;renderP()}
 else if(['+','=','-'].includes(e.key))enlargeP(e.key==='-'?.8:1.25)
 else return
 e.preventDefault()
})
const guide=$('#panGuide')
function seekGuide(e){
 const b=guide.getBoundingClientRect()
 panX=(e.clientX-b.left)/b.width;panY=(e.clientY-b.top)/b.height;renderP()
}
guide.onpointerdown=e=>{guide.setPointerCapture(e.pointerId);seekGuide(e)}
guide.onpointermove=e=>{if(guide.hasPointerCapture(e.pointerId))seekGuide(e)}
const direct=stops.findIndex(s=>location.hash==='#panorama-'+s.key)
if(direct>=0)explore(direct)
else if(location.hash==='#walk')tour()
else if(location.hash==='#journey'&&tour())startGuide()
function focusExhibit(i){
 const p=exhibits.find(p=>p.toy===i)
 if(!stage.hidden)return locate(i)
 explore(stops.findIndex(s=>s.key===p.scene),p)
}
