// Keyframes describe only the approximate camera path. Each film has its own
// clock. Travel between recordings uses the same collision-aware walk as taps.
const traces=[
 [[0,-3.04,-4.76,90],[3,-3,-5.24,83],[7.3,-2.99,-6.32,88],[12,-2.9,-6.96,89],[17,-2.93,-7.42,80],[21,-2.87,-7.67,65],[24,-2.95,-7.76,35],[27,-3.01,-7.78,19],[29,-2.84,-7.68,5],[31.5,-2.39,-7.53,-12],[33,-1.96,-7.38,-19],[35,-1.51,-7.17,-40],[37,-1.15,-7,-43],[40,-.44,-6.83,-46]],
 [[0,.01,-6.33,-28],[3,.69,-6.47,-34],[6,1.81,-7.06,-15],[9,2.4,-7.32,-14],[12,3.05,-7.38,-17],[15,3.32,-7.5,-29],[17,3.27,-7.38,-56],[20,3.06,-7.24,-80],[23,2.96,-6.98,-90],[26,2.89,-6.35,-94],[29,2.86,-5.28,-90],[32,2.88,-4.86,-91],[35,2.9,-4.05,-98],[38,2.87,-3.01,-90],[41,2.88,-2.19,-97],[43,2.84,-.83,-94],[45,2.85,-.06,-100]],
 [[0,-.55,-2.83,-14],[1.5,-.83,-2.77,-53],[3,-1.1,-2.68,-87],[7,-1.25,-2.36,-91],[10,-1.25,-1.97,-92],[13,-1.22,-1.22,-98],[16,-1.23,-.41,-93],[19,-1.31,.48,-90],[22,-1.29,1.54,-89],[26,-1.25,2.17,-100],[30,-1.29,2.42,-94,-.39],[35,-1.27,1.29,-88,-.43],[39,-1.32,2.21,-93,-.35],[42,-1.27,3.28,-88],[45,-1.27,4.21,-93],[48,-1.29,5.27,-90],[51,-1.22,5.98,-95],[54,-1.25,7.19,-88],[59,-1.2,7.49,-87,-.33],[65,-1.25,7.56,-91,-.25],[70,-1.24,7.83,-95]],
 [[0,-1.48,7.21,-83],[3,-1.4,7.39,-87],[7.4,-1.38,7.82,-96]]
]
const footage=$('#footage'),film=$('#original'),transport=$('#guide')
const sequenceNames=['Миниатюры и ворота','Самураи и талисманы','Сказочные витрины','Русский стимпанк']
let pauseAt=0,shot=0,connecting=false,paused=false,journeyID=0
function stopGuide(){
 guided=false;connecting=false;paused=false;journeyID++
 film.pause();footage.hidden=true
 stage.classList.remove('following');footage.classList.remove('wideFilm');transport.textContent='▶ С видео'
}
function startGuide(){
 if(guided){
  paused=!paused
  if(paused){pauseAt=performance.now();film.pause()}
  else if(!connecting)playSegment()
  else if(flight)flight.began+=performance.now()-pauseAt
  transport.textContent=paused?'▶ Дальше':'Ⅱ Пауза'
  return
 }
 const i=closest?.index||0
 beginShot(i>=12&&i<=17?2:i>=6&&i<=11?1:0)
}
function beginShot(i){
 togglePlan(0);guided=true;connecting=true;shot=i
 stage.classList.add('following')
 transport.textContent='Ⅱ Пауза'
 footage.hidden=false;footage.classList.add('linking')
 $('#part').textContent=(i+1)+' / 4 · '+sequenceNames[i]
 $('#jump').textContent=i===3?'Сначала':'Дальше →'
 $('#linkNote').textContent='Идём к началу записи'
 film.src='path/'+i+'.mp4';film.load()
 const [,x,z,a]=traces[i][0]
 moveTo(x,z,a*pi/180,-.12)
}
function playSegment(){
 const id=journeyID
 film.play().catch(()=>{
  if(id===journeyID&&guided){
   paused=true;transport.textContent='▶ Дальше'
   $('#linkNote').textContent='Нажмите «Дальше» для воспроизведения'
   footage.classList.add('linking')
  }
 })
}
film.onplaying=()=>{if(guided)footage.classList.remove('linking')}
film.onended=()=>{
 if(!guided)return
 if(shot<3)beginShot(shot+1)
 else stopGuide()
}
film.onerror=()=>{if(guided){$('#linkNote').textContent='Не удалось открыть запись';footage.classList.add('linking')}}
function followFilm(){
 if(!guided||paused||overview)return
 if(connecting){
  if(flight)return
  connecting=false;$('#linkNote').textContent='Загружаем запись…';playSegment()
 }
 if(film.paused||film.seeking)return
 const track=traces[shot],now=film.currentTime
 let j=1
 while(j<track.length-1&&now>track[j][0])j++
 const a=track[j-1],b=track[j],u=clamp((now-a[0])/(b[0]-a[0]),0,1)
 // Smooth the entry/exit of turns while maintaining forward speed.
 const mix=k=>{const x=a[k]??-.13,y=b[k]??-.13;return x+(y-x)*(k>2?u*u*(3-2*u):u)}
 pose.x=mix(1);pose.z=mix(2);pose.yaw=mix(3)*pi/180;pose.pitch=mix(4);pose.zoom=1
 dirty=true
}
$('#jump').onclick=()=>beginShot((shot+1)%4)
$('#exitFilm').onclick=()=>{flight=null;stopGuide();dirty=true}
$('#swap').onclick=()=>footage.classList.toggle('wideFilm')
