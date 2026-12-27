import * as T from './vendor/three.module.min.js'
import {P,A,O,Y,W,R,N,n,sg,eye,rig,block,hand,beam,line,label,dot,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'

const C=383.5,D=287.5, px=x=>n(x)+' px', mm=x=>n(x)+' mm', ms=x=>sg(x)+' ms'
const seq=(k,f)=>Array.from({length:k},(_,i)=>f(i))
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// The ghost variant has no printed decorations. Reuse the scene's box and edge
// geometry, changing just the fill to a shared opaque material when needed.
const surfaces=new Map()
function plain(p,size,edge=A,color='#32758d'){
 const group=block(p,edge,true,size)
 if(color){
  if(!surfaces.has(color))surfaces.set(color,new T.MeshStandardMaterial({color,roughness:.68}))
  group.children.find(o=>o.isMesh).material=surfaces.get(color)
 }
 return group
}
function face(x,y,z,w,h){
 return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>P(x+a*w/2,y+b*h/2,z))
}
export {plain as plainBox,face as rectFace}
function polygon(h,points,color,fill,width=1.4,dash=false){
 h.path([...points,points[0]],color,width,fill,dash)
}

// 1. Two poses of exactly the same untextured cuboid. The only optional
// observations are a point on the front and a separately tracked contact.
function symmetry(s,fields){
 const c=eye(),center=P(0,0,-390),check=eye(P(0,268,-56),center)
 const mask=face(0,s.lift,-250,103,29)
 const front=face(0,0,-366,176,66),back=face(0,0,-414,176,66)
 const mark=dir=>P(dir*51,0,-366),tip=dir=>P(dir*88,0,-390)
 const poses=[-1,1],actual=s.turn===180?-1:1
 // The sight line must clear both faces of the opaque 2 mm screen.
 function visible(cam,p){
  const hits=[-250,-252].map(z=>cam.pos.clone().lerp(p,(z-cam.pos.z)/(p.z-cam.pos.z)))
  return hits.every(a=>Math.abs(a.x)>51.5)||hits.every(a=>a.y>s.lift+14.5)||hits.every(a=>a.y<s.lift-14.5)
 }
 const see=(cam,dir)=>s.printed&&visible(cam,mark(dir))?cam.pix(mark(dir)):null
 const mainPoint=see(c,actual),checkPoint=s.verify?see(check,actual):null
 const contact=s.touch&&visible(c,tip(actual))?c.pix(tip(actual)):null
 // Match unordered corners in the image, independent of their local names.
 // From straight ahead the front rectangle alone forms the silhouette.
 const obs=front.filter(p=>visible(c,p)).map(c.pix)
 function score(dir){
  const corners=front.map(p=>P(p.x*dir,p.y*dir,p.z)).filter(p=>visible(c,p)).map(c.pix)
  const silhouette=Math.max(...obs.map(u=>Math.min(...corners.map(v=>gap(u,v)))))
  const terms=[silhouette]
  if(mainPoint)terms.push(gap(mainPoint,see(c,dir)))
  if(contact)terms.push(gap(contact,c.pix(tip(dir))))
  if(checkPoint)terms.push(gap(checkPoint,see(check,dir)))
  return Math.max(...terms)
 }
 const errors=poses.map(score),tie=Math.abs(errors[0]-errors[1])<1e-6
 const picked=errors[0]<errors[1]?'左':'右'
 rig(c,A,{name:'主机位',z:78})
 plain(center,[176,66,48],A,'#b99062')
 plain(P(0,s.lift,-251),[103,29,2],N,'#475665')
 label(P(0,s.lift,-250),'遮挡板',N,28,-38)
 for(const dir of poses){
  const end=P(dir*88,49,-390)
  beam(P(0,49,-390),end,O,1.3)
  for(const dz of [-6,6])beam(end,P(74*dir,49,-390+dz),O,1.4)
  label(end,'A 端向'+(dir<0?'左':'右'),O,dir*17,-26)
 }
 // Suppress even the 3-D marker when neither allowed image contains it.
 if(mainPoint||checkPoint){
  dot(mark(actual),Y,4)
  beam((mainPoint?c:check).pos,mark(actual),Y,.65)
 }
 if(s.touch){
  hand(tip(actual),actual>0?0:Math.PI)
  dot(tip(actual),Y,4)
  label(tip(actual),'已知接触 A 端',Y,actual*12,35)
 }
 if(s.verify){
  rig(check,Y,{name:'留出机位',z:63})
  if(!checkPoint)line([check.pos,center],N,.7,5)
 }
 const h=panel(0,'主机位观测',mainPoint?'能看见金点':s.printed?'金点被挡':'无纹理',
  contact?'指尖受独立追踪，事先知道它接触 A 端。':'灰色为挡板。只比较看得见的轮廓角点和标记。',C,D,373,184)
 polygon(h,front.map(c.pix),A,'#397082')
 if(contact){
  h.line(contact,[C+actual*194,D],W,10)
  h.dot([contact[0]+actual*10,D],R,8)
  h.dot(contact,Y,3.2)
 }
 polygon(h,mask.map(c.pix),N,'#455869')
 if(mainPoint)h.dot(mainPoint,Y,4)
 const cam=s.verify?check:c, observed=s.verify?checkPoint:mainPoint
 const k=panel(1,s.verify?'留出机位核验':'两个方向的预测',tie?'两解并存':'A 端向'+picked,
  s.verify?(checkPoint?'金点为留出观测，橙圈为预测。下方取两机位中的最大差。':'没有金点。即使从高处看，两个方向的外形仍相同。'):'橙色短线指向假设的 A 端。下方是最大投影差。',0,0,610,265)
 poses.forEach((dir,j)=>{
  const x=dir*151,at=t=>[x+t[0]-C,t[1]-D-6],v=p=>at(cam.pix(p))
  if(s.verify)polygon(k,[back[0],back[1],front[1],front[0]].map(v),A,'#225262')
  polygon(k,front.map(v),A,'#2a5368')
  if(!s.verify)polygon(k,mask.map(v),N,'#455869')
  const a=v(tip(dir))
  k.line([a[0]-dir*10,a[1]], [a[0]+dir*12,a[1]],O,3)
  if(observed){k.dot(at(observed),Y,3);k.dot(v(mark(dir)),O,5,false)}
  if(contact){k.dot(at(contact),Y,3);k.dot(a,O,6,false)}
  k.text([x,-111],dir<0?'向左':'向右',W)
  k.text([x,106],px(errors[j]),errors[j]<1e-6?A:O)
 })
 k.line([0,-110],[0,110],N,.7,true)
 fields('向左最大差',px(errors[0]),'向右最大差',px(errors[1]),
  tie?'两个方向的可见证据相同。保留两解，不能按先后顺序定方向。':
  (mainPoint?'主图纹理':contact?'已知端点的接触': '留出图里的金点')+'支持 A 端向'+picked+'。'+(checkPoint&&!mainPoint?'主图单独仍有两解。':'翻转后外轮廓仍然相同。'))
 insideCamera(c,'主机位 · 双箭头是候选方向')
 setViews(P(0,s.verify?90:0,-208),s.verify?850:770,center,[.92,.47,.93],380)
}

