import {panel} from './plot.js'
import * as T from './vendor/three.module.min.js'
import {P,A,O,Y,R,W,rad,eye,n,line,beam,dot,label,insideCamera,setViews} from './scene.js'
import {boardViews,calibrate,cell,homography,gridFrame,drawBoards,plotBoard,plotFocus,
 pnpExperiment,place,rms,drawBlockFit,plotPoints,plotSteps} from './calib.js'
import {capture,mountExperiment,wristSketch,plotMount} from './handeye.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const mm=(x,d=1)=>n(x,d)+' mm',px=(x,d=1)=>n(x,d)+' px'
const interpolate=(a,b,t)=>({t:a.t.clone().lerp(b.t,t),q:a.q.clone().slerp(b.q,t)})
const travel=(a,b,t,col=Y,size=4)=>dot(a.clone().lerp(b,clamp(t)),col,size)

// The blue board is synthetic ground truth. The orange lattice is recovered
// directly from the first homography, before imposing equal orthogonal edges.
function trialGrid(first,f,panel){
 const {x,y,t}=gridFrame(homography(first.train).h,f)
 const pt=(i,j)=>t.clone().addScaledVector(x,i).addScaledVector(y,j)
 const lens=eye(P(),null,0,f)
 for(const {p} of first.obs)panel.dot(lens.pix(pt(p.x/cell,p.y/cell)),O,4.8,false)
 for(const i of [-4,4])for(const j of [-3,3])line([lens.pos,pt(i,j)],O,.55,5)
 for(let i=-4;i<=4;i+=2)line([pt(i,-3),pt(i,3)],O,.95)
 for(let j=-3;j<=3;j+=2)line([pt(-4,j),pt(4,j)],O,.95)
 const start=pt(-4,-3)
 beam(start,pt(-3,-3),O,2)
 beam(start,pt(-4,-2),O,2)
 label(start,'试算深度 '+mm(-t.z,0),O,-14,42)
 return {x,y,t}
}

function chessboard({s,j,u,variant,fields}){
 const flat=variant===1,small=variant===2
 const tilt=(flat?0:small?3:32)*(j===0?ease(u):1)
 const c=eye(P(),null,0,s.sourceF??510)
 const views=boardViews(c,{tilt,frames:4,cornerNoise:flat?0:.3})
 const first=views[0],progress=j===0?0:j===1?3*u:3
 const count=1+Math.floor(progress),shots=views.slice(0,count)
 const verify=j===3&&u>=.72
 const fit=calibrate(shots.map(v=>v.train),verify)
 const trial=j===2?mix(280,760,ease(u)):j===3?mix(760,fit.f||280,ease(u/.72)):null
 // Remove the other exposures while inspecting the first reconstructed grid.
 drawBoards(c,j<2?shots:[first])
 plotFocus(fit,c.f,verify?null:trial)
 if(j<2){
  const h=plotBoard(c,first,{},'两条白线各跨两格，比较它们在照片里的长度。')
  const lengths=[-3,3].map(i=>{
   const [a,b]=[-1,1].map(y=>place(first.truth,P(i*cell,y*cell,0)))
   const [p,q]=[c.pix(a),c.pix(b)]
   h.line(p,q,W,2.5)
   beam(a,b,W,1.8)
   if(j===0)for(const end of [a,b]){
    line([c.pos,end],Y,.76)
    travel(end,c.pos,u,Y,4.2)
   }
   return Math.hypot(p[0]-q[0],p[1]-q[1])
  })
  if(j===1&&count<4){
   // In transit, only the completed exposures are used for calibration.
   const cur=interpolate(shots.at(-1).truth,views[count].truth,ease(progress%1))
   const rim=[[-4,3],[4,3],[4,-3],[-4,-3],[-4,3]].map(([x,y])=>place(cur,P(x*cell,y*cell,0)))
   line(rim,Y)
   for(const p of rim.slice(0,4))line([c.pos,p],Y,.42,6)
   beam(cur.t,place(cur,P(0,0,68)),Y,1.4)
  }
  fields('左侧两格',px(lengths[0],2),'右侧两格',px(lengths[1],2),
   '已拍 '+count+' 张。首幅两条边都长 56 mm，投影长度相差 '+px(Math.abs(lengths[0]-lengths[1]),2)+'。')
  if(!j)return flat?'正对镜头时，两侧同样远，两格在图里也一样长。':'把板斜过来，近端的两格比远端投得更长。'
  return flat?'只平移和转动板面，拍再多张也只知道焦距与距离之比。':'每拍一张，都用蓝点拟合格子到像素的映射，留下四个金点。'
 }
 const h=plotBoard(c,first,verify?fit:{},verify&&fit.f?null:'橙圈用试算焦距投回格点。蓝点参与拟合，金点留出。')
 if(!verify||!fit.f){
  const {x,y,t}=trialGrid(first,trial,h)
  insideCamera(c,'固定镜头 · 橙网格换用试算焦距后的投影见下图')
  const angle=x.angleTo(y)/rad
  if(verify)fields('估计焦距','无法确定','留出点误差','无可靠解',
   fit.reason+'。'+(flat?'不同的焦距和深度都能还原相同的方格。':'小倾角的透视信号被角点噪声淹没。'))
  else fields('试算焦距',px(trial,0),'试算深度',mm(-t.z,0),
   '首幅还原的格边长 '+mm(x.length(),2)+' 和 '+mm(y.length(),2)+'，夹角 '+n(angle,2)+'°。')
  if(flat)return j===2?'增大焦距，同时推远橙色棋盘，照片里的格宽不变。':'所有焦距都能还原正方形，曲线没有唯一最低点。'
  if(!fit.f&&j===3)return '透视变化难以和噪声区分，不能可靠地报出焦距。'
  if(j===2)return '试不同焦距，看橙色格边能否同时等长、垂直。'
  return '合并四张图的方格偏差，找出曲线最低点。'
 }
 const test=Math.sqrt(views.reduce((sum,v,i)=>sum+rms(fit.c,v.test,fit.fits[i])**2,0)/views.length)
 for(const {p,uv} of first.test){
  const pt=place(fit.fits[0],p)
  line([pt,c.pos],Y,.72)
  travel(pt,c.pos,(u-.72)/.28)
  h.dot(uv,Y,7.5,false)
 }
 fields('估计焦距',px(fit.f,2),'留出点均方根',px(test,2),
  '用 16 个金点核验。合成焦距为 '+px(c.f,0)+'，估计相差 '+px(Math.abs(fit.f-c.f),2)+'。')
 return small?'斜得太少，金点虽贴合，焦距仍会被角点噪声带偏。':'将四张图的金点投回照片，检查未参与求解的角点。'
}

