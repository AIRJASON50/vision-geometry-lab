import * as T from './vendor/three.module.min.js'
import {P,rad,F,Fy,A,O,Y,W,N,R,n,eye,rig,line,dot,beam,label,block,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'

const cx=383.5,cy=287.5,ratio=Fy/F,cell=28
const px=(a,d=2)=>n(a,d)+' px'
const pose=(x,y,z,rx,ry,rz)=>({t:P(x,y,z),q:new T.Quaternion().setFromEuler(new T.Euler(rx*rad,ry*rad,rz*rad,'YXZ'))})
const place=({q,t},p)=>p.clone().applyQuaternion(q).add(t)
const seq=(m,fn)=>Array.from({length:m},(_,j)=>fn(j))

// Fixed draws let the sliders alter the noise amplitude without changing the sample.
// Each measurement retains just a model point in mm and two measured pixels.
function measure(c,truth,model,sigma,seed){
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296}
 return model.map(p=>{
   const [u,v]=c.pix(place(truth,p)),r=sigma*Math.sqrt(-2*Math.log(random())),a=2*Math.PI*random()
   return {p,uv:[u+r*Math.cos(a),v+r*Math.sin(a)]}
 })
}

// Small least-squares systems. The final element of each row is the target.
// Scale columns before pivoting so rotation and translation steps use comparable units.
function least(rows,damping=0){
 const m=rows[0].length-1
 const mag=seq(m,i=>Math.hypot(...rows.map(r=>r[i]))||1)
 const mat=seq(m,i=>seq(m+1,j=>rows.reduce((s,r)=>s+r[i]*r[j],0)/mag[i]/(mag[j]||1)+(i===j?damping:0)))
 for(let i=0;i<m;i++){
   let k=i
   for(let j=i+1;j<m;j++)if(Math.abs(mat[j][i])>Math.abs(mat[k][i]))k=j
   if(Math.abs(mat[k][i])<1e-11)return null
   ;[mat[k],mat[i]]=[mat[i],mat[k]]
   const pivot=mat[i][i]
   for(let j=i;j<=m;j++)mat[i][j]/=pivot
   for(let l=0;l<m;l++)if(l!==i){
     const a=mat[l][i]
     for(let j=i;j<=m;j++)mat[l][j]-=a*mat[i][j]
   }
 }
 return mat.map((row,j)=>row[m]/mag[j])
}

function rms(c,points,est){
 let sum=0
 for(const {p,uv} of points){
   const [u,v,z]=c.pix(place(est,p))
   if(z<=1)return Infinity
   sum+=(u-uv[0])**2+(v-uv[1])**2
 }
 return Math.sqrt(sum/points.length)
}

// Pose maps object coordinates directly into the Three camera frame (-Z forward).
// For a small left rotation, d(Rp) = dw × Rp, so the angular Jacobian is Rp × grad.
function solvePose(c,train,start,steps){
 const path=[start]
 let old=rms(c,train,start),lambda=1e-3
 for(let j=0;j<steps;j++){
   const cur=path.at(-1),rows=[]
   for(const {p,uv} of train){
     const b=p.clone().applyQuaternion(cur.q)
     const [u,v,z]=c.pix(b.clone().add(cur.t))
     function row(g,err){
       const a=b.clone().cross(g)
       rows.push([a.x,a.y,a.z,g.x,g.y,g.z,err])
     }
     row(P(c.f/z,0,(u-c.cx)/z),uv[0]-u)
     row(P(0,-c.fy/z,(v-c.cy)/z),uv[1]-v)
   }
   let next=cur
   for(let trial=0;trial<9&&old>1e-10;trial++){
     const d=least(rows,lambda)
     if(!d)break
     const w=P(...d.slice(0,3)),angle=w.length()
     const dq=new T.Quaternion().setFromAxisAngle(w.normalize(),angle)
     const candidate={q:dq.multiply(cur.q).normalize(),t:cur.t.clone().add(P(...d.slice(3)))}
     const error=rms(c,train,candidate)
     if(error<old){
       next=candidate;old=error;lambda=Math.max(1e-8,lambda/3);break
     }
     lambda*=8
   }
   path.push(next)
   if(next===cur){while(path.length<=steps)path.push(cur);break}
 }
 return path
}

