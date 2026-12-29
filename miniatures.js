// Reusable sculpted miniatures. Geometry is indexed and batched per object, with a separate detail level for close inspection.
const sculptureCache=new Map()
const designs=['Юная ведьма','Кицунэ','Карлик Нос','Маленькая Лина','Манэки-нэко','Тануки','Лиса у ворот','Барабанщик','Ронин','Кукла в кимоно','Придворная дама','Кокэси','Дарума','Лунный заяц','Дракон','Дама в короне','Рыцарь','Механический конь','Сказочник','Снежный дом','Пони','Всадник степи','Кукла в голубом платье','Фонарик','Зимняя сова','Самурайский шлем','Белая гусыня','Заводной робот','Лесной гном','Девочка с веером']
function sculpture(id,variant=0,large=false){
 const key=[id,variant,large].join('/')
 if(sculptureCache.has(key))return sculptureCache.get(key)
 const T=THREE,P=Math.PI,D=large?24:9,V=(x,y,z)=>new T.Vector3(x,y,z)
 const pos=[],norm=[],colors=[],indices=[]
 const mat=new T.Matrix4(),rotation=new T.Quaternion(),sc=new T.Vector3(),vec=new T.Vector3(),normal=new T.Matrix3(),color=new T.Color()
 const black=0x211c29,ink=0x302b3e,ivory=0xfff1cc,white=0xfffaf0,red=0xc52527,gold=0xeab54d,skin=0xffc595,brown=0x673729,bronze=0xad6336,steel=0x7d8b99,jade=0x186761,pink=0xe38b83
 let cloth=[0xb52435,0x236187,0x287562,0x81538a,0xd99029,0x3e4766][variant%6]
 const sphere=new T.SphereGeometry(1,D,large?16:6),unit=new T.BoxGeometry()
 function add(g,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  if(rx?.isQuaternion)rotation.copy(rx);else rotation.setFromEuler(new T.Euler(rx,ry,rz))
  mat.compose(V(x,y,z),rotation,sc.set(w,h,d));normal.getNormalMatrix(mat);color.set(c)
  let base=pos.length/3,attr=g.attributes
  for(let i=0;i<attr.position.count;i++){
   vec.fromBufferAttribute(attr.position,i).applyMatrix4(mat);pos.push(vec.x,vec.y,vec.z)
   vec.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);norm.push(vec.x,vec.y,vec.z)
   const k=.86+.14*vec.y
   colors.push(color.r*k,color.g*k,color.b*k)
  }
  if(g.index)for(let i of g.index.array)indices.push(i+base)
  else for(let i=0;i<attr.position.count;i++)indices.push(base+i)
 }
 const o=(...a)=>add(sphere,...a),box=(...a)=>add(unit,...a)
 function cyl(c,x,y,z,top,bottom,h,depth=1,rx=0,ry=0,rz=0){add(new T.CylinderGeometry(top,bottom,h,D+3),c,x,y,z,1,1,depth,rx,ry,rz)}
 function ring(c,x,y,z,r,b,vertical=false,squash=1){add(new T.TorusGeometry(r,b,large?9:5,D+4),c,x,y,z,1,squash,1,vertical?0:P/2)}
 function bar(c,a,b,r,t=r){
  const u=V(...a),v=V(...b),dir=v.clone().sub(u),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.clone().normalize())
  add(new T.CylinderGeometry(t,r,dir.length(),large?16:7),c,...u.lerp(v,.5).toArray(),1,1,1,q)
 }
 function curve(c,r,...pts){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),large?24:8,r,large?9:5,false),c,0,0,0)}
 function bead(c,x,y,z,r){o(c,x,y,z,r,r,r)}
 function pleats(c,base,top,r,s,depth=1){
  const g=new T.CylinderGeometry(s,r,top-base,large?128:48,5),a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const k=Math.atan2(a.getX(i),a.getZ(i)),f=1+.056*Math.cos(12*k)
   a.setXYZ(i,a.getX(i)*f,a.getY(i)+.009*Math.sin(k*6),a.getZ(i)*f*depth)
  }
  g.computeVertexNormals();add(g,c,0,(top+base)/2,0)
 }
 function rosette(x,y,z,r,c){
  for(let j=0;j<5;j++)bead(c,x+r*.75*Math.sin(j*1.257),y+r*.75*Math.cos(j*1.257),z,r*.49)
  bead(gold,x,y,z+r*.39,r*.42)
 }
 const sides=[-1,1]
 function ears(c,y,w,z,r){
  for(const a of sides){
   cyl(c,a*w,y,z,.004,r,r*2.35,.76,0,0,-a*.23)
   cyl(pink,a*w,y,z+r*.45,.002,r*.63,r*1.48,.46,0,0,-a*.23)
  }
 }
 if(id===4||id===5||id===13||id===24){
  const rac=id===5,owl=id===24,bunny=id===13,f=rac?0x72604d:owl?0xd4c0aa:white
  o(f,0,.35,0,.307,.36,.25);o(rac?ivory:white,0,.33,.083,.251,.302,.187)
  o(f,0,.743,0,.376,.321,.301)
  if(owl){
   for(let a of sides)o(0x9c7960,a*.26,.4,0,.11,.286,.167,0,0,a*.19)
  }else if(!bunny)ears(f,1,.229,0,.133)
  for(const a of sides){
   if(bunny){o(white,a*.14,1.175,0,.094,.27,.078,0,0,-a*.23);o(pink,a*.14,1.18,.05,.058,.222,.036,0,0,-a*.23)}
   o(f,a*.15,.073,.098,.128,.077,.165)
   if(rac||owl)o(rac?0x48362d:ivory,a*.157,.777,.25,.159,.129,.054,0,0,a*.18)
   o(owl?gold:black,a*.145,.78,rac||owl?.302:.275,.071,.089,.028)
   if(owl)bead(black,a*.145,.78,.319,.049)
   bead(white,a*.145-.019,.807,owl?.367:rac?.332:.304,.016)
   o(ivory,a*.052,.672,.281,.076,.055,.039)
   if(!owl)for(let j=0;j<3;j++)bar(rac?white:bronze,[a*.21,.696-j*.025,.249],[a*.34,.741-j*.06,.162],.006)
  }
  bead(owl?gold:rac?black:red,0,.692,.321,.032)
  curve(black,.007,[-.05,.645,.313],[0,.665,.321],[.05,.645,.313])
  if(!owl){
   ring(red,0,.5,0,.256,.039,false,.86);bead(gold,0,.471,.255,.054)
   curve(f,.049,[.13,.14,-.12],[.28,.13,-.25],[.26,.32,-.34],[.04,.42,-.295])
  }
  if(id===4){
   o(white,-.341,.49,.108,.122,.289,.115,0,0,-.17);o(white,-.39,.746,.16,.115,.118,.123)
   for(let i=-1;i<=1;i++)bar(bronze,[-.39+i*.046,.71,.273],[-.39+i*.046,.76,.283],.007)
   o(red,.211,.275,.173,.162,.178,.133);o(ivory,.211,.299,.274,.122,.104,.063)
   for(const a of sides)bead(black,.211+a*.052,.31,.33,.015)
   o(gold,-.062,.279,.264,.157,.206,.037)
   for(let i=0;i<4;i++)bar(brown,[-.133,.183+.06*i,.304],[.01,.22+.06*i,.304],.009)
   o(white,.265,.426,.094,.093,.149,.106)
   for(const a of sides)o(black,a*.102,.978,.177,.045,.073,.036,-.74,0,a*.27)
  }
  if(rac){
   cyl(0x473e46,0,.26,0,.303,.355,.23,.82)
   for(let j=0;j<20;j++)bar(0xac9f87,[Math.sin(j*.315)*.305,.37,Math.cos(j*.315)*.251],[Math.sin(j*.315)*.356,.15,Math.cos(j*.315)*.296],.007)
   for(const a of sides)o(0x624444,a*.282,.453,.064,.125,.186,.167,0,0,a*.51)
   cyl(ivory,-.29,.537,.282,.112,.059,.078)
   cyl(jade,.233,.316,.261,.078,.099,.206);cyl(jade,.233,.456,.261,.032,.04,.08)
   for(const a of sides)o(f,a*.249,.425,.24,.086,.064,.082)
   if(variant){cyl(0xbc8546,0,1.069,0,.11,.467,.19);ring(gold,0,.98,0,.448,.025)}
  }
  if(bunny)for(const a of sides)o(white,a*.126,.349,.23,.071,.156,.064,0,0,-a*.58)
 }else if(id===6){
  const fur=variant?0xc87437:0x9b9b97
  o(fur,0,.434,-.058,.214,.408,.276,.42)
  o(fur,0,.758,.095,.173,.343,.17,.22)
  curve(fur,.107,[0,.167,-.19],[0,.265,-.419],[.024,.556,-.462],[0,.792,-.465])
  cyl(fur,0,.875,-.46,.01,.111,.193,1,.2)
  o(fur,0,1,.128,.211,.189,.208);o(fur,0,.946,.289,.122,.082,.182)
  ears(fur,1.18,.126,.108,.085);bead(black,0,.972,.456,.036)
  for(const a of sides){
   o(black,a*.108,1.025,.302,.052,.014,.017,0,0,a*.31)
   o(fur,a*.153,.202,-.116,.134,.201,.2)
   bar(fur,[a*.101,.522,.16],[a*.102,.053,.204],.073,.052)
   o(fur,a*.102,.046,.246,.067,.046,.11)
  }
  cyl(red,0,.743,.16,.173,.25,.268,.92);ring(red,0,.873,.145,.176,.022)
  bar(gold,[0,.924,.414],[0,.689,.418],.008);cyl(gold,0,.635,.418,.015,.039,.127)
 }else if(id===12||id===23||id===11){
  if(id===12){
   o(cloth,0,.424,0,.418,.443,.39);o(ivory,0,.567,.247,.349,.234,.149)
   for(const a of sides){
    o(black,a*.131,.572,.387,.058,.06,.021)
    curve(black,.021,[a*.029,.61,.397],[a*.172,.696,.352],[a*.266,.69,.299])
    curve(black,.014,[0,.49,.393],[a*.126,.46,.39],[a*.24,.491,.343])
    for(let i=0;i<3;i++)bar(gold,[a*(.078+.063*i),.14,.29-.04*i],[a*(.089+.066*i),.28,.369-.031*i],.013)
   }
  }else if(id===23){
   o(cloth,0,.55,0,.341,.461,.341)
   for(let i=-5;i<=5;i++)ring(gold,0,.55+i*.076,0,.34*Math.sqrt(1-(i*.076/.46)**2),.009)
   for(let y of [.09,1.01])cyl(black,0,y,0,.19,.19,.098)
   ring(black,0,1.059,0,.124,.014,true)
  }else{
   cyl(cloth,0,.363,0,.159,.191,.707);o(ivory,0,.91,0,.275,.26,.264)
   o(black,0,1.028,-.074,.288,.218,.268);bead(black,0,1.228,0,.115)
   for(let a of sides){o(black,a*.091,.919,.247,.012,.038,.016);o(pink,a*.142,.863,.218,.044,.023,.024)}
   o(red,0,.837,.255,.032,.01,.01)
   for(let y of [.054,.116,.549,.61])ring(gold,0,y,0,.192-y*.047,.01)
   for(let j=0;j<6;j++)rosette(.148*Math.sin(j*1.05),.228+.044*j,.167*Math.cos(j*1.05),.047,ivory)
  }
 }else if(id===26){
  o(white,0,.25,0,.26,.206,.382)
  curve(white,.076,[0,.305,.212],[0,.487,.34],[0,.792,.205],[0,.892,.302])
  bead(white,0,.902,.29,.117);o(0xf19c32,0,.882,.436,.079,.041,.107)
  for(let a of sides){o(white,a*.198,.301,-.05,.092,.146,.342,-.28);bead(black,a*.075,.929,.369,.019);o(gold,a*.108,.04,.176,.082,.04,.171)}
 }else if(id===17||id===20){
  const c=id===17?0x537177:cloth===0xb52435?0x78412d:0xaa794f
  o(c,0,.562,0,.203,.212,.48)
  o(c,0,.792,.348,.156,.313,.189,.52);o(c,0,.985,.508,.149,.149,.244,.33)
  o(brown,0,.933,.686,.124,.106,.129)
  for(let a of sides){
   bead(black,.124*a,1.02,.556,.033);cyl(c,a*.096,1.144,.422,.003,.055,.162)
   for(let k of sides){
    let x=.14*a,z=k*.312,d=a*k*.104
    bar(c,[x,.569,z],[x,.29,z+d],.092,.047);bar(c,[x,.29,z+d],[x,.059,z-d*.6],.048,.036)
    bead(id===17?gold:c,x,.29,z+d,.062);cyl(black,x,.055,z-d*.6,.056,.075,.099)
   }
   o(brown,a*.174,.63,-.052,.043,.144,.166)
   ring(gold,a*.219,.578,-.036,.064,.014,true)
  }
  for(let j=0;j<8;j++)o(black,0,.726+j*.052,.121+j*.034,.069,.081,.072)
  curve(black,.061,[0,.655,-.31],[0,.61,-.58],[0,.193,-.682])
  if(id===17)for(let j=0;j<8;j++)ring(gold,0,.558,j*.074-.264,.212,.011,true)
 }else if(id===14){
  const pts=Array.from({length:42},(_,j)=>[.286*Math.sin(j*.245),.08+j*.023,.238*Math.cos(j*.245)])
  curve(0x205276,.094,...pts)
  pts.forEach(([x,y,z],i)=>{if(i%2===0)cyl(gold,x,y+.095,z,.003,.039,.138)})
  const [x,y,z]=pts.at(-1)
  o(jade,x,y,z,.167,.139,.176);o(jade,x,y-.02,z+.155,.134,.076,.143)
  for(const a of sides){
   bead(gold,x+a*.105,y+.038,z+.11,.037)
   bar(ivory,[x+a*.105,y+.071,z],[x+a*.154,y+.298,z-.095],.032,.003)
   curve(gold,.009,[x+a*.087,y,z+.238],[x+a*.31,y-.067,z+.243],[x+a*.337,y+.097,z+.08])
  }
 }else if(id===19){
  box(cloth,0,.4,0,.66,.8,.54)
  cyl(0x594463,0,.989,0,.01,.589,.52,1,0,P/4)
  box(white,.17,1.074,-.068,.102,.41,.122)
  for(let a of sides)for(let y of [.308,.642]){
   box(0xffcb65,.155*a,y,.272,.156,.172,.022);box(brown,.155*a,y,.29,.017,.19,.016)
   box(white,.155*a,y-.091,.291,.205,.037,.046)
   box(0xffcb65,.332*a,y,0,.02,.15,.14)
  }
  for(let i=0;i<8;i++)o(white,.29*Math.sin(i*.785),.798,.29*Math.cos(i*.785),.152,.061,.159)
 }else if(id===27){
  box(steel,0,.57,0,.465,.395,.281);box(bronze,0,.946,0,.442,.279,.326)
  for(let a of sides){
   bar(steel,[.144*a,.38,0],[.144*a,.109,0],.065);box(black,.144*a,.068,.035,.157,.123,.234)
   bead(gold,.26*a,.677,0,.081);bar(bronze,[.26*a,.678,0],[.354*a,.345,0],.058);bead(steel,.355*a,.332,0,.074)
   bead(0x84f5ed,.103*a,.969,.155,.066)
  }

  ring(gold,0,.55,.164,.119,.021,true);bar(black,[0,.55,.17],[.051,.63,.18],.014)
  bar(gold,[0,1.088,0],[0,1.228,0],.012);bead(red,0,1.24,0,.04)
 }else{
  const witch=id===0,fox=id===1,chef=id===2,lina=id===3,drum=id===7,ronin=id===8,kimono=[1,9,10,29].includes(id),knight=id===16,helm=id===25,old=[2,18,21,28].includes(id),dress=[0,3,15,22].includes(id)||kimono
  const hair=witch?0xcc6c32:lina?0xefca79:old?0x9c7d60:kimono||ronin?black:variant%2?brown:0x9b5231
  const silk=witch?0xada18d:fox?0xa22224:chef?0x743534:lina?ivory:drum?0x23624f:ronin?0x92232a:knight?steel:id===22?0x5ca9bc:cloth
  if(!helm){
   for(const a of sides){
    const x=(ronin?.154:.079)*a,z=ronin?.116*a:.003
    bar(lina?red:drum?ivory:ink,[a*.072,.482,0],[x,.063,z],.081,.044)
    o(lina?white:black,x,.053,z+.042,.069,.056,.112)
    if(witch||id===22)for(let k=0;k<4;k++)cyl(0xa6a6af,x,.111+k*.046,0,.052+k*.004,.051+k*.004,.022)
    if(lina)ring(white,x,.112,0,.063,.024)
   }
   cyl(silk,0,.584,0,.159,.119,.344,.82)
   if(dress){
    const hem=kimono?.036:id===15?.057:.298,r=kimono?.253:id===15?.342:.235
    pleats(silk,hem,.548,r,.118,.89)
    ring(fox?gold:ivory,0,hem+.018,0,r,.017,false,.89)
    for(let i=0;i<16;i++){
     const a=i*pi/8
     if(witch||lina||id===22)o(ivory,r*Math.sin(a),hem,.89*r*Math.cos(a),.045,.027,.039)
     if(i%2===0||large)rosette((r-.024)*Math.sin(a),hem+.072+.027*Math.cos(a*4),(r-.024)*.894*Math.cos(a),.023,lina?0xd4ae72:witch?0x4c4143:ivory)
    }
    if(witch||id===22)for(let j=0;j<2;j++)ring(ink,0,hem+.044+j*.019,0,r-.016-j*.009,.006,false,.9)
   }else{
    cyl(silk,0,.435,0,.143,.187,.153,.8)
    ring(gold,0,.368,0,.184,.011,false,.82)
   }
   cyl(fox?0x26749b:witch?ink:gold,0,.55,0,.15,.149,kimono?.121:.042,.89)
   for(let a of sides){
    if(kimono||drum||knight)bar(ivory,[-a*.104,.752,.094],[a*(drum?.123:.061),.553,.124],.018)
    if(kimono)o(fox?0x2d83ad:gold,a*.093,.565,-.146,.121,.078,.068,0,0,a*.33)
    const hand=drum?[a*.169,.551,.283]:lina?[a*.136,.739,.175]:ronin?[a*.24,.56,.211]:[a*.205,.438,.116]
    const elbow=[a*.224,.576,.043]
    bar(silk,[a*.131,.69,0],elbow,.07,kimono?.123:.055)
    bar(silk,elbow,hand,kimono?.125:.056,kimono?.094:.042)
    if(kimono){
     o(silk,a*.229,.488,.052,.098,.184,.123)
     for(let j=0;j<4;j++)rosette(a*.277,.382+j*.069,.142,.017,ivory)
    }
    bead(skin,...hand,.049)
    if(!drum&&!lina&&!ronin)ring(ivory,a*.207,.489,.097,.055,.013)
    if(ronin||knight){
     for(let k=0;k<3;k++)box(ronin?red:steel,.188*a,.709-k*.038,0,.135,.049,.223,0,0,a*.21)
    }
   }
   cyl(skin,0,.762,0,.065,.061,.123)
   if(ronin||knight){
    for(let j=0;j<7;j++){
     cyl(j%2?(ronin?red:steel):ink,0,.521+j*.032,0,.169,.175,.038,.88)
     for(const a of sides)bead(gold,a*.082,.522+j*.032,.137,.009)
    }
    bar(steel,[-.3,.541,.226],[.512,.148,.34],.024,.006)
    bar(black,[-.348,.563,.221],[-.16,.472,.248],.029)
    bead(gold,-.15,.473,.25,.043)
   }else for(let j=0;j<4;j++)bead(witch?brown:gold,0,.586+j*.04,.127,.013)
   if(drum){
    cyl(0xab3929,0,.404,.241,.179,.179,.165)
    for(const y of [.328,.48])ring(gold,0,y,.241,.18,.014)
    cyl(ivory,0,.49,.241,.178,.178,.007)
    for(let j=0;j<16;j++)bar(ivory,[.18*Math.sin(j*pi/8),.404+(j%2?-.07:.07),.241+.18*Math.cos(j*pi/8)],[.18*Math.sin((j+1)*pi/8),.404+(j%2?.07:-.07),.241+.18*Math.cos((j+1)*pi/8)],.005)
    for(let a of sides)bar(brown,[.203*a,.56,.24],[a*.03,.622+.103*a,.393],.009)
   }
   if(large&&kimono){
    for(let i=0;i<20;i++){
     let a=i*P/10
     let y=.239+.068*Math.cos(a*3),r=(.253-.135*(y-.036)/.512)*(1+.056*Math.cos(12*a))
     rosette(r*Math.sin(a),y,r*.89*Math.cos(a),.018,i%2?gold:ivory)
    }
   }
   if(witch){box(0x9e244b,-.217,.354,.106,.114,.094,.084);ring(brown,-.215,.388,.116,.048,.009,true);bead(gold,-.219,.374,.154,.014)}
   if(id===29)for(let j=-5;j<=5;j++)bar(j%2?gold:red,[.205,.439,.159],[.205+Math.sin(j*.19)*.188,.439+.188*Math.cos(j*.19),.168],.019)
   if(lina||old){
    for(let j=0;j<15;j++)bead(lina?white:ivory,.144*Math.sin(j*.419),.721,.126*Math.cos(j*.419),.036)
   }
  }
  if(fox){
   o(white,0,.937,0,.177,.212,.147)
   ears(white,1.121,.129,0,.073)
   o(white,0,.865,.119,.08,.071,.139);bead(black,0,.85,.25,.024)
   for(let a of sides){
    o(black,.089*a,.954,.131,.054,.014,.013,0,0,a*.45)
    curve(red,.009,[.024*a,1.083,.115],[.071*a,1.031,.127],[.14*a,1.022,.083])
    bar(red,[a*.072,.911,.139],[a*.143,.929,.094],.007)
   }
   curve(0xc77434,.079,[0,.171,-.101],[.279,.171,-.199],[.347,.356,-.105],[.331,.573,-.092])
   cyl(ivory,.33,.648,-.096,.01,.079,.161)
  }else if(!helm){
   o(hair,0,.969,-.052,.217,.221,.189)
   o(ronin?ivory:skin,0,.935,.027,.195,.211,.181)
   for(let a of sides){
    const x=.081*a
    if(lina||kimono){
     curve(black,.006,[x-.043,.937,.193],[x,.923,.198],[x+.043,.938,.19])
    }else{
     o(white,x,.937,.193,.041,.039,.014)
     o(witch?0x536773:brown,x,.937,.203,.03,.036,.012)
     o(black,x,.936,.214,.019,.027,.009);bead(white,x-.009,.95,.222,.008)
    }
    curve(hair,.007,[x-.039,.993,.181],[x,1.002,.194],[x+.039,.99,.182])
    o(pink,a*.116,.89,.169,.032,.015,.006,0,a*.61,0)
    if(ronin)bar(ink,[a*.04,.969,.21],[a*.175,1.058,.09],.019)
    if(!kimono&&!drum&&!ronin&&!knight){
     for(let j=0;j<3;j++){
      let pts=[]
      for(let k=0;k<24;k++)pts.push([a*(.187+.026*Math.sin(k*.82+j)+.024*j),1.079-k*(witch?.017:.013),.116-j*.093+.026*Math.cos(k*.82)])
      curve(hair,.031,...pts)
     }
    }
   }
   o(skin,0,.894,chef?.262:.206,.026,.026,chef?.118:.021,chef?-.215:0)
   curve(red,.007,[-.034,.845,.187],[0,.836,.191],[.034,.846,.187])
   if(old){
    for(let a of sides)o(hair,.045*a,.862,.209,.063,.023,.022,0,0,-a*.21)
    if(!chef)cyl(hair,0,.762,.127,.11,.016,.184,.64)
   }
   if(witch||id===22||lina){
    for(let i=-4;i<=4;i++){
     const x=.044*i
     curve(hair,.036,[x*.55,1.137,-.147],[x,.99,-.226+x*x*2.7],[x+.013,.888,-.206+x*x*2.5],[x-.01,.784,-.159+x*x*1.04],[x,.717,-.183])
    }
   }
   if(kimono||ronin){
    bead(black,0,1.173,-.08,.105)
    for(let a of sides){o(black,.176*a,.958,-.04,.061,.181,.145);if(ronin)bar(gold,[a*.139,1.056,.087],[a*.157,1.151,-.099],.014);else rosette(.179*a,1.075,.076,.043,red)}
    if(!ronin)bar(gold,[-.229,1.087,-.112],[.229,1.201,-.112],.009)
   }
   if(witch||id===28){
    const hat=witch?ink:red
    cyl(hat,0,1.151,0,.151,.239,.226)
    bar(hat,[0,1.25,0],[-.192,1.439,-.03],.151,.06)
    bar(hat,[-.192,1.435,-.03],[-.36,1.504,-.03],.063,.004)
    bead(gold,-.362,1.48,-.03,.026)
    ring(black,0,1.055,0,.238,.023)
    ring(gold,0,1.107,0,.217,.009)
    ring(gold,-.087,1.112,.201,.054,.012,true);bead(ivory,-.087,1.112,.201,.041)
   }
   if(drum){
    cyl(black,0,1.209,0,.222,.205,.28);ring(gold,0,1.347,0,.22,.009)
    o(black,0,1.074,.146,.204,.023,.151);bead(gold,0,1.218,.209,.052)
   }
   if(chef){cyl(ivory,0,1.158,0,.215,.194,.146);for(let j=0;j<7;j++)bead(ivory,.143*Math.sin(.898*j),1.251,.143*Math.cos(.898*j),.096)}
   if(id===15||id===10){
    cyl(gold,0,1.151,0,.18,.15,.121)
    for(let i=0;i<8;i++){const x=.162*Math.sin(i*pi/4),z=.162*Math.cos(i*pi/4);cyl(gold,x,1.246,z,.004,.064,.149);bead(red,x,1.326,z,.021)}
   }
   if(lina||id===21){o(lina?ivory:brown,0,1.126,0,.261,.137,.209);ring(lina?white:gold,0,1.089,0,.223,.026);bead(white,0,1.274,0,.062)}
  }
  if(helm||id===16){
   const y=helm?.32:1.101
   o(ink,0,y-.042,0,.273,.227,.268)
   for(let i=0;i<4;i++)cyl(helm?red:steel,0,y-i*.053,0,.254+.015*i,.272+.015*i,.052)
   for(const a of sides)curve(gold,.021,[0,y+.016,.268],[a*.153,y+.114,.243],[a*.278,y+.262,.163])
   bead(gold,0,y+.041,.265,.051)
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,list] of [['position',pos],['normal',norm],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(list,3))
 g.setIndex(indices);g.computeBoundingBox()
 const b=g.boundingBox,scale=1/(b.max.y-b.min.y)
 g.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);g.scale(scale,scale,scale)
 g.computeBoundingSphere();sculptureCache.set(key,g);return g
}