// Each pair of accepted poses is joined only for playback. Score the actual
// displayed rotation and translation, never a blend of the endpoint errors.
function poseFit({j,u,variant,fields}){
 const swap=variant===1,collinear=variant===2,noise=variant===3?2:0
 const total=collinear?10:8
 const {c,truth,obs,path,errors}=pnpExperiment({steps:total,startYaw:collinear?0:-40,pointNoise:noise,swap},collinear)
 const step=j===0?0:j===1?ease(u):j===2?1+(total-1)*(.35*u+.65*u*u):total
 const i=Math.floor(step)
 const fit=interpolate(path[i],path[Math.min(i+1,total)],step-i)
 if(j===3&&collinear){
  // Rotate around the measured top edge. Compensate the translation so the
  // world position of the pivot (and every point on its axis) stays fixed.
  const pivot=obs[0].p,fixed=place(fit,pivot)
  fit.q.multiply(new T.Quaternion().setFromAxisAngle(P(1,0,0),65*rad*ease(u)))
  fit.t.copy(fixed).sub(pivot.clone().applyQuaternion(fit.q))
 }
 const err=[rms(c,obs.slice(0,6),fit),rms(c,obs.slice(6),fit)]
 const focus=j===3?6+Math.min(2,Math.floor(u*3)):j===0?Math.min(5,Math.floor(u*6)):swap?0:1
 drawBlockFit(c,truth,fit,obs,true)
 // The comparison segment lies at the current model point's depth. Its
 // projection is the exact residual drawn in the small image below.
 for(const [k,{p,uv}] of obs.entries()){
  if(j===0?k>focus:j===3?k<6:k>=6)continue
  const col=k>=6?Y:swap&&k<2?R:A
  const model=place(fit,p),hit=c.ray(...uv,-model.z),pixel=c.ray(...uv,70)
  line([c.pos,hit],col,k===focus?1:.46)
  dot(pixel,col,k===focus?2.4:1.45)
  dot(model,O,k===focus?2.7:1.65)
  beam(hit,model,col,k===focus?1.1:.5)
  if(k===focus){
   const phase=j===0?6*u-k:j===3?3*u-(k-6):u
   travel(pixel,hit,phase,W,3)
   label(pixel,(j===3?'留出点 ':'观测点 ')+(k+1),col,-18,34)
  }
 }
 if(j===3&&collinear){
  const ends=[0,5].map(k=>place(fit,obs[k].p))
  beam(...ends,A,1.45)
  label(ends[0],'六点共用的转轴',A,-12,30)
 }
 plotPoints(c,fit,obs,swap,err[0],focus)
 plotSteps(errors.slice(0,i+1),{step,err,total,peak:Math.max(...errors.flat(),...err),
  foot:j===3&&collinear?'末端金点随绕边转动而变，蓝点仍在零处。':'蓝线为拟合，金线为留出。移动的点表示步间插值。'})
 const dist=truth.t.distanceTo(fit.t),angle=truth.q.angleTo(fit.q)/rad
 fields('中心位置误差',mm(dist,2),'旋转误差',n(angle,2)+'°',
  '已完成 '+i+' 步。六点拟合误差 '+px(err[0],2)+'，三点留出误差 '+px(err[1],2)+'。')
 if(j===0)return collinear?'六个像素都来自同一条棱，先沿各自的视线找它们。':'一个像素只给一条视线，六个点还得保持方柱的尺寸。'
 if(j===1)return swap?'两个底角的编号互换，红线把模型拉向了错误的像素。':'把橙框投回照片，按六个偏差一起修正位置和朝向。'
 if(j===2)return swap?'迭代只能减小给定配对的误差，无法自行改正编号。':'反复回投，保留总平方误差下降的更新，金点不参与。'
 if(collinear)return '绕这条棱转动，六点投影完全不动，金点却离开了原位。'
 if(swap)return '三个留出点仍明显错位，误差不再下降也可能是错解。'
 return noise?'同图留出的点能发现部分误差，整张图共有的偏差仍可能漏掉。':'用另外三个标记复核位置和朝向，橙圈也套住了金点。'
}

