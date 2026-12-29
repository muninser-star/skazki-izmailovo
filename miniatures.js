// The two depth fields share a silhouette. Join them at the rim to form a closed mesh.
const designs=Object.fromEntries(Object.entries(artifacts).map(([id,a])=>[id,a[0]]))
function sculpture(id,variant,large=false){
 const T=THREE,[,w,h,data]=artifacts[id],raw=atob(data),stride=w+4,n=stride*(h+4)
 const step=large?1:4,points=[],uv=[],faces=[],verts=new Map(),edges=new Map()
 const at=i=>raw.charCodeAt(i)||0
 function vertex(i){
  if(verts.has(i))return verts.get(i)
  const k=points.length/3,u=(i%stride-1.5)/w,v=1-(Math.floor(i/stride)-1.5)/h
  const x=(u-.5)*w/h
  points.push(x,v,at(i)/590,x,v,-at(i+n)/590)
  uv.push(u*.5,v,.5+u*.5,v)
  verts.set(i,k)
  return k
 }
 function edge(a,b){
  if(!edges.delete(b*200000+a))edges.set(a*200000+b,[a,b])
 }
 function triangle(i,j,k){
  const a=vertex(i),b=vertex(j),c=vertex(k)
  faces.push(a,b,c,c+1,b+1,a+1)
  edge(a,b);edge(b,c);edge(c,a)
 }
 for(let y=2;y<2+h-step;y+=step)for(let x=2;x<2+w-step;x+=step){
  const a=y*stride+x,b=a+step,c=a+step*stride,d=c+step
  if(at(a)&&at(d)){
   if(at(c))triangle(a,c,d)
   if(at(b))triangle(a,d,b)
  }else if(at(c)&&at(b)){
   if(at(a))triangle(a,c,b)
   if(at(d))triangle(b,c,d)
  }
 }
 for(const [a,b] of edges.values()){
  // Duplicate the seam UVs to avoid interpolating across the texture atlas.
  const k=points.length/3
  for(const i of [a,b]){
   points.push(points[3*i],points[3*i+1],points[3*i+5])
   uv.push(uv[i*2],uv[i*2+1])
  }
  faces.push(b,a,k,k,k+1,b)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
function finish(id,large=false){
 const T=THREE,glazed=[4,22,23,24,33,35,37,38,39].includes(id)
 const url=(large?'figures/':'figures/small/')+id+'.jpg'
 const tex=new T.TextureLoader().load(window.offlineFigures?.[url]||url,()=>{dirty=true;if(large)renderDoll()})
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 return new T.MeshPhongMaterial({map:tex,color:0xbababa,emissiveMap:tex,emissive:0xbababa,
  specular:glazed?0x383531:0x151312,shininess:glazed?65:16,
  bumpMap:large?tex:null,bumpScale:glazed?.0006:.0015})
}
