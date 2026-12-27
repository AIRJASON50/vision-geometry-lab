import {P,A,O,Y,W,N,n,rad,line,dot,beam,label,setViews} from './scene.js'
import {sceneRig,channels,observedRay,triangulate,ring,take} from './six-views.js'

const wrist='#c7b2ff',check='#8aefc1'
const mm=(x,k=2)=>n(x,k)+' mm',px=(x,k=2)=>n(x,k)+' px'
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
const delta=([u,v],[x,y])=>Math.hypot(u-x,v-y)
const along=(r,t)=>r.c.pos.clone().addScaledVector(r.d,t)
const foot=(r,p)=>along(r,p.clone().sub(r.c.pos).dot(r.d))
const tint=r=>r.i===2?wrist:A
const viewCenter=P(0,104,-233),offset=P(.36,1.39,.78)

function circle(center,x,y,r,color){
 line(Array.from({length:49},(_,i)=>{
  const a=i*Math.PI/24
  return center.clone().addScaledVector(x,r*Math.cos(a)).addScaledVector(y,r*Math.sin(a))
 }),color,.9)
}

function grow(r,mark,f){
 const end=along(r,r.c.pos.distanceTo(mark)*1.09*f)
 beam(r.c.pos,end,tint(r),1.55)
 if(f>0&&f<1)dot(end,W,5)
}

// A virtual image plane in front of the eye. The marked pixel and the tip
// of the growing ray both come from the same calibrated back-projection.
function imagePlane({c,u,v}){
 const at=(x,y)=>c.ray(x,y,88)
 line([[0,0],[768,0],[768,576],[0,576],[0,0]].map(q=>at(...q)),A,.8)
 line([at(0,v),at(768,v)],A,.5,5)
 line([at(u,0),at(u,576)],A,.5,5)
 dot(at(u,v),Y,4)
 label(at(u,v),'左眼像素',Y,-25,36)
}

// Clip each line to a small sphere around the mark and magnify the same
// world vectors uniformly. Distances, feet and the solve stay in real mm.
function detail(mark,rays,p,feet,solved,validation){
 const center=P(-340,140,-95),radius=Math.max(10,1.5+Math.max(0,...rays.map(r=>foot(r,mark).distanceTo(mark)),p?p.distanceTo(mark):0)),scale=150/radius
 const zoom=q=>center.clone().addScaledVector(q.clone().sub(mark),scale)
 const normal=viewCenter.clone().addScaledVector(offset.clone().normalize(),1060).sub(center).normalize()
 const x=P(0,1,0).cross(normal).normalize(),y=normal.clone().cross(x)
 circle(center,x,y,radius*scale,N)
 const rim=center.clone().addScaledVector(y,radius*scale)
 line([mark,center.clone().lerp(mark,radius*scale/mark.distanceTo(center))],N,.83,7)
 if(innerWidth>=681)label(rim,'局部放大 ×'+n(scale,1),W,-8,-17)
 dot(center,Y,5)
 for(const r of rays){
  const q=foot(r,mark),half2=radius*radius-q.distanceToSquared(mark)
  if(half2<=0)continue
  const half=Math.sqrt(half2),end=t=>zoom(q.clone().addScaledVector(r.d,t))
  beam(end(-half),end(half),tint(r),1.8)
 }
 if(validation){
  // This direction comes only from the held-out image. It is drawn after
  // the solve and has no perpendicular or term in the objective.
  const edge=center.clone().addScaledVector(validation.d,-radius*scale)
  line([center,edge],check,1,7)
 }
 if(!p)return
 const point=zoom(p)
 dot(point,O,6)
 let longest=0,anchor=null
 for(const {r,q,length} of feet){
  if(length<.001)continue
  const f=zoom(q)
  beam(point,f,O,2)
  dot(f,W,4.3)
  // The two sides of the square belong to the local perpendicular plane.
  if(length>1){
   const across=point.clone().sub(f).normalize().multiplyScalar(9)
   const side=f.clone().addScaledVector(r.d,9)
   line([side,side.clone().add(across),f.clone().add(across)],W,1)
  }
  if(length>longest){longest=length;anchor=f}
 }
 if(anchor&&innerWidth>=681)label(anchor,'垂足 · '+mm(longest),W,-12,-48)
 if(innerWidth<681)label(point,'放大 ×'+n(scale,1),O,6,58)
 else label(point,!anchor?'三线相交':solved?'最小二乘解':'候选点',O,21,55)
}