// Leave every optimizer step, the mask, both charts and the independent
// validation error to the original contour lesson. Only trace observations
// here, plus the candidate edges at step zero (where the pose is known).
function contours({j,u,variant,base,math,numbers}){
 const wrong=variant===0,covered=variant>=2,robust=variant===3
 const seed=wrong?65:-9,target=8,cover=covered?90:0
 const total=wrong?24:20,steps=j<2?0:j===2?Math.floor(total*(.15*u+.85*u*u)):total
 const result=base({seed,target,cover,robust:Number(robust),steps})
 const c=eye(),z=440,half=61,centers=[-60,0,60]
 const edge=(i,side,y)=>P(target+centers[i]+side*18,y,-z)
 if(j===0||j===2){
  // Intersect the moving scanline with the visible intervals. A clipped
  // right boundary is on the closer occluder, although the mask has no depth.
  const y=half*(1-2*u)
  const clip=covered&&u<cover/100
  for(const i of [0,1,2]){
   const left=edge(i,-1,y),right=edge(i,1,y)
   const clipped=i===2&&clip
   if(clipped)right.x-=24
   const a=c.pix(left),b=c.pix(right)
   const visible=clipped?c.ray(b[0],b[1],315):right
   beam(left,right,W,1.3)
   beam(c.ray(a[0],a[1],76),c.ray(b[0],b[1],76),W,.85)
   for(const p of [left,visible]){
    const col=p===visible&&clipped?Y:A
    dot(p,col,2.7)
    line([p,c.pos],col,.8)
    if(j===2)travel(p,c.pos,(u*5)%1,col,3.3)
   }
  }
  if(j===0)return covered?'逐行读出左右边，右片被挡住的地方多了一条假边。':'白线逐行扫过三片板，图中每行都有三对左右边。'
  if(wrong)return '两片认错邻居，到了右侧低谷，再向左挪就会让损失升高。'
  if(!covered)return '每步都重新比较同侧边缘，金点沿橙线滑向最低处。'
  return robust?'稳健损失降低大偏差的权重，减弱了假边的拉力。':'平方损失放大了假边的影响，把整排板向左拉。'
 }
 if(j===1){
  const observed=edge(2,1,34)
  if(covered)observed.x-=24
  const uv=c.pix(observed)
  const source=covered?c.ray(uv[0],uv[1],315):observed
  const candidates=centers.map(dx=>P(seed+dx+18,34,-z))
  const errors=candidates.map(p=>Math.abs(c.pix(p)[0]-uv[0]))
  const nearest=errors.indexOf(Math.min(...errors))
  dot(source,Y,3.5)
  if(covered)line([source,observed],Y,1,4)
  for(const [i,p] of candidates.entries()){
   const a=observed.clone(),b=p.clone()
   // Stagger the comparisons vertically so nested spans stay distinguishable.
   a.y=b.y=22-23*i
   a.z=b.z=-z+3
   const col=i===nearest?Y:O
   line([a,b],col,.96,3)
   line([b,P(b.x,half,b.z)],col,.82)
   dot(a,A,2.4)
   travel(a,b,ease(u*3-i),col,3.4)
  }
  label(source,covered?'分割里的假右边':'实测最右边',Y,16,-30)
  label(candidates[nearest],['左片','中片','右片'][nearest]+'最近，差 '+px(errors[nearest]),O,20,46)
  if(wrong)return '右边只和右边比，最右片竟离橙框的中间片最近。'
  return covered?'假边也被当作右边，最近的橙色边就会受到它牵引。':'同侧的三条边都参与比较，越近的边权重越大。'
 }
 const {check,truth:corners,estimate,rms:totalError}=result
 const gold=corners.map(p=>check.pix(p)),predictions=estimate.map(p=>check.pix(p))
 const diff=gold.map(([x,y],i)=>Math.hypot(x-predictions[i][0],y-predictions[i][1]))
 const chart=panel(1,'侧面 · 12 个角点',px(totalError,2),'金点是观测，橙圈是估计。红线越长，错得越远。',401,288,306,230)
 const k=Math.min(11,Math.floor(12*u))
 for(const [i,p] of corners.entries()){
  const [x,y]=check.pix(p)
  const hit=check.ray(x,y,58)
  chart.dot(gold[i],Y,2.2)
  chart.dot(predictions[i],O,3.7,false)
  if(i<=k)chart.line(gold[i],predictions[i],R,i===k?2.4:1.1)
  if(i===k)chart.dot(gold[i],W,5,false)
  dot(hit,Y,1.15)
  if(i<=k)dot(p,Y,2.5)
  if(i===k){
   beam(check.pos,p,Y,.85)
   travel(p,hit,u*12-i,W,4.4)
  }
 }
 math('第 '+(k+1)+' 个角偏 '+px(diff[k],2)+'　12 个角的均方根 '+px(totalError,2))
 numbers('差两三个像素能接受吗？',say=>{
  say('先量重复标注同一角点会差多少，再看任务允许错多少毫米。侧面角点只用于检查，不参与调整。')
  say('举例，正视平面、深度 500 mm、焦距 500 px，只有横移误差时，2 px 对应 2 mm。若装配只允许 1 mm，就要继续查。本节侧视角度不同，不能直接套用。')
 })
 label(corners[k],'正在查第 '+(k+1)+' 个角点',Y,-20,-30)
 if(wrong)return '按编号对角点，整排板仍然错位。白圈标出正查的角。'
 if(covered)return robust?'另一机位的角点偏差变小，稳健损失仍未完全消掉假边。':'从侧面核验十二个干净角点，看出整排板都偏了。'
 return '另一个机位的十二个角点也对齐，横移通过了独立核验。'
}

