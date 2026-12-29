const $=s=>document.querySelector(s), modal=$('dialog')
const toys=[
['cover','Юная ведьма','Анна Фадеева','Рыжие локоны выбиваются из-под высокой шляпы. На околыше блестит большая пуговица, а с самого кончика свисает крошечный бубенчик. Попробуйте найти ещё один яркий акцент в сером наряде — маленькую сумочку в руке куклы.','Описание по витрине. Название условное.'],
['kitsune','Лиса Кицунэ','Японские легенды','У лисы в красном кимоно тонкие человеческие пальцы. Только заострённая мордочка и длинные уши выдают зверя. У её ног сидит рыжий лисёнок и смотрит прямо на неё. Обратите внимание, как золотой узор на рукаве повторяет изгиб хвоста.'],
['jacob','Карлик Нос','Яна Боева · По сказке Вильгельма Гауфа','На голове у Якоба поварской колпак. Рядом вытянула шею гусыня Мими. Оба героя заколдованы, и именно Мими поможет Якобу найти волшебную траву и вернуть прежний облик. Посмотрите, как бережно Якоб придерживает птицу.'],
['lina','Маленькая Лина','Яна Боева · «Ловец снежных крыс»','В заснеженном городе Лина запрокинула голову и закрыла глаза. Край её белого платья похож на сугроб у порога. Из-под него выглядывают красные штанишки. А кого Лина прижимает к плечу?'],
['neko','Манэки-нэко','Японская коллекция','Белый кот с красным ошейником поднял лапку к самому уху. Так он подзывает гостя. Рядом с ним устроилась круглая красная фигурка с суровыми бровями. Сравните кота с соседом слева — какой лапкой машет каждый из них?'],
['tanuki','Тануки','Японская коллекция','На подушке восседает зверёк в полосатых штанах. Он поднёс к мордочке маленькую пиалу, а другой лапой держит бутылочку. Найдите на нижней полке его двойника в широкой соломенной шляпе. Что у них общего, кроме круглого живота?'],
['guardian','Лиса у ворот','Японская коллекция','У красных ворот тории сидят две лисы. У этой острые уши, узкие глаза и хвост, поднятый почти до самой головы. Отыщите вторую лису и посмотрите, у какой из них из пасти свисает золотистая кисточка.','Название описательное.'],
['drummer','Маленький барабанщик','Витрина европейских сказок','Золотая тесьма на кивере, зелёный мундир и барабан на белой перевязи. Барабанщик уже занёс одну палочку, а вторую опустил к самому ободу. По соседству с ним дежурят собаки с огромными глазами.','Название описательное.'],
['warrior','Легенда о 47 ронинах','Японская коллекция','Один воин выдвинул ногу вперёд и склонился к мечу. За его плечом видна спина другого. Попробуйте проследить взглядом, как красные шнуры соединяют пластины доспехов и повторяют линии обуви.']
]
const icons={pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10 M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',cube:'M12 1L22 6.5V17.5L12 23L2 17.5V6.5Z M2 6.5L12 12L22 6.5 M12 12V23 M7 4L17 9'}
document.querySelectorAll('i').forEach(i=>i.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+icons[i.dataset.icon]+'"/></svg>')
let seed=23,rand=()=> (seed=seed*16807%2147483647)/2147483647
for(let i=0;i<120;i++){let s=rand()**3*4+1;$('#dust').insertAdjacentHTML('beforeend','<em style="left:'+rand()*100+'%;top:'+rand()*100+'%;opacity:'+rand()*.78+';width:'+s+'px;height:'+s+'px"></em>')}
let current=0
const src=i=>'media/'+toys[i][0]+'.jpg'
$('#thumbs').innerHTML=toys.map((t,i)=>'<button onclick="current==='+i+'?detail('+i+'):selectToy('+i+')" title="'+t[1]+'"><img alt="'+t[1]+'" src="'+src(i)+'"></button>').join('')
function selectToy(n){
 current=(n+toys.length)%toys.length
 const pic=$('#portrait img'),name=toys[current][1]
 pic.src=src(current);pic.className=current?'':'cut';pic.alt=name
 $('#tag b').textContent=name
 $('#counter').innerHTML=String(current+1).padStart(2,'0')+' <small> / '+String(toys.length).padStart(2,'0')+'</small>'
 const reel=$('#thumbs')
 Array.from(reel.children).forEach((b,i)=>b.classList.toggle('active',i===current))
 const item=reel.children[current]
 reel.scrollLeft=item.offsetLeft-reel.offsetLeft-(reel.clientWidth-item.clientWidth)/2
}
selectToy(0)
$('#tag').onclick=$('#portrait').onclick=()=>detail(current)
function show(title,html,img='',label=''){
 $('article').innerHTML=(img?'<img class="photo" src="media/'+img+'.jpg" alt="">':'')+'<div class="copy"><small>'+label+'</small><h2>'+title+'</h2>'+html+'</div>'
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
function detail(i){
 let [img,name,author,desc,note]=toys[i]
 show(name,'<p>'+desc+'</p>'+(note?'<p><small>'+note+'</small></p>':'')+'<button class="visit" onclick="detail('+(i+1)%toys.length+')">Следующий экспонат →</button><button class="gold locate" onclick="focusExhibit('+i+')">К витрине</button><button class="visit locate" onclick="showModel('+i+')">Повернуть в 3D</button>',img,author)
}
function collection(){show('Экспонаты','<div class="grid">'+toys.map((t,i)=>'<button onclick="detail('+i+')"><img src="'+src(i)+'" alt="">'+t[1]+'</button>').join('')+'</div>')}
const official='<a target="_blank" rel="noopener" href="https://www.kremlin-izmailovo.com/muzey-avtorskikh-kukol-skazki-na-vse-vremena">Страница музея ↗</a>'
function about(){show('Сказки на все времена','<p>В Кремле в Измайлово собрали более двух тысяч кукол и игрушек. Коллекция растёт уже больше 25 лет.</p><p>Маршрут начинается с народных промыслов и кукол-оберегов. Дальше встречаются герои сказок Пушкина, Гауфа и Андерсена. Отдельная часть музея посвящена японским легендам.</p><p>Милена Курганова и Денис Хлыбов, создатели проекта, проводят экскурсии по всей коллекции и отдельно по японской экспозиции. В музее можно пройти семейный квест, расписать матрёшку или фарфоровую фигурку.</p><h3>Что искать в витринах</h3><p>В японской коллекции загляните за красные ворота тории. Среди лис и воинов спрятались кошки с поднятой лапой. В снежном городе Яны Боевой найдите маленькую Лину и её необычного спутника.</p><h3>О виртуальной прогулке</h3><p>Фотографии и видео сняты в музее. Интерьер и фигурки смоделированы по этой съёмке. Планировка, размеры и детали со скрытых сторон приблизительны. В меню витрин можно сравнить модели с оригиналами.</p><button class="visit" onclick="visit()">Спланировать посещение</button><br>'+official,'hall','Музей авторских кукол')}
function visit(){show('Как посетить','<p>Москва, Измайловское шоссе, 73Ж<br>Кремль в Измайлово, метро «Партизанская»</p><p>Ежедневно с 11:00 до 18:00<br>Последний вход в 17:40</p><p>Полный билет — 500 ₽, льготный — 300 ₽.<br>Билеты продаются в музее. Квест входит в стоимость.</p><h3>Кураторские экскурсии 12+</h3><p>В субботу и воскресенье в 12:00 и 15:00. Продолжительность 1–1,5 часа, до 10 человек. Стоимость — 1 000 ₽ с участника. Обязательна предварительная запись.</p><p><a href="tel:+79104526286">+7 (910) 452-62-86</a><br><a href="tel:+79160371624">+7 (916) 037-16-24</a></p><p>Перед поездкой проверьте расписание и цены.</p>'+official)}
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('nav').classList.remove('open')})
// Each exhibit is positioned by fractional coordinates on its original photograph.
const scenes=[
 ['japan','Японские легенды',3145/1126],
 ['festival','Праздник кукол',2954/1035],
 ['gate','Ворота тории',1.35],
 ['samurai','Самураи',2292/1227],
 ['spirit','Лиса Кицунэ',2179/907],
 ['luck','Кошки и тануки',2114/1112],
 ['tales','Сказки Гауфа',2597/1091],
 ['knights','Рыцари и королевы',2220/1127],
 ['dolls','Авторские куклы',2106/1010],
 ['steam','Русский стимпанк',.5625],
 ['snow','Снежный город',.757],
 ['horses','Монгольские сказки',1.35]
].map(([file,name,aspect],id)=>{
 const clip=!['gate','snow','horses'].includes(file)
 return {file,name,aspect,id,clip,path:(clip?'tour/':'media/')+file+'.jpg'}
})
const exhibits=[
 {toy:0,scene:'dolls',x:.85,y:.32,rx:.052,ry:.23},
 {toy:1,scene:'spirit',x:.167,y:.68,rx:.10,ry:.29},
 {toy:2,scene:'tales',x:.61,y:.32,rx:.067,ry:.25},
 {toy:3,scene:'snow',x:.632,y:.376,rx:.064,ry:.082},
 {toy:4,scene:'luck',x:.735,y:.79,rx:.056,ry:.11},
 {toy:5,scene:'luck',x:.46,y:.615,rx:.063,ry:.15},
 {toy:6,scene:'gate',x:.727,y:.591,rx:.108,ry:.2},
 {toy:7,scene:'tales',x:.111,y:.276,rx:.05,ry:.21},
 {toy:8,scene:'samurai',x:.278,y:.495,rx:.122,ry:.23}
]
window.addEventListener('keydown',e=>{
 if(modal.open)return
 if(e.key==='Escape')$('nav').classList.remove('open')
 if($('#tour').hidden&&$('#pano').hidden&&['ArrowRight','ArrowLeft'].includes(e.key))selectToy(current+(e.key==='ArrowRight'?1:-1))
})