// The held-out camera has a 768 × 576 image shown in a small thumbnail.
// Enlarge just the measured and predicted coordinates, with no resampling
// or movement of the physical image underneath.
function comparePixels(g,uv,fit,reveal){
 const x=193,y=311,r=141
 const q=[x+6*(fit[0]-uv[0]),y+6*(fit[1]-uv[1]),1]
 g.save()
 g.strokeStyle=check;g.lineWidth=5;g.beginPath()
 g.moveTo(uv[0],uv[1]);g.lineTo(x,y);g.stroke()
 g.translate(x,y);g.scale(reveal,reveal);g.translate(-x,-y)
 g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle='#0a1d2bf2';g.fill();g.stroke()
 g.strokeStyle=O;g.beginPath();g.moveTo(x,y);g.lineTo(q[0],q[1]);g.stroke()
 ring(g,[x,y,1],Y,22);ring(g,q,O,10)
 g.restore()
}

// At a trial X the negative half-gradient is the sum of arrows from X
// to the three perpendicular feet. Solve the three normal equations by
// conjugate gradients. Only exact iterates get numbered checkpoints.
function solvePath(rays,seed){
 const times=[seed.clone()],updates=[]
 const apply=v=>rays.reduce((q,r)=>q.add(v).addScaledVector(r.d,-v.dot(r.d)),P())
 let p=seed.clone(),r=rays.reduce((v,s)=>v.add(foot(s,p)).sub(p),P()),d=r.clone()
 for(let i=0;i<3;i++){
   const v=apply(d),den=d.dot(v),norm=r.lengthSq()
   const update={direction:d.clone(),step:0,numerator:norm,denominator:den,beta:0}
   updates.push(update)
   if(norm>1e-19&&den>1e-20){
     const step=norm/den
     p.addScaledVector(d,step)
     r.addScaledVector(v,-step)
     update.beta=r.lengthSq()/norm
     update.step=step
     d.multiplyScalar(update.beta).add(r)
   }
   times.push(p.clone())
 }
 return {path:times,updates}
}
function draw({s,j,u,variant=0,fields,math,numbers}){
 const phase=j===0?18+32*ease(u):50
 const m=sceneRig({phase,cam:s.cam,clean:true}),{mark,cams,visibility}=m
 // Use the same pose, optics and ray-casting visibility checks as free mode.
 // The right upper wrist camera (5) is never allowed into the fit.
 const change=j<3?0:j===3?ease((u-.34)/.62):1
 const noise=variant===0?3*change:0,bias=variant===1?4*change:0
 const observations=cams.map((c,i)=>c.pix(mark))
 const rays=[]
 for(const i of [0,1,2]){
  if(visibility[i]!=='可见')continue
  const r=observedRay(m,i,{noise,bias})
  observations[i]=[r.u,r.v,observations[i][2]]
  rays.push(r)
 }
 const visible=visibility.filter(v=>v==='可见').length
 const notes=visibility.map((v,i)=>v!=='可见'?v:i===5?'留出验证':'可见')
 const back=[],gold=observations[5]
 let caption
 // Keep the orbit fixed. The detail view shows the actual object, not the
 // enlarged copy. sceneRig has already set the selected physical camera.
 setViews(viewCenter,1060,mark,offset.toArray(),155,[.3,1,.46],1.91)
 dot(mark,Y,4)
 if(j===0){
  const i=[0,1,2,5][Math.min(3,Math.floor(u*4))]
  circle(mark,P(1,0,0),P(0,0,1),12+18*(1-ease(u)),Y)
  label(mark,'同一枚方柱顶标',Y,20,-42)
  if(visibility[i]==='可见'){
   const [x,y]=observations[i]
   label(cams[i].pos,channels[i]+' · '+n(x,0)+', '+n(y,0)+' px',W,i<3?-19:19,40)
  }
  for(let k=0;k<6;k++)if(visibility[k]==='可见'){
   const [x,y]=observations[k]
   notes[k]=n(x,0)+' / '+n(y,0)+' px'
  }
  fields('能看到顶标',visible+' / 6','被遮挡',visibility.filter(v=>v==='被挡').length+' 路',
   '六个镜头同时观察方柱顶面的金色标记。下方两台相机虽能算出投影，视线却被挡住，不能用它们的像素。')
  caption='追踪同一枚金色标记，先排除看不见它的镜头。'
 }else if(rays.length!==3){
  fields('可用机位',visible+' / 6','定位','本组观测不全','双眼或左腕上看不见顶标，不能继续这组三路对照。')
  caption='缺少同一标记的观测，这组三路对照无法继续。'
 }else{
  const [left,right,third]=rays
  const used=rays.slice(0,Math.min(j,3))
  const solution=triangulate(used)
  const progress=j===1?ease(u/.52):1
  grow(left,mark,progress)
  if(j>=2)grow(right,mark,j===2?ease(u/.56):1)
  if(j>=3)grow(third,mark,j===3?ease(u/.38):1)
  if(j===1||j===2){
   const single=j===1
   const depth=194+248*ease((u-.3)/.41)-155*ease((u-.71)/.29)
   const q=left.c.ray(left.u,left.v,single?depth:287)
   if(solution)q.lerp(solution,ease((u-.34)/.61))
   const z=left.c.pix(q)[2]
   if(single)imagePlane(left)
   if(!single||progress>.37){
    dot(q,O,5.5)
    label(q,'深度 '+mm(z,1),O,23,33)
    for(const r of [left,right]){
     back[r.i]=r.c.pix(q)
     notes[r.i]='回投差 '+px(delta(back[r.i],observations[r.i]),1)
    }
   }
   if(single){
    label(mark,'顶标',Y,20,-38)
    numbers('像素要沿哪个方向转到世界？',say=>{
     say('先用焦距和主点把这个像素还原为相机方向 ((u−cx)/fx, (v−cy)/fy, 1)。')
     say('第 7 节约定 R 从世界转到相机。用 Rᵀ 转回世界并把长度缩成 1，得到 ('+left.d.toArray().map(x=>n(x,3)).join(', ')+')。从光心出发，沿这个方向走。')
    })
    fields('参与求解','1 条射线','三维定位','深度不定',
     '像素经过内参变成方向，再用外参转到世界坐标。橙点沿线滑动，左眼回投始终重合，右眼的回投却在移动。')
    caption=u<.47?'从左眼光心穿过金色像素，向前延长射线。':'橙点换了深度，左眼仍看到同一像素，单眼无唯一解。'
   }else if(solution){
    const angle=left.d.angleTo(right.d)/rad
    if(u>.52){
     const arc=Array.from({length:13},(_,i)=>mark.clone().addScaledVector(
      left.d.clone().lerp(right.d,i/12*ease((u-.52)/.26)).normalize(),-155))
     line(arc,W)
    }
    label(right.c.pos,'右眼',A,22,29)
    label(mark,'双目夹角 '+n(angle,2)+'°',A,-23,-35)
    fields('左眼深度',mm(z,1),'右眼回投差',px(delta(back[1],observations[1])),
     '两眼间距 '+mm(left.c.pos.distanceTo(right.c.pos))+'。这一步先使用理想像素，只有在两线交点处，左右眼的回投差才同时为零。')
    caption='右眼补上第二个方向，两条理想射线相交，深度确定。'
   }else{
    fields('参与求解','2 条射线','三维定位','无法定位','两条射线平行或接近平行，深度不确定。')
    caption='没有足够的方向差，无法确定深度。'
   }
  }else if(solution){
   const stereo=triangulate([left,right])
   const trial=left.c.ray(left.u,left.v,490)
   const {path,updates}=solvePath(rays,trial),progress=Math.min(3,u/.9*3)
   const at=Math.min(2,Math.floor(progress)),p=j===3?null:j===5?solution:path[at].clone().lerp(path[at+1],ease((progress-at)/.88))
   if(solution.distanceTo(path.at(-1))>.0001)throw Error('Two triangulation methods disagree')
   const feet=p?rays.map(r=>{
    const q=foot(r,p)
    return {r,q,length:q.distanceTo(p)}
   }):[]
   const sum=feet.reduce((total,f)=>total+f.length**2,0)
   if(bias)line([third.c.pos,mark],Y,.87,3)
   label(third.c.pos,bias?'左腕上偏 '+n(bias,1)+'°':'左腕上',wrist,-25,-36)
   const held=j===5&&visibility[5]==='可见'?observedRay(m,5):null
   detail(mark,j===3&&u<.31?[left,right]:rays,p,feet,j===5||j===4&&u>=.9,held)
   for(const r of rays)notes[r.i]='参与求解'
   if(p){
    dot(p,O,3)
    for(const {r,q,length} of feet){
     beam(p,q,O,.23);dot(q,W,.42)
     back[r.i]=r.c.pix(p)
     notes[r.i]='垂距 '+mm(length)
    }
   }
   if(j===3){
    const miss=Math.max(...rays.map(r=>foot(r,mark).distanceTo(mark)))
    fields(variant===1?'左腕外参偏角':'各路像素扰动',variant===1?n(bias,1)+'°':px(noise,1),
     '离顶标最远的射线',mm(miss),'放大图保留三条射线的空间方向。蓝线来自双眼，紫线来自左腕上。右腕上的像素单独保留，用于最后检验。')
    caption=u<.34?'从左腕上相机再引出一条紫色射线。':['三路取点逐渐偏移，放大后能看到射线错开。','左腕朝向估偏了，紫线逐渐偏离金色虚线。','左腕标定和取点都准确，第三条线也经过顶标。'][variant]
   }else if(j===4){
    const pull=feet.reduce((v,f)=>v.add(f.q).sub(p),P())
    numbers('三个方向怎么合？下一步走多远？',(say,grid,jump)=>{
     const rows=feet.map(({r,q})=>[channels[r.i],...q.clone().sub(p).toArray().map(x=>n(x,3))])
     const tuple=v=>'('+v.toArray().map(x=>n(x,3)).join(', ')+')'
     say('从橙点指向各自白点。只知道长度不能相加求方向，要逐列加带正负号的分量。单位 mm。')
     grid([['箭头','X','Y','Z'],...rows,['合向量',...pull.toArray().map(x=>n(x,3))]])
     say('合向量的长度 = √(X² + Y² + Z²) ≈ '+mm(pull.length(),3)+'。表格已四舍五入。')
     jump([['初值',0],['第 1 步',.3],['第 2 步',.6],['第 3 步',.9]])
     const stepIndex=Math.round(progress)
     if(pull.length()<1e-8){say('三个方向抵消了。沿任何方向挪动都不能继续减小垂距平方和。');return}
     if(Math.abs(progress-stepIndex)>1e-6){say('正在两次计算之间播放。点上面任一步，查看求解器实际采用的方向和步长。');return}
     const move=updates[stepIndex]
     if(!move||!move.step){say('本次计算已停止。');return}
     if(stepIndex){
      const prev=updates[stepIndex-1]
      say('上步走到那条直线的最低处。希望这一步走完，沿旧方向仍在最低处。对本节的平方和，按下面的系数组合就能满足这个条件，这叫共轭。')
      say('上一步方向 '+tuple(prev.direction)+'。为避免沿旧方向来回走，取新旧合向量长度的平方比 '+n(prev.beta,5)+'，乘上一步方向，再加当前合向量。')
     }else say('第一步就沿合向量走。')
     say('搜索方向 d = '+tuple(move.direction)+'。沿 d 试走时，垂距平方和是一条抛物线，最低处给出步长。')
     const components=rays.map(r=>{
      const parallel=move.direction.dot(r.d)
      return [channels[r.i],n(parallel,4),n(Math.max(0,move.direction.lengthSq()-parallel*parallel),5)]
     })
     say('把 d 分成沿视线和垂直视线的两段。沿线的长度带正负号，用 d 的三个分量分别乘视线的单位方向再相加。由勾股定理，垂直段² = '+n(move.direction.lengthSq(),5)+' − 沿线段²。')
     grid([['视线','沿线段','垂直段²'],...components,['分母','三项相加',n(move.denominator,5)]])
     say('每条视线只计 d 垂直于它的部分。步长 = 合向量长度² ÷ 这三部分的长度平方和 ≈ '+n(move.numerator,5)+' ÷ '+n(move.denominator,5)+' ≈ '+n(move.step,4)+'。')
     say('下一步位移 = d × 步长 ≈ '+tuple(path[stepIndex+1].clone().sub(path[stepIndex]))+' mm。')
    })
    const xyz=pull.toArray().map(x=>n(x,2))
    math(feet.map(f=>n(f.length,2)+'²').join(' + ')+' ≈ '+n(sum,2)+' mm²\n'+'合向量 ('+xyz.join(', ')+')，长度 '+mm(pull.length()))
    fields('垂距平方和',n(sum,2)+' mm²','垂向量之和的长度',mm(pull.length()),
     '三条垂距分别为 '+feet.map(f=>n(f.length,2)).join('、')+' mm。把三个箭头按坐标相加得 (x,y,z)，长度是 √(x²+y²+z²)。长度为零时平方和最小。共轭梯度法还利用上一步的方向，每次沿选定方向走到误差最低处。')
    caption=u<.28?'从橙点向每条视线作垂线。白点是离橙点最近的位置。':u<.87?'三个箭头分别加总左右、上下、前后分量。合向量指向误差下降的一侧。':'三个向量相加为零，平方和最小。各条垂线不一定为零。'
   }else{
    const err=solution.distanceTo(mark),baseErr=stereo.distanceTo(mark)
    label(mark,'三路解 · 误差 '+mm(err),O,26,-52)
    if(held){
     back[5]=cams[5].pix(solution)
     const gap=px(delta(back[5],gold))
     math('三维误差　双眼 '+mm(baseErr)+' → 加腕 '+mm(err)+'\n另用右腕检查　回投差 '+gap)
     const end=solution.clone().lerp(cams[5].pos,ease(u/.58))
     beam(solution,end,check,1.65);dot(end,check,4.3)
     label(cams[5].pos,'右腕上 · '+gap,check,28,37)
     notes[5]='留出差 '+gap
     fields('双目三维误差',mm(baseErr),'加入左腕后',mm(err),
      '右腕上没有参与求解。把三路解投回这里，橙圈离实测金圈 '+gap+'。小窗圆内将两圈中心的间距放大 6 倍。')
     caption=u<.5?'把解投回未参与求解的右腕上，橙圈和金圈相差多少？':['左腕提供新方向，减小了这次取点偏差造成的深度误差。','加入偏转的左腕反而更差，右腕的回投偏差也暴露了问题。','三路精确相交，留出的右腕也能对准同一个像素。'][variant]
    }else{
     fields('双目三维误差',mm(baseErr),'加入左腕后',mm(err),'右腕上看不见标记，无法做留出检验。')
     caption='右腕上看不见标记，无法检验回投。'
    }
   }
  }else{
   fields('参与求解',used.length+' 条射线','三维定位','无法定位','射线平行或接近平行，深度不确定。')
   caption='没有足够的方向差，无法确定深度。'
  }
 }
 take({cam:s.cam},m,(i,g)=>{
  if(visibility[i]!=='可见')return
  const xy=observations[i]
  if(j===0)ring(g,xy,Y,21+24*(1-ease((u-[0,1,2,5].indexOf(i)*.19)/.24)))
  if(back[i])ring(g,back[i],O,22)
  if(i===5&&back[5]&&u>.55)comparePixels(g,xy,back[5],ease((u-.55)/.24))
 },notes,observations)
 return caption
}

export const films={tri:{
 samples:()=>({name:'三条射线求一个点',positions:[['初值',4,0],['第 1 步',4,.3],['第 2 步',4,.6],['第 3 步',4,.9],['留出检验',5,1]]}),
 steps:['认准同一点','单眼缺深度','双目相交','加入左腕','垂距平方和','右腕检验'],
 variants:['像素扰动','腕机偏转4°','理想观测'],
 draw
}}