// 2. Times are in ms from the reference pose. Each row integrates a sequence
// of projected front-face intervals with equal weights during its shutter.
function rolling(s,fields){
 const c=eye(),z=360,H=300,width=30,delta=s.lag+s.ppm*200/1000
 const time=row=>delta+(row/575-.5)*s.scan
 const pos=t=>s.vx*t/1000
 const u=t=>c.pix(P(pos(t),0,-z))[0]
 const top=c.pix(P(0,H/2,-z))[1],bottom=2*D-top
 const blur=Math.abs(u(delta+s.shutter/2)-u(delta-s.shutter/2))
 const skew=u(time(bottom))-u(time(top)),shift=u(delta)-C
 const hw=c.f*width/(2*z)
 rig(c,A,{name:'逐行读出',z:89})
 plain(P(0,0,-z-1),[width,H,2])
 label(P(0,H/2,-z),'蓝杆 · 参考时刻',A,-21,-31)
 const path=[]
 for(let j=0;j<=8;j++){
  const v=top+(bottom-top)*j/8,t=time(v)
  const point=dt=>c.ray(u(t+dt),v,z-0.2)
  const m=point(0)
  path.push(m)
  if(blur>.01)beam(point(-s.shutter/2),point(s.shutter/2),Y,1.25)
  dot(m,O,2.8)
  if(j%4===0){
   line([c.pos,m],O,.74,5)
   label(m,(j===0?'杆顶 ':j===8?'杆底 ':'杆中 ')+ms(t),O,27,j===8?29:-15)
  }
 }
 for(let j=1;j<path.length;j++)beam(path[j-1],path[j],O,1.1)
 const h=panel(0,s.vx?'逐行合成 · 正面':'静止杆 · 正面','中行 '+sg(shift)+' px',
  '蓝框为参考，橙色深浅表示一行曝光内被杆覆盖的时间比例。',C,D,620,470)
 h.grid(8,6)
 const samples=s.shutter?31:1
 // Draw each pixel row only once. This avoids additive alpha errors when
 // multiple exposure samples or image rows map to the same canvas pixel.
 const g=h.g,scale=Math.min(2,devicePixelRatio)
 const y0=Math.round(h.xy([C,top])[1]*scale),y1=Math.round(h.xy([C,bottom])[1]*scale)
 for(let j=y0;j<y1;j++){
  const v=h.world(0,(j+.5)/scale)[1],t=time(v)
  const us=seq(samples,i=>u(t+s.shutter*((i+.5)/samples-.5)))
  const low=Math.min(...us)-hw,high=Math.max(...us)+hw
  const a=Math.floor(h.xy([low,v])[0]*scale),b=Math.ceil(h.xy([high,v])[0]*scale)
  for(let i=a;i<b;i++){
   const x=h.world((i+.5)/scale,0)[0]
   let hits=0
   for(const center of us)if(Math.abs(x-center)<=hw)hits++
   if(!hits)continue
   g.fillStyle=O;g.globalAlpha=hits/samples
   g.fillRect(i/scale,j/scale,1/scale,1/scale)
  }
 }
 g.globalAlpha=1
 h.rect(C-hw,top,C+hw,bottom,A,1.4,null,true)
 h.line([u(time(top)),top],[u(time(bottom)),bottom],W,1)
 h.text([C-220,top],s.scan?'先拍':'同时',N)
 h.text([C-220,bottom],s.scan?'后拍':'同时',N)
 const k=panel(1,'各行的曝光窗口','中行 '+ms(delta),
  s.ppm?'白圈为对钟之初的中行偏差，橙点为 200 秒后，金线为曝光时段。':'横轴为时间，向下是行号。金线是曝光时段，橙点是中点。',0,0,320,145)
 const span=Math.max(20,Math.abs(s.lag),Math.ceil((Math.abs(delta)+s.scan/2+s.shutter/2)/10)*10)
 const tx=t=>122*t/span
 k.line([0,-58],[0,51],A,1.4,true)
 for(let j=0;j<=6;j++){
  const row=j*575/6,t=time(row),y=-52+16*j
  k.line([-122,y],[122,y],'#344b60',.8)
  if(s.shutter)k.line([tx(t-s.shutter/2),y],[tx(t+s.shutter/2),y],Y,4)
  k.dot([tx(t),y],O,2.8)
  if(j%3===0)k.text([-131,y],j===3?'中':String(row),N,0,'right')
 }
 if(s.ppm){
  k.line([tx(s.lag),-4],[tx(delta),-4],W,.9,true)
  k.dot([tx(s.lag),-4],W,4.5,false)
 }
 for(const t of [-span,0,span])k.text([tx(t),62],(t>0?'+':'')+t+' ms',t?N:A)
 fields('杆底相对杆顶',sg(skew)+' px','单行拖影长度',px(blur),
  '经过 200 s，固定偏差 '+ms(s.lag)+'，钟漂累积 '+ms(delta-s.lag)+'。'+
  (!s.vx?'静止时看不出这些时间差。':'中行相对参考横移 '+sg(shift)+' px。'))
 insideCamera(c,'参考杆与各行采样点 · 合成图见下方')
 setViews(P(0,0,-215),820,P(0,0,-z),[1,.29,.76],560,[.32,.12,1])
}

