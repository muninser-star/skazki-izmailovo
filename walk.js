'use strict'
const stage=$('#tour'),view=$('#view'),map=$('#map'),spots=$('#spots'),inspect=$('#inspect')
const rooms=['Японская коллекция','Сказки и фантазии']
const pi=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const pose={x:0,z:7.45,yaw:-.15,pitch:-.135,zoom:1}
const layout=[
 [-4.25,6.45,1],[-4.25,2.38,1],[-2.15,8.85,2],[2.15,8.85,2],[4.25,6.45,-1],[4.25,2.38,-1],
 [-4.25,-2.38,1],[-4.25,-6.45,1],[-2.15,-8.85,0],[2.15,-8.85,0],[4.25,-6.45,-1],[4.25,-2.38,-1]
]
for(const s of scenes){
 const [x,z,r]=layout[s.id],a=r*pi/2
 const w=Math.min(3.76,2.12*s.aspect)
 Object.assign(s,{x,z,a,w,h:w/s.aspect,pins:exhibits.filter(e=>e.scene===s.file)})
}
let gl,cam,space,ray,ready=false,dirty=true,last=0,flight=null,drag=null,closest=null
const buttons=[],keys=new Set(),faces=[],loader=window.THREE&&new THREE.TextureLoader()
const texture=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t
}
function paintFloor(c,w,h){
 let seed=119
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 c.fillStyle='#513622';c.fillRect(0,0,w,h)
 for(let i=0;i<32;i++){
  const y=i*64
  for(let x=-Math.floor(rnd()*480);x<w;){
   const b=320+Math.floor(rnd()*420)
   c.fillStyle='hsl('+(26+rnd()*6)+' 31% '+(43+rnd()*13)+'%)';c.fillRect(x+1,y+1,b-2,62)
   for(let j=0;j<90;j++){
    c.strokeStyle=rnd()>.5?'#46261614':'#ffedcd15';c.lineWidth=.25+rnd()*1.7
    let a=y+rnd()*64
    c.beginPath();c.moveTo(x,a);c.bezierCurveTo(x+b*.5,a+rnd()*8-4,x+b*.65,a+rnd()*6-3,x+b,a);c.stroke()
   }
   c.fillStyle='#fff0c650';c.fillRect(x,y+1,b,1);x+=b
  }
 }
}
function createRoom(){
 const T=THREE
 gl=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 view.prepend(gl.domElement)
 cam=new T.PerspectiveCamera(64,1,.035,50);cam.rotation.order='YXZ'
 space=new T.Scene();space.background=new T.Color(0xece1cf)
 ray=new T.Raycaster()
 const geom=new T.BoxGeometry(),flat=new T.PlaneGeometry()
 const lit=color=>new T.MeshLambertMaterial({color}),pure=color=>new T.MeshBasicMaterial({color})
 const brass=lit(0xc69b59),frame=lit(0x243133),cream=lit(0xece2d2),dark=lit(0x102124),oak=lit(0x785239),light=pure(0xfff4d0)
 const mesh=(parent,g,m,x,y,z,w,h,d)=>{
  let o=new T.Mesh(g,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o
 }
 const box=(p,m,...a)=>mesh(p,geom,m,...a),plane=(p,m,x,y,z,w,h)=>mesh(p,flat,m,x,y,z,w,h,1)
 const photo=t=>new T.MeshBasicMaterial({map:t})
 const vignette=texture(256,256,(c,w,h)=>{
  const g=c.createRadialGradient(128,128,0,128,128,128)
  g.addColorStop(0,'#1b1005b0');g.addColorStop(1,'#1b100500');c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 const shade=new T.MeshBasicMaterial({map:vignette,transparent:true,depthWrite:false})
 function sign(p,msg,x,y,z,w,h,bg='#14292b',color='#ffe0a2'){
  const t=texture(1024,Math.round(1024*h/w),(c,u,v)=>{
   c.fillStyle=bg;c.fillRect(0,0,u,v);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(7,7,u-14,v-14)
   c.font=''+Math.min(v*.6,152)+'px Georgia';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(msg,u/2,v*.52,945)
  })
  return plane(p,photo(t),x,y,z,w,h)
 }
 space.add(new T.HemisphereLight(0xfff7ea,0xc0ad98,1.96))
 const sun=new T.DirectionalLight(0xffedcc,1.4);sun.position.set(1,6,3);space.add(sun)
 const floor=texture(2048,2048,paintFloor)
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(2,4)
 const ground=plane(space,new T.MeshLambertMaterial({map:floor}),0,0,0,9.8,19);ground.rotation.x=-pi/2
 const wall=photo(texture(32,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  ;['#bcb09d','#f6ecd9','#e9dfcf','#c7b9a2','#796d58'].forEach((a,i)=>g.addColorStop(i/4,a))
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }))
 for(const d of [-1,1]){
  box(space,wall,d*4.85,2.4,0,.1,4.8,19)
  box(space,wall,0,2.4,d*9.45,9.8,4.8,.1)
  box(space,frame,4.76*d,.135,0,.12,.27,19)
  box(space,frame,0,.135,9.36*d,9.7,.27,.12)
  box(space,frame,3.44*d,2.26,0,2.78,4.52,.38)
  box(space,oak,2.05*d,1.54,0,.18,3.08,.54)
  box(space,brass,2.05*d,.15,0,.22,.3,.58)
  box(space,oak,d*4.72,3.22,0,.16,.17,19)
  for(const z of [-8,-4,0,4,8]){
   box(space,cream,d*4.68,3.78,z,.2,1.14,.18)
   box(space,oak,d*3.86,3.65,z,2.01,.115,.14).rotation.z=d*.61
  }
  const group=new T.Group();space.add(group);group.rotation.y=d===1?0:pi
  sign(group,rooms[d===1?1:0],0,3.51,.3,3.8,.53)
  if(d===-1)for(const side of [-1,1]){
   const x=side*3.42
   const t=texture(480,760,(c,w,h)=>{
    c.fillStyle='#19383a';c.fillRect(0,0,w,h)
    c.strokeStyle='#d3b478';c.lineWidth=2;c.strokeRect(14,14,w-28,h-28)
    c.fillStyle='#f6deab';c.font='56px Georgia';c.textAlign='center'
    c.fillText('✦',240,150);c.font='64px Georgia'
    c.fillText('Сказки',240,300);c.fillText('на все',240,382);c.fillText('времена',240,464)
    c.font='24px Arial';c.fillText('Музей авторских кукол',240,625)
   })
   plane(group,photo(t),x,1.64,.21,1.42,2.25)
  }
 }
 box(space,frame,0,3.84,0,4.2,1.64,.4)
 box(space,oak,0,3,0,4.4,.15,.6)
 box(space,cream,0,4.47,0,9.8,.15,19)
 for(let x=-4.5;x<=4.5;x+=.5)box(space,cream,x,4.36,0,.05,.06,19)
 for(const z of [-8,-4,0,4,8]){
  box(space,oak,0,4.16,z,9.6,.24,.21)
  box(space,cream,0,3.22,z,9.6,.095,.135)
  if(z!==0){
   box(space,frame,0,3.72,z,.045,1,.045)
   mesh(space,new T.CylinderGeometry(.13,.35,.21,32),brass,0,3.19,z,1,1,1)
   mesh(space,new T.SphereGeometry(.245,24,16),light,0,3.075,z,1,.7,1)
   const bulb=new T.PointLight(0xffda99,6.3,6,1.8);bulb.position.set(0,2.88,z);space.add(bulb)
  }
 }
 // A stylised interpretation of the pair at the torii in the museum photograph.
 const red=lit(0xc93522),silk=lit(0xd64725),stone=lit(0xa6a7a5)
 stone.flatShading=true
 const ball=new T.SphereGeometry(1,16,12),cone=new T.ConeGeometry(1,1,12)
 const torii=new T.Group();space.add(torii)
 for(const i of [-1,1]){
  box(torii,red,i*2.08,1.56,.36,.25,3.12,.25)
  box(torii,dark,i*2.08,.22,.36,.29,.44,.29)
  box(torii,brass,i*2.08,.46,.36,.29,.04,.29)
  const plinth=new T.Group();space.add(plinth);plinth.position.set(i*2.94,0,.81)
  plane(plinth,shade,0,.01,0,2.4,2.4).rotation.x=-pi/2
  box(plinth,frame,0,.31,0,1.01,.62,.91)
  box(plinth,brass,0,.6,0,1.03,.026,.93)
  box(plinth,stone,0,.67,0,1.06,.1,.96)
  const fox=new T.Group();plinth.add(fox);fox.position.set(0,.728,0);fox.rotation.y=-i*.72
  const oval=(mat,...args)=>mesh(fox,ball,mat,...args)
  oval(stone,0,.5,-.06,.275,.51,.36).rotation.x=.39
  oval(stone,0,.9,.13,.215,.42,.215).rotation.x=.15
  const path=new T.CatmullRomCurve3([new T.Vector3(0,.19,-.21),new T.Vector3(.05,.42,-.49),new T.Vector3(0,.78,-.60),new T.Vector3(-.03,1.07,-.52)])
  const tail=new T.TubeGeometry(path,24,.15,12,false),v=tail.attributes.position
  for(let j=0;j<v.count;j++){
   const k=Math.floor(j/13)/24,pt=path.getPointAt(k)
   const q=new T.Vector3().fromBufferAttribute(v,j).sub(pt).multiplyScalar(Math.pow(Math.sin(pi*k),.62)+.025).add(pt)
   v.setXYZ(j,q.x,q.y,q.z)
  }
  tail.computeVertexNormals();fox.add(new T.Mesh(tail,stone))
  oval(stone,0,1.26,.19,.243,.218,.249)
  oval(stone,0,1.20,.362,.151,.099,.206)
  oval(dark,0,1.215,.554,.061,.041,.045)
  for(const d of [-1,1]){
   oval(stone,d*.177,.269,-.11,.164,.258,.25)
   oval(stone,d*.17,.07,-.012,.123,.07,.224)
   oval(stone,d*.116,.385,.24,.079,.379,.087).rotation.x=-.082
   oval(stone,d*.116,.055,.296,.092,.057,.142)
   mesh(fox,cone,stone,d*.15,1.49,.154,.112,.35,.081).rotation.z=-d*.19
   mesh(fox,cone,frame,d*.15,1.5,.187,.066,.235,.058).rotation.z=-d*.19
   oval(dark,d*.133,1.295,.379,.055,.019,.018).rotation.z=d*.27
   oval(light,d*.126,1.30,.394,.012,.008,.006)
  }
  mesh(fox,new T.CylinderGeometry(.199,.31,.39,30,1,true,0,pi*1.04),silk,0,.91,.168,1,1,1).rotation.y=-pi*.52
  oval(silk,0,1.09,.164,.231,.054,.224)
  oval(brass,0,1.056,.403,.046,.046,.04)
 }
 box(torii,red,0,2.73,.36,5.08,.142,.25)
 box(torii,red,0,3.035,.36,5.55,.22,.3)
 box(torii,dark,0,3.18,.36,5.69,.085,.38)
 box(torii,brass,0,2.87,.36,.145,.32,.14)
 const glass=new T.MeshBasicMaterial({map:texture(512,512,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,w,h*.4)
  ;[[0,.18],[.18,.01],[.55,0],[.57,.045],[.69,.06],[.691,0],[1,.04]].forEach(([a,b])=>g.addColorStop(a,'rgba(215,245,255,'+b+')'))
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }),transparent:true,depthWrite:false})
 for(const s of scenes){
  let group=new T.Group();space.add(group);group.position.set(s.x,0,s.z);group.rotation.y=s.a
  const w=s.w,h=s.h,y=1.48,b=y-h/2,top=y+h/2
  plane(group,shade,0,.012,.17,w+1.6,2.3).rotation.x=-pi/2
  box(group,dark,0,y,-.235,w+.15,h+.12,.44)
  box(group,frame,0,b/2,-.08,w+.18,b,.78)
  box(group,dark,0,.06,-.08,w+.2,.12,.8)
  for(let d of [-1,1]){
   box(group,frame,d*(w/2+.033),y,.135,.066,h+.05,.36)
   box(group,brass,d*(w/2+.033),y,.323,.012,h+.05,.015)
   box(group,brass,0,y+d*(h/2+.016),.32,w+.14,.023,.02)
  }
  box(group,frame,0,top+.08,-.06,w+.19,.14,.8)
  box(group,light,0,top+.003,.23,w-.03,.025,.054)
  plane(group,glass,0,y,.307,w,h)
  sign(group,String(s.id+1).padStart(2,'0')+'   '+s.name,0,b*.56,.319,Math.min(w,1.72),.206,'#e8d4a9','#272119')
  const pic=loader.load(window.localTours?.[s.file]||s.path,()=>{dirty=true});pic.colorSpace=T.SRGBColorSpace;pic.anisotropy=4
  const face=plane(group,photo(pic),0,y,0,w,h)
  face.userData.scene=s;faces.push(face)
  for(const pin of s.pins){
   const pos=group.localToWorld(new T.Vector3((pin.x-.5)*w,y+(.5-pin.y)*h,.01))
   marker(pos,toys[pin.toy][1],()=>detail(pin.toy),s)
  }
 }
 for(const z of [-6.25,-2.65,2.65,6.25]){
  for(const x of [-1.65,1.65])marker(new T.Vector3(x,.035,z),'Подойти к витрине',()=>approach(scenes[layout.findIndex(a=>a[0]===Math.sign(x)*4.25&&Math.abs(a[1]-z)<1)]))
  marker(new T.Vector3(0,.035,z),'Пройти дальше',()=>moveTo(0,z))
 }
 marker(new T.Vector3(0,.04,0),'Пройти через проём',()=>moveTo(0,pose.z>0?-1.65:1.65))
 ready=true;resize()
}
function marker(pos,name,action,s){
 const b=document.createElement('button')
 b.className=s?'pin':'floorStep';b.setAttribute('aria-label',name);b.title=name
 b.innerHTML=s?'+':'<svg width="32" height="24" viewBox="0 0 32 24"><path d="M5 18L16 7L27 18" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 b.onclick=action;spots.append(b);buttons.push({pos,b,s})
}
function resize(){
 if(!ready||stage.hidden)return
 gl.setPixelRatio(Math.min(1.7,devicePixelRatio));gl.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight;dirty=true
}
function drawMap(){
 const c=map.getContext('2d')
 c.clearRect(0,0,300,510);c.save();c.translate(150,255);c.scale(24,24)
 c.strokeStyle='#c2baa4';c.lineWidth=.11;c.strokeRect(-4.8,-9.4,9.6,18.8)
 c.fillStyle='#cec4ab'
 for(let i of [-4.8,2])c.fillRect(i,-.14,2.8,.28)
 for(const s of scenes){
  c.save();c.translate(s.x,s.z);c.rotate(-s.a)
  c.fillStyle=s===closest?'#ffd27d':'#88a7a5';c.fillRect(-s.w/2,-.33,s.w,.66)
  c.restore()
 }
 c.translate(pose.x,pose.z);c.rotate(-pose.yaw)
 c.fillStyle='#ffdf8966';c.beginPath();c.moveTo(0,0);c.arc(0,0,2.45,-2.16,-.98);c.fill()
 c.fillStyle='#ffe0a2';c.beginPath();c.arc(0,0,.37,0,2*pi);c.fill();c.restore()
}
function visible(p){
 if(p.z*pose.z>=0)return true
 return Math.abs(pose.x+(p.x-pose.x)*pose.z/(pose.z-p.z))<1.92
}
function draw(){
 const {x,z,yaw,pitch,zoom}=pose
 cam.position.set(x,1.53,z);cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.fov=(cam.aspect<.82?80:63);cam.zoom=zoom;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 gl.render(space,cam)
 let best=Infinity;closest=null
 for(const s of scenes){
  let dx=s.x-x,dz=s.z-z,d=Math.hypot(dx,dz),a=Math.abs(wrap(Math.atan2(-dx,-dz)-yaw))
  if(visible(s)&&a<.53&&d<7.3&&a*4+d<best){best=a*4+d;closest=s}
 }
 inspect.hidden=!closest
 if(closest)inspect.textContent='Рассмотреть · '+closest.name
 $('#roomname').textContent=rooms[Number(z<0)]
 for(const {pos,b,s} of buttons){
  const q=pos.clone().project(cam),d=cam.position.distanceTo(pos)
  b.hidden=q.z>1||q.z<0||Math.abs(q.x)>.95||Math.abs(q.y)>.85||!visible(pos)||(s?d>7.5:d<1.9||d>8.5)
  if(b.hidden)continue
  b.style.left=(q.x+1)*50+'%';b.style.top=(1-q.y)*50+'%'
  b.style.setProperty('--scale',s?1:clamp(4.3/d,.56,1.12))
 }
 drawMap();dirty=false
}
function constrain(x,z){
 x=clamp(x,-3.47,3.47);z=clamp(z,-8.07,8.07)
 if(Math.abs(x)>2.16&&z>.1&&z<1.6){
  if(pose.z>=1.6)z=1.6
  else x=Math.sign(x)*2.16
 }
 if(Math.abs(z)<.6&&Math.abs(x)>1.65){
  if(Math.abs(pose.z)>=.6)z=Math.sign(pose.z)*.6
  else x=Math.sign(x)*1.65
 }
 return {x,z}
}
function moveTo(x,z,yaw=pose.yaw,pitch=-.12){
 $('#hint').hidden=true
 const target={x:clamp(x,-3.47,3.47),z:clamp(z,-8.07,8.07)},path=[]
 if(Math.abs(target.z)<.62)target.x=clamp(target.x,-1.62,1.62)
 if(target.z>0&&target.z<1.6)target.x=clamp(target.x,-2.14,2.14)
 if(pose.z*target.z<=0&&(Math.abs(pose.x)>1.6||Math.abs(target.x)>1.6)){
  const dir=Math.sign(pose.z)||-Math.sign(target.z)
  if(Math.abs(pose.z)>1.9||Math.abs(pose.x)>1.6)path.push({x:0,z:dir*1.9})
  if(Math.abs(target.z)>1.9||Math.abs(target.x)>1.6)path.push({x:0,z:-dir*1.9})
 }
 path.push(target)
 if(pose.z>0&&target.z>0&&Math.min(pose.z,target.z)<1.6&&Math.max(Math.abs(pose.x),Math.abs(target.x))>2.16)path.splice(0,0,{x:0,z:1.75})
 const next=()=>{
  const dest=path.shift(),start={...pose},dx=dest.x-start.x,dz=dest.z-start.z
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:clamp(Math.hypot(dx,dz)*200,470,1550)
  const angle=path.length?Math.atan2(-dx,-dz):yaw
  flight={start,dest,duration,began:performance.now(),angle:wrap(angle-start.yaw),pitch:path.length?-.12:pitch,next:path.length?next:null}
 }
 next()
}
function approach(s){
 const tangent=Math.tan((cam.aspect<.82?80:63)*pi/360)
 const dist=clamp(Math.max(s.w/(1.76*tangent*cam.aspect),s.h/(1.42*tangent))+.08,2.14,6.85)
 moveTo(s.x+Math.sin(s.a)*dist,s.z+Math.cos(s.a)*dist,s.a,-.025)
}
function tick(time){
 if(stage.hidden)return
 const dt=Math.min(.05,(time-last)/1000);last=time
 if(!modal.open&&flight){
  let {start,dest,duration,began,angle,pitch,next}=flight
  let t=clamp((time-began)/duration,0,1);t=t*t*(3-2*t)
  for(const k of ['x','z'])pose[k]=start[k]+(dest[k]-start[k])*t
  pose.yaw=start.yaw+angle*t;pose.pitch=start.pitch+(pitch-start.pitch)*t;pose.zoom=start.zoom+(1-start.zoom)*t
  dirty=true
  if(t===1){flight=null;if(next)next()}
 }
 if(!modal.open&&keys.size){
  const held=(...codes)=>Number(codes.some(k=>keys.has(k)))
  pose.yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.7
  const forward=(held('KeyW','ArrowUp')-held('KeyS','ArrowDown'))*dt*2.7
  const right=(held('KeyD')-held('KeyA'))*dt*2.7
  const a=pose.yaw
  Object.assign(pose,constrain(pose.x-Math.sin(a)*forward+Math.cos(a)*right,pose.z-Math.cos(a)*forward-Math.sin(a)*right))
  dirty=true
 }
 if(dirty)draw()
 requestAnimationFrame(tick)
}
function step(n){moveTo(pose.x-1.6*n*Math.sin(pose.yaw),pose.z-1.6*n*Math.cos(pose.yaw))}
function turnBy(n){moveTo(pose.x,pose.z,pose.yaw-n*pi/4,pose.pitch)}
function zoomBy(n){flight=null;pose.zoom=clamp(pose.zoom*n,.76,3.8);dirty=true}
function tour(){
 if(!stage.hidden)return true
 try{if(!ready)createRoom()}catch(e){console.error(e);directory(true);return false}
 stage.hidden=false;$('main').inert=true;document.body.style.overflow='hidden';resize()
 $('#hint').hidden=false;clearTimeout(tour.timer);tour.timer=setTimeout(()=>$('#hint').hidden=true,6800)
 $('.topbar .close').focus();tick(performance.now());return true
}
function leave(){
 stage.hidden=true;keys.clear();flight=drag=null;$('main').inert=false;document.body.style.overflow='';$('.gold').focus()
}
function locate(i){
 const p=exhibits.find(e=>e.toy===i),s=scenes.find(s=>s.file===p?.scene)
 modal.close();if(s&&tour())approach(s)
}
function directory(fallback=false){
 const list=rooms.map((name,r)=>'<h3>'+name+'</h3><div class="rooms">'+scenes.slice(r*6,r*6+6).map(s=>'<button onclick="'+(fallback?'full':'go')+'('+s.id+')"><img src="'+s.path+'" alt="">'+s.name+'</button>').join('')+'</div>').join('')
 show('Витрины', (fallback?'<p>Браузер не смог открыть 3D-зал. Доступны полные виды витрин и видео.</p>':'<p>Выберите витрину, чтобы подойти к ней.</p>')+list)
}
function go(i){modal.close();approach(scenes[i])}
function full(i){
 const s=scenes[i]
 const pins=s.pins.map(p=>'<button class="pin" aria-label="'+toys[p.toy][1]+'" onclick="detail('+p.toy+')" style="left:'+100*p.x+'%;top:'+100*p.y+'%">+</button>').join('')
 show(s.name,'<div class="pan"><img src="'+s.path+'" alt="'+s.name+'">'+pins+'</div><div class="options">'+(s.clip?'<button onclick="movie('+i+')">▶ Видео</button>':'')+s.pins.map(p=>'<button onclick="detail('+p.toy+')">'+toys[p.toy][1]+'</button>').join('')+'<button onclick="directory(stage.hidden)">Все витрины</button></div>')
 $('.pan img').onclick=e=>{
  const pin=s.pins.find(p=>Math.abs(p.x-e.offsetX/e.target.width)<p.rx&&Math.abs(p.y-e.offsetY/e.target.height)<p.ry)
  if(pin)detail(pin.toy)
 }
}
function movie(i){
 $('article').innerHTML='<video controls playsinline muted autoplay aria-label="'+scenes[i].name+'" src="tour/'+scenes[i].file+'.mp4"></video>'
}
function help(){
 show('Как ходить по музею','<p>Нажмите на пол или на стрелку, чтобы пройти вперёд. Потяните экран для обзора. На клавиатуре используйте WASD для ходьбы и стрелки для поворота и движения.</p><p>План показывает ваше положение. Нажмите на нужное место или выберите витрину в меню. Залы соединены проходом посередине.</p><p>Нажмите на витрину, чтобы подойти. Повторный клик откроет весь снимок и доступное видео. Золотые плюсы открывают истории кукол.</p><button class="visit" onclick="about()">О музее</button>')
}
inspect.onclick=()=>{if(closest)full(closest.id)}
map.onclick=e=>{
 const x=(e.offsetX/map.clientWidth*300-150)/24,z=(e.offsetY/map.clientHeight*510-255)/24
 const s=scenes.find(s=>Math.hypot(s.x-x,s.z-z)<1.32)
 if(s)approach(s);else moveTo(x,z)
}
view.onpointerdown=e=>{
 if(e.target!==gl.domElement)return
 flight=null;drag={x:e.clientX,y:e.clientY,a:pose.yaw,p:pose.pitch};view.setPointerCapture(e.pointerId)
}
view.onpointermove=e=>{
 if(!drag)return
 const scale=1.6/Math.max(500,innerWidth)/pose.zoom
 pose.yaw=drag.a+(e.clientX-drag.x)*scale;pose.pitch=clamp(drag.p+(e.clientY-drag.y)*scale,-1.23,1.1);dirty=true
}
view.onpointercancel=()=>drag=null
view.onpointerup=e=>{
 if(!drag)return
 const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6;drag=null
 if(!click)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 const hit=ray.intersectObjects(faces,false).find(a=>visible(a.point))
 if(hit){
  const s=hit.object.userData.scene
  const p=s.pins.find(p=>Math.abs(p.x-hit.uv.x)<p.rx&&Math.abs(p.y-1+hit.uv.y)<p.ry)
  if(p)detail(p.toy)
  else if(closest===s&&hit.distance<4.4)full(s.id)
  else approach(s)
 }else if(ray.ray.direction.y<-.01){
  const v=ray.ray.at(-1.53/ray.ray.direction.y,new THREE.Vector3())
  moveTo(v.x,v.z)
 }
}
view.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0015))}
window.addEventListener('keydown',e=>{
 if(stage.hidden||modal.open)return
 if(e.key==='Escape'){leave();return}
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
  e.preventDefault();keys.add(e.code);flight=null;$('#hint').hidden=true
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('resize',resize)
modal.addEventListener('close',()=>{if($('video'))$('article').replaceChildren()})