const boardPoints=seq(35,i=>P((i%7-3)*cell,(2-Math.floor(i/7))*cell,0))
const reserved=p=>Math.abs(p.x)===3*cell&&Math.abs(p.y)===2*cell
function boardViews(c,s){
 const a=s.tilt
 const poses=[
   pose(22,4,-440,-.36*a,a,6),pose(-128,70,-610,a,-.32*a,-8),
   pose(142,-72,-590,.56*a,-a,12),pose(100,107,-700,-a,-.45*a,-15),
   pose(110,0,-820,.2*a,a,9),pose(-126,-124,-574,-.78*a,-.68*a,-10)
 ]
 return poses.slice(0,s.frames).map((truth,i)=>{
   const obs=measure(c,truth,boardPoints,s.cornerNoise,1743+i*13543)
   return {truth,obs,train:obs.filter(o=>!reserved(o.p)),test:obs.filter(o=>reserved(o.p))}
 })
}

// A homography per photo, without using the simulated board pose or focal length.
// Coordinates are in squares on the board, centered pixels (corrected aspect) in the image.
function homography(train){
 const xy=train.map(({p,uv})=>[p.x/cell,p.y/cell,uv[0]-cx,(uv[1]-cy)/ratio])
 const rows=xy.flatMap(([x,y,u,v])=>[
   [x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]
 ])
 const h=least(rows)
 if(!h)return null
 // Compare with a six-parameter affine fit. Two extra degrees of freedom can
 // accidentally explain some noise even in a perfectly front-facing image.
 const aff=least(rows.map(r=>[...r.slice(0,6),r[8]]))
 function sse(m){
   let sum=0
   for(const [x,y,u,v] of xy){
     const w=1+m[6]*x+m[7]*y
     sum+=((m[0]*x+m[1]*y+m[2])/w-u)**2+((m[3]*x+m[4]*y+m[5])/w-v)**2
   }
   return sum
 }
 const err=sse(h),gain=sse([...aff,0,0])-err
 const [a,b,,d,e,,g,k]=h,scale=(a*a+b*b+d*d+e*e)/2
 // Each row denotes A + B fx² = 0. Normalize per view to reduce scale bias.
 const constraints=[[2*(a*b+d*e),2*g*k],[a*a+d*d-b*b-e*e,g*g-k*k]]
 return {h,gain,variance:err/(2*train.length-8),constraints:constraints.map(r=>r.map(v=>v/scale))}
}

// Before enforcing a rigid frame, retain both reconstructed grid vectors.
// A wrong focal length can turn the square into a parallelogram.
function gridFrame(h,f){
 const x=P(h[0],-h[3],-f*h[6]),y=P(h[1],-h[4],-f*h[7])
 const scale=2*cell/(x.length()+y.length())
 const t=P(h[2],-h[5],-f).multiplyScalar(scale)
 return {x:x.multiplyScalar(scale),y:y.multiplyScalar(scale),t}
}
function fromH(h,f){
 const {x,y,t}=gridFrame(h,f)
 const z=x.clone().cross(y).normalize()
 x.normalize();y.crossVectors(z,x)
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 return {q,t}
}
function calibrate(training,solveBoards=true){
 const maps=training.map(homography)
 if(maps.some(m=>!m))return {reason:'映射无法确定'}
 const rows=maps.flatMap(m=>m.constraints)
 const cost=f=>100*Math.sqrt(rows.reduce((s,[a,b])=>s+(a+b*f*f)**2,0)/maps.length)
 const den=rows.reduce((s,[,b])=>s+b*b,0)
 // A heuristic signal-to-noise test based solely on the image correspondences.
 if(den<1e-26||maps.reduce((s,m)=>s+m.gain-18*m.variance,0)<=0)return {cost,reason:'透视变化不足'}
 const f2=-rows.reduce((s,[a,b])=>s+a*b,0)/den
 if(!(f2>0))return {cost,reason:'焦距平方非正'}
 const f=Math.sqrt(f2),c=eye(P(),null,0,f)
 if(!solveBoards)return {cost,c,f}
 const fits=maps.map((m,i)=>solvePose(c,training[i],fromH(m.h,f),6).at(-1))
 if(fits.some((p,i)=>!Number.isFinite(rms(c,training[i],p))))return {cost,reason:'板落在相机后方'}
 return {cost,c,f,fits}
}