// 3. A rigid array of three thin plates. Only its common translation along X
// is unknown. Every scanline has three intervals before the occlusion.
const Z=440,teeth=[-60,0,60],toothW=36,toothH=122
function plates(x){
 return teeth.map(dx=>face(x+dx,0,-Z,toothW,toothH))
}
function scan(c,x){
 return plates(x).map(q=>[c.pix(q[0])[0],c.pix(q[1])[0]])
}
function observe(c,x,percent){
 const all=scan(c,x),cut=all[2][1]-24*c.f/Z
 // An opaque tab covers the top-right part of the last plate. Segmentation
 // treats the newly exposed boundary as an ordinary object edge.
 const clipped=all.map(([l,r])=>[l,Math.min(r,cut)])
 const top=c.pix(P(0,toothH/2,-Z))[1],bottom=2*D-top
 const split=top+(bottom-top)*percent/100
 const rows=Math.ceil(bottom)-Math.ceil(top)
 const bad=Math.ceil(split)-Math.ceil(top)
 const bands=[{intervals:all,count:rows-bad},{intervals:clipped,count:bad}].filter(b=>b.count)
 return {top,bottom,cut,split,bands,rows}
}
// Soft distance to model edges with matching polarity (enter / leave).
// Evaluate a shifted log-sum-exp so large residuals never underflow together.
// The derivative is with respect to horizontal displacement in pixels.
function objective(bands,base,robust){
 const radius=1.5,tau=1
 return shift=>{
  let loss=0,grad=0,weight=0,total=0
  for(const {intervals,count} of bands)for(const pair of intervals)for(let side=0;side<2;side++){
   const costs=[],slopes=[],weights=[]
   let least=Infinity
   for(const q of base){
    const r=q[side]+shift-pair[side]
    const d=robust?Math.hypot(1,r/radius):1
    // Pseudo-Huber in its rationalized form, or ordinary squared loss.
    const cost=r*r/(d+1)
    least=Math.min(least,cost)
    costs.push(cost);slopes.push(r/d);weights.push(1/d)
   }
   let sum=0,d1=0,w=0
   for(let j=0;j<costs.length;j++){
    const a=Math.exp((least-costs[j])/tau)
    sum+=a;d1+=a*slopes[j];w+=a*weights[j]
   }
   loss+=count*(least-tau*Math.log(sum))
   grad+=count*d1/sum
   weight+=count*w/sum
   total+=count
  }
  return {loss:loss/total,grad:grad/total,weight:weight/total}
 }
}
function solve(evaluate,start,steps){
 const path=[start]
 for(let j=0;j<steps;j++){
  const a=path.at(-1),state=evaluate(a)
  if(Math.abs(state.grad)<1e-8)break
  // Damped reweighted least squares, with backtracking against the real loss.
  let dx=-.55*state.grad/Math.max(state.weight,1e-9)
  while(Math.abs(dx)>1e-9&&evaluate(a+dx).loss>state.loss)dx*=.5
  if(Math.abs(dx)<=1e-9)break
  path.push(a+dx)
 }
 return path
}
// Pixel centers at integer u, v. Count covered pixels in half-open intervals.
// This hard, quantized score is never fed to the solver.
function hardIoU(bands,base,shift){
 const width=([a,b])=>Math.ceil(b)-Math.ceil(a)
 const pred=base.map(q=>q.map(t=>t+shift))
 let both=0,total=0
 for(const {intervals,count} of bands){
  for(const uv of intervals){
   total+=count*width(uv)
   for(const q of pred)both+=count*Math.max(0,width([Math.max(uv[0],q[0]),Math.min(uv[1],q[1])]))
  }
  for(const q of pred)total+=count*width(q)
 }
 return both/(total-both)
}
function contour(s,fields){
 const c=eye(),center=P(0,0,-Z),check=eye(P(-245,118,-94),center)
 const data=observe(c,s.target,s.cover),base=scan(c,0),k=c.f/Z
 const {bands,top,bottom,cut,split}=data
 const evaluate=objective(bands,base,s.robust)
 const path=solve(evaluate,k*s.seed,s.steps),u=path.at(-1),fit=u/k
 const iou=hardIoU(bands,base,u)
 // Clean corner correspondences from the second view are reserved until now.
 const truth=plates(s.target).flat(),estimate=plates(fit).flat()
 const rms=Math.sqrt(truth.reduce((sum,p,j)=>sum+gap(check.pix(p),check.pix(estimate[j]))**2,0)/truth.length)
 rig(c,A,{z:76,name:'拟合机位'})
 rig(check,Y,{z:58,name:'留出机位'})
 for(const dx of teeth){
  plain(P(s.target+dx,0,-Z-1),[toothW,toothH,2])
  plain(P(fit+dx,0,-Z),[toothW,toothH,4],O,null)
 }
 const edge=truth[3],pred=estimate[3]
 beam(check.pos,edge,Y,.68);dot(edge,Y,3)
 line([check.pos,pred],O,.84,5)
 for(const v of [top+.75,bottom-.75]){
  const b=v<split?bands.at(-1):bands[0]
  for(const q of b.intervals)for(const x of q){
   const falseEdge=x===cut
   const p=c.ray(x,v,falseEdge?315:Z)
   line([c.pos,p],falseEdge?Y:A,.45)
   if(falseEdge)dot(p,Y,2.3)
  }
 }
 label(P(s.target-60,toothH/2,-Z),'参考齿列',A,-15,-25)
 label(P(fit+60,-toothH/2,-Z),'估计 '+mm(fit),O,14,32)
 const xEnd=cut+52
 if(s.cover){
  const p=c.ray(cut,top,315),q=c.ray(xEnd,split,315)
  plain(p.clone().lerp(q,.5).add(P(0,0,-.5)),[q.x-p.x,p.y-q.y,1],N,'#576674')
  label(p,'遮挡产生假边',N,22,-36)
 }
 const shiftedIoU=hardIoU(bands,base,u+.05)
 const h=panel(0,'拟合机位 · 硬 IoU',n(iou*100,1)+'%',
  s.cover?'蓝色为可见分割，灰色为遮挡，橙框为估计。金线标出假边。':
  '蓝色是分割，橙框是估计。橙框再右移 0.05 px，硬 IoU '+(shiftedIoU===iou?'不变。':'变为 '+n(100*shiftedIoU,1)+'%。'),C,D,412,192)
 const clean=scan(c,s.target)
 clean.forEach(([a,b],j)=>{
  h.rect(a,top,b,bottom,A,1.3,'#245675')
  if(j===2&&s.cover){
   h.rect(cut,top,xEnd,split,N,1,'#45596c')
   h.line([cut,top],[cut,split],Y,2.6)
  }
 })
 for(const [a,b] of base)h.rect(a+u,top,b+u,bottom,O,1.9,null,true)
 const chart=panel(1,'横移与损失',s.robust?'稳健损失':'平方损失',
  '橙线为软损失，蓝线为 1 − IoU，各按峰值缩放。金点是迭代位置。',0,0,318,142)
 const samples=seq(201,i=>{
  const x=i-100
  return [x,evaluate(k*x).loss,1-hardIoU(bands,base,k*x)]
 })
 const peak=Math.max(...samples.map(p=>p[1])),hardPeak=Math.max(...samples.map(p=>p[2]))
 const loc=(x,l)=>[1.33*x,43-90*l/Math.max(peak,1e-9)]
 for(let i=-100;i<=100;i+=50){
  chart.line([i*1.33,-48],[i*1.33,43],'#30495a',.9,true)
  chart.text([i*1.33,58],i===100?'100 mm':n(i,0),N)
 }
 chart.line([-133,43],[133,43],N,.8)
 chart.path(samples.map(([x,l,e])=>[x*1.33,43-90*e/Math.max(hardPeak,1e-9)]),A,1.2,null,true)
 chart.path(samples.map(([x,l])=>loc(x,l)),O,1.8)
 const trail=path.map(x=>loc(x/k,evaluate(x).loss))
 chart.path(trail,Y,1.1)
 for(const p of trail)chart.dot(p,Y,1.8)
 chart.dot(trail[0],W,4,false)
 chart.dot(trail.at(-1),Y,3.6)
 chart.text([0,-60],'白圈起点　低处更好',W)
 const note=!s.steps?'还没更新，白圈就是初值。':
  rms>20?'解仍偏得很远。试试从另一齿附近出发。':
  s.cover&&s.robust?'稳健损失限制了假边的影响，仍需用留出图核验。':
  s.cover?'假边也在拉动估计。保持遮挡量，切到稳健损失。':
  rms<.05?'独立角点也对齐了。改变初值，看看会不会认错齿。':'还可增加迭代步数，检查留出误差是否继续下降。'
 fields('估计横移',mm(fit),'留出角点 RMS',px(rms),'已更新 '+(path.length-1)+' 步。'+note)
 insideCamera(c,'拟合机位 · 橙框为当前估计')
 setViews(P(-45,0,-225),880,center,[.78,.42,1],367,[.43,.23,1])
 return {check,truth,estimate,rms}
}

