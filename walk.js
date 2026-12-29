'use strict'
const stage=$('#tour'),view=$('#view'),map=$('#map'),spots=$('#spots'),inspect=$('#inspect')
const rooms=['Японская коллекция','Сказки и фантазии']
const pi=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const pose={x:-.32,z:-2.7,yaw:.023,pitch:-.116,zoom:1}
// Coordinates are estimates. Consecutive runs correspond to the camera sweeps.
// x, z, front direction (quarter turns), width, index of interactive collection.
const plan=[
 [0,-5,0,1.5],[-4.67,-4.73,1,1.87],[-4.67,-7.12,1,2.83,0],[-3.72,-9.74,0,1.97],[-1.72,-9.74,0,1.95,1],[0,-9,0,2.75,2],
 [1.71,-9.74,0,1.34],[3.57,-9.74,0,2.22,3],[4.67,-7.19,-1,2.96,4],[4.67,-4.62,-1,2.04],[4.67,-2.36,-1,2.39,5],[4.67,-.08,-1,2.08],
 [.76,-2.25,-1,2.21,6],[.76,-.22,-1,1.78],[.76,1.76,-1,2.1,7],[.76,3.91,-1,2.1,8],[.76,5.87,-1,1.74],[.76,7.54,-1,1.53,9],
 [4.67,2.01,-1,2.02],[4.67,4.14,-1,2.12],[4.67,6.45,-1,2.28],[-4.67,4.28,1,1.85,10],[-4.67,1.86,1,2.82],[-4.67,-.81,1,2.42,11]
]
const bays=plan.map(([x,z,r,w,id],index)=>{
 const s=id==null?{id:100+index,pins:[]}:scenes[id]
 return Object.assign(s,{index,x,z,a:r*pi/2,w,h:w/s.aspect,pins:exhibits.filter(e=>e.scene===s.file)})
})
const models=[],tags=[],hideBehind=[],openDisplays=[]
const tourOrder=[5,6,7,8,9,10,11,18,19,20,17,16,15,14,13,12,23,22,21,1,2,3,4]
let guided=false,overview=0,overTarget=0
const blocks=[
 {x:.76,z:2.5,a:.72,b:6.04},
 {x:-2.04,z:-4.13,a:1.04,b:.69},
 {x:1.01,z:-3.86,a:.59,b:.57},
 {x:0,z:-9.29,a:1.71,b:1.12}
]
const roof=[]
let enterFromHall=false
let gl,cam,space,ray,ready=false,dirty=true,last=0,flight=null,drag=null,closest=null
const buttons=[],keys=new Set(),faces=[],loader=window.THREE&&new THREE.TextureLoader()
const texture=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t
}
let bakeHall,refreshProbe=true,probeTime=0
function createRoom(){
 // Materials use the same world coordinates on individual and instanced parts.
 const T=THREE, images=new Map()
 function scan(name){
  if(!images.has(name)){
   const url='interior/'+name+'.jpg'
   const t=loader.load(window.offlineFigures?.[url]||url,()=>{dirty=true;refreshProbe=true})
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;images.set(name,t)
  }
  return images.get(name)
 }
 function surface(color,map=null,shine=13,specular=0x252728){
  const m=new T.MeshPhongMaterial({color,map,shininess:shine,specular})
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 vSite=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   vSite=instanceMatrix*vSite;
   #endif
   site=(modelMatrix*vSite).xyz;
   #include <project_vertex>`)
   shader.fragmentShader='varying vec3 site;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float island=length(max(abs(site.xz-vec2(.76,2.5))-vec2(.46,5.87),vec2(0.)));
    float cols=min(4.67-abs(site.x),site.z+9.74);
    vec2 aisle=vec2(min(island+.41,cols),mod(site.z,2.1)-1.05);
    float h=site.y;
    float wall=5.21-abs(site.x);
    float nearCase=length(max(abs(aisle)-vec2(.4,.96),vec2(0.)));
    float pool=exp(-dot(aisle,aisle)*.69);
    float level=fract((h-.292)/.628);
    float inside=(1.-smoothstep(.0,.13,nearCase))*step(.29,h)*step(h,2.2);
    float beam=exp(-2.2*pow(abs(mod(site.z+.75,1.5)-.75),2.));
    float bounce=.61+.32*beam+.26*pool;
    float underRoof=1.-smoothstep(.0,.13,abs(h-4.24+.48*(abs(site.x)-2.64)));
    bounce+=underRoof*.28;
    float lamplight=exp(-abs(aisle.x+.63)*abs(aisle.x+.63)*2.7-aisle.y*aisle.y*1.6);
    bounce+=lamplight*.57;
    float outer=length(max(abs(vec2(abs(site.x)-4.96,mod(site.z+3.,4.)-2.))-vec2(.2,.62),vec2(0.)));
    bounce*=1.-.52*exp(-outer*4.-h*15.);
    bounce*=1.-.56*exp(-abs(wall)*4.-h*2.);
    bounce*=1.-.8*exp(-nearCase*4.-h*15.);
    bounce*=1.-.44*exp(-abs(10.3-abs(site.z))*3.);
    bounce*=1.-.23*exp(-abs(site.y-3.05)*4.-abs(wall)*3.);
    bounce+=inside*(.42+.47*level+.21*beam);
    float wash=exp(-pow(abs(aisle.y),2.)*1.3)*smoothstep(.15,.55,h);
    bounce+=.38*wash*(1.-smoothstep(.43,.58,abs(aisle.x)));
    bounce*=1.-.39*exp(-abs(aisle.x+.42)*3.-h*5.);
    outgoingLight*=bounce;
    outgoingLight+=vec3(.18,.134,.09)*pool*inside*pow(level,4.)*diffuseColor.rgb;
    #include <opaque_fragment>`)
  }
  return m
 }
 gl=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 view.prepend(gl.domElement)
 cam=new T.PerspectiveCamera(64,1,.035,50);cam.rotation.order='YXZ'
 space=new T.Scene();space.background=new T.Color(0xece1cf)
 ray=new T.Raycaster()
 const geom=new T.BoxGeometry(),flat=new T.PlaneGeometry()
 const lit=color=>surface(color),pure=color=>new T.MeshBasicMaterial({color})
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
  const t=texture(512,Math.round(512*h/w),(c,u,v)=>{
   c.fillStyle=bg;c.fillRect(0,0,u,v);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(7,7,u-14,v-14)
   c.font=''+Math.min(v*.6,114)+'px Georgia';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(msg,u/2,v*.52,465)
  })
  return plane(p,photo(t),x,y,z,w,h)
 }
 space.add(new T.HemisphereLight(0xf6f7ff,0xd3c6b8,1.61))
 const sun=new T.DirectionalLight(0xfff1de,1.33);sun.position.set(1,6,3);space.add(sun)
 const floor=scan('floor')
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(3,6)
 const ground=plane(space,surface(0xffffff,floor,30,0x64666a),0,0,0,10.5,20.8);ground.rotation.x=-pi/2
 const plaster=lit(0xe4dbce),rib=lit(0xb3b4b2),iron=surface(0x22242a,null,62,0x797a80)
 const fill=new T.DirectionalLight(0xe5f1ff,.98);fill.position.set(-5,3,-4);space.add(fill)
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
  box(space,plaster,0,1.55,d*10.35,10.6,3.1,.1)
  box(space,iron,d*5.17,.085,0,.09,.17,20.8)
  box(space,rib,d*2.64,4.24,0,5.96,.14,20.8).rotation.z=-d*.447
  for(let z=-10;z<=10;z+=.46)box(space,rib,d*2.64,4.158,z,5.96,.061,.041).rotation.z=-d*.447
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
  for(const z of [-8,-4,2,6]){
   box(space,cream,d*5.075,1.756,z+1,.18,1.64,1.51)
   box(space,pure(0xbab9b5),d*4.97,1.75,z+1,.02,1.49,1.37)
   for(let j=0;j<21;j++)box(space,rib,d*4.95,1.051+j*.07,z+1,.043,.048,1.392)
   box(space,rib,d*5,.457,z+1,.22,.59,1.32)
   for(let i=0;i<17;i++)box(space,cream,d*4.87,.457,z+.41+i*.074,.064,.56,.035)
  }
  if(d<0)continue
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
 // Two stationary reflection probes. The ray is intersected with the room
 // boundary so highlights move relative to the frame as the visitor walks.
 const probes=[1,-1].map(side=>{
  const target=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const eye=new T.CubeCamera(.06,30,target);eye.position.set(0,1.48,side*5.1)
  return {target,eye}
 })
 const panes=[]
 function coating(parent,x,y,z,w,h,axis,side){
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{hall:{value:probes[side<0?1:0].target.texture},center:{value:new T.Vector3(0,1.48,side*5.1)},level:{value:axis===2?(y<.006?2:1):0}},
   vertexShader:`varying vec3 point,normalW; varying vec2 coord;
    void main(){coord=uv;point=(modelMatrix*vec4(position,1.)).xyz;normalW=normalize(mat3(modelMatrix)*normal);
     gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
   fragmentShader:`uniform samplerCube hall;uniform vec3 center;uniform float level;
    varying vec3 point,normalW;varying vec2 coord;
    void main(){
     vec3 V=normalize(point-cameraPosition),N=normalize(normalW),r=reflect(V,N);
     vec3 bound=mix(vec3(-5.18,0.,-10.23),vec3(5.18,4.35,10.23),step(vec3(0.),r));
     vec3 reach=(bound-point)/(r+.000001);
     vec3 lookup=point+r*min(min(reach.x,reach.y),reach.z)-center;
     vec3 ref=textureCube(hall,lookup,level>1.5?3.7:.45).rgb;
     float f=pow(1.-abs(dot(N,V)),3.);
     float edge=1.-smoothstep(0.,.012,min(min(coord.x,1.-coord.x),min(coord.y,1.-coord.y)));
     vec3 col=ref*1.35+vec3(.012,.026,.031)+edge*vec3(.08,.14,.12);
     gl_FragColor=vec4(col,min(.65,.142+f*.52+edge*.15+level*.084));
     if(level>1.5)gl_FragColor=vec4(ref*1.52,.045+.24*f);
     #include <colorspace_fragment>
    }`
  })
  const o=plane(parent,material,x,y,z,w,h)
  if(axis===1)o.rotation.y=pi/2
  if(axis===2)o.rotation.x=-pi/2
  panes.push(o);return o
 }
 for(const k of [-1,1]){
  const sheen=coating(space,0,.002,5.19*k,10.38,10.38,2,k)
  sheen.renderOrder=-2
 }
 bakeHall=()=>{
  panes.forEach(o=>o.visible=false)
  probes.forEach(({eye})=>eye.update(gl,space))
  panes.forEach(o=>o.visible=true)
  refreshProbe=false
 }
 // Recessed perimeter cabinets, with the original shelf interiors from the footage.
 function panel(p,name,x,y,z,w,h,angle=0){
  const o=plane(p,new T.MeshBasicMaterial({map:scan(name),color:0xeee9e4}),x,y,z,w,h)
  o.rotation.y=angle;return o
 }
 const steel=surface(0x45464a,null,58,0x959698),chrome=surface(0x9ea0a2,null,88,0xbbbbbb)
 const timber=surface(0xd0a47b,scan('grain'),18)
 const green=surface(0x51837a,null,82,0x99b5ae)
 // Back of the central island, facing the return aisle.
 for(let j=0;j<6;j++){
  const p=new T.Group();p.position.set(1.11,0,-2.36+j*1.94);p.rotation.y=pi/2;space.add(p)
  const w=1.94
  box(p,iron,0,1.14,-.095,w,2.28,.19)
  panel(p,['cats','archive','shelves','aisle','cats','archive'][j],0,1.24,.006,w-.07,1.94)
  for(const a of [-1,1])box(p,iron,a*(w*.5-.014),1.14,.015,.028,2.28,.07)
  for(let i=0;i<4;i++)box(p,green,0,.26+i*.49,.02,w,.01,.042)
  box(p,timber,0,.145,.014,w,.20,.02)
  coating(p,0,1.24,.07,w,1.95,0,Math.sign(p.position.z))
 }
 // Depth estimated from each panorama. Flatten the outer edge into the case.
 function capture(p,key,w,h,y,depth=.31){
  const g=new T.PlaneGeometry(w,h,143,105),v=g.attributes.position
  const pixels=atob(reliefs[key])
  for(let n=0;n<v.count;n++){
   const k=Math.min(1,(.5-Math.abs(v.getX(n)/w))*28,(.5-Math.abs(v.getY(n)/h))*28)
   v.setZ(n,depth*k*pixels.charCodeAt(n)/255)
  }
  g.computeVertexNormals()
  const url='geometry/'+key+(key==='guard'?'.png':'.jpg')
  const t=loader.load(window.offlineFigures?.[url]||url,()=>{dirty=true;refreshProbe=true})
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=6
  const mat=new T.MeshBasicMaterial({map:t,alphaTest:.49,side:T.DoubleSide})
  return mesh(p,g,mat,0,y,-.101,1,1,1)
 }
 const suit=new T.Group();space.add(suit);suit.position.set(1.01,0,-3.86);suit.rotation.y=-2.62
 capture(suit,'guard',.936,1.73,1.131,.22)
 box(suit,iron,0,.13,0,.86,.27,.68)
 plane(suit,shade,0,.014,0,1.7,1.5).rotation.x=-pi/2
 // The work table is visible between the gate and the armour in video 3.
 const table=new T.Group();space.add(table);table.position.set(-2.04,0,-4.13)
 box(table,timber,0,.793,0,1.68,.065,.83)
 for(const x of [-.74,.74])for(const z of [-.34,.34])box(table,iron,x,.39,z,.037,.78,.037)
 for(let j=0;j<5;j++){
  const b=box(table,cream,-.55+j*.27,.838,.078*Math.cos(3*j),.243,.025,.355)
  b.rotation.y=.17*Math.sin(j)
  const cover=panel(table,['bluebook','scroll','plate','dragons','ink'][j],b.position.x,.852,b.position.z,.243,.355)
  cover.rotation.x=-pi/2;cover.rotation.z=b.rotation.y
 }
 plane(table,shade,0,.012,0,2.85,1.97).rotation.x=-pi/2
 const red=surface(0xbfb8b2,scan('lacquer')),stone=surface(0xffffff,scan('stone'))
 box(space,timber,0,1.15,-10.212,1.52,2.3,.112)
 for(const a of [-1,1])box(space,cream,a*.37,1.15,-10.135,.722,2.23,.04)
 const torii=new T.Group();space.add(torii);torii.position.z=-9.62;torii.scale.set(.49,.91,1)
 for(const i of [-1,1]){
  box(torii,red,i*2.08,1.56,.36,.25,3.12,.25)
  box(torii,dark,i*2.08,.22,.36,.29,.44,.29)
  box(torii,brass,i*2.08,.46,.36,.29,.04,.29)
  const p=new T.Group();space.add(p);p.position.set(i*1.22,0,-8.92)
  plane(p,shade,0,.01,0,2.4,2.4).rotation.x=-pi/2
  box(p,timber,0,.31,0,.681,.62,.68)
  box(p,stone,0,.67,0,.718,.1,.716)
  const fox=new T.Mesh(sculpture(i>0?6:21,0,true),finish(i>0?6:21))
  fox.scale.setScalar(1.19);fox.position.y=.719;fox.rotation.y=-i*.42;p.add(fox)
 }
 box(torii,red,0,2.73,.36,5.08,.142,.25)
 box(torii,red,0,3.035,.36,5.55,.22,.3)
 box(torii,dark,0,3.18,.36,5.69,.085,.38)
 const cord=new T.CatmullRomCurve3([-2.36,-1,0,1,2.36].map(x=>new T.Vector3(x,2.48+x*x*.053,.54)))
 mesh(torii,new T.TubeGeometry(cord,56,.024,12,false),cream,0,0,0,1,1,1)
 for(const k of [-1,1]){
  const disk=mesh(torii,new T.CircleGeometry(.295,56),photo(scan('gong')),0,2.17,.56+k*.01,1,1,1)
  if(k<0)disk.rotation.y=pi
  box(torii,cream,k*.118,2.46,.56,.01,.09,.01)
 }
 // A continuous woven runner follows the three treads and risers.
 function runner(p,s,w,base,veil){
  const weave=texture(768,768,(c,w,h)=>{

   let seed=217;const rnd=()=> (seed=seed*16807%2147483647)/2147483647
   for(let x=0;x<w;x++){
    const u=x/w
    const fold=13*Math.sin(u*29)+10*Math.sin(u*53)+5*Math.sin(u*139)+4*Math.cos(u*194)
    const light=225+fold+rnd()*14
    c.fillStyle='rgb('+light+','+light+','+light+')';c.fillRect(x,0,1,h)
   }
   for(let y=0;y<h;y+=2){
    c.fillStyle='rgba(20,15,12,'+(.03+rnd()*.093)+')';c.fillRect(0,y,w,1)
   }
  })
  const mat=surface(base.color,weave,9,0x141410)
  const verts=[],uv=[],indices=[],cols=112
  const path=[[.474,.292],[.474,.61],[.47,.702],[.46,.724],[.442,.732],[.186,.732],[.179,.75],[.179,1.195],[.166,1.216],[.147,1.222],[-.103,1.222],[-.115,1.24],[-.115,1.683],[-.128,1.702],[-.139,1.714],[-.46,1.714]]
  path.forEach(([z,y],j)=>{
   for(let i=0;i<=cols;i++){
    const u=i/cols,t=j*(1+u)*.06
    const ripple=.006*Math.sin(u*29+t)+.003*Math.cos(u*61+t)+.002*Math.sin(u*113+t)
    verts.push((u-.5)*(w+.029),y+ripple*.5,z+ripple)
    uv.push(u,(y-z+.2)/2.43)
    if(i&&j){
     const n=j*(cols+1)+i
     indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
    }
   }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  const block=new T.Mesh(geo,mat);p.add(block);openDisplays.push({block,s,base:mat,veil})
 }
 function foldingScreen(p,x,y,z,w,h,style){
  const g=new T.Group();p.add(g);g.position.set(x,y,z)
  hideBehind.push({s:p.userData.s,obj:g})
  const panels=6
  for(let i=0;i<panels;i++){
   const k=i%2?1:-1
   const frame=new T.Group();g.add(frame)
   frame.position.x=(i-2.5)*w/panels;frame.rotation.y=.27*k
   box(frame,brass,0,h*.5,0,w/panels*1.04,h,.013)
   const tile=new T.PlaneGeometry(w/panels*.99,h-.028),uv=tile.attributes.uv
   for(let n=0;n<uv.count;n++)uv.setX(n,(uv.getX(n)+i)/panels)
   mesh(frame,tile,photo(scan(style)),0,h*.5,.008,1,1,1)
  }
 }
 const foot=surface(0x302a29),porcelain=surface(0xe4d9c2)
 const library=[['screen','dragons','scroll'],['fan'],['brush','scroll'],[],['brush','dragons','fan'],[],['bluebook','boots','redbook'],['plate','violet','volume'],['roses','portrait','ink'],[],[],[]]
 function book(p,name,x,y){
  const g=new T.Group();p.add(g);hideBehind.push({obj:g,s:p.userData.s});g.position.set(x,y,-.267);g.rotation.y=-x*.22
  const w=['roses','dragons','scroll','brush','fan'].includes(name)?.564:.351
  const h=w>.5?.392:.525
  box(g,foot,0,h/2,0,w,h,.051)
  box(g,porcelain,0,h/2,.006,w-.006,h-.012,.048)
  panel(g,name,0,h/2,.032,w,h)
 }
 const fabrics=[0x343338,0x991227,0x1e433b,0x087956,0x242126,0x28272a]
 function cabinet(group,s,open,w){
  const seam=s.id===8||s.id===9||s.id===11?.266:0,side=Math.sign(s.z),wood=s.id<6&&s.id!==2?timber:iron
  plane(group,shade,0,.009,0,w*1.72,2.4).rotation.x=-pi/2
  for(const a of [-1,1])for(const k of [-1,1]){
   const x=a*(w/2-.014),z=k*.4
   box(group,iron,x,open?.148:1.123,z,.028,open?.296:2.246,.028)
   box(group,steel,x,.028,z,.042,.026,.043)
   if(!open)box(group,steel,x+a*.012,1.24,z+k*.014,.004,1.94,.004)
  }
  box(group,wood,0,.192,0,w-.048,.165,.784)
  box(group,iron,0,.284,0,w,.032,.827)
  if(s.id===1){
   const red=surface(0xa41f32),veil=red.clone()
   veil.transparent=true;veil.opacity=.065;veil.depthWrite=false
   for(let j=0;j<5;j++){
    const y=1.789-j*.293,z=-.37+j*.184
    const block=box(group,red,0,(y+.292)*.5,z,w,y-.292,.187)
    block.userData.step=true;openDisplays.push({s,block,base:red,veil})
    box(group,red,0,y,z,w,.012,.191)
    box(group,brass,0,y+.004,z,.38,.008,.189)
    for(const a of [-1,1])box(group,iron,a*(w*.5-.032),(y+.29)*.5,z,.021,y-.29,.021)
   }
   foldingScreen(group,0,1.798,-.458,1.13,.377,'fan')
   for(const a of [-1,1]){
    const x=a*.819
    box(group,foot,x,1.831,-.36,.165,.075,.16)
    box(group,iron,x,1.97,-.36,.023,.24,.023)
    mesh(group,new T.CylinderGeometry(.104,.075,.229,8),light,x,2.035,-.36,1,1,1)
    box(group,foot,x,2.16,-.36,.215,.024,.22);glow(group,x,2.04,-.23,.56)
   }
   return
  }
  if(open){
   const base=surface(fabrics[s.id],null,5,0x111111)
   const veil=base.clone();veil.transparent=true;veil.opacity=.065;veil.depthWrite=false
   for(let r=0;r<3;r++){
    for(const a of [-1,1]){
     box(group,iron,a*(w*.5-.025),.51+r*.245,.182-.29*r,.022,.415+.49*r,.024)
     box(group,iron,a*(w*.5-.025),.69+r*.49,.3-.3*r,.018,.02,.303)
    }
    const block=box(group,base,0,.505+r*.245,-.145*r,w-.012,.422+.49*r,.906-.29*r)
    block.userData.step=true;openDisplays.push({s,block,base,veil})
    box(group,base,0,.713+r*.49,.3-.3*r,w-.012,.012,.305)
    for(const a of [-1,1])box(group,base,a*(w*.5-.006),.514+r*.245,.3-.3*r,.019,.42+.49*r,.028)
   }
   runner(group,s,w,base,veil)
   const arts=s.id===1?['fan','lacquer','dragons']:s.id===3?['screen','brush','scroll']:['fan','screen','brush']
   foldingScreen(group,0,1.723,-.447,w*.87,.473,arts[0])


   return
  }
  for(const a of [-1,1]){
   coating(group,0,1.245,a*.404,w-.036,1.911,0,side)
   coating(group,a*(w*.5-.013),1.245,0,.79,1.911,1,side)
   box(group,iron,seam,1.243,a*.403,.007,1.91,.013)
   box(group,steel,seam+.006,1.243,a*.409,.003,1.91,.004)
   for(const k of [-1,1]){
    for(const y of [.34,2.143]){
     box(group,steel,k*(w*.5-.046),y,a*.411,.059,.031,.013)
     box(group,chrome,k*(w*.5-.041),y,a*.42,.009,.009,.005)
    }
   }
   box(group,chrome,seam+.03,1.11,a*.418,.056,.052,.025)
   mesh(group,new T.CylinderGeometry(.016,.016,.018,16),steel,seam+.03,1.11,a*.437,1,1,1).rotation.x=pi/2
   box(group,iron,seam+.03,1.11,a*.448,.003,.017,.004)
  }
  box(group,iron,0,2.222,0,w+.022,.057,.846)
  box(group,steel,0,2.253,0,w+.017,.006,.84)
  box(group,cream,0,2.19,0,w-.059,.011,.758)
  for(const x of [-.61,0,.61]){
   mesh(group,new T.CylinderGeometry(.079,.071,.014,24),chrome,x,2.177,.107,1,1,1)
   mesh(group,new T.CylinderGeometry(.057,.057,.006,24),strip,x,2.168,.107,1,1,1)
   glow(group,x,2.159,.107,.32)
  }
  for(const k of [-1,1]){
   const t=sign(group,s.name,0,2.222,.426*k,.75,.054,'#38383a','#f7f5e9')
   t.rotation.y=k<0?pi:0
  }
  if(s.id===10||s.id===11){
   const art=panel(group,s.id===10?'snow':'backdrop',0,1.28,-.38,w-.04,s.id===10?.942:.57)
   hideBehind.push({s,obj:art})
  }
  if(s.id===9)panel(group,'steam',-w/2+.134,1.59,.41,.202,.43)
  else if(s.id===10)panel(group,'snowpaper',-w/2+.18,.92,.41,.31,.252)
  else{
   const info=texture(320,676,(c,w,h)=>{
    c.fillStyle='#efece7';c.beginPath();c.roundRect(0,0,w,h,21);c.fill()
    c.textAlign='center';c.fillStyle='#262526';c.font='bold 22px Arial'
    c.fillText('МУЗЕЙ КУКОЛ',160,55);c.font='bold 27px Georgia';c.fillText(s.name,160,119,288)
    c.font='21px Georgia';c.fillText(rooms[Number(s.index>=12)],160,162,291)
    c.fillRect(46,195,228,1)
    const ids=themes[s.id].flat();c.font=(ids.length>10?16:21)+"px Georgia";ids.forEach((id,j)=>c.fillText(designs[id],160,239+Math.min(49,362/ids.length)*j,276))
    c.font='italic 20px Georgia';c.fillText('Кремль в Измайлово',160,627)
   })
   plane(group,new T.MeshBasicMaterial({map:info,color:0xdfdedf,alphaTest:.5}),-w/2+.128,1.6,.41,.186,.392)
  }
 }
 function place(group,s,id,variant,x,y,z,h,angle,hero){
  const obj=new T.Mesh(sculpture(id,variant),finish(id))
  obj.position.set(x,y,z);obj.scale.setScalar(h);obj.rotation.y=angle
  obj.userData={id,variant,s,hero};group.add(obj);models.push(obj);s.items.push(obj)
  plane(group,shade,x,y-.019,z,h*1.46,h*1.05).rotation.x=-pi/2
  if(hero){
   const p=group.localToWorld(V3(x+Math.min(h*.31,.139),y+h*.35,z+.082))
   marker(p,toys[id][1],()=>detail(id),s)
  }
 }
 function fillBay(s,group){
  s.items=[]
  group.userData.s=s
  const w=s.w,open=[1,3,5].includes(s.id)
  cabinet(group,s,open,w)
  const seen=new Set()
  for(let row=0;row<themes[s.id].length;row++){
   const ids=themes[s.id][row],y=s.id===1?1.789-row*.293:open?1.706-row*.49:1.55-row*.628
   if(!open){
    if(row<2)coating(group,0,y,0,w-.034,.79,2,Math.sign(s.z))
    for(const d of [-1,1]){
     box(group,green,0,y,d*.393,w-.03,.008,.009)
     for(const a of [-1,1])box(group,chrome,a*(w*.5-.047),y-.01,d*.373,.08,.012,.038)
    }
    const name=library[s.id][row]
    if(name)book(group,name,(row===1?-1:1)*(ids.length===3?.34:.24),y+.009)
   }
   const festive=s.id===1
   const maxHeight=festive?.251:open?.41:.513
   const widths=ids.map(id=>{
    const [,u,v]=artifacts[id]
    return clamp(u/v,.47,1.65)*([144,145,152,153,154,165,166,22,23].includes(id)?.68:1)
   })
   const usable=(w-.102)*(festive&&row<2?.65:1)
   const sum=widths.reduce((a,b)=>a+b,0)
   const factor=Math.min(maxHeight,(usable-.024*ids.length)/sum)
   const gutter=(usable-sum*factor)/ids.length
   let start=-usable/2
   for(let j=0;j<ids.length;j++){
    const id=ids[j],span=widths[j]*factor+gutter,x=start+span*.5
    start+=span
    const hero=s.pins.some(p=>p.toy===id)&&!seen.has(id)
    if(hero)seen.add(id)
    const v=hero?0:(s.id*3+row*2+j)%6
    const z=festive?-.37+row*.184:open?-.284+row*.296:(j%2===1?.144:-.014)
    const h=Math.min(maxHeight*(hero?1.08:1),widths[j]*factor*artifacts[id][2]/artifacts[id][1])*(hero?1:1-((j+row*3)%4)*.023)
    const pedestal=Math.min(festive?.079:.146,span*.425,h*.365)
    const pedestalMat=[1,3].includes(s.id)?iron:[10,11].includes(s.id)?porcelain:foot
    if(open)plane(group,shade,x,y+.021,z,.635,.48).rotation.x=-pi/2
    mesh(group,new T.CylinderGeometry(pedestal,pedestal+.008,.021,32),pedestalMat,x,y+(open?.032:.019),z,1,1,1)
    if(s.id===3&&row===0&&id!==138){
     for(const k of [-1,1])for(const a of [-1,1])box(group,brass,x+a*.196,y+.248,z+k*.148,.008,.484,.008)
     box(group,iron,x,y+.49,z,.411,.017,.32)
     coating(group,x,y+.248,z+.15,.396,.466,0,1)
    }
    place(group,s,id,v,x,y+(open?.043:.034),z,h,((s.id+j*3+row)%5-2)*.09,hero)
    {
     const label=sign(group,designs[id],x,y+.052,festive?z+.084:open?.472-(2-row)*.295:.329,Math.min(span*.91,.205),festive?.038:.05,'#fffbed','#24232a')
     label.rotation.x=-.49;label.userData.object=s.items.at(-1);tags.push(label)
    }
   }
  }
 }
 const V3=(...args)=>new T.Vector3(...args)
 for(const s of bays.slice(1)){
  const stop=stops[s.index]
  if(!s.name)Object.assign(s,{name:stop.title,file:stop.key,path:stop.img})
  const group=new T.Group();space.add(group);group.position.set(s.x,0,s.z);group.rotation.y=s.a
  const w=s.w
  if(s.id<12&&s.index!==5){
   fillBay(s,group)
   if(s.x===.76)box(group,timber,0,1.235,-.421,w,1.94,.027)
  }else if(s.index!==5){
   const open=[2,3,4,6,7,8,9,10,14,18,22,23].includes(s.index)
   const height=({1:1.55,3:1.14,6:1.1,9:1.12,11:1.43,13:1.36,16:1.37,18:1.29,22:1.88})[s.index]||1.93
   const bottom=Math.max(.268,2.18-height)
   box(group,timber,0,bottom/2,-.01,w-.014,bottom,.79)
   box(group,iron,0,bottom,0,w,.028,.83)
   box(group,iron,0,bottom+height/2,-.257,w,height,.308)
   for(const a of [-1,1]){
    box(group,iron,a*(w*.5-.01),bottom+height*.5,-.05,.024,height,.21)
    if(!open){
     box(group,iron,a*(w*.5-.014),bottom+height*.5,.393,.024,height,.024)
     coating(group,a*(w*.5-.014),bottom+height*.5,0,.787,height,1,Math.sign(s.z))
    }
   }
   capture(group,stop.key,w-.035,height-.016,bottom+height*.5,open?.341:.268)
   if(!open){
    coating(group,0,bottom+height*.5,.398,w-.021,height,0,Math.sign(s.z))
    box(group,iron,0,bottom+height,.002,w,.045,.838)
    box(group,strip,0,bottom+height-.028,.319,w-.085,.011,.036)
    for(const x of [-.28,.28])glow(group,x*w,bottom+height-.04,.326,.225)
   }
   sign(group,s.name,0,bottom-.086,.408,Math.min(w*.74,1.23),.119,'#302f30','#fff5dc')
   plane(group,shade,0,.012,0,w*1.67,2.03).rotation.x=-pi/2
   for(const pin of s.pins){
    const point=group.localToWorld(V3((pin.x-.5)*w,bottom+(1-pin.y)*height,.427))
    marker(point,toys[pin.toy][1],()=>detail(pin.toy),s)
   }
  }else marker(V3(1.32,1.05,-8.51),toys[6][1],()=>detail(6),s)
  const b=new T.Mesh(new T.BoxGeometry(w,2.22,.84),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}))
  b.position.y=1.11;b.userData.scene=s;group.add(b);faces.push(b)
 }
 for(const s of [scenes[2]]){
  s.items=themes[s.id].flat().map((id,i)=>({userData:{s,id,variant:0,hero:id<9}}))
  models.push(...s.items)
 }
 for(const [x,z] of [[-2.95,-7.4],[.18,-6.18],[2.98,-7.1],[2.98,-4.6],[2.98,-1.7],[2.98,1.32],[2.98,4.7],[2.98,7.6],[.01,9.18],[-1.75,7.1],[-1.75,3.4],[-1.75,.12],[-1.75,-2.63]]){
  marker(V3(x,.044,z),'Пройти сюда',()=>{stopGuide();moveTo(x,z)})
 }
 // Batch repeated structural details without changing the raycastable toys.
 space.updateMatrixWorld(true)
 const batches=new Map()
 space.traverse(o=>{
  if(o.parent?.parent!==space&&o.parent!==space)return
  if(o.position.y>3.32&&o.parent===space){roof.push(o);return}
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
const cameraSpot=s=>{
 const d=s.index===5?3.04:(s.a===-pi/2&&s.x>4?1.88:cam.aspect<.82?2.54:2.08)
 return safe(s.x+Math.sin(s.a)*d+(s.index===4?-.75:s.index===6?.73:0),s.z+Math.cos(s.a)*d)
}
function drawMap(){
 const c=map.getContext('2d')
 c.clearRect(0,0,320,550);c.save();c.translate(160,275);c.scale(25,25)
 c.fillStyle='#21363b';c.fillRect(-5.2,-10.3,10.4,20.6)
 c.strokeStyle='#7a8a89';c.lineWidth=.06;c.strokeRect(-5.2,-10.3,10.4,20.6)
 c.fillStyle='#957b5b';c.fillRect(-2.87,-4.55,1.66,.84);c.fillRect(.53,-4.26,.94,.75)
 c.fillStyle='#50696d';c.fillRect(.92,-3.36,.42,11.69)
 for(const s of bays.slice(1)){
  c.save();c.translate(s.x,s.z);c.rotate(-s.a)
  c.fillStyle=s===closest?'#ffd27d':s.index===5?'#ce5047':s.index<12?'#8ebfbd':'#bcad97'
  c.fillRect(-s.w/2,-.37,s.w,.74);c.restore()
 }
 c.translate(pose.x,pose.z);c.rotate(-pose.yaw)
 c.fillStyle='#ffdf8966';c.beginPath();c.moveTo(0,0);c.arc(0,0,2.4,-2.16,-.98);c.fill()
 c.fillStyle='#ffe0a2';c.beginPath();c.arc(0,0,.33,0,2*pi);c.fill();c.restore()
}
const barriers=blocks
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
 const p={x:clamp(x,-3.91,3.91),z:clamp(z,-8.04,9.52)}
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
  const p={x:r.x+(r.a+.095)*a,z:r.z+(r.b+.095)*b}
  if(clear(p,p)&&Math.abs(p.x)<4&&p.z>=-8.04&&p.z<9.55)nodes.push(p)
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
 const t=overview*overview*(3-2*overview)
 cam.position.set(x*(1-t),1.53+(Math.max(23,9.5/cam.aspect)-1.53)*t,z*(1-t))
 cam.rotation.set(pitch+(-pi/2-pitch)*t,wrap(yaw)*(1-t),0,'YXZ')
 cam.fov=(cam.aspect<.82?79:66);cam.zoom=zoom+(1-zoom)*t;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 space.background.set(t>.05?0x0b1c21:0xece1cf)
 for(const o of roof)o.visible=t<.07
 if(refreshProbe&&!t&&performance.now()>probeTime){bakeHall();probeTime=performance.now()+800}
 else if(refreshProbe&&!t)requestAnimationFrame(()=>{dirty=true})
 gl.render(space,cam)
 let best=Infinity;closest=null
 for(const s of bays.slice(1)){
  const dx=s.x-x,dz=s.z-z,d=Math.hypot(dx,dz),a=Math.abs(wrap(Math.atan2(-dx,-dz)-yaw))
  if(dx*Math.sin(s.a)+dz*Math.cos(s.a)>-.25)continue
  if(a<.68&&d<4.2&&a*3+d<best&&visible({x:s.x+Math.sin(s.a)*.86,z:s.z+Math.cos(s.a)*.86},s)){best=a*3+d;closest=s}
 }
 inspect.hidden=!closest||t>0;$('#around').hidden=!closest?.items||t>0
 if(closest)inspect.textContent='Рассмотреть · '+closest.name
 $('#roomname').textContent=closest?.name||(z< -3?'Японская коллекция':'Витрины')
 for(const {pos,b,s} of buttons){
  const q=pos.clone().project(cam),d=cam.position.distanceTo(pos)
  b.hidden=t>0||q.z>1||q.z<0||Math.abs(q.x)>.95||Math.abs(q.y)>.85||(s?s!==closest||d>3.5:!visible(pos,s)||d<2||d>5.85)
  if(guided)b.hidden=true
  if(!s&&!b.hidden){
   const dir=pos.clone().sub(cam.position);ray.set(cam.position,dir.normalize())
   if((ray.intersectObjects(faces,false)[0]?.distance??Infinity)<d)b.hidden=true
  }
  if(b.hidden)continue
  b.style.left=(q.x+1)*50+'%';b.style.top=(1-q.y)*50+'%'
  b.style.setProperty('--scale',s?1:clamp(4.3/d,.56,1.12))
 }
 const mark=$('#here')
 mark.hidden=t<.98
 const layer=$('#zoneLabels')
 if(!layer.children.length){
  for(const [id,title] of [[5,'Ворота'],[2,'Легенды'],[7,'Самураи'],[10,'Талисманы'],[12,'Сказки'],[15,'Авторские куклы'],[17,'Стимпанк'],[19,'Литература'],[21,'Снежный город'],[23,'Монголия']]){
   const b=document.createElement('button');b.textContent=title;b.onclick=()=>approach(bays[id]);b.dataset.i=id;layer.append(b)
  }
 }
 layer.hidden=mark.hidden
 if(!mark.hidden){
  for(const b of layer.children){
   const s=bays[b.dataset.i]
   const u=new THREE.Vector3(s.x,2.22,s.z).project(cam)
   b.style.left=(u.x+1)*50+'%';b.style.top=(1-u.y)*50+'%'
  }
  const q=new THREE.Vector3(x,2.23,z).project(cam)
  mark.style.left=(q.x+1)*50+'%';mark.style.top=(1-q.y)*50+'%';mark.style.transform='translate(-50%,-50%) rotate('+(-yaw)+'rad)'
 }
 drawMap()
 dirty=false
}
function constrain(x,z){
 const p={x:pose.x,z:pose.z},target=safe(x,z)
 if(clear(p,target))return target
 if(clear(p,{x,z:p.z}))p.x=clamp(x,-3.91,3.91)
 if(clear(p,{x:p.x,z}))p.z=clamp(z,-8.04,9.52)
 return p
}
function moveTo(x,z,yaw=pose.yaw,pitch=-.12){
 $('#hint').hidden=true
 const path=route(safe(x,z))
 if(!path.length){stopGuide();return}
 const next=()=>{
  const dest=path.shift(),start={...pose},dx=dest.x-start.x,dz=dest.z-start.z
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:clamp(Math.hypot(dx,dz)*(guided?840:458)+Math.abs(wrap(yaw-start.yaw))*330,650,7800)
  const angle=path.length?Math.atan2(-dx,-dz):yaw
  flight={start,dest,duration,began:performance.now(),angle:wrap(angle-start.yaw),pitch:path.length?-.12:pitch,next:path.length?next:null}
 }
 next()
}
function goBay(s){
 const dest=cameraSpot(s)
 moveTo(dest.x,dest.z,Math.atan2(dest.x-s.x,dest.z-s.z),-.126)
}
function approach(s){togglePlan(0);goBay(s)}
function togglePlan(on=1-overTarget){
 stopGuide();flight=null;overTarget=on;dirty=true
 $('#planBtn').textContent=on?'В зал':'Вид сверху'
 stage.classList.toggle('above',!!on)
}
function nextBay(direction){
 const n=closest?tourOrder.indexOf(closest.index):(direction>0?-1:0)
 approach(bays[tourOrder[(n+direction+tourOrder.length)%tourOrder.length]])
}
function otherSide(s){approach(s)}
let loop=0
function tick(time){
 if(stage.hidden)return
 const dt=Math.min(.05,(time-last)/1000);last=time
 if(overview!==overTarget){
  overview+=Math.sign(overTarget-overview)*Math.min(Math.abs(overview-overTarget),dt*1.38);dirty=true
 }
 if(!modal.open)followFilm()
 if(!modal.open&&flight&&!overview&&!paused){
  let {start,dest,duration,began,angle,pitch,next}=flight
  let t=clamp((time-began)/duration,0,1);t=t*t*(3-2*t)
  for(const k of ['x','z'])pose[k]=start[k]+(dest[k]-start[k])*t
  pose.yaw=start.yaw+angle*t;pose.pitch=start.pitch+(pitch-start.pitch)*t;pose.zoom=start.zoom+(1-start.zoom)*t
  dirty=true
  if(t===1){flight=null;if(next)next()}
 }
 if(!modal.open&&keys.size&&!overTarget){
  const held=(...codes)=>Number(codes.some(k=>keys.has(k)))
  pose.yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.7
  const forward=(held('KeyW','ArrowUp')-held('KeyS','ArrowDown'))*dt*2.7
  const right=(held('KeyD')-held('KeyA'))*dt*2.7
  const a=pose.yaw
  Object.assign(pose,constrain(pose.x-Math.sin(a)*forward+Math.cos(a)*right,pose.z-Math.cos(a)*forward-Math.sin(a)*right))
  dirty=true
 }
 if(dirty)draw()
 loop=requestAnimationFrame(tick)
}
function step(n){
 stopGuide()
 const x=-n*Math.sin(pose.yaw),z=-n*Math.cos(pose.yaw)
 for(let t=1.6;t>.05;t-=.085){
  const dest={x:pose.x+t*x,z:pose.z+t*z}
  if(clear(pose,dest)){moveTo(dest.x,dest.z);break}
 }
}
function turnBy(n){stopGuide();moveTo(pose.x,pose.z,pose.yaw-n*pi/4,pose.pitch)}
function zoomBy(n){stopGuide();flight=null;pose.zoom=clamp(pose.zoom*n,.76,3.8);dirty=true}
function tour(){
 if(!pano.hidden){enterFromHall=false;closePano()}
 if(!stage.hidden)return true
 try{if(!ready)createRoom()}catch(e){console.error(e);directory(true);return false}
 stage.hidden=false;$('main').inert=true;document.body.style.overflow='hidden';resize()
 $('#hint').hidden=false;clearTimeout(tour.timer);tour.timer=setTimeout(()=>$('#hint').hidden=true,6800)
 $('.topbar .close').focus();tick(performance.now());return true
}
function toggleView(){
 const active=stage.classList.toggle('quiet'),button=$('#focusMode')
 const label=active?'Показать интерфейс':'Скрыть интерфейс'
 button.title=label+' (H)';button.setAttribute('aria-label',label)
 button.setAttribute('aria-pressed',String(active))
}
$('#focusMode').onclick=toggleView
function leave(){
 if(['#walk','#journey'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
 stopGuide();overTarget=overview=0;stage.classList.remove("above");$("#planBtn").textContent="Вид сверху"
 if(stage.classList.contains('quiet'))toggleView()
 cancelAnimationFrame(loop);stage.hidden=true;keys.clear();flight=drag=null;$('main').inert=false;document.body.style.overflow='';$('.gold').focus()
}
function locate(i){
 const p=exhibits.find(e=>e.toy===i),s=scenes.find(s=>s.file===p?.scene)
 modal.close();if(s&&tour())approach(s)
}
function directory(fallback=false){
 if(guided&&!paused)startGuide()
 const list=stops.slice(1).map((s,j)=>'<button onclick="'+(fallback?'explore':'walkTo')+'('+(j+1)+')"><img loading="lazy" src="'+s.img+'" alt="">'+s.title+'</button>').join('')
 show('Витрины','<p>Порядок экспозиций восстановлен по съёмке. Размеры и расстояния приблизительны.</p><div class="rooms">'+list+'</div>')
}
function walkTo(i){modal.close();approach(bays[i])}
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
 if(guided&&!paused)startGuide()
 show('Как осмотреть зал','<p>Потяните экран, чтобы осмотреться. Нажмите на пол, чтобы подойти, или на витрину, чтобы повернуться к ней. Для непрерывного движения нажмите «С видео». На клавиатуре работают WASD и стрелки.</p><p>«Вид сверху» покажет ваше положение и расположение витрин. Выберите место на плане, чтобы пройти к нему. Положение витрин и расстояния оценены по съёмке.</p><p>«Рассмотреть» открывает исходный вид, а «Игрушки» — объёмные модели. Нажмите H, чтобы скрыть кнопки.</p><button class="visit" onclick="about()">О музее</button>')
}
function examineBay(s){
 if(!s)return
 stopGuide();flight=null;enterFromHall=true;explore(s.index)
}
inspect.onclick=()=>examineBay(closest)
map.onclick=e=>{
 const x=(e.offsetX/map.clientWidth*320-160)/25,z=(e.offsetY/map.clientHeight*550-275)/25
 const s=bays.slice(1).find(s=>Math.hypot(s.x-x,s.z-z)<1.07)
 if(s)approach(s);else {togglePlan(0);moveTo(x,z)}
}
view.onpointerdown=e=>{
 if(e.target!==gl.domElement)return
 stopGuide();flight=null;drag={x:e.clientX,y:e.clientY,a:pose.yaw,p:pose.pitch};view.setPointerCapture(e.pointerId)
}
view.onpointermove=e=>{
 if(!drag||overTarget)return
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
 if(!overTarget&&hit&&hit.object.userData.scene===closest&&hit.distance<3.2){
  const found=ray.intersectObjects([...(closest.items||[]).filter(o=>o.isMesh),...tags],false)[0]
  if(found&&found.distance<hit.distance+1.12){examine(found.object.userData.object||found.object);return}
 }
 if(hit){
  const s=hit.object.userData.scene
  if(!overTarget&&closest===s&&hit.distance<2.8)examineBay(s)
  else approach(s)
 }else if(ray.ray.direction.y<-.01){
  const v=ray.ray.at(-cam.position.y/ray.ray.direction.y,new THREE.Vector3())
  togglePlan(0);moveTo(v.x,v.z)
 }
}
view.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0015))}
window.addEventListener('keydown',e=>{
 if(stage.hidden||modal.open)return
 if(e.code==='KeyH'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){toggleView();return}
 if(e.key==='Escape'){if(guided){flight=null;stopGuide();return}if(overTarget)togglePlan(0);else if(stage.classList.contains('quiet'))toggleView();else leave();return}
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
  e.preventDefault();stopGuide();keys.add(e.code);flight=null;$('#hint').hidden=true
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('resize',resize)
modal.addEventListener('close',()=>{if($('article video'))$('article').replaceChildren()})
$("#around").onclick=()=>{if(closest?.items){stopGuide();flight=null;caseList(closest)}}