const corners=[[-4,3],[4,3],[4,-3],[-4,-3],[-4,3]]
const square=new T.PlaneGeometry(cell,cell)
const tiles=['#1a3446','#b9d4db'].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))
function drawBoards(c,views){
 rig(c,A,{z:104})
 const front=views[0].truth
 for(const [j,{truth}] of views.entries()){
   const pt=(x,y,z=0)=>place(truth,P(x*cell,y*cell,z))
   const rim=corners.map(([x,y])=>pt(x,y))
   const frame=line(rim,A,j?.72:1)
   if(!j){
     // Reuse the tile geometry and materials across scene resets.
     for(let y=-3;y<3;y++)for(let x=-4;x<4;x++){
       const tile=new T.Mesh(square,tiles[(x+y+8)%2])
       tile.position.copy(pt(x+.5,y+.5));tile.quaternion.copy(truth.q)
       frame.add(tile)
     }
     for(const p of boardPoints)dot(place(truth,p),reserved(p)?Y:A,reserved(p)?3.7:2.2)
     for(const p of rim.slice(0,4))line([c.pos,p],A,.4)
     line(rim.map(p=>{const [u,v]=c.pix(p);return c.ray(u,v,104)}),W,.92)
     label(pt(-4,3),'第 1 幅 · 每格 28 mm',W,-24,-18)
   }else{
     for(const x of [-2,0,2])line([pt(x,3),pt(x,-3)],A,.29)
     for(const y of [-1,1])line([pt(-4,y),pt(4,y)],A,.29)
     if(j===1)label(pt(-4,3),'同一块板的其他姿态',A,-20,-32)
   }
   const tip=pt(0,0,68)
   beam(truth.t,tip,Y,1.1)
   for(const side of [-1,1])beam(tip,pt(.21*side,0,55),Y,1)
   if(!j)label(tip,'板面法线',Y,-80,34)
 }
 label(c.pos,'固定相机',A,16,28)
 insideCamera(c,'多次曝光叠加 · 实心为第 1 幅')
 setViews(P(0,0,-370),1140,front.t,[.94,.4,.78],459,[.28,.2,1])
}

function plotFocus(fit,actual,trial=null){
 const {f,cost,reason}=fit
 const g=panel(1,'焦距与方格偏差',trial===null?reason||'越低越好':'试算 '+px(trial,0),
  trial===null?'蓝线为合成真值，橙点为估计。横轴为焦距（px）。':'蓝线为真值，橙点为试算。横轴是焦距，单位为 px。',0,0,320,152)
 if(!cost){g.text([0,0],reason,R);return}
 const lo=Math.min(280,f?Math.floor(f*.8):280),hi=Math.max(760,f?Math.ceil(f*1.15):760)
 const xs=seq(101,i=>lo+(hi-lo)*i/100)
 const maxY=Math.max(1,...xs.map(cost))
 const X=a=>-115+248*(a-lo)/(hi-lo),Yc=a=>47-96*a/maxY
 for(let i=0;i<=2;i++){
   const y=Yc(maxY*i/2)
   g.line([-115,y],[133,y],i?'#2b4657':N,1)
   g.text([-119,y],n(maxY*i/2,maxY<10?1:0)+'%',N,0,'right')
 }
 for(const a of [lo,(hi+lo)/2,hi])g.text([X(a),64],n(a,0),N)
 g.line([X(actual),-55],[X(actual),48],A,1.5,true)
 g.path(xs.map(a=>[X(a),Yc(cost(a))]),W,2)
 if(trial!==null){
   g.line([X(trial),-55],[X(trial),48],O,1.3,true)
   g.dot([X(trial),Yc(cost(trial))],O,4.5)
 }else if(f)g.dot([X(f),Yc(cost(f))],O,4.5)
 if(!f)g.text([9,-23],'没有可靠的最低点',Y)
}

