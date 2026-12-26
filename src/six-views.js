import {probe} from './coordinates.js'
import * as T from './vendor/three.module.min.js'
import {$,P,rad,F,Fy,B,A,O,Y,W,R,N,n,sg,eye,line,dot,beam,label,table,rig,block,frus,ax,setViews,insideCamera,level,group,box,ball,pipe,trace,modeledCamera,toSensors} from './scene.js'

export const channels=['左眼','右眼','左腕上','左腕下','右腕下','右腕上']
const X=P(1,0,0),V=P(0,1,0),Z=P(0,0,1)
const qAxis=(a,d)=>new T.Quaternion().setFromAxisAngle(a,d*rad)
const at=(p,q,x,y,z)=>P(x,y,z).applyQuaternion(q).add(p)
const mm=(x,k=1)=>n(x,k)+' mm',px=(x,k=1)=>n(x,k)+' px'
const colors=[A,A,'#b6a3ff','#b6a3ff','#91ecc0','#91ecc0']
const zero=new T.Quaternion()
export function motion(t,spin){
 const ease=x=>x<=0?0:x>=1?1:(1-Math.cos(x*Math.PI))/2
 const lift=ease((t-14)/25)*ease((86-t)/25),slide=ease((t-26)/47)
 return {center:P(-34+68*slide,-67.6+111*lift,-410-34*lift),q:qAxis(V,spin+slide*40-20),open:53*(1-ease(t/14)*ease((100-t)/14)),lift}
}
// Virtual symmetric mounts, offset in the hand frame. Both cameras
// aim at grip features. The outer camera is below the top face.
function physicalHand(side,pose,models,cams,f){
 const color=side>0?'#45bb9b':'#9581d4'
 const frame=group(level,pose.center,pose.q);models.push(frame)
 const h=(x,y,z)=>P(side*(x+pose.open),y,z)
 function cube(p,x,y,z,c){return box(frame,p,x,y,z,c)}
 const pad='#e94932',body='#475764',ink='#182c3b',skin='#deeced'
 function chain(points,r,tints){points.forEach((p,j)=>{
  if(j)pipe(frame,points[j-1],p,r,tints[j-1])
  ball(frame,p,j===points.length-1?9:r+.55,j===points.length-1?pad:ink)
 })}
 const palm=h(157,21,-4)
 cube(palm,80,32,83,body);cube(h(164,38,-4),64,5,74,skin);cube(h(175,42,-4),16,3,68,color)
 pipe(frame,h(194,21,-5),h(242,21,-5),23,ink);pipe(frame,h(201,21,-5),h(221,21,-5),24,skin)
 const digits=[
  [h(170,11,28),h(137,10,57),h(85,2,58),h(43,0,34)],
  [h(125,20,18),h(105,21,16),h(80,10,15),h(59.5,1,14)],
  [h(125,18,-2),h(99,16,-3),h(77,4,-6),h(59.5,-3,-8)],
  [h(125,15,-22),h(100,13,-26),h(80,2,-31),h(65,-9,-32)],
  [h(130,12,-39),h(109,10,-51),h(95,0,-58),h(82,-14,-56)]
 ]
 const tx=h(162,62,-6)
 const receivers=[]
 for(let j=0;j<5;j++){
  chain(digits[j],7.9,[skin,skin,pad])
  const rx=digits[j][3].clone().add(P(side*6,10,0))
  cube(rx,14,6,13,ink);cube(rx.clone().add(P(0,3.4,0)),9,1.2,8,'#ffb340')
  receivers.push(at(pose.center,pose.q,...rx.toArray()))
 }
 cube(h(162,46,-6),24,18,24,body)
 cube(tx,33,21,34,ink);cube(h(162,73,-6),29,2,30,color)
 const txQ=pose.q.clone().multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Z,P(0,-side,0),P(side,0,0))))
 const txPos=at(pose.center,pose.q,...tx.toArray())
 for(let k=1;k<=2;k++){
  const index=side<0?(k===1?2:3):(k===1?5:4)
  const mount=k===1?h(136,96,90):h(150,-17,-90)
  const target=k===1?h(16,21,0):h(40,-4,-4)
  const position=v=>v.clone().applyQuaternion(pose.q).add(pose.center)
  const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(mount,target,V))
  cams[index]=modeledCamera(position(mount),pose.q.clone().multiply(orientation),f)
  const hinge=k===1?h(160,52,64):h(204,30,-43)
  pipe(frame,tx,hinge,3.6,body);pipe(frame,hinge,mount,3.6,body)
 }
 return {rx:receivers,tx:txPos,txQ,tip:at(pose.center,pose.q,side*(50.5+pose.open),1,14),color}
}
export function sceneRig(s){
 table();const pose=motion(s.phase??50,s.spin??0),{center,q}=pose
 const models=[],cams=[],f=384/Math.tan(rad*(s.fov??130)/2)
 const head=eye(P(0,259,24),P(0,-18,-409))
 for(let i=0;i<2;i++)cams.push(modeledCamera(head.world(P((i-.5)*B,0,0)),head.q.clone()))
 const ref=block(center,A,false,[101,50,50],q)
 models.push(ref)
 const mark=at(center,q,0,26.3,0)
 box(ref,P(0,25.5,0),12,1,12,'#182b39')
 box(ref,P(0,26.1,0),6,.3,6,'#ffc343')
 const hands=[physicalHand(-1,pose,models,cams,f),physicalHand(1,pose,models,cams,f)]
 for(const [i,c] of cams.entries()){
   rig(c,colors[i],{type:i===0?'head':i===1?'second':'single',plane:false,size:i<2?1:.47})
 }
 const idx=s.cam??0
 const whole=s.show===1
 const selected=cams[idx]
 if(!s.clean){
  label(head.pos,'头部双目',A,-14,-38)
  for(let j of [2,3,4,5])label(cams[j].pos,channels[j],colors[j],j>=4?20:-20,j===2||j===5?-28:27)
  for(let j of [0,1]){
    const h=hands[j]
    if(s.axes)ax(h.tx,h.txQ,29)
    if(s.emf!==false){
      label(h.tx,'Tx',Y,j?18:-18,-42)
      for(const point of h.rx){line([h.tx,point],Y,.9,4);dot(point,Y,3.1)}
      if(j===1)label(h.rx[1],'食指 Rx',Y,18,46)
    }
  }
  if(s.axes)ax(mark,q,32)
  if(s.show!==0)for(let j=0;j<6;j++)if(whole||j===idx)frus(cams[j],j<2?151:24,colors[j])
 }
 insideCamera(selected,channels[idx]+' · 名义相机')
 // Occlusion tests use modeled hands and the object, with a small surface tolerance.
 const r=new T.Raycaster()
 for(const x of models)x.updateMatrixWorld(true)
 function visible(c,p){
   const [u,v,z]=c.pix(p)
   if(z<2||u<0||u>=768||v<0||v>=576)return '画外'
   const d=p.clone().sub(c.pos)
   r.far=d.length()-1;r.near=3;r.set(c.pos,d.normalize())
   return r.intersectObjects(models,true).length?'被挡':'可见'
 }
 const visibility=cams.map(c=>visible(c,mark))
 setViews(P(0,104,-233),1060,center,[.36,1.39,.78],605,[.18,1,.68])
 return {cams,models,mark,hands,pose,head,visibility,visible}
}
export function ring(g,uv,tint,r=11){
 if(uv[2]<=0)return
 g.beginPath();g.arc(uv[0],uv[1],r,0,Math.PI*2);g.strokeStyle='#091d2f';g.lineWidth=9;g.stroke();g.strokeStyle=tint;g.lineWidth=5;g.stroke()
}
export function take(s,m,project,notes,observations){
 const {cams,models,visibility}=m
 toSensors(cams,models,(i,g,c)=>{
  const xy=observations?.[i]??c.pix(m.mark)
  if(visibility[i]==='可见'&&!s.clean)ring(g,xy,Y)
  if(project&&!s.clean)project(i,g,c)
  const note=notes?notes[i]:visibility[i]
  $('status-'+i).textContent=note
  $('channel-'+i).classList.toggle('picked',i===(s.cam??0))
 })
}
function explore(s,fields){
 const m=sceneRig(s),{cams,mark,visibility,hands,pose}=m,id=s.cam??0
 const j=id===2||id===3?0:1,h=hands[j]
 if(!s.clean){
  if(visibility[id]==='可见')beam(cams[id].pos,mark,Y,.8)
  label(mark,'方柱标记',W,-32,-39)
 }
 const tracked=probe(m,s,motion(17,s.spin))
 take(s,m,tracked?((i,g,c)=>ring(g,c.pix(tracked),A,14)):null)
 fields('能看到标记的视角',visibility.filter(x=>x==='可见').length+' / 6','手背到食指接收器',mm(h.tx.distanceTo(h.rx[1])),channels[id]+'中的标记'+visibility[id]+'。'+(pose.open>0?(s.phase>50?'双手正在松开方柱。':'手还未握住方柱。'):'演示中双手与方柱保持相对静止。')+'手背与指尖一起移动，EMF 相对距离可保持不变。')
}
function emf(s,fields){
 const m=sceneRig(s),{pose,hands,cams,mark}=m,h=hands[1],x=X.clone().applyQuaternion(pose.q)
 const rx=h.rx[1],base=h.tx,ref=h.tip
 const drift=P(s.dx,0,0),rot=qAxis(V,s.turn)
 const estTx=base.clone().add(drift)
 const estRx=rx.clone().sub(base).applyQuaternion(rot).add(estTx)
 const estTip=ref.clone().sub(rx).addScaledVector(x,s.pad).applyQuaternion(rot).add(estRx)
 const local=estTip.clone().sub(pose.center).applyQuaternion(pose.q.clone().invert())
 const head=m.cams[0],delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const uv=delta(head.pix(rx),head.pix(estRx))
 const gap=local.x-50.5
 line([estTx,estRx,estTip],O,1,3);dot(estRx,O,3.3);dot(estTip,O,3.5);dot(ref,A,3.9);beam(ref,estTip,O,.84);label(estTip,'推算表面点',O,12,28)
 label(ref,'参考表面点',A,-22,54)
 take(s,m,(i,g,c)=>{if(i<2)ring(g,c.pix(estRx),O,13)},cams.map((c,i)=>i<2?'Rx 预测偏差 '+px(delta(c.pix(rx),c.pix(estRx))):'固定安装'))
 setViews(P(50,70,-280),970,rx,[.66,.69,.84],238,[-.22,1,.38])
 const valid=Math.abs(local.y)<=25&&Math.abs(local.z)<=25
 fields('左眼 Rx 模型投影差',px(uv,2),'沿方柱右端面法向',valid?sg(gap,2)+' mm':'越过面边缘',valid?(Math.abs(gap)<.005?'表面点在端面上。':gap>0?'正值表示分离。':'负值表示越过表面。')+'改变接收器到外壳的偏置，所有 Rx 观测都保持不变。':'预测点离开右端面范围，不能把平面距离当作接触间隙。')
 return {base,estTx,estRx,estTip,ref}
}
function scale(s,fields){
 const m=sceneRig(s),{cams,head,mark,pose}=m,k=s.ratio/100
 const orig=head.pos
 const mul=p=>p.clone().sub(orig).multiplyScalar(k).add(orig)
 const assumed=cams.map((c,j)=>modeledCamera(j<2&&s.metric===1?c.pos.clone():mul(c.pos),c.q.clone(),c.f))
 const proj=mul(mark),pp=mul(pose.center)
 const cube=block(pp,O,true,[101*k,50*k,50*k],pose.q)
 const pts=[mark,...m.hands.flatMap(h=>h.rx)]
 const err=cams.map((c,i)=>{
   let sum=0;for(let p of pts){const a=c.pix(p),b=assumed[i].pix(mul(p))
    if(a[2]>0&&a[0]>=0&&a[0]<768&&a[1]>=0&&a[1]<576)sum=Math.max(sum,Math.hypot(a[0]-b[0],a[1]-b[1]))}
   return sum
 })
 for(let i=0;i<6;i++){const c=assumed[i];rig(c,O,{plane:false,ghost:true,size:.5});line([c.pos,proj],O,.52,5)}
 dot(proj,O,4);label(proj,'候选尺度 ×'+n(k,2),O,23,46);dot(mark,Y,4)
 const d=-cams[0].local(mark).z
 take(s,m,(i,g,c)=>{if(m.visibility[i]==='可见')ring(g,assumed[i].pix(proj),O,18)},err.map(e=>'几何差 '+px(e,2)))
 const e=Math.max(...err)
 fields('六路最大投影差',px(e,2),'左眼深度变化',sg(d*(k-1))+' mm','候选基线 '+mm(assumed[0].pos.distanceTo(assumed[1].pos),2)+'，方柱长 '+mm(101*k)+'。'+(Math.abs(k-1)<1e-6?'候选与参考一致。':s.metric===1?'只把头显间距固定，原先隐形的误差显现。':s.metric===2?'按已知的手背到食指距离，候选相差 '+mm(m.hands[1].tx.distanceTo(m.hands[1].rx[1])*Math.abs(k-1))+'。':'若相机间距、外壳、整只手也未知，RGB 无法否定这个尺度。'))
 return m
}
// Both modes observe through the physical camera, then unproject through
// the estimated camera. A mounting error must never move the observation.
export function observedRay(m,i,{bias=0,guessFov=130,noise=0}={}){
 const camera=m.cams[i],wrist=i>=2
 const q=camera.q.clone().multiply(qAxis(V,wrist?bias:0))
 const c=modeledCamera(camera.pos,q,wrist?384/Math.tan(rad*guessFov/2):camera.f)
 const [x,y]=camera.pix(m.mark),u=x+noise*Math.cos(i*3),v=y+noise*Math.sin(i*3)
 return {i,c,u,v,d:c.ray(u,v,1).sub(c.pos).normalize()}
}
// Least squares intersection of unprojected optical rays.
export function triangulate(rays){
 if(rays.length<2)return null
 const M=Array.from({length:3},()=>[0,0,0,0])
 for(let {c,d} of rays){
  let a=d.toArray(),t=c.pos.toArray()
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){let w=Number(i===j)-a[i]*a[j];M[i][j]+=w;M[i][3]+=w*t[j]}
 }
 for(let i=0;i<3;i++){
  const val=M[i][i];if(val<1e-8)return null
  M[i]=M[i].map(x=>x/val)
  for(let j=0;j<3;j++)if(j!==i){let l=M[j][i];for(let k=0;k<4;k++)M[j][k]-=M[i][k]*l}
 }
 return P(...M.map(x=>x[3]))
}
function multi(s,fields){
 const m=sceneRig(s),{cams,mark,visibility}=m
 const rays=[],cs=[],used=[],a=s.views??63
 for(let j=0;j<6;j++){
   const ray=observedRay(m,j,s),{c,d}=ray
   cs.push(c)
   if(visibility[j]!=='可见'||!(a&(1<<j)))continue
   used.push(j);rays.push(ray)
   line([c.pos,c.pos.clone().addScaledVector(d,1.32*mark.distanceTo(c.pos))],O,1,4)
 }
 const pt=triangulate(rays)
 if(pt){dot(pt,O,4);beam(mark,pt,O,.76);label(pt,'射线拟合点',O,18,-45)}
 dot(mark,Y,3);label(mark,'参考点',Y,0,50)
 const observations=cams.map((_,i)=>{const {u,v}=observedRay(m,i,s);return [u,v,1]})
 const errors=cams.map((c,j)=>{
  if(!pt||visibility[j]!=='可见')return null
  const [x,y]=cs[j].pix(pt),[u,v]=observations[j]
  return Math.hypot(x-u,y-v)
 })
 const note=visibility.map((v,j)=>v!=='可见'?v:(used.includes(j)?'参与':'留出')+(pt?' '+px(errors[j]):''))
 take(s,m,(i,g,c)=>{if(pt&&visibility[i]==='可见')ring(g,cs[i].pix(pt),O,18)},note,observations)
 for(let j=0;j<6;j++){
  const b=$('use-'+j);b.disabled=visibility[j]!=='可见';b.textContent=b.disabled?'不可用':(a&(1<<j))?'✓ 参与求解':'留出验证';b.setAttribute('aria-pressed',String(used.includes(j)))
 }
 fields('实际参与的射线',used.length+' / 6','三维点误差',pt?mm(pt.distanceTo(mark),2):'无法定位',pt?'金圈是合成观测，橙圈是回投。试着只用双目，再加入有安装误差的腕机。留出的像素差也受该机标定影响。':'当前可用射线不足或平行。选两只眼，或移动到标记同时在更多画面中出现的时刻。')
}
const phase=['phase','动作进度',0,100,1,50,'%'],angle=['spin','整体旋转',-40,40,1,0,'°']
export const systems=[
 {id:'rig',six:true,nav:'六路相机与双手',title:'同一次抓取，六个镜头各看到了什么？',
 intro:'先在三维场景里转一圈。头显双目看整体，两只手腕各带两个相机。手背的发射器 Tx 随手运动，五个指套上的接收器 Rx 提供相对位姿。',
 todo:'点下方任一画面进入镜头。拖动动作进度，找一个头显看得见、腕机却看不见的标记。金色圆圈只在标记可见时出现。',
 params:[phase,angle,['fov','腕机水平视场假设',85,145,1,130,'°']],presets:[['接近',{phase:4}],['握住',{phase:17}],['抬起',{phase:45}],['放回',{phase:85}],['松开',{phase:98}]],
 formula:'世界 ← 手腕 ← Tx ← 腕机<br>世界 ← 手腕 ← Tx ← Rx ← 指套表面',
 math:'从右往左读。先把一个点从镜头或接收器坐标系变到手背，再借助腕姿放进世界。六个镜头原点各不相同，只有头显双目近似平行。同一只手的两个镜头分别从上方和下方朝向抓取区。',
 why:'三维视点可自由移动，下面六张图始终由六个传感器生成。手和物体一同转动时，腕机可能看到几乎静止的物体。要判定它是否相对桌面静止，还需要头姿或背景。',
 how:'双眼相距 60 mm。虚拟腕机随模拟手运动，水平视场设为 130°，手指与手腕均简化为刚性部分。',draw:explore},
 {id:'emf',six:true,nav:'EMF 与指腹',title:'接收器位置对了，指腹就碰到了吗？',
 intro:'这里只移动右手的估计，六个观察镜头保留原位。金点是接收器位置，蓝点是指套表面的参考接触点。两点之间还隔着外壳和胶垫。',
 todo:'先选「只错外壳」，再选「腕位偏移」。注意哪种情况让头显中 Rx 的预测仍然准确，点「看细节」检查指腹。',
 params:[['dx','手背在世界 X 方向偏移',-16,16,1,0,'mm'],['turn','手背绕竖直轴偏差',-12,12,.5,0,'°'],['pad','估计表面点沿外法向偏移',-15,15,.5,8,'mm']],
 presets:[['对准',{dx:0,turn:0,pad:0}],['只错外壳',{dx:0,turn:0,pad:8}],['腕位偏移',{dx:8,turn:0,pad:0}],['腕部转偏',{dx:0,turn:8,pad:0}]],
 formula:'P表面 = T世界←Tx TTx←Rx P外壳局部',
 math:'每个接收器测到相对手背的位姿。整个手背的世界位置来自另一条追踪链。这里把指腹简化成一个代表点，计算它到方柱右端面的有符号距离。',
 why:'知道接收器中心和姿态，仍需要接收器到外壳的安装关系、外形和压缩量。外壳偏差甚至不进入 Rx 的像素损失，继续最小化这个损失无法识别它。',
 how:'两眼中的 Rx 像素差是合成投影的几何差，遮挡时也可算，实拍却未必能看到接收器。相对位姿与关节角都不给出真实接触力。优先用量具、已知触碰和可见边界校验。',draw:emf},
 {id:'tri',six:true,nav:'六路三角测量',title:'再加一台相机，结果总会更准吗？',
 intro:'把同一个标记的像素从不同光心反投影。只使用画面内且没有被模型挡住的标记。用射线到候选点的距离，求一个最靠近所有射线的点。',
 todo:'先比较「单眼」「双目」「全部可见」。再让腕机角度偏 4°。用画面下的开关保留某些视角做独立检验。',
 params:[phase,['bias','腕机估计水平偏角',-10,10,.5,0,'°'],['guessFov','求解用腕机视场',100,145,1,130,'°'],['noise','特征点扰动幅度',0,4,.25,1,'px']],
 presets:[['单眼',{views:1}],['双目',{views:3}],['全部可见',{views:63}],['腕机偏转',{views:63,bias:4}],['理想观测',{views:63,bias:0,noise:0,guessFov:130}]],initial:{views:63},
 formula:'最小化 Σ ‖(I − d dᵀ)(P − C)‖²',
 math:'C 是光心，d 是单位方向。沿射线移动没有横向误差，只有垂直射线的分量进入代价。这个教学求解对各条射线等权，并假定同名点已知。下方像素差对照加入扰动后的观测。三维误差另用模拟真值计算。',
 why:'角度差大的正确射线通常更有帮助。若额外镜头有系统偏差，错误射线会把点拉走。只留一台时，一条射线上有无穷多个深度可选。',
 how:'顶标的像素由三维场景投影生成。相机转偏会改变像素还原的方向。留出一台镜头，只用它检验结果。',draw:multi},
 {id:'scale',six:true,nav:'尺度不唯一',title:'六路画面完全相同，能相差 20% 吗？',
 intro:'假设所有长度都未知。以双眼中点为中心，把桌面、物体、手指和六个光心一起等比缩放，保持镜头朝向不变。画面下方叠加同一标记的候选投影。',
 todo:'先拖动比例，再分别固定眼距、读入 EMF 尺度。蓝色场景和橙色候选都能解释画面时，哪一条观测能排除其中一个？',
 params:[['ratio','候选世界的尺寸',65,140,1,120,'%'],phase],presets:[['只有 RGB',{metric:0}],['固定头显眼距',{metric:1}],['检查 EMF 长度',{metric:2}],['按已知尺恢复',{ratio:100,metric:1}]],initial:{metric:0},
 formula:'u = fx · (sX / sZ) + cx = fx · X / Z + cx',
 math:'相机中心 C 与空间点 P 都缩放 s 倍，相机坐标会整体乘 s。透视除法消去 s。这里把六路中落在画幅内的 Rx 中心和标记作为数学检查点，不要求所有 Rx 都能在实拍中辨认。',
 why:'图里橙色只画缩放后的光心、方柱和射线。若两眼相距多少毫米已经知道，头显光心就不能跟着缩放。已知网格、指套尺寸或可靠的相对距离，也能独立约束同一尺度。',
 how:'EMF 按已知公制读数检查手背到食指接收器的长度，需把读数与图像中的同一段几何对应。只固定尺度仍然允许改变全局原点和朝向。',draw:scale}
]