export const modules=[
{
 id:'symmetry',nav:'对称和遮挡',title:'方柱掉了个头，图像能分辨吗？',
 intro:'把一根方柱绕正对镜头的轴转半圈，左右两端互换，外轮廓完全重合。我们把其中一端叫 A 端。金点若存在，就印在靠近 A 端的正面。',
 todo:'先试着翻转真值。再抬起挡板，或点「留出机位」。对比「只看外形」和「已知指尖碰 A 端」。',
 params:[['turn','合成真值 · 绕光轴翻转',0,180,180,0,'°'],['lift','挡板上移',0,55,1,0,'mm']],
 initial:{printed:1,touch:0,verify:0},
 presets:[
  ['金点被挡',{printed:1,touch:0,verify:0,lift:0}],
  ['露出金点',{printed:1,touch:0,verify:0,lift:49}],
  ['只看外形',{printed:0,touch:0,verify:0,lift:49}],
  ['已知指尖碰 A 端',{printed:0,touch:1,verify:0,lift:49}],
  ['留出机位',{printed:1,touch:0,verify:1,lift:0}],
  ['无纹理再换机位',{printed:0,touch:0,verify:1,lift:0}]
 ],
 formula:'候选误差 = 可用线索中最大的像素距离',
 math:'只比较两个已知候选。0° 时 A 端向右。轮廓角点按最近位置匹配，不预先标明左右。金点和接触点按身份比较。用相机到点的线段检查挡板，点被挡时不计分。',
 why:'没有纹理，换个角度看完全对称的几何体也分不出方向。留出机位先不参与主图判断，最后从高处越过挡板核验。若那里也没有可辨特征，就仍有两解。',
 how:'指尖线索假设已知该指接触 A 端中心，而且有独立追踪。仅看到一根手指靠近方柱，不能给端点命名。三维双箭头是候选提示，遮住且未被核验的金点不会画出。',
 draw:symmetry
},
{
 id:'rolling',nav:'曝光和时钟',title:'为什么直杆会变斜、拖影或整根错位？',
 intro:'一根竖杆在 360 mm 深处水平向右移动，速度 1200 mm/s。逐行读出时，不同行的曝光中点不同。单行曝光越久，杆在这一行扫过的距离越长。',
 todo:'依次点「只逐行」「只长曝光」「整体晚 20 ms」。再比较「钟漂 100 ppm」和「整体晚 20 ms」，看一帧能否区分原因。',
 params:[['scan','首末行中点间隔',0,40,1,32,'ms'],['shutter','单行曝光时长',0,30,1,13,'ms'],['lag','固定时间偏差',-30,30,1,8,'ms'],['ppm','时钟相对速率偏差',-150,150,5,0,'ppm']],
 initial:{vx:1200},
 presets:[
  ['只逐行',{vx:1200,scan:40,shutter:0,lag:0,ppm:0}],
  ['只长曝光',{vx:1200,scan:0,shutter:28,lag:0,ppm:0}],
  ['整体晚 20 ms',{vx:1200,scan:0,shutter:0,lag:20,ppm:0}],
  ['钟漂 100 ppm',{vx:1200,scan:0,shutter:0,lag:0,ppm:100}],
  ['三者叠加',{vx:1200,scan:32,shutter:13,lag:8,ppm:0}],
  ['杆静止',{vx:0,scan:32,shutter:13,lag:8,ppm:0}]
 ],
 formula:'t(v) = Δt + ε T + (v / 575 − ½) R<br>u(t) = cx + fx V t / Z',
 math:'行号 v 从 0 到 575。R 是首末行的时间差，Δt 为固定偏差。ε 是 ppm 数值乘 10⁻⁶，T 为对钟后 200 秒。公式统一用秒，正偏差表示取较晚的图像。中行按 287.5 行插值。',
 why:'每行围绕 t(v) 等间隔取 31 个曝光样本，分别投影平面杆，再平均覆盖率。零曝光用瞬时投影。如果所有行同时拍，长曝光仍会模糊。橙点连线表示各行中点，金段是行内运动。',
 how:'100 ppm 每秒积累 0.1 ms，200 秒后就是 20 ms。一次对齐分不开固定偏差和钟漂。应在开头、中间和结尾多次测同步事件。静止时即使时钟错了，图像也不动。',
 draw:rolling
},
{
 id:'contour',nav:'轮廓优化',title:'轮廓越贴越近，为什么还会认错一格？',
 intro:'把三片薄板刚性连成一排，每片宽 36 mm，中心间隔 60 mm。相机、朝向和 440 mm 深度已知，只估计整体横移。算法读入合成分割边缘，真值只用于造图和核验。',
 todo:'从「零步」慢慢增加步数。换成「错一格」找另一处低谷。再对比两种遮挡预设，看留出角点误差。',
 params:[['seed','横移初值',-85,85,.1,-9,'mm'],['steps','最多更新步数',0,35,1,16,'步'],['cover','右齿被挡的高度占比',0,100,5,0,'%'],['target','合成真值 · 横移',-20,20,1,8,'mm']],
 initial:{robust:0},
 presets:[
  ['零步',{seed:-9,steps:0,cover:0,robust:0,target:8}],
  ['正常收敛',{seed:-9,steps:16,cover:0,robust:0,target:8}],
  ['错一格',{seed:65,steps:24,cover:0,robust:0,target:8}],
  ['遮挡 · 平方',{seed:-9,steps:20,cover:90,robust:0,target:8}],
  ['遮挡 · 稳健',{seed:-9,steps:20,cover:90,robust:1,target:8}],
  ['稳健仍会认错',{seed:65,steps:20,cover:90,robust:1,target:8}]
 ],
 formula:'d(u) = −τ log Σⱼ exp(−ρ(u − ûⱼ) / τ)<br>目标 = 各观测边缘 d(u) 的平均值',
 math:'在每个像素行，左边只找左边，右边只找右边。对实测边 u 和各预测边 ûⱼ 的代价取可微的软最小值，τ = 1 px²。平方代价为 r²/2，稳健代价为 δ²(√(1 + (r/δ)²) − 1)，δ = 1.5 px。',
 why:'按软匹配权重计算导数，用阻尼加权最小二乘逐步更新。重复的齿会形成多个低谷，换初值可能换结果。硬 IoU 直接数像素交并比，小步移动可能不改变像素归属，不能靠它稳定求导。',
 how:'遮挡板盖住右齿外侧 24 mm，分割把遮挡边误当真边。稳健代价减小大残差的影响，无法保证全局最优。用另一机位的 12 个干净角点测均方根误差，核验时才使用它们。',
 draw:contour
}
]
