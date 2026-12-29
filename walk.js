'use strict'
const stage=$('#tour'),view=$('#view'),map=$('#map'),spots=$('#spots'),inspect=$('#inspect')
const rooms=['Японская коллекция','Сказки и фантазии']
const pi=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const pose={x:0,z:9.55,yaw:-.16,pitch:-.08,zoom:1}
const layout=[
 [-2.26,7.85,1],[-2.26,5.1,1],[-2.26,2.35,1],[2.26,2.35,-1],[2.26,5.1,-1],[2.26,7.85,-1],
 [-2.26,-2.35,1],[-2.26,-5.1,1],[-2.26,-7.85,1],[2.26,-7.85,-1],[2.26,-5.1,-1],[2.26,-2.35,-1]
]
const models=[],tags=[],hideBehind=[],openDisplays=[]
for(const s of scenes){
 const [x,z,r]=layout[s.id],a=r*pi/2
 const w=1.94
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
   c.fillStyle='hsl('+(25+rnd()*9)+' 10% '+(39+rnd()*13)+'%)';c.fillRect(x+1,y+1,b-2,62)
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
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(3,6)
 const ground=plane(space,new T.MeshLambertMaterial({map:floor}),0,0,0,10.5,20.8);ground.rotation.x=-pi/2
 const plaster=lit(0xe4dbce),rib=lit(0xdce1df),iron=lit(0x24272b)
 const fill=new T.DirectionalLight(0xfffdfa,1.08);fill.position.set(-5,3,-4);space.add(fill)
 const strip=pure(0xfff9e3)
 const pendant=texture(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fffadaaf');g.addColorStop(.21,'#ffecb247');g.addColorStop(1,'#ffeeaa00');c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 function glow(parent,x,y,z,w){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:pendant,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.scale.set(w,w,1);sprite.position.set(x,y,z);parent.add(sprite)
 }
 for(const d of [-1,1]){
  box(space,plaster,d*5.25,1.55,0,.1,3.1,20.8)
  box(space,plaster,0,2.77,d*10.35,10.6,5.54,.1)
  box(space,iron,d*5.17,.085,0,.09,.17,20.8)
  box(space,rib,d*2.64,4.24,0,5.96,.14,20.8).rotation.z=-d*.447
  for(let z=-10;z<=10;z+=.52)box(space,rib,d*2.64,4.135,z,5.96,.096,.065).rotation.z=-d*.447
  box(space,iron,d*2.15,3.78,0,.043,.058,20.7)
  for(let z=-9;z<=9;z+=1.5){
   const lamp=mesh(space,new T.CylinderGeometry(.064,.08,.182,12),rib,d*2.15,3.66,z,1,1,1);lamp.rotation.z=d*.22
   mesh(space,new T.CylinderGeometry(.065,.065,.016,12),strip,d*2.17,3.571,z,1,1,1)
   glow(space,d*2.17,3.55,z,.43)
  }
  for(const z of [-8,-4,0,4,8]){
   box(space,rib,2.62*d,4.07,z,6,.24,.155).rotation.z=-d*.447
   box(space,cream,d*5.12,1.52,z,.155,3.04,.18)
   box(space,iron,2.15*d,4.03,z,.026,.55,.026)
  }
  for(const z of [-8,-4,4,8]){
   box(space,cream,d*5.075,1.756,z+1,.18,1.64,1.51)
   box(space,pure(0xfff9e8),d*4.97,1.75,z+1,.02,1.49,1.37)
   for(let j=0;j<21;j++)box(space,rib,d*4.95,1.051+j*.07,z+1,.043,.022,1.392)
   box(space,rib,d*5,.457,z+1,.22,.59,1.32)
   for(let i=0;i<17;i++)box(space,cream,d*4.87,.457,z+.41+i*.074,.064,.56,.035)
  }
  const end=new T.Group();space.add(end);end.rotation.y=d>0?pi:0
  box(end,oak,0,1.127,-10.258,1.8,2.254,.096)
  for(const k of [-1,1]){
   box(end,cream,k*.437,1.234,-10.193,.8,1.94,.04)
   box(end,iron,k*.093,1.06,-10.14,.043,.33,.072)
   box(end,rib,k*2.947,1.62,-10.16,1.93,2.46,.096)
   sign(end,k<0?'Сказки на все времена':'Музей авторских кукол',k*2.947,1.62,-10.09,1.86,.47,'#ece8dc','#403832')
  }
  sign(end,d>0?rooms[0]:rooms[1],0,2.67,-10.12,3,.46,'#fff5d9','#352819')
 }
 // Hanging blue carp and paper lanterns underneath the pitched roof.
 const carp=texture(1024,256,(c,w,h)=>{
  c.beginPath();c.moveTo(6,12);c.quadraticCurveTo(610,8,868,75);c.lineTo(1024,8);c.lineTo(963,125);c.lineTo(1024,247);c.lineTo(868,182);c.quadraticCurveTo(582,250,6,244);c.closePath();c.clip()
  c.fillStyle='#153e89';c.fillRect(0,0,w,h);c.lineWidth=7;c.strokeStyle='#b9daef'
  for(let i=0;i<12;i++)for(let j=-1;j<5;j++){c.beginPath();c.arc(211+i*61,j*79+(i%2)*39,43,-1.34,1.34);c.stroke()}
  for(const [r,col] of [[61,'#fff6de'],[48,'#ec462b'],[36,'#fff'],[29,'#142339'],[9,'white']]){c.beginPath();c.arc(108,105,r,0,2*pi);c.fillStyle=col;c.fill()}
  c.fillStyle='#e2523d';c.fillRect(0,0,24,h)
 })
 const flag=new T.MeshBasicMaterial({map:carp,side:T.DoubleSide,transparent:true,alphaTest:.5})
 for(const z of [-6.4,2.15,7.35]){
  plane(space,flag,0,3.62,z,3.63,.88).rotation.z=.055
  for(let x of [-1.52,1.52])box(space,iron,x,4.42,z,.007,1.16,.007)
 }
 for(let z=-9;z<10;z+=3.8){
  box(space,iron,0,4.55,z,.009,1.45,.009)
  mesh(space,new T.SphereGeometry(.21,16,12),strip,0,3.96,z,1,1.14,1);glow(space,0,3.9,z,1.32)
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
  const plinth=new T.Group();space.add(plinth);plinth.position.set(i*2.94,0,.13)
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
 // The originals remain in the reference viewer. Every shelf holds solid, independently selectable objects.
 const glass=new T.MeshPhysicalMaterial({color:0xb6dfeb,roughness:.17,metalness:.06,transparent:true,opacity:.068,depthWrite:false,side:T.DoubleSide})
 const shelf=new T.MeshBasicMaterial({color:0x9fd9d6,transparent:true,opacity:.195,depthWrite:false,side:T.DoubleSide})
 const edging=lit(0x679c97),foot=lit(0x302a29),porcelain=lit(0xf2eee3)
 const modelMat=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x252328})
 // Embossed hardback books sit behind the dolls on selected shelves.
 const library=[
 ['Сказки','Гауф'],['Сказки','Шарль Перро'],['Кот в сапогах','Шарль Перро'],
 ['Андерсен','Сказки'],['Гадкий утёнок','Андерсен'],['Дюймовочка','Андерсен'],
 ['Стойкий','оловянный солдатик'],['Ловец','снежных крыс'],['Сказки','народов мира']
 ]
 const jackets=library.map(([a,b],i)=>photo(texture(256,384,(g,w,h)=>{
  g.fillStyle=['#294761','#862f31','#89562f','#2a605b','#603859'][i%5];g.fillRect(0,0,w,h)
  g.fillStyle='#ffdc96';g.strokeStyle=g.fillStyle
  g.lineWidth=2;g.strokeRect(10,10,w-20,h-20);g.strokeRect(15,15,w-30,h-30)
  g.textAlign='center';g.font='italic 29px Georgia';g.fillText(a,128,87,212)
  g.font='20px Georgia';g.fillText(b,128,120,207)
  g.beginPath();g.ellipse(128,235,74,85,0,0,pi*2);g.stroke()
  g.font='90px Georgia';g.fillText(['♜','♞','♛','♝','✧'][i%5],128,262)
  g.font='20px Georgia';g.fillText('✦     ✦     ✦',128,357)
 })))
 function book(parent,id,x,y){
  const g=new T.Group();parent.add(g);hideBehind.push({obj:g,s:parent.userData.s});g.position.set(x,y,-.273);g.rotation.y=x*-.33
  box(g,oak,0,.259,0,.35,.518,.059);box(g,porcelain,0,.26,.004,.344,.506,.053)
  plane(g,jackets[id],0,.259,.033,.35,.519)
 }
 const sheen=new T.MeshBasicMaterial({map:texture(512,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,445,173)
  for(const [k,v] of [[0,.09],[.12,.035],[.121,.12],[.19,.015],[.52,0],[.8,.035],[.801,.094],[.883,0],[1,.09]])grad.addColorStop(k,'rgba(239,251,255,'+v+')')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
 }),transparent:true,side:T.DoubleSide,depthWrite:false})
 const sheet=photo(texture(256,385,(c,w,h)=>{
  c.fillStyle='#fffef5';c.fillRect(0,0,w,h);c.fillStyle='#292e33';c.font='bold 20px Arial';c.fillText('Музей кукол',22,42)
  for(let i=0;i<34;i++)if(i%9!==8)c.fillRect(21,67+8*i,i%9===7?146:210-(i%5)*7,2)
  c.fillStyle='#8c6255';c.fillRect(21,351,79,6)
 }))
 const themes=[
 [[14,9,23,11],[9,14,29],[12,11,13,23]],
 [[11,10,9,29],[10,9,10],[11,11,11,11,11]],
 [[6,23,6],[9,6,11],[13,12,23,13]],
 [[8,25,11,8],[25,8,25],[9,29,11,10]],
 [[11,6,9,23],[6,1,13],[12,9,11,23]],
 [[5,4,12,4],[12,5,4,11],[4,12,13,5,4]],
 [[15,18,22,28],[7,2,26],[28,22,15,7]],
 [[15,16,15],[16,18,16,15],[28,22,16]],
 [[22,15,28,18],[22,0,28],[26,18,24,13]],
 [[17,27,17],[27,17,27],[17,27,17]],
 [[19,24,19,24],[19,3,24],[28,19,24,19]],
 [[20,21,20],[21,20,21],[24,21,18,20]]
 ]
 function place(group,s,id,variant,x,y,z,h,angle,hero){
  const obj=new T.Mesh(sculpture(id,variant),modelMat)
  obj.position.set(x,y,z);obj.scale.setScalar(h);obj.rotation.y=angle
  obj.userData={id,variant,s,hero};group.add(obj);models.push(obj);s.items.push(obj)
  plane(group,shade,x,y+.002,z,h*.93,h*.67).rotation.x=-pi/2
  if(hero){
   const p=group.localToWorld(V3(x+.149,y+h*.35,z+.082))
   marker(p,toys[id][1],()=>examine(obj),s)
  }
 }
 const V3=(...args)=>new T.Vector3(...args)
 for(const s of scenes){
  s.items=[]
  let group=new T.Group();space.add(group);group.userData.s=s;group.position.set(s.x,0,s.z);group.rotation.y=s.a
  const w=s.w,open=[1,3,5].includes(s.id)
  const base=open?lit([,0xc02535,,0x128762,,0x29272b][s.id]):iron
  plane(group,shade,0,.008,0,w+1,.0+1.94).rotation.x=-pi/2
  box(group,foot,0,.121,0,w-.06,.24,.795)
  box(group,open?oak:iron,0,.255,0,w,.065,.85)
  if(!open){
   for(const a of [-1,1]){
    for(const k of [-1,1])box(group,iron,a*w/2,1.222,k*.402,.036,2.08,.036)
    plane(group,sheen,0,1.243,a*.403,w,1.958)
    plane(group,glass,a*w/2,1.243,0,.801,1.958).rotation.y=a*pi/2
   }
   for(const side of [-1,1]){
    box(group,iron,-.29,1.24,side*.405,.009,1.926,.012)
    box(group,brass,-.289,1.17,side*.411,.033,.08,.019)
    if(side===1)plane(group,sheet,.369,1.466,.407,.144,.222)
   }
   box(group,iron,0,2.241,0,w+.062,.086,.859)
   box(group,strip,0,2.191,.263,w-.08,.012,.097)
   for(const x of [-.78,0,.78])glow(group,x,2.178,.267,.28)
   box(group,iron,0,.287,0,w,.036,.854)
  }else{
   const veil=base.clone();veil.transparent=true;veil.opacity=.065;veil.depthWrite=false
   for(let r=0;r<3;r++){
    const block=box(group,base,0,.506+r*.245,-.145*r,w,.44+.49*r,.92-.29*r)
    block.userData.step=true;openDisplays.push({s,block,base,veil})
    box(group,base,0,.712+r*.49,.3-.3*r,w,.026,.316)
    for(const k of [-1,1])box(group,base,k*.956,.5+r*.245,.3-.3*r,.026,.42+.49*r,.029)
   }
  }
  const seen=new Set()
  for(let row=0;row<3;row++){
   const ids=themes[s.id][row],y=open?1.706-row*.49:1.55-row*.628
   if(s.id>=6&&s.id!==9){
    const id=s.id===10?7:s.id===11?8:((s.id-6)*3+row)%9
    book(group,id,row%2?-.31:.31,y+.01)
    if(s.id===6||s.id===8)book(group,(id+1)%9,row%2?.34:-.35,y+.01)
   }
   if(!open){
    box(group,shelf,0,y,0,w,.014,.789)
    for(const d of [-1,1])box(group,edging,0,y,d*.39,w,.01,.012)
   }
   for(let j=0;j<ids.length;j++){
    const id=ids[j],x=(j-(ids.length-1)/2)*(w-.13)/ids.length
    const hero=row===1&&s.pins.some(p=>p.toy===id)&&!seen.has(id)
    if(hero)seen.add(id)
    const v=hero?0:(s.id*3+row*2+j)%6
    const z=open?-.299+row*.296:(j%2===1?.098:-.018)
    const h=(open?.383:.49)*(hero?1.11:1-((j+row*3)%4)*.078)
    const pedestal=id===17||id===20||id===6?.138:.154
    mesh(group,new T.CylinderGeometry(pedestal,pedestal+.011,.025,20),j%2?foot:porcelain,x,y+.02,z,1,1,1)
    place(group,s,id,v,x,y+.034,z,h,((s.id+j*3+row)%5-2)*.17,hero)
    if(!open||row===2){
     const label=sign(group,designs[id],x,y+.052,open?.454:.329,.285,.081,'#fffbed','#24232a')
     label.rotation.x=-.3;label.userData.object=s.items.at(-1);tags.push(label)
    }
   }
  }
  for(let d of [-1,1]){
   const board=sign(group,(s.id+1)+'   '+s.name,0,open?.397:2.325,d*(open?.47:.42),1.12,.199,'#f9f9ee','#20232a')
   board.rotation.y=d<0?pi:0
  }
  const bounds=new T.Mesh(new T.BoxGeometry(w,open?2.16:2.29,.85),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}))
  bounds.position.set(0,1.15,0);bounds.userData.scene=s;group.add(bounds);faces.push(bounds)
 }
 for(let z of [-8,-5.15,-2.3,2.3,5.15,8])marker(V3(0,.035,z),'Пройти дальше',()=>moveTo(0,z))
 marker(V3(0,.04,0),'Пройти через проём',()=>moveTo(0,pose.z>0?-1.5:1.5))
 // Batch repeated structural details without changing the raycastable toys.
 space.updateMatrixWorld(true)
 const batches=new Map()
 space.traverse(o=>{
  if(o.parent?.parent!==space&&o.parent!==space)return
  if(o.userData.step||!o.isMesh||o.geometry!==geom||!o.material.visible||o.material.transparent)return
  if(!batches.has(o.material))batches.set(o.material,[])
  batches.get(o.material).push(o)
 })
 for(const [m,objects] of batches){
  if(objects.length<4)continue
  const bundle=new T.InstancedMesh(geom,m,objects.length)
  objects.forEach((o,j)=>{bundle.setMatrixAt(j,o.matrixWorld);o.removeFromParent()})
  space.add(bundle)
 }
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
 c.clearRect(0,0,300,510);c.save();c.translate(150,255);c.scale(23,23)
 c.strokeStyle='#c2baa4';c.lineWidth=.11;c.strokeRect(-5.2,-10.35,10.4,20.7)
 c.fillStyle='#cec4ab'
 for(let i of [-3.45,1.95])c.fillRect(i,-.14,1.5,.4)
 for(const s of scenes){
  c.save();c.translate(s.x,s.z);c.rotate(-s.a)
  c.fillStyle=s===closest?'#ffd27d':'#88a7a5';c.fillRect(-s.w/2,-.33,s.w,.66)
  c.restore()
 }
 c.translate(pose.x,pose.z);c.rotate(-pose.yaw)
 c.fillStyle='#ffdf8966';c.beginPath();c.moveTo(0,0);c.arc(0,0,2.45,-2.16,-.98);c.fill()
 c.fillStyle='#ffe0a2';c.beginPath();c.arc(0,0,.37,0,2*pi);c.fill();c.restore()
}
// Plan a walking route between the glass cases, including their back aisles.
const barriers=scenes.map(s=>({x:s.x,z:s.z,a:.61,b:1.13,s}))
for(let sign of [-1,1])barriers.push({x:sign*2.7,z:.19,a:.94,b:.66})
function crosses(from,to,r,margin=0){
 let lo=0,hi=1
 for(const [key,radius] of [['x',r.a+margin],['z',r.b+margin]]){
  const u=from[key]-r[key],v=to[key]-from[key]
  if(Math.abs(v)<.00001){if(Math.abs(u)>radius)return false;continue}
  const a=(-radius-u)/v,b=(radius-u)/v
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
  if(hi<lo)return false
 }
 return true
}
function visible(p,ignore){
 return !barriers.some(b=>b.s!==ignore&&crosses(pose,p,b,-.19))
}
const clear=(a,b)=>!barriers.some(r=>crosses(a,b,r))
function safe(x,z){
 const p={x:clamp(x,-4.88,4.88),z:clamp(z,-10,10)}
 for(let r of barriers){
  if(Math.abs(p.x-r.x)<=r.a&&Math.abs(p.z-r.z)<=r.b){
   if(r.a-Math.abs(p.x-r.x)<=r.b-Math.abs(p.z-r.z))p.x=r.x+Math.sign(p.x-r.x||1)*(r.a+.02)
   else p.z=r.z+Math.sign(p.z-r.z||1)*(r.b+.02)
  }
 }
 return p
}
function route(target){
 if(clear(pose,target))return [target]
 const nodes=[pose,target]
 for(let r of barriers)for(let a of [-1,1])for(let b of [-1,1]){
  const p={x:r.x+(r.a+.048)*a,z:r.z+(r.b+.048)*b}
  if(clear(p,p))nodes.push(p)
 }
 const costs=nodes.map(()=>Infinity),prev=[],done=new Set()
 costs[0]=0
 while(true){
  let j=-1
  for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(j<0||costs[i]<costs[j]))j=i
  if(j<0||!isFinite(costs[j]))return []
  if(j===1)break
  done.add(j)
  for(let i=0;i<nodes.length;i++)if(!done.has(i)){
   const a=nodes[i],b=nodes[j],cost=costs[j]+Math.hypot(a.x-b.x,a.z-b.z)
   if(cost<costs[i]&&clear(a,b)){costs[i]=cost;prev[i]=j}
  }
 }
 const list=[]
 for(let j=1;j;j=prev[j])list.unshift(nodes[j])
 return list
}
function draw(){
 const {x,z,yaw,pitch,zoom}=pose
 cam.position.set(x,1.53,z);cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.fov=(cam.aspect<.82?80:67);cam.zoom=zoom;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 for(const {s,block,base,veil} of openDisplays)block.material=(pose.x-s.x)*Math.sin(s.a)<-.28?veil:base
 for(const {obj,s} of hideBehind)obj.visible=(pose.x-s.x)*Math.sin(s.a)>-.09
 gl.render(space,cam)
 let best=Infinity;closest=null
 for(const s of scenes){
  let dx=s.x-x,dz=s.z-z,d=Math.hypot(dx,dz),a=Math.abs(wrap(Math.atan2(-dx,-dz)-yaw))
  if(visible(s,s)&&a<.59&&d<4.2&&a*4+d<best){best=a*4+d;closest=s}
 }
 inspect.hidden=!closest;$('#around').hidden=!closest
 if(closest)inspect.textContent='Игрушки · '+closest.name
 $('#roomname').textContent=rooms[Number(z<0)]
 for(const {pos,b,s} of buttons){
  const q=pos.clone().project(cam),d=cam.position.distanceTo(pos)
  b.hidden=q.z>1||q.z<0||Math.abs(q.x)>.95||Math.abs(q.y)>.85||!visible(pos,s)||(s?d>3.65:d<1.9||d>7.4)
  if(b.hidden)continue
  b.style.left=(q.x+1)*50+'%';b.style.top=(1-q.y)*50+'%'
  b.style.setProperty('--scale',s?1:clamp(4.3/d,.56,1.12))
 }
 drawMap();dirty=false
}
function constrain(x,z){
 const p={x:pose.x,z:pose.z},target=safe(x,z)
 if(clear(p,target))return target
 if(clear(p,{x,z:p.z}))p.x=clamp(x,-4.88,4.88)
 if(clear(p,{x:p.x,z}))p.z=clamp(z,-10,10)
 return p
}
function moveTo(x,z,yaw=pose.yaw,pitch=-.12){
 $('#hint').hidden=true
 const path=route(safe(x,z))
 if(!path.length)return
 const next=()=>{
  const dest=path.shift(),start={...pose},dx=dest.x-start.x,dz=dest.z-start.z
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:clamp(Math.hypot(dx,dz)*200,470,1550)
  const angle=path.length?Math.atan2(-dx,-dz):yaw
  flight={start,dest,duration,began:performance.now(),angle:wrap(angle-start.yaw),pitch:path.length?-.12:pitch,next:path.length?next:null}
 }
 next()
}
function approach(s){
 const dist=cam.aspect<.82?3.18:2.93
 moveTo(s.x+Math.sin(s.a)*dist,s.z,s.a,-.13)
}
function otherSide(s){
 const rear=Math.sign(pose.x-s.x)===Math.sign(s.x)
 if(rear)approach(s)
 else moveTo(s.x-Math.sin(s.a)*2.57,s.z,s.a+pi,-.15)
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
function step(n){
 const x=-n*Math.sin(pose.yaw),z=-n*Math.cos(pose.yaw)
 for(let t=1.6;t>.05;t-=.085){
  const dest={x:pose.x+t*x,z:pose.z+t*z}
  if(clear(pose,dest)){moveTo(dest.x,dest.z);break}
 }
}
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
 show('Как ходить по музею','<p>Нажмите на пол или на стрелку, чтобы пройти вперёд. Потяните экран для обзора. На клавиатуре используйте WASD для ходьбы и стрелки для поворота и движения.</p><p>План показывает ваше положение. Нажмите на нужное место или выберите витрину в меню. За витринами есть проходы. Обойдите шкаф по плану или выберите «Обойти» в меню витрины.</p><p>Нажмите на витрину, чтобы подойти. Нажмите на игрушку и поворачивайте её пальцем или мышью. Кнопка «Игрушки» открывает список фигурок, снимки и видео.</p><button class="visit" onclick="about()">О музее</button>')
}
inspect.onclick=()=>{if(closest)caseList(closest)}
map.onclick=e=>{
 const x=(e.offsetX/map.clientWidth*300-150)/23,z=(e.offsetY/map.clientHeight*510-255)/23
 const s=scenes.find(s=>Math.abs(s.x-x)<.6&&Math.abs(s.z-z)<1.1)
 if(s)approach(s);else moveTo(x,z)
}
view.onpointerdown=e=>{
 if(e.target!==gl.domElement)return
 flight=null;drag={x:e.clientX,y:e.clientY,a:pose.yaw,p:pose.pitch};view.setPointerCapture(e.pointerId)
}
view.onpointermove=e=>{
 if(!drag)return
 const scale=1.75/Math.max(470,innerWidth)/pose.zoom
 pose.yaw=drag.a+(e.clientX-drag.x)*scale;pose.pitch=clamp(drag.p+(e.clientY-drag.y)*scale,-1.23,1.1);dirty=true
}
view.onpointercancel=()=>drag=null
view.onpointerup=e=>{
 if(!drag)return
 const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6;drag=null
 if(!click)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 const hit=ray.intersectObjects(faces,false)[0]
 const obj=ray.intersectObjects([...models,...tags],false)[0]
 if(obj&&obj.distance<5.4&&(!hit||obj.distance<hit.distance+1.04)){
  examine(obj.object.userData.object||obj.object)
 }else if(hit){
  const s=hit.object.userData.scene
  if(closest===s&&hit.distance<3.6)caseList(s)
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
$("#around").onclick=()=>{if(closest)otherSide(closest)}