function plotBoard(source,first,fit,foot){
 const center=source.pix(first.truth.t)
 const h=panel(0,'首幅 · 角点局部','31 拟合 / 4 留出',
   foot||(fit.f?'蓝点参与求解，金点留作验证。橙圈为回投位置。':'蓝点参与求解，金点留作验证。当前没有可靠回投。'),
   center[0],center[1],570,334)
 const pix=(x,y)=>source.pix(place(first.truth,P(x*cell,y*cell,0)))
 for(let y=-3;y<3;y++)for(let x=-4;x<4;x++){
   const fill=(x+y+8)%2?'#465e6b':'#132c3c'
   h.path([pix(x,y),pix(x+1,y),pix(x+1,y+1),pix(x,y+1)],fill,.5,fill)
 }
 for(const {p,uv} of first.obs){
   h.dot(uv,reserved(p)?Y:A,reserved(p)?3.7:2.4)
   if(fit.f)h.dot(fit.c.pix(place(fit.fits[0],p)),O,reserved(p)?5.8:4.1,false)
 }
 return h
}

function drawCalib(s,fields){
 const source=eye(P(),null,0,s.sourceF),views=boardViews(source,s)
 const fit=calibrate(views.map(v=>v.train))
 drawBoards(source,views)
 plotBoard(source,views[0],fit)
 plotFocus(fit,s.sourceF)
 if(!fit.f){
   const note=s.tilt===0?'正视时，焦距和每幅的距离一起翻倍，格子仍一样大。':'尝试增大倾角或减小角点噪声。'
   fields('水平焦距 fx','无法确定','留出点误差','无可靠解',fit.reason+'。'+note)
   return
 }
 const test=Math.sqrt(views.reduce((sum,v,i)=>sum+rms(fit.c,v.test,fit.fits[i])**2,0)/views.length)
 const diff=Math.abs(fit.f-s.sourceF)
 fields('估计焦距 fx',px(fit.f,1),'留出点均方根',px(test),
  '焦距与真值相差 '+px(diff,1)+'。'+(diff>s.sourceF*.05?'即使角点投得很近，焦距仍可能偏得很远。':'验证用了 '+4*views.length+' 个未参与求解的角点。'))
}

const size=[100.4,45.2,39.9],a=size[0]/2,b=size[1]/2,d=size[2]/2
// Visible front and left corners. Reserve the far top-right corner and two surface marks.
const landmarks=[P(-a,-b,d),P(a,-b,d),P(a,b,d),P(-a,b,d),P(-a,-b,-d),P(-a,b,-d),
 P(a,b,-d),P(-a*.64,b,0),P(a*.5,0,d)]
function pnpExperiment(s,collinear=false){
 const c=eye(),truth=pose(22,-12,-305,20,29,-9)
 const model=collinear?[...seq(6,i=>P((2*i/5-1)*a,b,d)),...landmarks.slice(6)]:landmarks
 const obs=measure(c,truth,model,s.pointNoise,82971)
 const train=obs.slice(0,6),test=obs.slice(6)
 if(s.swap)[train[0].uv,train[1].uv]=[train[1].uv,train[0].uv]
 const seed=pose(0,0,-360,0,s.startYaw,0)
 const path=solvePose(c,train,seed,s.steps)
 const fit=path.at(-1)
 const errors=path.map(p=>[rms(c,train,p),rms(c,test,p)])
 return {c,truth,fit,obs,errors,path}
}

function drawBlockFit(c,truth,fit,obs,movie=false){
 rig(c,A,{z:70,size:.79})
 block(truth.t,A,false,size,truth.q)
 block(fit.t,O,true,size,fit.q)
 for(const [i,{p,uv}] of obs.entries()){
   const mark=place(truth,p),col=i<6?A:Y
   dot(mark,col,i<6?1.85:2.35)
   if(!movie&&[1,5,8].includes(i)){
     const hit=c.ray(uv[0],uv[1],70)
     line([c.pos,c.ray(uv[0],uv[1],-mark.z)],col,.65)
     dot(hit,col,1.4)
   }
 }
 // These short axes travel with the estimate, including when the box overlaps the reference.
 for(const v of [P(64,0,0),P(0,39,0),P(0,0,36)]){
   const tip=place(fit,v)
   beam(fit.t,tip,O,.72);dot(tip,O,1.7)
 }
 line([truth.t,fit.t],W,.9,3)
 label(c.pos,'已知内参',A,-18,32)
 label(place(truth,obs[5].p),'实物 · 已知尺寸',A,-16,-36)
 const angles=new T.Euler().setFromQuaternion(fit.q,'YXZ')
 const degrees=[angles.y,angles.x,angles.z].map(v=>n(v/rad,1)+'°')
 label(place(fit,P(64,0,0)),'估计 Y/X/Z  '+degrees.join(' / '),O,12,-32)
 if(!movie)label(place(truth,landmarks[8]),'留出标记',Y,-18,35)
 insideCamera(c,'同一镜头 · 橙框为估计')
 setViews(P(8,-6,-163),535,truth.t,[.56,.46,.96],268,[-.23,.24,1])
}

