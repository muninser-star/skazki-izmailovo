let preview,rotator
function caseList(s){
 const names=s.items.map((obj,i)=>'<button onclick="examine(scenes['+s.id+'].items['+i+'])">'+designs[obj.userData.id]+'</button>')
 show(s.name,'<div class="options"><button onclick="modal.close();otherSide(scenes['+s.id+'])">Подойти к витрине</button><button onclick="full('+s.id+')">Фото витрины</button>'+(s.clip?'<button onclick="movie('+s.id+')">▶ Видео</button>':'')+'</div><p>Выберите игрушку, чтобы рассмотреть её со всех сторон.</p><div class="parts">'+names.join('')+'</div>')
}
function examine(obj){
 const {id,variant,s}=obj.userData
 const i=s.items.indexOf(obj),total=s.items.length
 const item=id<9?toys[id]:null
 flight=null;keys.clear()
 $('article').innerHTML='<div class="viewer"><div class="model"><div id="orb"></div><div class="rotatebuttons"><button aria-label="Повернуть влево" onclick="spin(-.6)">↶</button><button onclick="spin(Math.PI)">Оборот на 180°</button><button aria-label="Повернуть вправо" onclick="spin(.6)">↷</button></div></div><div class="caption"><small>'+s.name+' · '+(i+1)+' / '+total+'</small><h2>'+designs[id]+'</h2><p>Потяните, чтобы повернуть. При увеличении тяните вверх или вниз, чтобы рассмотреть детали.</p><div class="size"><button onclick="magnify(.8)">−</button><span>По фото и видео</span><button onclick="magnify(1.25)">+</button></div><div class="options">'+(item?'<button onclick="detail('+id+')">Фото и описание</button>':'')+'<button onclick="full('+s.id+')">Фото витрины</button><button onclick="caseList(scenes['+s.id+'])">Все игрушки</button></div><small>Скрытые стороны восстановлены приблизительно.</small><div class="pair"><button onclick="cycle(-1)">← Назад</button><button onclick="cycle(1)">Дальше →</button></div></div></div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 const T=THREE
 if(!preview){
  const r=new T.WebGLRenderer({antialias:true,alpha:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
  scene.add(new T.HemisphereLight(0xfff9f0,0xe0d5e0,1.95))
  for(let [x,y,z,c,p] of [[3,5,4,0xffe6c6,2.1],[-3,1,1,0xc0e4ff,1.05],[-1,2,-3,0xffddb4,2.6]]){
   const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)
  }
  const stand=new T.Group();scene.add(stand)
  const doll=new T.Mesh()
  doll.position.y=-.5;stand.add(doll)
  preview={r,scene,camera,stand,doll}
 }
 const {r,doll}=preview
 doll.geometry.dispose();doll.material.map?.dispose();doll.material.dispose()
 doll.userData.id=id
 doll.material=finish(id,true)
 doll.geometry=sculpture(id,variant,true)
 const el=$('#orb');el.append(r.domElement)
 rotator={az:0,el:0,shift:0,m:1,i,s,total}
 let anchor
 el.onpointerdown=e=>{anchor=[e.clientX,e.clientY,rotator.az,rotator.el,rotator.shift];el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{if(!anchor)return;rotator.az=anchor[2]+(e.clientX-anchor[0])*.012;if(rotator.m>1.05)rotator.shift=anchor[4]-(e.clientY-anchor[1])*1.15/(el.clientHeight*rotator.m);else rotator.el=anchor[3]+(e.clientY-anchor[1])*.012;renderDoll()}
 el.onpointerup=el.onpointercancel=()=>anchor=null
 el.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))}
 renderDoll()
}
function renderDoll(){
 const el=$('#orb')
 if(!el||!rotator)return
 const {r,scene,camera,stand,doll}=preview
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 if(r.domElement.clientWidth!==w||r.domElement.clientHeight!==h){
  r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(w,h)
 }
 const [,width,height]=artifacts[doll.userData.id]
 const half=.56*Math.max(1,width/height*h/w)/rotator.m
 camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right
 camera.position.z=3;camera.updateProjectionMatrix()
 const limit=Math.max(0,.54-half)
 stand.position.y=rotator.shift=clamp(rotator.shift,-limit,limit)
 stand.rotation.set(rotator.el,rotator.az,0,'XYZ')
 r.render(scene,camera)
}
function cycle(dir){const {i,s,total}=rotator;examine(s.items[(i+total+dir)%total])}
function spin(angle){rotator.az+=angle;renderDoll()}
function magnify(k){rotator.m=clamp(rotator.m*k,.6,4);renderDoll()}
window.addEventListener('resize',renderDoll)
window.addEventListener('keydown',e=>{if($('#orb')&&modal.open&&e.key.startsWith('Arrow')){e.preventDefault();spin(e.key==='ArrowLeft'?-.26:.26)}})
function showModel(id){
 modal.close()
 if(!tour())return
 const obj=models.find(m=>m.userData.id===id&&m.userData.hero)
 if(obj)examine(obj)
}
