'use strict'
// Each run goes from left to right as seen from the aisle. Ends shared by
// neighbouring sweeps are trimmed in source coordinates, before projection.
const PI=Math.PI,clip=(n,a,b)=>Math.max(a,Math.min(b,n)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const gallery=$('#tour'),stage=$('#stage'),map=$('#map'),marks=$('#markers')
const photos=[],surfaces=[],hot=[],steps=[],keys=new Set(),touches=new Map()
const room={left:-5,right:5,near:-6.5,far:7}
const island={left:-.65,right:1.28,near:-2.39,far:4.48}
const position={x:-1.95,z:-2.35,yaw:-.289,pitch:-.11,zoom:1}
const eye=1.43
let gl,world,cam,ray,frame=0,last=0,motion=null,dirty=true,drag=null,closest=null,overview=false
const originals=new Set('armour entrance fans fantasy festival hall porcelain portraits royal wood writers'.split(' '))
const url=key=>originals.has(key)?'lens/':['gate','snow','birds','horses','hall'].includes(key)?'media/':['japan','festival','samurai','spirit','luck','tales','knights','dolls'].includes(key)?'tour/':'route/'
function run(x,z,r,items){
 const a=PI*r/2
 for(const [key,name,width,lo=0,hi=1,bottom=.35,top=2.49] of items){
  const u=Math.cos(a),v=-Math.sin(a)
  const p={key,name,a,width,lo,hi,bottom,top,x:x+u*width/2,z:z+v*width/2,u,v,nx:-v,nz:u,
   src:url(key)+key+'.jpg',pins:exhibits.filter(e=>e.scene===key)}
  photos.push(p);x+=u*width;z+=v*width
 }
}
run(-5,-6.5,0,[
 ['festival','Праздник кукол',3.04,0,.808,.25,2.57],
 ['gate','Ворота тории',3.42,0,.875,0,2.81],
 ['armour','Самурайские доспехи',1.86,0,1,.34,2.37],
 ['samurai','Самураи',1.68,.15,.715,.34,2.37]])
run(5,-6.5,-1,[
 ['spirit','Лиса Кицунэ',3.44,0,.934,.47,2.19],
 ['kappa','Каппа и талисманы',2.16,.037,.623,.47,2.19],
 ['luck','Кошки и тануки',3.22,.022,.933,.36,2.24],
 ['catshelf','Кокэси',3.1,.145,.995,.25,2.36],
 ['porcelain','Мастерская росписи',1.58,0,1,.16,2.44]])
run(5,7,2,[
 ['wood','Сказочная башня',1.92,0,1,.12,2.4],
 ['portraits','Портреты и Страна чудес',2.45,0,1,.12,2.4],
 ['hall','Куклы у арочного окна',1.64,0,1,0,2.96],
 ['writers','Сказки у фонаря',2.25,0,1,.08,2.4],
 ['snow','Снежный город',1.74,0,1,.03,2.56]])
run(-5,7,1,[
 ['birds','Хозяин птиц',2.4,0,1,.36,2.33],
 ['horses','Монгольские сказки',2.55,0,1,.32,2.31],
 ['entrance','Куклы в народных костюмах',1.83,0,1,.16,2.39],
 ['japan','Японские легенды',4.54,.013,.969,.49,2.26],
 ['fans','Японские миниатюры',2.18,0,1,.25,2.57]])
run(-.65,-2.39,-1,[
 ['tales','Сказки Гауфа',2.88,0,.812,.48,2.05],
 ['royal','Герои европейских сказок',1.69,0,1,.17,2.05],
 ['knights','Рыцари и королевы',2.3,.22,.995,.43,2.05]])
run(-.65,4.48,0,[['dolls','Авторские куклы',1.93,0,.956,.62,2.05]])
run(1.28,4.48,1,[
 ['fantasy','Герои детских книг',2.08,0,1,.5,2.05],
 ['steamwide','Русский стимпанк',1.99,.05,1,.35,2.05],
 ['gnomes','Оркестр гномов',2.8,0,1,.53,2.05]])
run(1.28,-2.39,2,[['musicians','Бременские музыканты',1.93,0,1,0,2.05]])
const byKey=k=>photos.find(p=>p.key===k)
const point=(p,t=0,d=0)=>({x:p.x+p.u*t+p.nx*d,z:p.z+p.v*t+p.nz*d})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function makeWorld(){
 const T=THREE
 gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 stage.append(gl.domElement)
 world=new T.Scene();world.background=new T.Color(0x171b1b)
 cam=new T.PerspectiveCamera(68,1,.024,48);ray=new T.Raycaster()
 const loader=new T.TextureLoader()
 function load(path){
  const t=loader.load(window.localSpace?.[path.split('?')[0]]||path,()=>{dirty=true})
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy())
  return t
 }
 function mat(color,map=null){return new T.MeshBasicMaterial({color,map})}
 const metal=mat(0x242123),trim=mat(0x625e56),wood=mat(0xc69e70,load('interior/grain.jpg'))
 const shade=mat(0x302a24),plaster=mat(0xddd4c8),white=mat(0xfaf5e9)
 function mesh(parent,g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
 }
 function box(parent,m,x,y,z,w,h,d){
  return mesh(parent,new T.BoxGeometry(w,h,d),m,x,y,z)
 }
 const floor=load('interior/floor.jpg')
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(3.2,4.3)
 const boards=mat(0xffffff,floor)
 boards.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <project_vertex>','site=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  shader.fragmentShader='varying vec3 site;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float outside=min(5.-abs(site.x),6.75-abs(site.z-.25));
   float centre=length(max(abs(site.xz-vec2(.315,1.045))-vec2(.965,3.435),vec2(0.)));
   float d=min(outside,centre);
   float pool=.15*cos(site.z*2.7+site.x*.43);
   outgoingLight*=.95+pool-.83*exp(-max(0.,d)*3.2);
   outgoingLight+=vec3(.09,.078,.067)*exp(-pow(abs(site.x+2.35),2.)*1.7);
   #include <opaque_fragment>`)
 }
 mesh(world,new T.PlaneGeometry(10.3,13.8),boards,0,0,.25).rotation.x=-PI/2
 box(world,metal,.315,2.065,1.045,1.96,.053,6.91)
 box(world,shade,.315,1,1.045,1.922,2,6.864)
 for(const sign of [-1,1]){
  const panel=box(world,mat(0xb7b6b4),sign*2.55,3.91,.25,5.75,.09,13.86)
  panel.rotation.z=-sign*.425
  for(let i=0;i<30;i++){
   const x=.08+i*.17
   box(world,matRoof(),sign*x,4.955-x*.452,.25,.058,.068,13.8).rotation.z=panel.rotation.z
  }
  for(const z of [-6.4,-3.15,.1,3.35,6.6])box(world,trim,sign*2.55,3.73,z,5.76,.14,.12).rotation.z=panel.rotation.z
  for(const x of [1.32,3.74]){
   box(world,trim,sign*x,4.67-x*.452,.25,.16,.07,13.5)
   box(world,white,sign*x,4.63-x*.452,.25,.117,.013,13.5)
  }
  box(world,plaster,0,3.18,.25+sign*6.79,10.4,4,.066)
  box(world,metal,sign*2.6,3.48,.25,.043,.045,13.5)
  for(let j=0;j<10;j++){
   const z=-6+j*1.36
   box(world,trim,sign*2.6,3.72,z,.015,.48,.015)
   mesh(world,new T.CylinderGeometry(.065,.078,.159,16),metal,sign*2.6,3.38,z)
   mesh(world,new T.CylinderGeometry(.069,.07,.009,16),white,sign*2.6,3.296,z)
  }
 }
 function matRoof(){return mat(0x858585)}
 for(const p of photos){
  const g=new T.Group();world.add(g);g.position.set(p.x,0,p.z);g.rotation.y=p.a
  const w=p.width,h=p.top-p.bottom
  const data=atob(depthAtlas[p.key]),geom=new T.PlaneGeometry(w,h,159,111)
  const a=geom.attributes.position,uv=geom.attributes.uv
  // Depth varies continuously across each exposure. Fade at shared seams.
  const gate=p.key==='gate',meters=gate?.082:.15
  for(let i=0;i<a.count;i++){
   const u=uv.getX(i),v=uv.getY(i),f=p.lo+(p.hi-p.lo)*u
   uv.setX(i,gate?u:f)
   const z=data.charCodeAt(Math.round((1-v)*111)*160+Math.round(f*159))/255
   const weight=clip(Math.min(u,1-u,v,1-v)*18,0,1)
   a.setZ(i,z*meters*weight)
  }
  geom.computeBoundingSphere()
  const t=load(gate?'space/recess.jpg':'space/'+p.key+'.jpg?v=10'),m=mat(0xffffff,t)
  p.mesh=mesh(g,geom,m,0,p.bottom+h/2,0)
  p.mesh.userData.photo=p;p.preview=t;surfaces.push(p.mesh)
  if(gate){
   const image=mat(0xffffff,load('space/foreground.png'))
   image.alphaTest=.45
   // The foreground and rear projection coincide at the reference viewpoint.
   const layer=mesh(g,new T.PlaneGeometry(w*.946,h*.946),image,0,h*.473,.258)
   layer.userData.photo=p;surfaces.push(layer)
   const spot=document.createElement('canvas');spot.width=spot.height=128
   const c=spot.getContext('2d'),gr=c.createRadialGradient(64,64,0,64,64,64)
   gr.addColorStop(0,'#000000b5');gr.addColorStop(1,'#00000000');c.fillStyle=gr;c.fillRect(0,0,128,128)
   for(const x of [-1.12,1.14])mesh(g,new T.PlaneGeometry(1.63,.98),new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false}),x,.012,.274).rotation.x=-PI/2
  }
  if(p.bottom>0){
   box(g,wood,0,p.bottom*.5,-.026,w,p.bottom,.052)
   box(g,metal,0,.038,.007,w,.076,.025)
   box(g,metal,0,p.bottom,.008,w,.019,.042)
   box(g,trim,0,p.bottom+.009,.03,w,.003,.008)
  }
  if(!gate&&p.key!=='hall'){

   box(g,metal,0,p.top+.018,.081,w,.048,.207)
   box(g,trim,0,p.top+.035,.188,w,.011,.014)
   box(g,white,0,p.top-.009,.126,w-.08,.007,.041)
   box(g,metal,0,p.bottom-.009,.087,w,.031,.205)
   if(p.bottom>.11)box(g,wood,0,p.bottom*.49,.067,w,p.bottom*.94,.184)
   for(const j of [-1,1]){
    box(g,metal,j*(w*.5-.013),p.top*.5,.176,.023,p.top,.026)
    box(g,trim,j*(w*.5-.018),p.top*.5,.191,.003,p.top,.002)
   }
   const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec3 wp;varying vec3 n;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`varying vec3 wp;varying vec3 n;void main(){vec3 v=normalize(cameraPosition-wp); vec3 r=reflect(-v,normalize(n));float rail=abs(fract((wp.x+wp.z+r.x*2.+r.z*2.)/2.5)-.5);float a=pow(1.-abs(dot(v,normalize(n))),3.);float shine=1.-smoothstep(.0,.038,rail);gl_FragColor=vec4(.8,.884,.92,.012+.11*a+.044*shine);}`})
   mesh(g,new T.PlaneGeometry(w,h),glass,0,p.bottom+h/2,.172)
  }
  if(p.top>2.05){
   box(g,plaster,0,(p.top+3.1)/2,-.019,w,3.1-p.top,.038)
  }
  for(const k of [-1,1])box(g,metal,k*(w/2-.006),p.top/2,.006,.014,p.top,.025)
  for(const pin of p.pins){
   const u=(pin.x-p.lo)/(p.hi-p.lo)
   const local=point(p,(u-.5)*w,gate?.27:meters*.68)
   const b=document.createElement('button');b.className='pin';b.textContent='+';b.title=toys[pin.toy][1];b.setAttribute('aria-label',b.title)
   b.onclick=()=>detail(pin.toy);marks.append(b)
   hot.push({p,pin,b,pos:new T.Vector3(local.x,p.top-h*pin.y,local.z)})
  }
 }
 for(const [x,z] of [[-3.1,-4.58],[.18,-4.58],[3.07,-4.58],[3.14,-1.34],[3.14,1.59],[3.14,4.17],[2.43,5.75],[.14,5.72],[-2.8,5.7],[-2.82,3.28],[-2.82,1.04],[-2.82,-1.53]]){
  const b=document.createElement('button');b.className='pathDot';b.setAttribute('aria-label','Перейти сюда')
  b.innerHTML='<svg viewBox="0 0 42 23"><path d="M5 18L21 5L37 18"/></svg>'
  b.onclick=()=>walk({x,z});marks.append(b)
  steps.push({b,pos:new T.Vector3(x,.033,z)})
 }
 resize()
}
// The visitor can stand anywhere in the aisle. For longer moves a visibility
// graph routes the camera around the four corners of the central display.
const margin=.49,obstacle={x0:island.left-margin,x1:island.right+margin,z0:island.near-margin,z1:island.far+margin}
function legal(x,z){
 const p={x:clip(x,room.left+margin,room.right-margin),z:clip(z,room.near+margin,room.far-margin)}
 const {x0,x1,z0,z1}=obstacle
 if(p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1){
  const ds=[p.x-x0,x1-p.x,p.z-z0,z1-p.z]
  const side=ds.indexOf(Math.min(...ds))
  if(side<2)p.x=side?x1:x0
  else p.z=side===2?z0:z1
 }
 return p
}
function line(a,b,pad=.48){
 let lo=0,hi=1
 for(const [k,min,max] of [['x',island.left-pad,island.right+pad],['z',island.near-pad,island.far+pad]]){
  const v=b[k]-a[k]
  if(Math.abs(v)<1e-7){if(a[k]<min||a[k]>max)return true;continue}
  const i=(min-a[k])/v,j=(max-a[k])/v
  lo=Math.max(lo,Math.min(i,j));hi=Math.min(hi,Math.max(i,j))
  if(lo>hi)return true
 }
 return false
}
function pathTo(dest){
 const nodes=[position,dest]
 for(const x of [obstacle.x0-.07,obstacle.x1+.07])for(const z of [obstacle.z0-.07,obstacle.z1+.07])nodes.push({x,z})
 const cost=nodes.map(()=>Infinity),prev=[],done=new Set()
 cost[0]=0
 for(;;){
  let j=-1
  for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(j<0||cost[i]<cost[j]))j=i
  if(j<0||!isFinite(cost[j]))return []
  if(j===1)break
  done.add(j)
  for(const [i,p] of nodes.entries()){
   const c=cost[j]+dist(nodes[j],p)
   if(c<cost[i]&&line(nodes[j],p)){cost[i]=c;prev[i]=j}
  }
 }
 const list=[]
 for(let i=1;i;i=prev[i])list.unshift(nodes[i])
 return list
}
const look=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
function sidestep(n){
 const {x,z,yaw,pitch}=position
 const end=legal(x+1.49*n*Math.cos(yaw),z-1.49*n*Math.sin(yaw))
 if(dist(position,end)<.24||!line(position,end))turn(-n)
 else walk(end,yaw,pitch)
}
function active(){dirty=true;$('#coach').hidden=true}
function walk(dest,yaw=null,pitch=-.12,zoom=1){
 active()
 const path=pathTo(legal(dest.x,dest.z))
 function advance(){
  if(!path.length){motion=null;return}
  const p=path.shift(),start={...position},distance=dist(start,p)
  const target=path.length?look(start,p):yaw??(distance>.2?look(start,p):start.yaw)
  const turn=angle(target-start.yaw)
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:clip(distance*339+Math.abs(turn)*178,355,2640)
  motion={start,p,turn,pitch:path.length?-.15:pitch,zoom:path.length?1:zoom,time:performance.now(),duration,advance}
 }
 advance()
}
function placeFor(p,u=.5){
 const depth=clip(p.width*(innerWidth<innerHeight?.84:.57),1.47,2.04)
 return point(p,(u-.5)*p.width,depth)
}
function visitPhoto(p,u=.5,v=.5,detail=false){
 modal.close()
 if(!tour())return
 const target=point(p,(u-.5)*p.width),dest=placeFor(p,u)
 const d=legal(dest.x,dest.z)
 const pitch=Math.atan2(p.top-(p.top-p.bottom)*v-eye,Math.max(.5,dist(d,target)))
 walk(d,look(d,target),pitch,detail?1.49:1)
}
function focusExhibit(i){
 const pin=exhibits.find(e=>e.toy===i),p=byKey(pin.scene)
 visitPhoto(p,(pin.x-p.lo)/(p.hi-p.lo),pin.y,true)
}
function zoom(k){motion=null;position.zoom=clip(position.zoom*k,.77,3.8);active()}
function step(n){
 const {x,z,yaw,pitch}=position
 for(let d=1.28;d>.06;d-=.08){
  const q=legal(x-n*d*Math.sin(yaw),z-n*d*Math.cos(yaw))
  if(line(position,q)){walk(q,yaw,pitch);return}
 }
}
function turn(n){walk(position,position.yaw+n*PI/3,position.pitch,position.zoom)}
function resize(){
 if(!gl||gallery.hidden)return
 gl.setSize(innerWidth,innerHeight);gl.setPixelRatio(Math.min(1.7,devicePixelRatio))
 cam.aspect=innerWidth/innerHeight;dirty=true
}
function drawMap(el){
 const c=el.getContext('2d'),k=el.width/12
 c.save();c.setTransform(k,0,0,k,el.width/2,el.height/2-.25*k)
 c.clearRect(-6,-9,12,18)
 c.fillStyle='#20383d';c.fillRect(-5,-6.5,10,13.5)
 c.fillStyle='#091a20';c.fillRect(island.left,island.near,1.93,6.87)
 for(const p of photos){
  c.save();c.translate(p.x,p.z);c.rotate(-p.a)
  c.fillStyle=closest===p?'#ffd27d':p.key==='gate'?'#d56850':'#8fb4b1'
  c.fillRect(-p.width*.5+.036,-.16,p.width-.072,.32)
  if(p.pins.length){
   c.fillStyle='#f9d789';c.beginPath();c.arc(0,.27,.112,0,PI*2);c.fill()
  }
  c.restore()
 }
 c.translate(position.x,position.z);c.rotate(-position.yaw)
 c.fillStyle='#ffdf8969';c.beginPath();c.moveTo(0,0);c.arc(0,0,1.97,-2.16,-.98);c.fill()
 c.fillStyle='#ffe0a2';c.beginPath();c.arc(0,0,.26,0,2*PI);c.fill();c.restore()
}
function mapTap(e){
 const el=e.currentTarget,b=el.getBoundingClientRect()
 const x=((e.clientX-b.left)/b.width-.5)*12,z=((e.clientY-b.top)/b.height-.5)*16.2+.25
 const p=photos.find(p=>{
  const dx=x-p.x,dz=z-p.z
  return Math.abs(dx*p.u+dz*p.v)<p.width/2&&Math.abs(dx*p.nx+dz*p.nz)<.55
 })
 modal.close()
 if(p)visitPhoto(p)
 else walk({x,z})
}
map.onclick=mapTap
// Keep high-resolution photographs only for nearby exposures.
const detailMaps=new Map()
function refine(){
 const near=photos.filter(p=>p.key!=='gate'&&dist(position,p)<4.4&&
 (position.x-p.x)*p.nx+(position.z-p.z)*p.nz>.05).sort((a,b)=>dist(position,a)-dist(position,b)).slice(0,4)
 if(closest&&closest.key!=='gate'&&!near.includes(closest))near.push(closest)
 for(const [p,t] of detailMaps){
  if(near.includes(p)||dist(p,position)<4.6&&detailMaps.size<6)continue
  p.mesh.material.map=p.preview;t.dispose();detailMaps.delete(p)
 }
 for(const p of near){
  if(detailMaps.has(p))continue
  const t=new THREE.TextureLoader().load(window.localSpace?.[p.src]||p.src,tex=>{
   if(detailMaps.get(p)!==tex)return
   tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=6
   p.mesh.material.map=tex;dirty=true
  })
  detailMaps.set(p,t)
 }
}
const center=new THREE.Vector2()
function draw(){
 const {x,z,yaw,pitch,zoom}=position
 cam.position.set(x,eye,z);cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.fov=cam.aspect<.82?79:66;cam.zoom=zoom;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 gl.render(world,cam)
 ray.setFromCamera(center,cam)
 closest=ray.intersectObjects(surfaces,false)[0]?.object.userData.photo
 $('#caption').textContent=closest?.name||''
 const shown=[]
 for(const m of [...hot,...steps]){
  const q=m.pos.clone().project(cam),d=cam.position.distanceTo(m.pos)
  const {p,b}=m,dx=m.pos.x-x,dz=m.pos.z-z
  const side=p?dx*p.nx+dz*p.nz:0
  const X=(q.x+1)*innerWidth/2,Y=(1-q.y)*innerHeight/2
  b.hidden=q.z>1||q.z<0||X<25||X>innerWidth-24||Y<72||Y>innerHeight-(p?100:64)||
   !line(position,m.pos,-.018)||(p?(side>-.21||d>5.05):(d<1.85||d>6.4||shown.some(s=>Math.hypot(s.X-X,s.Y-Y)<80)))
  if(!b.hidden){
   b.style.left=X+'px';b.style.top=Y+'px';shown.push({X,Y})
   if(!p)b.style.transform='scale('+clip(3.5/d,.66,1.15)+')'
  }
 }
 if(!motion)refine()
 drawMap(map);dirty=false
}
function update(now){
 if(gallery.hidden)return
 const dt=clip((now-last)/1000,0,.05);last=now
 if(!modal.open&&motion){
  const {p,start,turn,pitch,zoom,time,duration,advance}=motion
  const t=clip((now-time)/duration,0,1),k=t*t*(3-2*t)
  for(const a of ['x','z'])position[a]=start[a]+(p[a]-start[a])*k
  position.yaw=start.yaw+turn*k
  position.pitch=start.pitch+(pitch-start.pitch)*k
  position.zoom=start.zoom+(zoom-start.zoom)*k
  dirty=true
  if(t===1)advance()
 }
 if(!modal.open&&keys.size){
  const down=(...k)=>Number(k.some(a=>keys.has(a)))
  const forward=(down('KeyW','ArrowUp')-down('KeyS','ArrowDown'))*dt*2.15
  const side=(down('KeyD')-down('KeyA'))*dt*2.15
  const a=position.yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*1.52
  const {x,z}=position
  const q=legal(x-forward*Math.sin(a)+side*Math.cos(a),z-forward*Math.cos(a)-side*Math.sin(a))
  if(line(position,q))Object.assign(position,q)
  else if(line(position,{x:q.x,z}))position.x=q.x
  else if(line(position,{x,z:q.z}))position.z=q.z
  dirty=true
 }
 if(dirty)draw()
 frame=requestAnimationFrame(update)
}
function tour(){
 if(!gallery.hidden)return true
 gallery.hidden=false
 try{if(!gl)makeWorld()}catch(err){
  gallery.hidden=true;console.error(err);show('Прогулка','<p>Для прогулки нужен браузер с поддержкой WebGL.</p><button class="visit" onclick="collection()">Экспонаты</button>');return false
 }
 $('main').inert=true;document.body.style.overflow='hidden';resize()
 update(performance.now())
 setTimeout(()=>$('#coach').hidden=true,5400)
 return true
}
function leave(){
 gallery.hidden=true;cancelAnimationFrame(frame);keys.clear();touches.clear();motion=drag=null
 $('main').inert=false;document.body.style.overflow=''
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 $('.intro .gold').focus()
}
function directory(){
 show('План музея','<p>Нажмите на место на плане или выберите витрину. Золотые точки отмечают игрушки с описаниями.</p><div class="atlas"><canvas id="bigMap" width="600" height="810"></canvas><div class="catalogue">'+photos.map((p,i)=>'<button onclick="visitPhoto(photos['+i+'])"><img loading="lazy" src="space/'+p.key+'.jpg?v=10" alt="">'+p.name+'</button>').join('')+'</div>')
 const el=$('#bigMap');drawMap(el);el.onclick=mapTap
}
function help(){
 show('Как гулять','<p>Потяните изображение, чтобы посмотреть вокруг. Нажмите на пол или стрелку, чтобы пройти. Нажмите на витрину, чтобы подойти к ней.</p><p>Золотые метки открывают описания. Приближайте детали колёсиком или двумя пальцами. С клавиатуры можно идти клавишами WASD и поворачиваться стрелками.</p><button class="gold" onclick="directory()">План музея</button>')
}
stage.onpointerdown=e=>{
 active();motion=null
 stage.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,[e.clientX,e.clientY])
 drag=touches.size===1?{x:e.clientX,y:e.clientY,a:position.yaw,p:position.pitch}:null
}
stage.onpointermove=e=>{
 const prev=touches.get(e.pointerId)
 if(!prev)return
 const x=e.clientX,y=e.clientY
 touches.set(e.pointerId,[x,y])
 if(touches.size===2){
  const [u,v]=[...touches].find(([k])=>k!==e.pointerId)[1]
  zoom(Math.hypot(u-x,v-y)/Math.max(1,Math.hypot(u-prev[0],v-prev[1])));return
 }
 if(!drag)return
 const scale=2.2/(position.zoom*Math.max(420,innerWidth))
 position.yaw=drag.a+(x-drag.x)*scale;position.pitch=clip(drag.p+(y-drag.y)*scale,-1.23,.89)
 dirty=true
}
stage.onpointercancel=e=>{touches.delete(e.pointerId);drag=null}
stage.onpointerup=e=>{
 touches.delete(e.pointerId)
 const click=drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6
 drag=null
 if(!click)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 const hit=ray.intersectObjects(surfaces,false)[0]
 if(hit){
  const p=hit.object.userData.photo
  const px=p.key==='gate'?hit.uv.x*p.hi:hit.uv.x
  const pin=p.pins.find(k=>Math.abs(k.x-px)<k.rx&&Math.abs(1-k.y-hit.uv.y)<k.ry)
  if(pin){detail(pin.toy);return}
  visitPhoto(p,(px-p.lo)/(p.hi-p.lo),1-hit.uv.y,hit.distance<2)
 }else if(ray.ray.direction.y<-.01){
  const p=ray.ray.at(-eye/ray.ray.direction.y,new THREE.Vector3())
  walk(p)
 }
}
stage.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.00125))}
window.addEventListener('keydown',e=>{
 if(gallery.hidden||modal.open)return
 if(e.key==='Escape'){leave();return}
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
  e.preventDefault();motion=null;keys.add(e.code);active()
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('resize',resize)
if(location.hash){
 const target=byKey(location.hash.replace(/^#panorama-/,''))
 if(tour()&&target)visitPhoto(target)
}