// AX and XB are two routes to the new camera center. Their separation is
// measured in the initial wrist frame, independent of the viewing camera.
function showRoutes(origin,start,end,u){
 line([origin,end.p],W,.9,5)
 line([start,end.meas],A,.97,5)
 if(u===null)return
 const walk=(a,b,c,col)=>{
  const p=u<.5?a.clone().lerp(b,2*u):b.clone().lerp(c,2*u-1)
  if(u<.5)beam(a,p,col,1.5)
  else{beam(a,b,col,1.5);beam(b,p,col,1.5)}
  dot(p,col,4.8)
 }
 walk(origin,end.p,end.pred,O)
 walk(origin,start,end.meas,A)
}

function handEye({s,j,u,variant,fields,math}){
 if(j<=1)math('橙线　手腕先动 → 加上安装偏移\n蓝线　先找到光心 → 按相机测得的运动走')
 else math('前四次用于选高度。最后一次反向翻腕，只检查，不参与选高度。')
 const single=variant===1,small=variant===2,mountY=s.mountY??80
 const fraction=j<2?0:j===2?ease(u):1
 const tilt=(single?0:small?2:40)*fraction,bias=variant>=2?.5*fraction:0
 const {train,test,best,samples,sample}=mountExperiment({guessY:40,mountY,tilt,bias})
 const stop=best?.x??20
 const sweep=single?mix(110,20,ease(u)):u<.55?mix(110,20,ease(u/.55)):mix(20,stop,ease((u-.55)/.45))
 const height=[40,mix(40,110,ease(u)),110,sweep,stop][j]
 const trial=sample(height),origin=P(0,0,-260)
 const start=origin.clone().add(trial.t)
 const cam=eye(start,start.clone().add(P(0,0,-100).applyAxisAngle(P(1,0,0),-32*rad)))
 const left=wristSketch(train[0],trial.t,origin)
 showRoutes(origin,start,left,j===0?u:null)
 label(left.meas,'绕 Y 转 42°',A,-16,-30)
 label(origin,'手腕原点',Y,-18,38)
 label(start,'试装 '+mm(height),W,-15,-34)
 let focus=left
 if(j<4){
  wristSketch(capture(P(0,1,0),0,P(),trial.t),trial.t,origin)
  const right=wristSketch(train[2],trial.t,origin)
  showRoutes(origin,start,right,j===2&&single?u:null)
  label(right.meas,tilt?'绕 X 转 '+n(tilt,1)+'°':(single?'只平移':'还没翻腕'),A,18,-32)
  label(right.pred,'两路差 '+mm(right.gap,2),O,24,36)
  if(j>=2)focus=right
 }else{
  // This motion was never included in the fitted four. Play the measured
  // motion from the same origin; the fifth bar follows its instantaneous gap.
  beam(origin,start,O,1.6)
  dot(start,A,3.6)
  dot(origin,Y,3.6)
  const t=ease(u)
  const held=capture(test.axis,test.angle*t,test.a.clone().multiplyScalar(t),P(12,mountY,38))
  focus=wristSketch(held,trial.t,origin)
  showRoutes(origin,start,focus,null)
  trial.validation=focus.gap
  label(focus.meas,'验收绕 X 转 '+n(held.angle,1)+'°',A,18,-38)
  label(focus.pred,'两路差 '+mm(focus.gap,2),O,20,40)
 }
 insideCamera(cam,'从起点的试装相机看手腕')
 setViews(P(6,24,-263),660,focus.pred.clone().lerp(focus.meas,.5),[.48,.55,1],266,[.95,.28,.45])
 plotMount(tilt,trial,best,samples)
 if(j===4){
  fields('估计安装高度',best?mm(best.x,2):'无法确定','新动作终点差',mm(trial.validation,2),
   (best?'估计与合成高度相差 '+mm(Math.abs(best.x-mountY),2)+'。':'暂取 20 mm 做检验。')+'金柱随另一次反向翻腕更新。')
  if(single)return '只绕竖轴时每个高度都能对上，换轴验收才暴露错误。'
  if(small)return '小角度放大了测量扰动，反向翻腕时终点明显分开。'
  return bias?'同样的测量扰动，较大翻角能让高度估得更准。':'把解出的高度用于另一次反向翻腕，两条路仍然会合。'
 }
 fields('试装高度',mm(height,2),'四次闭合误差',mm(trial.cost,2),
  '橙色先到新腕位再到光心，蓝色先到起点光心再随相机移动。'+(best?'最低点在 '+mm(best.x,2)+'。':'改变高度，四次误差都不变。'))
 if(j===0)return '两条路都在找移动后的镜头中心。先看前四次，误差为零也可能过不了金色的翻腕验收。'
 if(j===1)return '沿转轴抬高相机，两条路的终点一起升高，仍然重合。'
 if(j===2)return single?'再加一次平移，高度仍会抵消，橙线还是水平的。':'改绕水平轴翻腕，装得太高就会让两条路分开。'
 return single?'试遍不同高度，四次运动的误差都一样，无法定高。':'改变试装高度，取四次运动的终点误差最小处。'
}

export const films={
 calib:{steps:['量两边的格长','换姿态拍四张','试算焦距','求解与核验'],variants:['多角度','全正视','小倾角有噪声'],draw:chessboard},
 pnp:{steps:['像素变视线','调整刚体位姿','反复回投','检查留出点'],variants:['正确配对','错配两角','六点共线','像素有噪声'],draw:poseFit},
 contour:{steps:['扫描边缘','同侧找近邻','沿曲线更新','换机位核验'],variants:['错开一格','正常收敛','遮挡用平方','遮挡用稳健'],draw:contours},
 handeye:{steps:['两路找光心','沿转轴升高','补一次动作','试算安装高度','反向翻腕验收'],variants:['先竖轴再翻腕','只绕竖轴','小角度有扰动','大角度有扰动'],draw:handEye}
}
