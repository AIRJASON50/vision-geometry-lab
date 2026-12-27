import {P,A,O,Y,R,W,N,n,sg,rig,beam,line,dot,label,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'
import {bundleRun} from './ba.js'

const point=4
const frames=['首帧','中帧','末帧']
const runs=[]
const px=x=>x<1e-8?'≈0 px':x<.001?'<0.001 px':n(x,x<.1?3:2)+' px'
const mm=x=>n(x,1)+' mm'
const angle=x=>sg(x,2)+'°'
const ease=x=>x>=1?1:x*x*(3-2*x)
const blend=(a,b,t)=>a.map((p,i)=>p.clone().lerp(b[i],t))

// A fixed example for each film. The centre point is initially placed on the
// guessed middle camera's central ray. Its pixel alone will look perfect.
function example(variant){
 if(!runs[variant]){
  const run=bundleRun({err:6,seed:65,align:point,damping:.33,
   baseline:variant===1?0:310,stepPx:variant===3?4:0})
  const beforeMove=run.history[0].fit.map(p=>p.clone())
  beforeMove[point].x=0
  runs[variant]={...run,beforeMove}
 }
 return runs[variant]
}

// Only history contains iterations. Interpolate parameters for motion, then
// reproject the scene, never interpolate residuals or insert plot samples.
function sample(run,j,u,variant){
 const {truth,history,beforeMove,measure}=run
 const first=history[0],last=history.at(-1),count=history.length-1
 const t=ease(u/.9)
 if(j===0)return measure(0,truth)
 if(j===1)return measure(0,blend(truth,beforeMove,t))
 if(j===2)return measure(0,blend(beforeMove,first.fit,t))
 if(j===3)return measure(first.theta*t,first.fit)
 if(j===4){
  const progress=Math.min(1,u/.93)**1.45*count
  const k=Math.floor(progress+1e-8),f=ease(Math.max(0,progress-k)/.88)
  if(k===count||f===1||f===0){
   const done=f===1?k+1:k
   return {...history[done],done}
  }
  const a=history[k],b=history[k+1]
  return {...measure(a.theta+(b.theta-a.theta)*f,blend(a.fit,b.fit,f)),done:k,between:true}
 }
 // Probe the fitted solution without feeding this displacement to the solver.
 // The middle camera is at the origin, so scaling one point keeps its ray.
 const all=variant===2,scale=1-.30*t
 const fit=last.fit.map((p,i)=>i===point||all?p.clone().multiplyScalar(scale):p)
 return {...measure(last.theta,fit,all?scale:1),done:count}
}

function world(run,q,j,u,variant,active){
 const target=q.fit[point],ref=run.truth[point],same=variant===1
 const plane=66
 for(let i=0;i<3;i++){
  if(same&&i!==1)continue
  const c=q.model[i],mid=i===1
  const highlight=j===0&&(same||i===active)
  const col=highlight?Y:mid&&j>=3?O:A
  rig(c,col,{z:plane,size:.9})
  const name=same?'三帧共用光心':frames[i]
  label(c.pos,name+(mid&&j>=3?' '+angle(q.theta):''),col,i===2?18:-14,i===0?-37:27)
  const obs=run.observations[i],pred=q.projected[i]
  // A fixed pixel rotates with its camera. Extend its ray to the depth of
  // the estimate so an angular error is visible even at the far end.
  const end=c.ray(...obs[point],-c.local(target).z)
  const sensor=c.ray(...obs[point],plane)
  beam(c.pos,end,A,highlight?1.8:.96)
  dot(sensor,Y,highlight?4.3:2.8)
  if(highlight)dot(end.clone().lerp(sensor,ease(Math.min(1,3*u-active))),Y,5.5)
  if(j>0){
   const hit=c.ray(...pred[point],plane)
   line([c.pos,target],O,.98,6)
   beam(sensor,hit,R,.9)
   dot(hit,O,2)
  }
  if(mid)for(let k=0;k<obs.length;k++)if(k!==point){
   const measured=c.ray(...obs[k],plane)
   dot(measured,Y,1.4)
   if(j>0){
    const hit=c.ray(...pred[k],plane)
    beam(measured,hit,R,.52)
    dot(hit,O,1.15)
   }
   if(j===3||j===4||k%2===0){
    line([c.pos,c.ray(...obs[k],-c.local(q.fit[k]).z)],A,.24)
   }
  }
 }
 if(same&&Math.abs(q.theta)>.05){
  // The two fixed exposures still face forward even though all three
  // camera bodies occupy the same position.
  const fixed=run.cams[0]
  rig(fixed,A,{z:plane,ghost:true})
  line([fixed.pos,ref],A,1,5)
 }
 if(!same){
  const [a,,b]=q.model.map(c=>c.pos)
  line([a,b],N,.8,5)
  if(j===5&&variant===2){
   for(const i of [0,2]){
    const old=run.cams[i]
    rig(old,A,{plane:false,ghost:true})
    line([old.pos,q.model[i].pos],A,.75,4)
   }
   const offset=P(0,-32,45),l=a.clone().add(offset),r=b.clone().add(offset)
   line([a,l,r,b],W,.75)
   label(l.clone().lerp(r,.5),'首尾 '+mm(a.distanceTo(b)),W,-32,-58)
  }
 }
 for(let i=0;i<run.truth.length;i++){
  const a=run.truth[i],b=q.fit[i]
  dot(a,A,i===point?8:5.3)
  if(j>0){
   if(a.distanceTo(b)>.01)line([a,b],W,.72,3)
   dot(b,O,i===point?6.5:4)
  }
 }
 label(ref,j===0?'5 号标记':'5 号真值',A,-22,-88)
 if(j>0&&target.distanceTo(ref)>4)label(target,'5 号估计',O,30,43)
 if(j===2)beam(run.beforeMove[point],target,O,1.65)
 if(j===5&&variant!==2){
  const old=run.history.at(-1).fit[point]
  line([old,target],O,.93,5)
  if(old.distanceTo(target)>6)dot(old,N,4)
 }
 insideCamera({...q.mid,clipNear:85},'中间帧 · 蓝点是真值'+(j?'，橙点是估计':''))
 setViews(P(0,0,-275),915,target,[.95,.51,.65],416,[.94,.42,.36],1.54)
}

function residual(h,obs,pred,r){
 if(pred)h.line(obs,pred,R,2.5)
 h.dot(obs,Y,r)
 if(pred)h.dot(pred,O,r+1.9,false)
}

// One horizontal pixel axis for all three exposures. The centre marker has
// y=0. Also retain any vertical residual introduced by the numerical solve.
function tracks(run,q,j,active){
 const h=panel(0,'5 号点 · 三帧',j?'偏差长度 / px':'横坐标 / px',
  j?'金点是观测，橙圈是重投影。红线越长，偏差越大。':'三行共用同一像素横轴，虚线是画面中心。')
 const {w,h:height,world:at}=h,small=w<220
 const left=small?21:38,right=w-(small?36:53),s=(right-left)/500
 const cx=(left+right)/2,cy=run.cams[1].cy
 const pos=(p,y)=>at(cx+(p[0]-run.cams[1].cx)*s,y+(p[1]-cy)*s)
 h.line(at(cx,6),at(cx,height-6),'#466477',1,true)
 for(let i=0;i<3;i++){
  const y=height*(i+.5)/3,hot=!j&&i===active
  const a=run.observations[i][point],b=q.projected[i][point]
  const value=j?Math.hypot(b[0]-a[0],b[1]-a[1]):a[0]
  h.line(at(left,y),at(right,y),hot?A:'#496475',hot?1.8:1)
  for(let k=-2;k<=2;k++){
   const x=cx+k*100*s
   h.line(at(x,y-3),at(x,y+3),N,1)
  }
  h.text(at(4,y),small?frames[i][0]:frames[i],hot?Y:W,0,'left')
  h.text(at(w-4,y),n(value,small||!j?1:2),hot?Y:W,0,'right')
  residual(h,pos(a,y),j?pos(b,y):null,small?3:4.2)
  if(hot)h.dot(pos(a,y),Y,7.5,false)
 }
}

function middle(run,q,j){
 const h=panel(1,'中帧 · 九个点',j?px(q.parts[1]):'9 次观测',
  j?'只看中帧。金点始终不动，橙圈来自当前猜测。':'同一帧里有九个标记，中央的是 5 号。',363.5,287.5,348,208)
 h.grid(8,5)
 for(let i=0;i<9;i++){
  const obs=run.observations[1][i]
  residual(h,obs,j?q.projected[1][i]:null,i===point?4.4:3.1)
 }
 if(h.w>185)h.text(run.observations[1][point],'5',Y,-15)
}

function curve(run,q,j){
 const {history}=run,count=history.length-1
 const h=panel(1,'三帧均方根 · px',j===4?'已更新 '+q.done+' / '+count+' 次':'求解终值 '+px(history.at(-1).rms),
  j===4?'横轴是更新次数，实点是每次更新的结果。橙虚线是动画当前值。':'曲线只记录求解。随后试改深度，不再迭代。')
 const {w,h:height,world:at}=h,top=13,bottom=height-22,left=28,right=w-12
 const max=10*Math.ceil(history[0].rms/10)
 const x=k=>left+(right-left)*k/count,y=r=>bottom-(bottom-top)*r/max
 for(let i=0;i<=4;i++){
  const r=max*i/4
  h.line(at(left,y(r)),at(right,y(r)),'#345064',1)
  h.text(at(left-6,y(r)),n(r,0),N,0,'right')
 }
 for(let k=0;k<=count;k++){
  h.line(at(x(k),bottom),at(x(k),bottom+4),N,1)
  if(w>134||k%2===0||k===count)h.text(at(x(k),bottom+13),String(k),N)
 }
 if(j===4)h.line(at(left,y(q.rms)),at(right,y(q.rms)),O,1.5,true)
 const pts=history.slice(0,q.done+1).map((a,i)=>at(x(i),y(a.rms)))
 if(pts.length>1)h.path(pts,A,2.2)
 for(const p of pts)h.dot(p,A,3)
 h.dot(pts.at(-1),Y,4)
}

// Use the very same 27 reprojection distances for the grid and the RMS.
function residualGrid(run,q){
 const cells=run.observations.map((row,i)=>row.map(([x,y],k)=>{
  const hit=q.projected[i][k]
  return Math.hypot(hit[0]-x,hit[1]-y)
 }))
 const h=panel(1,'全 27 处','单位 px','行是帧，列是点。金框为 5 号，橙色越深偏差越大。',4,.95,10.3,5.4)
 for(let col=0;col<9;col++){
  const x=col+.38
  h.text([x,-.84],String(col+1),col===point?Y:N)
  for(let row=0;row<3;row++){
   const val=cells[row][col],w=.42,t=Math.min(1,val/45)
   h.rect(x-w,row-w,x+w,row+w,col===point?Y:'#405972',1.1,'rgba(253,151,65,'+t+')')
   if(col===0)h.text([-.75,row],frames[row][0],W)
  }
 }
 h.text([4,3.12],'均方根 '+px(q.rms),Y)
 return cells.map(r=>r[point])
}

function explain(run,q,j,variant,fields){
 const depth=mm(-q.fit[point].z),rms=px(q.rms)
 const baseline=mm(q.model[0].pos.distanceTo(q.model[2].pos))
 if(j===0){
  fields(variant===2?'暂定首尾间距':'首尾间距',baseline,'观测总数','27 组',[
   '每帧记下九个标记的像素坐标。三帧里编号相同的点来自同一个空间位置。',
   '相机原地连拍三次，朝向也相同。三幅图里同一个标记的视线完全重合。',
   '先按合成场景的间距求解，最后撤掉这个已知长度，检验能否从图像确定尺寸。',
   '本例把观测位置取到以画面中心为原点、间隔 4 px 的网格上，模拟读数不准。'
  ][variant])
  return variant===1?'三帧共用光心和朝向，5 号点落在同一个像素。':'从三个位置看 5 号点，记下它在每帧的像素坐标。'
 }
 if(j===1){
  fields('5 号点深度',depth,'三帧均方根',rms,'5 号点真实深度为 540 mm。把 27 条偏差的长度平方，求平均再开方，得到像素误差的均方根。')
  return '猜九个点离镜头更远，再投回图像。橙圈和金点之间的差叫残差。'
 }
 if(j===2){
  fields('5 号点右移',mm(q.fit[point].x),'三帧均方根',rms,'三帧共用同一个 5 号点坐标，改它会影响三处投影。其余 24 处保持不变。')
  return '只向右挪动 5 号点，三帧里的三个橙圈一起移动。'
 }
 if(j===3){
  fields('中帧偏角',angle(q.theta),'三帧均方根',rms,'中帧九个投影共用一个相机朝向。转到 6° 时，5 号点对齐了，另外八个点却比转动前偏得更远。')
  return '只转中帧相机，中帧的九个橙圈一起动，首末两帧不动。'
 }
 if(j===4){
  const status=q.between?'第 '+(q.done+1)+' 次更新的过渡画面，尚未计入曲线。':'已完成 '+q.done+' 次更新。'
  fields('中帧偏角',angle(q.theta),'三帧均方根',rms,status+'按投影的变化率建立线性近似，求让残差平方和变小的一组改变量。用更新后的参数重新投影。5 号点当前深度为 '+depth+'，真值为 540 mm。')
  const prev=run.history[Math.max(q.done-1,0)]
  if(!q.done)return '先微调每个未知量，量出 27 组投影对它有多敏感。'
  if(q.done===run.history.length-1)return '解得 5 号点深度 '+depth+'。'+(variant===1?'三帧光心重合，深度仍然不唯一。':'下一步沿中帧视线挪动它，检查另外两帧。')
  const curr=run.history[q.done]
  if(px(prev.rms)===px(curr.rms)){
   const decrease=(1-curr.rms/prev.rms)*100
   return '第 '+q.done+' 步，误差的显示值因舍入相同。实际又减小了 '+(decrease<.1?'不到 0.1':n(decrease,1))+'%。'
  }
  return '第 '+q.done+' 步联合调整，误差从 '+px(prev.rms)+' 降至 '+px(curr.rms)+'。'
 }
 const solved=run.history.at(-1)
 fields('5 号点深度',depth,'当前三帧均方根',rms,[
  '求解时深度为 '+mm(-solved.fit[point].z)+'。首尾间距固定为 '+baseline+'，两端视线能约束深度。',
  '真实深度为 540 mm，求解得到 '+mm(-solved.fit[point].z)+'。没有不同方向的视线，零误差也无法确定深度。',
  '首尾间距从 310 mm 变成 '+baseline+'。所有相对距离按相同比例缩短，27 个投影保持不变。',
  '观测经过取整，求解后仍有 '+px(solved.rms)+' 的误差。试移 5 号点后，两端视线仍能检验深度。'
 ][variant])
 return [
  '只拉近 5 号点。中帧仍对齐，首尾偏了。另 24 处约为零，也要算进平均。',
  '三个光心重合，5 号点沿视线移动，深度变了，投影不变。',
  '放开尺度，把点和相机间距一起缩小，所有投影仍然对齐。',
  '观测有取整误差。沿中帧视线拉近 5 号点，首末两帧仍能察觉。'
 ][variant]
}

export const films={
 '9':{
  steps:['三帧观测','猜点再投影','只移一个点','只转中间帧','联合迭代','检验深度'],
  samples(v){
   const count=example(v).history.length-1
   return {name:'逐次看 BA 求解，再试着改变深度',positions:[...Array.from({length:count+1},(_,i)=>[i?String(i):'初值',4,.93*Math.pow(i/count,1/1.45)]),['试移',5,1]]}
  },
  variants:['固定基线','零基线','放开尺度','观测取整'],
  draw({j,u,variant,fields,math,numbers}){
   const run=example(variant),q=sample(run,j,u,variant)
   if(j<2)math('3 帧 × 9 个点 = 27 组像素坐标')
   else if(j===2)math('只动一个点　3 处投影改变，24 处不变')
   else if(j===3)math('只转中帧　9 处投影改变，18 处不变')
   else if(j===4)math('未知量　1 个偏角 + 9 × 3 个点坐标\n5 号点当前深度 '+mm(-q.fit[point].z)+'　参考 540 mm')
   numbers('27 处误差，分母为什么是 27？',(say,grid)=>{
    say('每个标记的像素偏差先算直线距离。每帧有 9 个标记，3 帧共 27 个距离，偏差为零的也计算在内。')
    grid([['帧','5 号点偏差','9 点平方和'],...q.parts.map((val,i)=>[frames[i],n(Math.hypot(...q.projected[i][point].slice(0,2).map((x,a)=>x-run.observations[i][point][a])),2)+' px',n(9*val*val,2)]),['全部','27 处',n(q.rms*q.rms*27,2)]])
    say('均方根 = √('+n(q.rms*q.rms*27,2)+' ÷ 27) ≈ '+px(q.rms)+'。只数实际观测到的点。总数先按完整精度计算，各项分别舍入后可能差在末位。')
   })
   const active=Math.min(2,Math.floor(3*u))
   world(run,q,j,u,variant,active)
   tracks(run,q,j,active)
   if(j<4)middle(run,q,j)
   else if(j===4)curve(run,q,j)
   else{
    const v=residualGrid(run,q)
    const formula=variant===0?'√[('+v.map(x=>n(x,1)+'²').join(' + ')+' + 0) ÷ 27] ≈ '+px(q.rms):
      '均方根 = √(27 处偏差的平方和 ÷ 27) ≈ '+px(q.rms)
    math('求解时 '+mm(-run.history.at(-1).fit[point].z)+' → 试移后 '+mm(-q.fit[point].z)+'\n'+formula)
   }
   return explain(run,q,j,variant,fields)
  }
 }
}