function plotPoints(c,fit,obs,swap,err,focus=-1){
 const reproject=p=>c.pix(place(fit,p))
 const box=seq(8,i=>reproject(P(i&1?a:-a,i&2?b:-b,i&4?d:-d)))
 const points=[...box,...obs.map(o=>o.uv)]
 function extent(i){
   const vals=points.map(p=>p[i]),low=Math.min(...vals),high=Math.max(...vals)
   return [(low+high)/2,high-low+34]
 }
 const [u,w]=extent(0),[v,h]=extent(1)
 const g=panel(0,'方柱 · 局部投影','拟合 '+px(err),
   swap?'红线连接错配的点与橙圈。金点只用于验证。':'蓝点为观测，金点为留出观测。橙圈为回投。',u,v,w,h)
 g.grid(8,4)
 for(let j=0;j<8;j++)for(const k of [1,2,4])if(!(j&k))g.line(box[j],box[j|k],O,1.1,true)
 for(const [i,{p,uv}] of obs.entries()){
   const col=swap&&i<2?R:i<6?A:Y
   const dst=reproject(p)
   g.line(uv,dst,col,1.55)
   g.dot(uv,col,3.5);g.dot(dst,O,5.1,false)
   if(i===focus)g.dot(uv,W,7,false)
 }
}

function plotSteps(errors,trial=null){
 const last=errors.length-1,total=Math.max(1,trial?.total??last),top=Math.ceil(Math.max(1,...errors.flat(),trial?.peak||0)/10)*10
 const g=panel(1,'迭代 · 均方根','留出 '+px(trial?.err[1]??errors[last][1]),
  trial?.foot||'横轴为迭代步数。蓝线看拟合，金线看留出点。',0,0,320,152)
 const X=i=>-113+248*i/total,Yc=e=>46-99*e/top
 for(const e of [0,top/2,top]){
   g.line([-113,Yc(e)],[135,Yc(e)],e?'#294353':N,1)
   g.text([-120,Yc(e)],n(e,0)+(e===top?' px':''),N,0,'right')
 }
 for(let j=0;j<=(trial?total:last);j++)if(j===total||j%Math.ceil(total/6)===0)g.text([X(j),64],String(j),N)
 for(const j of [0,1]){
   const pts=errors.map((e,i)=>[X(i),Yc(e[j])]),col=j?Y:A
   g.path(pts,col,2,null,!!j)
   for(const pt of pts)g.dot(pt,col,j?3.7:2.5,!j)
   if(trial){
     const p=[X(trial.step),Yc(trial.err[j])]
     g.line(pts.at(-1),p,col,1.6,true)
     g.dot(p,col,4)
   }
 }
 if(!last)g.text([12,0],'第 0 步 · 仅初值',W)
}

// The lessons and their animations share the same data, solvers and views.
export {boardViews,calibrate,cell,homography,gridFrame,drawBoards,plotBoard,plotFocus,
 pnpExperiment,place,rms,drawBlockFit,plotPoints,plotSteps}

function drawPose(s,fields){
 const {c,truth,fit,obs,errors}=pnpExperiment(s)
 drawBlockFit(c,truth,fit,obs)
 plotPoints(c,fit,obs,s.swap,errors.at(-1)[0]);plotSteps(errors)
 const angle=fit.q.angleTo(truth.q)/rad,dist=fit.t.distanceTo(truth.t)
 const note=!s.steps?'还没用像素修正初值。':s.swap?'两个底角对调了，继续迭代也未必能修正。':
   angle>1&&s.steps<5?'继续迭代，观察留出点是否也靠近橙圈。':s.pointNoise?'噪声会留下偏差，真值只用来评分。':'用未参与拟合的三个标记复核。'
 const xyz=fit.t.toArray().map(v=>n(v,1)).join(', ')
 fields('中心位置误差',n(dist,2)+' mm','旋转误差',n(angle,2)+'°','估计中心 ('+xyz+') mm。'+note)
}

