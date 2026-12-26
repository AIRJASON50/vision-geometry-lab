import * as T from './vendor/three.module.min.js'
import {P,rad,A,O,Y,W,N,n,sg,eye,rig,hand,table,line,beam,dot,label,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'

const series=(count,f)=>Array.from({length:count},(_,i)=>f(i))
const mm=(x,d=1)=>n(x,d)+' mm'
const rms=values=>Math.sqrt(values.reduce((sum,v)=>sum+v*v,0)/values.length)
const rotation=(axis,degrees)=>new T.Quaternion().setFromAxisAngle(axis,degrees*rad)
const ex=P(1,0,0),ey=P(0,1,0),ez=P(0,0,1)

// Both lessons plot a measured error against one trial parameter.
function graph(h,lo,hi,bottom,top,unit){
 const xy=(x,y)=>[47+234*(x-lo)/(hi-lo),112-84*(y-bottom)/(top-bottom)]
 for(let j=0;j<=4;j++){
  const y=bottom+(top-bottom)*j/4,x=lo+(hi-lo)*j/4
  h.line(xy(lo,y),xy(hi,y),'#30495e')
  h.line(xy(x,bottom),xy(x,top),'#30495e')
  if(j%2===0){
   const digits=h.w<220?(top-bottom<10?1:0):(top-bottom<4?2:1)
   h.text([40,xy(lo,y)[1]],n(y,digits),N,0,'right')
   h.text([xy(x,0)[0],130],n(x,0),N,0,j===4?'right':'center')
  }
 }
 h.text([h.w<220?83:18,7],'mm',N)
 h.text([319,130],unit,N,0,'right')
 return xy
}

function costPlot(samples,trial,best,units,foot){
 const hasCheck=trial.check!==undefined
 const value=best?'最低点 '+n(best.x,hasCheck?0:2)+' '+units:'拟合误差不变'
 const h=panel(1,hasCheck?'延迟与对齐误差':'高度与闭合误差',value,foot,160,72,320,144)
 const max=Math.max(1,...samples.map(r=>Math.max(r.cost,r.check||0)))
 const xy=graph(h,samples[0].x,samples.at(-1).x,0,max,units)
 if(hasCheck){
  h.path(samples.map(r=>xy(r.x,r.check)),A,1.8,null,true)
  h.dot(xy(trial.x,trial.check),A,4,false)
 }
 h.path(samples.map(r=>xy(r.x,r.cost)),O,2.2)
 h.line(xy(trial.x,0),xy(trial.x,max),Y,1.25,true)
 if(best)h.dot(xy(best.x,best.cost),W,5,false)
 h.dot(xy(trial.x,trial.cost),Y,3.4)
}

// X maps camera coordinates into the wrist. A and B both map the later
// coordinate system into the initial one. Q (mount rotation) is known.
const Q=rotation(ex,-32)
function capture(axis,angle,a,t,noise=0){
 const r=rotation(axis,angle)
 const b=t.clone().applyQuaternion(r).add(a).sub(t).applyQuaternion(Q.clone().invert())
 b.z+=noise
 return {axis,angle,r,a,b}
}
function routes(m,t){
 const ax=t.clone().applyQuaternion(m.r).add(m.a)
 const xb=m.b.clone().applyQuaternion(Q).add(t)
 return {ax,xb,gap:ax.distanceTo(xb)}
}
function solveMount(motions){
 // For these coordinate-axis rotations (R-I)ᵀ(R-I) is diagonal.
 // A zero column leaves the corresponding translation unconstrained.
 return [ex,ey,ez].map(axis=>{
  let num=0,den=0
  for(const m of motions){
   const col=axis.clone().applyQuaternion(m.r).sub(axis)
   const rhs=m.b.clone().applyQuaternion(Q).sub(m.a)
   num+=col.dot(rhs)
   den+=col.lengthSq()
  }
  return den<1e-10?null:num/den
 })
}
function mountExperiment(s){
 const t=P(12,s.mountY,38)
 const train=[
  capture(ey,42,P(-174,0,-12),t),
  capture(ey,-35,P(75,8,-24),t),
  capture(ex,s.tilt,P(174,0,-12),t,s.bias),
  capture(ex,-s.tilt,P(-66,12,-35),t,-s.bias)
 ]
 const test=capture(ex,-68,P(0,18,-65),t)
 const [x,y,z]=solveMount(train)
 function sample(height){
  const u=P(x,height,z)
  const errors=train.map(m=>routes(m,u).gap)
  return {x:height,t:u,cost:rms(errors),errors,validation:routes(test,u).gap}
 }
 const trial=sample(s.guessY)
 return {train,test,trial,best:y===null?null:sample(y),samples:series(101,i=>sample(i+20)),sample}
}

function wristSketch(m,t,origin){
 const p=origin.clone().add(m.a)
 const {ax,xb,gap}=routes(m,t)
 const pred=ax.add(origin),meas=xb.add(origin)
 const orient=m.r.clone().multiply(rotation(ey,-90))
 const tip=P(-120,0,-27).multiplyScalar(.52).applyQuaternion(orient).add(p)
 const model=hand(tip)
 model.quaternion.copy(orient)
 model.scale.setScalar(.52)
 const view=pos=>eye(pos,pos.clone().add(P(0,0,-100).applyQuaternion(Q).applyQuaternion(m.r)))
 const cam=view(meas)
 rig(cam,A,{size:.65,z:26})
 if(gap>.1)rig(view(pred),O,{ghost:true,z:26})
 beam(p,pred,O,1.6)
 beam(meas,pred,Y,1.25)
 dot(p,Y,4)
 dot(meas,A,3.5)
 if(gap>.1)dot(pred,O,3.2)
 const axis=m.axis
 line([p.clone().addScaledVector(axis,-45),p.clone().addScaledVector(axis,92)],N,.92,5)
 if(m.angle){
  const arc=series(26,j=>P(0,0,-55).applyAxisAngle(axis,m.angle*rad*j/25).add(p))
  line(arc,Y)
  dot(arc.at(-1),Y,2.5)
 }
 return {p,pred,meas,cam,gap}
}

function drawMount(s,fields){
 const {train,trial,best,samples}=mountExperiment(s)
 const origin=P(0,0,-260)
 const start=wristSketch(capture(ey,0,P(),trial.t),trial.t,origin)
 const left=wristSketch(train[0],trial.t,origin)
 const right=wristSketch(train[2],trial.t,origin)
 for(const end of [left,right]){
  line([origin,end.p],W,.78,5)
  line([start.meas,end.meas],A,.93,5)
 }
 label(start.meas,'起点 · 试装相机',W,12,-36)
 label(start.p,'手腕原点',Y,-15,38)
 label(left.meas,'绕 Y 转 42°',A,-16,-27)
 label(right.meas,s.tilt?'绕 X 转 '+n(s.tilt,0)+'°':'只平移',A,12,-36)
 label(right.pred,'两路差 '+mm(right.gap,2),O,32,38)
 insideCamera(start.cam,'起点试装相机 · 看手指')
 setViews(P(18,14,-255),635,right.pred.clone().lerp(right.meas,.5),[.1,.43,1],245,[.95,.22,.4])

 plotMount(s.tilt,trial,best,samples)
 const result=best?mm(best.x,2):'无法确定'
 const detail=best?'求解值在验收动作中相差 '+mm(best.validation,2)+'。':'沿 Y 移动相机，四次拟合误差都不变。'
 fields('解出的安装高度',result,'试装的验收误差',mm(trial.validation,2),
  '解得横移 '+mm(trial.t.x)+'、纵深 '+mm(trial.t.z)+'。'+detail)
}

function plotMount(tilt,trial,best,samples){
 const h=panel(0,'试装 · 闭合误差','均方根 '+mm(trial.cost,2),'前四次用于求解。金色为另留的一次反向翻腕。',160,72,320,144)
 const bars=[...trial.errors,trial.validation]
 const max=Math.max(1,...bars)
 h.line([9,111],[311,111],N)
 h.line([247,9],[247,114],N,1,true)
 bars.forEach((error,i)=>{
  const x=34+61*i,y=111-84*error/max,c=i===4?Y:O
  h.rect(x-13,y,x+13,111,c,1,i===4?'#c49739':'#bd6c36')
  h.text([x,y],n(error,h.w<220?1:2),W,-12)
  h.text([x,129],['Y42°','Y−35°','X'+n(tilt,0)+'°','X'+n(-tilt,0)+'°','验收'][i],c)
 })
 costPlot(samples,trial,best,'mm','金点是试装高度，橙线是前四次误差的均方根。')
}

export {capture,mountExperiment,wristSketch,plotMount}

// Positions in mm, sample times in ms. Evaluate trajectories beyond both
// ends so every delay uses the very same observations, without clipping.
const straight=t=>.36*(t-500)
const stopTurn=t=>100-.5*Math.max(0,400-t,t-600)
const reverse=t=>-.36*(t-500)
function records(path,s){
 return series(51,j=>{
  const t=j*20
  return {t,obs:path(t-s.lag)+s.shift,ref:path(t)}
 })
}
export function clockExperiment(s){
 const path=s.turn?stopTurn:straight
 const fit=records(path,s),test=records(reverse,s)
 function sample(x){
  const offsets=fit.map(r=>r.obs-path(r.t-x))
  const shift=offsets.reduce((sum,b)=>sum+b,0)/fit.length
  const cost=rms(offsets.map(b=>b-shift))
  const check=rms(test.map(r=>r.obs-(reverse(r.t-x)+shift)))
  return {x,shift,cost,check}
 }
 const samples=series(161,i=>sample(i-80))
 const min=samples.reduce((a,b)=>a.cost<b.cost?a:b)
 const unique=samples.filter(r=>r.cost-min.cost<1e-8).length===1
 const trial=sample(s.probe)
 function predict(rows,fn){
  return rows.map(r=>({...r,pred:fn(r.t-trial.x)+trial.shift}))
 }
 return {samples,trial,best:unique?min:null,fit:predict(fit,path),test:predict(test,reverse)}
}

function trail(rows,z,title){
 // On this diagram depth represents elapsed time, not physical Z motion.
 const pos=(r,x)=>P(x,-56,z-r.t*.235)
 const obs=rows.map(r=>pos(r,r.obs)),pred=rows.map(r=>pos(r,r.pred))
 line(obs,A)
 line(pred,O,1,7)
 line([P(-270,-56,z),P(228,-56,z),P(215,-56,z-7)],N,.84)
 line([P(228,-56,z),P(215,-56,z+7)],N,.84)
 for(let x=-200;x<=200;x+=100)line([P(x,-56,z-5),P(x,-56,z+5)],N,.82)
 line([P(-270,-56,z),P(-270,-56,z-235),P(-278,-56,z-220)],N)
 line([P(-270,-56,z-235),P(-262,-56,z-220)],N)
 for(let j=0;j<rows.length;j+=5){
  dot(obs[j],A,5)
  // Keep both series visible even when the positions coincide.
  line(series(21,k=>pred[j].clone().add(P(8*Math.cos(k*Math.PI/10),0,8*Math.sin(k*Math.PI/10)))),O)
  beam(obs[j],pred[j],Y,.9)
  line([obs[j],P(obs[j].x,-92,z-rows[j].t*.235)],A,.36)
 }
 const k=rows.reduce((best,r,i)=>Math.abs(r.obs-r.pred)>Math.abs(rows[best].obs-rows[best].pred)+1e-8?i:best,25)
 label(P(-270,-56,z-125),title,W,-22,-23)
 label(obs[k].clone().lerp(pred[k],.5),'最大差 '+mm(Math.abs(rows[k].obs-rows[k].pred)),Y,18,-24)
 return obs[k].clone().lerp(pred[k],.5)
}

function drawClock(s,fields){
 const {samples,trial,best,fit,test}=clockExperiment(s)
 table()
 const focus=trail(fit,-114,'拟合段')
 const check=trail(test,-440,'反向验收')
 label(P(-270,-56,-114),'时间 0 → 1 s',N,-18,26)
 label(P(228,-56,-114),'横向位置 X →',W,12,26)
 const center=P(0,-64,-374)
 const cam=eye(P(0,630,-390),center)
 insideCamera(cam,'俯看两段轨迹 · 每段从近到远为 1 秒')
 setViews(center,1020,trial.check>trial.cost?check:focus,[.15,1,.86],320,[.1,1,.32])

 const h=panel(0,'拟合段 · 相对腕位','试算偏移 '+sg(trial.shift,1)+' mm','蓝线为观测减腕位，橙线为试算结果减腕位。',160,72,320,144)
 const extent=Math.max(10,...fit.flatMap(r=>[Math.abs(r.obs-r.ref),Math.abs(r.pred-r.ref)]))
 const xy=graph(h,0,1000,-extent,extent,'ms')
 h.path(fit.map(r=>xy(r.t,r.obs-r.ref)),A,2.6)
 h.path(fit.map(r=>xy(r.t,r.pred-r.ref)),O,1.9,null,true)
 for(let j=0;j<fit.length;j+=5)h.dot(xy(fit[j].t,fit[j].obs-fit[j].ref),A,2.3)
 costPlot(samples,trial,best,'ms','橙线为拟合，蓝虚线为反向验收。金点为试算。')
 fields('求解延迟',best?n(best.x,0)+' ms':'无法分离','求解平移',best?sg(best.shift,1)+' mm':'无法分离',
  '试算 '+n(trial.x,0)+' ms，拟合误差 '+mm(trial.cost,2)+'，反向验收误差 '+mm(trial.check,2)+'。'+
  (best?'求解值的验收误差为 '+mm(best.check,2)+'。':'匀速段只确定了合并偏移 '+mm(fit[0].obs-fit[0].ref)+'。'))
}

export const modules=[
 {
  id:'handeye',nav:'手眼标定',title:'只左右转腕，能测出相机装多高吗？',
  intro:'相机固定在手腕上。从中间的手腕出发，先沿白线 A 到新腕位，再沿橙杆 X 到光心。也可以先沿 X 到起点光心，再沿蓝线 B 走相机的位移。两条路应该会合。',
  todo:'先拖「试装高度」，看只绕 Y 转时的橙线。再点「加入正反翻腕」，看两条路在哪里会合。金色验收柱始终用另一组动作。',
  params:[['tilt','补充翻腕角度',0,60,1,0,'°'],['guessY','试装高度',20,120,1,40,'mm'],['mountY','合成安装高度',38,95,1,80,'mm'],['bias','翻腕测量扰动',0,.5,.1,0,'mm']],
  presets:[['只绕 Y 转',{tilt:0,bias:0}],['加入正反翻腕',{tilt:40,bias:0}],['小角度有扰动',{tilt:2,bias:.5}],['大角度有扰动',{tilt:40,bias:.5}]],
  initial:{},
  formula:'AX = XB<br>(R<sub>A</sub> − I)t = Qb − a',
  math:'A、B 分别把新腕系、新相机系的坐标换到各自的起始系，平移为 a、b。X 把相机坐标换到腕系。已知腕部旋转和安装旋转 Q（下俯 32°），只求平移 t，让四次运动的终点距离平方和最小。三维图展示其中两次。',
  why:'绕竖直轴 Y 转，装高一点和装低一点的光心位移相同。平移也消不掉这个歧义。绕水平轴翻腕才让高度影响位移。这里给正反翻腕的 b 沿相机 Z 分别加、减同样的扰动，小角度更容易放大误差。',
  how:'这里已知安装旋转，只估计平移。从追踪记录和固定板分别求相对运动。同步后采集不同转轴和角度，留一段新动作单独验收。这里用绕 X 转 −48° 检验两条路径的终点距离。',
  draw:drawMount
 },
 {
  id:'clockfit',nav:'延迟与偏移',title:'记录落后了，还是相机装偏了？',
  intro:'手腕沿 X 移动，朝向固定。蓝点是相机位置记录，橙圈是根据腕位试算的位置。每段轨迹沿桌面向远处排开，纵深表示时间。金线连接同一时间戳的两个位置。',
  todo:'拖「试算延迟」，看右图的橙线为何一直贴底，反向验收误差却在变。再点「停顿再反转」，找出橙线的最低点。',
  params:[['probe','试算延迟',-80,80,1,0,'ms'],['lag','合成记录延迟',-60,60,1,40,'ms'],['shift','合成安装平移',-25,25,1,12,'mm']],
  presets:[['单向匀速',{turn:0}],['停顿再反转',{turn:1}],['只偏空间',{turn:1,lag:0,shift:16,probe:0}],['只偏时间',{turn:1,lag:40,shift:0,probe:0}]],
  initial:{turn:0},
  formula:'y(t) = x(t − τ) + b<br>b(τ) = 平均值［y(t) − x(t − τ)］',
  math:'x 是已知腕位，y 是记录位置。正延迟 τ 表示取过去的腕位。每隔 1 ms 试一个延迟，用 51 个点重新求常量平移 b，再比较位置误差的均方根。只有唯一最低点时才报出解。',
  why:'匀速 360 mm/s 时，只能测到 b − vτ。延迟增加 10 ms，平移增加 3.6 mm，拟合完全一样。停稳后看到的是平移本身，反转前后延迟造成的错位又会反号。',
  how:'另留一段左移 360 mm/s 的记录，把拟合段求得的平移和延迟原样用上。蓝虚线不参与选解。这里用无噪声合成轨迹，实际数据还应检查时间戳、插值与时钟漂移。',
  draw:drawClock
 }
]
