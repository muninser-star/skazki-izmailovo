const $=s=>document.querySelector(s), modal=$('dialog')
const toys=[
['cover','Юная ведьма','Анна Фадеева','Рыжие локоны выбиваются из-под высокой шляпы. На околыше блестит большая пуговица, а с самого кончика свисает крошечный бубенчик. Попробуйте найти ещё один яркий акцент в сером наряде — маленькую сумочку в руке куклы.','Описание по витрине. Название условное.'],
['kitsune','Лиса Кицунэ','Японские легенды','У лисы в красном кимоно тонкие человеческие пальцы. Только заострённая мордочка и длинные уши выдают зверя. У её ног сидит рыжий лисёнок и смотрит прямо на неё. Обратите внимание, как золотой узор на рукаве повторяет изгиб хвоста.'],
['jacob','Карлик Нос','Яна Боева · По сказке Вильгельма Гауфа','На голове у Якоба поварской колпак. Рядом вытянула шею гусыня Мими. Оба героя заколдованы, и именно Мими поможет Якобу найти волшебную траву и вернуть прежний облик. Посмотрите, как бережно Якоб придерживает птицу.'],
['lina','Маленькая Лина','Яна Боева · «Ловец снежных крыс»','В заснеженном городе Лина запрокинула голову и закрыла глаза. Край её белого платья похож на сугроб у порога. Из-под него выглядывают красные штанишки. А кого Лина прижимает к плечу?'],
['neko','Манэки-нэко','Японская коллекция','Белый кот с красным ошейником поднял лапку к самому уху. Так он подзывает гостя. Рядом с ним устроилась круглая красная фигурка с суровыми бровями. Сравните кота с соседом слева — какой лапкой машет каждый из них?']
]
const icons={pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10 M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',cube:'M12 1L22 6.5V17.5L12 23L2 17.5V6.5Z M2 6.5L12 12L22 6.5 M12 12V23 M7 4L17 9'}
document.querySelectorAll('i').forEach(i=>i.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+icons[i.dataset.icon]+'"/></svg>')
let seed=23,rand=()=> (seed=seed*16807%2147483647)/2147483647
for(let i=0;i<120;i++){let s=rand()**3*4+1;$('#dust').insertAdjacentHTML('beforeend','<em style="left:'+rand()*100+'%;top:'+rand()*100+'%;opacity:'+rand()*.78+';width:'+s+'px;height:'+s+'px"></em>')}
let current=0
const src=i=>'media/'+toys[i][0]+'.jpg'
$('#thumbs').innerHTML=toys.map((t,i)=>'<button onclick="current==='+i+'?detail('+i+'):selectToy('+i+')" title="'+t[1]+'"><img alt="'+t[1]+'" src="'+src(i)+'"></button>').join('')
function selectToy(n){
 current=(n+5)%5
 const pic=$('#portrait img'),name=toys[current][1]
 pic.src=src(current);pic.className=current?'':'cut';pic.alt=name
 $('#tag b').textContent=name
 $('#counter').innerHTML='0'+(current+1)+' <small> / 05</small>'
 Array.from($('#thumbs').children).forEach((b,i)=>b.classList.toggle('active',i===current))
}
selectToy(0)
$('#tag').onclick=$('#portrait').onclick=()=>detail(current)
function show(title,html,img='',label=''){
 $('article').innerHTML=(img?'<img class="photo" src="media/'+img+'.jpg" alt="">':'')+'<div class="copy"><small>'+label+'</small><h2>'+title+'</h2>'+html+'</div>'
 modal.showModal();modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
function detail(i){
 let [img,name,author,desc,note]=toys[i]
 show(name,'<p>'+desc+'</p>'+(note?'<p><small>'+note+'</small></p>':'')+'<button class="visit" onclick="detail('+(i+1)%5+')">Следующий экспонат →</button>',img,author)
}
function collection(){show('Экспонаты','<div class="grid">'+toys.map((t,i)=>'<button onclick="detail('+i+')"><img src="'+src(i)+'" alt="">'+t[1]+'</button>').join('')+'</div>')}
const official='<a target="_blank" rel="noopener" href="https://www.kremlin-izmailovo.com/muzey-avtorskikh-kukol-skazki-na-vse-vremena">Страница музея ↗</a>'
function about(){show('Сказки на все времена','<p>В Кремле в Измайлово собрали более двух тысяч кукол и игрушек. Коллекция растёт уже больше 25 лет.</p><p>Маршрут начинается с народных промыслов и кукол-оберегов. Дальше встречаются герои сказок Пушкина, Гауфа и Андерсена. Отдельная часть музея посвящена японским легендам.</p><p>Создатели проекта Милена Курганова и Денис Хлыбов проводят экскурсии. В музее также есть мастер-классы и семейный квест.</p>'+official,'hall','Музей авторских кукол')}
function visit(){show('Как посетить','<p>Москва, Измайловское шоссе, 73Ж<br>Кремль в Измайлово, метро «Партизанская»</p><p>Ежедневно с 11:00 до 18:00<br>Последний вход в 17:40</p><p>Полный билет — 500 ₽, льготный — 300 ₽.<br>Билеты продаются в музее. Квест входит в стоимость.</p><p><a href="tel:+79104526286">+7 (910) 452-62-86</a><br><a href="tel:+79160371624">+7 (916) 037-16-24</a></p><p>Перед поездкой проверьте расписание и цены.</p>'+official)}
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('nav').classList.remove('open')})
const scenes=[
 ['japan','Японские легенды',3145/1126],
 ['festival','Праздник кукол',2954/1035],
 ['gate','Ворота тории',1.35],
 ['samurai','Самураи',2292/1227],
 ['spirit','Лиса Кицунэ',2179/907,1,.167,.68,.10,.29],
 ['luck','Кошки и тануки',2114/1112,4,.735,.79,.056,.11],
 ['tales','Сказки Гауфа',2597/1091,2,.61,.32,.067,.25],
 ['knights','Рыцари и королевы',2220/1127],
 ['dolls','Авторские куклы',2106/1010,0,.85,.32,.052,.23],
 ['steam','Русский стимпанк',.5625],
 ['snow','Снежный город',.757,3,.632,.376,.064,.082],
 ['horses','Монгольские сказки',1.35]
].map(([file,name,aspect,toy,x,y,rx,ry])=>({file,name,aspect,toy,x,y,rx,ry,clip:!['gate','snow','horses'].includes(file)}))
const view=$('#view'),world=$('#world'),stage=$('#tour'),rad=Math.PI/180,R=1300
const menu=$('#scene'),film=$('#film'),delta=a=>((a+180)%360+360)%360-180
let room=-1,yaw=0,pitch=0,z=1,nearest=0,drag=null,dist=0,height,f
for(let n=0;n<2;n++){
 const group=document.createElement('optgroup')
 group.label=n?'Сказки и фантазии':'Японская коллекция'
 scenes.slice(n*6,n*6+6).forEach((s,i)=>group.append(new Option((i+1+n*6)+' · '+s.name,i+n*6)))
 menu.append(group)
}
const strip=$('#strip')
scenes.forEach((s,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img src="'+(s.clip?'tour/':'media/')+s.file+'.jpg" alt="'+s.name+'">'
 b.onclick=()=>jump(i)
 strip.append(b)
})
function buildRoom(n){
 room=n
 const set=scenes.slice(n*6,n*6+6)
 let lo=0,hi=4*R
 for(let k=0;k<40;k++){
  height=(lo+hi)/2
  if(set.reduce((sum,s)=>sum+2*Math.atan(height*s.aspect/(2*R)),0)>2*Math.PI)hi=height
  else lo=height
 }
 let edge=0
 world.replaceChildren()
 for(const s of set){
  const w=height*s.aspect
  s.arc=2*Math.atan(w/(2*R))/rad
  s.center=edge+s.arc/2
  const path=(s.clip?'tour/':'media/')+s.file+'.jpg'
  const panel=document.createElement('div')
  panel.className='wall'
  panel.style.cssText='width:'+w+'px;height:'+height+'px;margin:'+(-height/2)+'px '+(-w/2)+'px;transform:rotateY('+(-s.center)+'deg) translateZ(-1300px);background-image:url('+path+');background-size:100% 100%'
  if(s.toy!=null){
   const b=document.createElement('button')
   b.className='point';b.textContent='+';b.setAttribute('aria-label',toys[s.toy][1])
   b.style.left=s.x*100+'%';b.style.top=s.y*100+'%'
   b.onclick=e=>{if(!e.detail||dist<7)detail(s.toy)}
   panel.append(b)
   panel.onclick=e=>{if(e.target===panel&&dist<7&&Math.abs(e.offsetX/w-s.x)<s.rx&&Math.abs(e.offsetY/height-s.y)<s.ry)detail(s.toy)}
  }
  world.append(panel)
  edge+=s.arc
 }
}
let base=1
function fit(i){
 const h=Math.min(view.clientHeight*.96,innerWidth*.976/scenes[i].aspect)
 base=h*R/height
}
function render(smooth=false){
 f=base*z
 world.style.setProperty('--size',Math.max(28,42*R/f)+'px')
 view.style.perspective=f+'px'
 world.style.transition=smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'transform .55s ease':'none'
 world.style.transform='translateZ('+f+'px) rotateX('+pitch+'deg) rotateY('+yaw+'deg)'
 nearest=scenes.findIndex((s,i)=>Math.floor(i/6)===room&&Math.abs(delta(yaw-s.center))<=s.arc/2+.0001)
 if(nearest<0)nearest=room*6
 if(strip.children[nearest].className!=='chosen'){
  for(const b of strip.children)b.className=''
  const b=strip.children[nearest]
  b.className='chosen'
  strip.scrollLeft=b.offsetLeft-strip.clientWidth/2+b.offsetWidth/2
 }
 menu.value=nearest
 film.hidden=!scenes[nearest].clip
}
function jump(i){
 const n=Math.floor(i/6),same=n===room
 if(!same)buildRoom(n)
 fit(i);yaw+=delta(scenes[i].center-yaw);pitch=0;z=1;render(same)
}
function resetView(){jump(nearest)}
function tour(){$('main').inert=true;stage.hidden=false;document.body.style.overflow='hidden';jump(0);$('.topbar .close').focus()}
function leave(){$('main').inert=false;stage.hidden=true;document.body.style.overflow='';$('.gold').focus()}
function turn(d){jump((nearest+d+scenes.length)%scenes.length)}
function zoom(d){z=Math.max(.65,Math.min(6,z+d));render()}
function movie(){
 const s=scenes[nearest];if(!s.clip)return
 $('article').innerHTML='<video controls playsinline muted autoplay aria-label="'+s.name+'" src="tour/'+s.file+'.mp4"></video>'
 modal.showModal()
}
modal.addEventListener('close',()=>{if($('video'))$('article').replaceChildren()})
view.onpointerdown=e=>{dist=0;drag=[e.clientX,e.clientY,yaw,pitch];e.target.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{if(!drag)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 dist=Math.hypot(dx,dy);yaw=drag[2]-dx/Math.max(f,innerWidth*.8)/rad;pitch=Math.max(-20,Math.min(20,drag[3]+dy/Math.max(f,innerHeight*.7)/rad));render()}
window.onpointerup=window.onpointercancel=()=>drag=null
view.onwheel=e=>{e.preventDefault();zoom(-e.deltaY*.001)}
window.onresize=()=>{if(!stage.hidden){fit(nearest);render()}}
window.onkeydown=e=>{
 if(modal.open||e.target===menu&&e.key!=='Escape')return
 if(e.key==='Escape'){if(!stage.hidden)leave();$('nav').classList.remove('open')}
 if(['ArrowRight','ArrowLeft'].includes(e.key)){const d=e.key==='ArrowRight'?1:-1;stage.hidden?selectToy(current+d):turn(d)}
 if(!stage.hidden&&['+','-','='].includes(e.key))zoom(e.key==='-'?-.25:.25)
}