export const modules=[
 {
  id:'calib',nav:'棋盘格标定',title:'为什么要把棋盘格斜着拍？',
  intro:'固定相机，移动一块每格 28 mm 的棋盘。每张图有 35 个内角点。用它们的像素位置反推焦距，拍摄时板离相机多远、转了多少都不给求解器。',
  todo:'先选「全正视」，增加照片数，再选「多角度」。看右图最低点能否确定。试试「小倾角」，检查角点误差小是否就意味着焦距准。',
  params:[['tilt','倾斜幅度',0,42,1,32,'°'],['frames','标定照片数',2,6,1,4,'张'],['cornerNoise','角点噪声 σ',0,2,.1,.3,'px'],['sourceF','合成焦距 fx',400,620,5,510,'px']],
  presets:[['全正视',{tilt:0,frames:4,cornerNoise:0}],['多角度',{tilt:32,frames:4,cornerNoise:.3}],['小倾角',{tilt:3,frames:4,cornerNoise:.3}],['理想斜拍',{tilt:32,frames:4,cornerNoise:0}]],
  initial:{},
  formula:'正视格宽 = fx × 28 / Z<br>r₁ · r₂ = 0，‖r₁‖ = ‖r₂‖',
  math:'简化的张正友标定。主点和 fy/fx 已知，忽略畸变与斜切，只求 fx。先拟合每幅图的平面映射（单应矩阵），再按候选焦距还原两个格边向量。合并各图的垂直、等长条件，最小二乘求 fx²。',
  why:'正视时只能读出焦距与距离的比值。斜拍时近端格子大、远端小。白线衡量两条格边偏离垂直和等长的程度，按边长平方归一化。若透视信号和噪声难以区分，就不报焦距。',
  how:'让板朝不同方向倾斜，覆盖图像边缘。每幅图留出四个外围角点，其余点用来估焦距和板位姿。留出误差是二维像素距离的均方根。同图的留出点仍共享系统误差。再换一组角度验证。',
  draw:drawCalib
 },
 {
  id:'pnp',nav:'物体 6D 位姿',title:'从一张图，怎样找回方柱的位置和朝向？',
  intro:'方柱长宽高为 100.4 × 45.2 × 39.9 mm，相机内参已知。把六个不全在同一平面上的角点和图中像素配对，求出三维平移与三维旋转，这就是 PnP。',
  todo:'选「只看初值」，慢慢增加迭代步数，看橙框贴近实物。再点「错配两角」，比较拟合点和留出点的误差。',
  params:[['startYaw','初始偏航角',-80,80,1,-40,'°'],['steps','迭代步数',0,12,1,2,'步'],['pointNoise','标记噪声 σ',0,3,.1,0,'px'],['swap','交换角点的对数',0,1,1,0,'对']],
  presets:[['只看初值',{startYaw:-40,steps:0,pointNoise:0,swap:0}],['正确配对',{startYaw:-40,steps:8,pointNoise:0,swap:0}],['错配两角',{startYaw:-40,steps:8,pointNoise:0,swap:1}],['像素有噪声',{startYaw:-40,steps:8,pointNoise:1,swap:0}]],
  initial:{},
  formula:'P相机 = R P物体 + t<br>最小化 Σ ‖投影(P相机) − 观测‖²',
  math:'图中 t 按右、上、朝镜头后方为正，前方的 Z 为负，投影时像素 v 向下。R 用 Y/X/Z 顺序的欧拉角显示。给定 fx、fy 均为 500 px 和主点 (383.5, 287.5)，从光轴前方 360 mm 处起步，用阻尼高斯–牛顿法微调六个自由度。',
  why:'已知毫米尺寸，图像里的大小就能帮助判断距离。若把两个底角的编号对调，求解器仍会努力贴合错误的像素。误差停止下降也可能只是到了一个局部最小值。',
  how:'另留一个顶角和两个表面标记，始终不参与求解。两条曲线都按二维像素距离算均方根。中心距离和旋转夹角用合成真值评分。实拍要核对角点编号、遮挡和物体对称性。',
  draw:drawPose
 }
]
