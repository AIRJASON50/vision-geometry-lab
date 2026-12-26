import * as T from './vendor/three.module.min.js'
import {$,P,A,O,N,W,Y,eye,level,box,label,line,dot,beam,n,insideCamera,setViews,paint} from './scene.js'
import {R,T as thickness,N as index,focal,sensor,traceChief} from './refraction.js'
import {panel} from './plot.js'

export const glassLesson={
 id:'3',nav:'镜头畸变',title:'为什么直线拍出来会弯？',
 intro:'光斜着进出玻璃时会转向。弧形镜片各处朝向不同，竖线两端的光又比中间更斜。两端向内偏得更多，直线就弯了。',
 todo:'把竖线移到正中，再移回右边。看三个点。',
 params:[['place','竖线位置 · 从中心到右边',0,94,1,86,'%'],['stop','光阑到镜片的距离',1,18,1,16,'mm']],
 presets:[['穿过中心',{place:0}],['靠近右边',{place:86}],['光阑贴近',{stop:1}],['光阑拉远',{stop:18}]],
 formula:'n₁ sin θ₁ = n₂ sin θ₂     理想像高 h = f tan θ',
 math:'光阑是限制光束的小孔。每个远处方向取穿过孔心的一条主光线。光进入玻璃时偏向当地法线，离开时偏离法线。折射角相对法线量。理想像高中的 θ 是入射方向与光轴的夹角。',
 why:'透镜都靠折射成像。若各处相对理想投影都放大同一倍，直线仍直。这里越靠边压缩越强，所以出现桶形畸变。若边缘相对放大，就可能出现枕形畸变。光斑变糊是另一件事。',
 how:'教学用对称双凸单片，曲率半径 50 mm、厚 18 mm、折射率 1.6。感光面放在近轴后焦面，宽 768 px。光点慢放只标路径顺序，不代表传播速度。真实腕机需要实测，不能套用这组值。'
}
const D=6,p=(x,y,z)=>P(x*D,y*D,z*D),depth=.35
const positions=Array.from({length:49},(_,i)=>i/48)
const rim=(x,r)=>positions.map(t=>p(x,r*Math.cos(t*2*Math.PI),r*Math.sin(t*2*Math.PI)))
const cap=(x)=>Math.sqrt(R*R-x*x)
const sag=r=>R-cap(r)
const surface=[]
for(let t of positions)surface.push(new T.Vector2(22*t*D,sag(t*22)*D))
for(let t of [...positions].reverse())surface.push(new T.Vector2(22*t*D,(thickness-sag(t*22))*D))
const crystal=new T.LatheGeometry(surface,64)
const ring=new T.RingGeometry(1.35*D,8*D,64)
const clear=new T.MeshBasicMaterial({color:'#69cee2',opacity:.19,depthWrite:false,transparent:true,side:T.DoubleSide})
const dark=new T.MeshStandardMaterial({color:'#455867',metalness:.15,side:T.DoubleSide})
const stopMesh=new T.Mesh(ring,dark),glass=new T.Mesh(crystal,clear)
glass.rotation.z=-Math.PI/2;stopMesh.rotation.y=Math.PI/2
function makeLens(a){
 stopMesh.position.set(-a*D,0,0);level.add(glass,stopMesh)
 for(const r of [8,1.35])line(rim(-a,r),r===8?'#91aaba':Y,.94)
 for(const side of [false,true]){
  const x=r=>side?thickness-sag(r):sag(r)
  line(rim(x(22),22),A,.85)
  for(let phi of [0,Math.PI/2,Math.PI/4,3*Math.PI/4]){
   line(positions.map(t=>{const u=(t-.5)*44;return p(x(u),u*Math.cos(phi),u*Math.sin(phi))}),A,phi===0?.83:.32)
  }
 }
}
let run=0,paths=[]
export function endLight(){
 cancelAnimationFrame(run)
 for(const {particle} of paths)particle.visible=false
 paths=[];run=0;$('traceLight').textContent='▶  跟着光走'
}
export function follow(){
 cancelAnimationFrame(run)
 const start=performance.now(),duration=4300
 const update=t=>{
  const elapsed=Math.max(0,(t-start)/duration)
  if(elapsed>=1){
    for(const {particle} of paths)particle.visible=false
    $('traceLight').textContent='▶  再看一次';paint();run=0;return
  }
  const z=elapsed*4,j=Math.floor(z)
  $('traceLight').textContent=['① 穿过小孔','② 到达玻璃','③ 在玻璃内','④ 落到感光面'][j]
  for(const {pts,particle} of paths){
   particle.visible=true
   particle.position.copy(pts[j]).lerp(pts[j+1],z-j)
  }
  paint();run=requestAnimationFrame(update)
 }
 run=requestAnimationFrame(update)
}
const px=v=>n(v,1)+' px'
export function drawGlass(s,fields){
 endLight()
 const a=s.stop,u=s.place/200
 const direction=(v,y)=>traceChief(Math.hypot(v,y),a).scale
 const map=(v,y)=>{const l=direction(v,y);return [v*l,y*l]}
 const at=(v,y)=>p(sensor,focal*y,focal*v)
 makeLens(a)
 const start=-a-35
 line([p(start,0,0),p(sensor,0,0)],N,.86,6)
 const rectangle=[[-.5,-.375],[.5,-.375],[.5,.375],[-.5,.375],[-.5,-.375]]
 line(rectangle.map(v=>at(...v)),A,.9)
 box(level,p(sensor+.35,0,0),D*.36,focal*.75*D,focal*D,'#477389',.22)
 for(let j=-4;j<=4;j++)line([at(j/10,-.375),at(j/10,.375)],N,.32)
 for(let j=-3;j<=3;j++)line([at(-.5,j/10),at(.5,j/10)],N,.32)
 line([at(u,-depth),at(u,depth)],A,1,3)
 const vert=positions.map(t=>at(...map(u,depth*(2*t-1))))
 for(let j=1;j<vert.length;j++)beam(vert[j-1],vert[j],O,1.12)
 line([p(start,35*depth,-35*u),p(start,-35*depth,-35*u)],Y)
 for(let y of [depth,-depth,0]){
   const l=Math.hypot(u,y),sol=traceChief(l,a)
   const ray=(x,r)=>p(x,l?r*y/l:0,l?r*u/l:0)
   const pts=[ray(start,-35*l),p(-a,0,0),...sol.events.map(t=>ray(t.x,t.r)),ray(sensor,sol.h)]
   for(let i=0;i<4;i++)beam(pts[i],pts[i+1],y?Y:'#fff6d7',y?.91:1.12)
   dot(pts[0],Y,3.5);dot(pts[2],W,1.95);dot(pts[3],W,1.95)
   dot(at(u,y),A,3.25);dot(pts[4],O,4.15)
   const particle=dot(pts[0],W,5.2);particle.visible=false;paths.push({pts,particle})
 }
 const upper=paths[0].pts
 label(upper[0],'远处竖线',Y,10,38);label(p(-a,0,0),'光阑小孔',W,-18,61)
 label(upper[2],'入射面',A,-23,-69);label(upper[3],'出射面',A,16,-45)
 label(at(.5,.375),'感光面',W,-20,-24)
 if($('stage').clientWidth>475)label(upper[4],u?'上端落点':'仍在一条线上',O,18,-39)
 const mid=768*u*(1-direction(u,0)),tip=768*u*(1-direction(u,depth))
 for(let k=0;k<2;k++){
  const h=panel(k,k?'镜片成像':'理想投影',k?(u?'桶形畸变':'中心线仍直'):'三点同列',k?'橙色为折射后的落点，虚线是原位置。':'蓝色竖线穿过三个点。',0,0,1.10,.82)
  const pos=(x,y)=>k?map(x,y):[x,y]
  for(let j=-5;j<=5;j++)h.path(positions.map(t=>pos(j/10,(t-.5)*.75)),'#57768a',1.1)
  for(let j=-4;j<=4;j++)h.path(positions.map(t=>pos(t-.5,j*.09375)),'#57768a',1.1)
  h.cross([0,0],N,4)
  if(k)h.line([u,-depth],[u,depth],A,1.5,true)
  h.path(positions.map(t=>pos(u,(t-.5)*.70)),k?O:A,2.4)
  for(const v of [-depth,0,depth]){
    let q=pos(u,v)
    if(k){h.line([u,v],q,A,1.5);h.dot([u,v],A,3.1,false)}
    h.dot(q,k?O:A,4)
  }
 }
 fields('中点向左移',px(mid),'上下两端各左移',px(tip),u?'两端比中点多移了 '+px(tip-mid)+'。':'左右偏移都是零。上、下两点仍向中心靠拢，但竖线保持笔直。')
 // Look squarely at the sensor from between glass and focal plane.
 const face=eye(p(sensor-30,0,0),p(sensor,0,0),0,Math.min(398,Math.max(234,300*$('stage').clientWidth/$('stage').clientHeight)))
 face.faceOnly=(sensor-1)*D;face.clipNear=(30-.8)*D
 insideCamera(face,'正看感光面')
 setViews(p(2,0,0),566,p(9,0,0),[-.44,.29,1],270,[-.35,.18,1],2.07)
}
