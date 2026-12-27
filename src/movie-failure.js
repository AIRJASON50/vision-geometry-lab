import {A,O,Y,W,N,R,F,B,P,n,sg,eye,rig,hand,beam,line,dot,label,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'
import {solveIdent,depthTrials} from './ident.js'
import {plainBox,rectFace} from './failures.js'

const mix=(a,b,t)=>a+(b-a)*t
const smooth=u=>{const x=Math.max(0,Math.min(1,u));return x*x*(3-2*x)}
const samples=(count,fn)=>Array.from({length:count},(_,i)=>fn(i/(count-1)))
const mean=a=>a.reduce((m,x)=>m+x,0)/a.length
const mm=(x,k=1)=>n(x,k)+' mm',px=(x,k=1)=>n(x,k)+' px'
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function pathRay(p,q,t,c=Y){
 line([p,q],c,.82)
 dot(p.clone().lerp(q,t),c,3.8)
}
function bracket(p,q,c,dy=6){
 beam(p,q,c,1.1)
 for(const a of [p,q])beam(a.clone().add(P(0,dy)),a.clone().add(P(0,-dy)),c,1.1)
}

// With the axes fixed and the target face-on, traverse exact families of
// solutions. Test an additional measurement before giving it to the solver.
function what({j,u,variant:v,fields}){
 const r=smooth(u),stereo=j>0,test=j>=3,apply=j===4
 const extra=[2,16,32,0][v],mask=(j===0?0:j===1?1:5)|(apply?extra:0)
 const {unique,fixed,vals,basis}=solveIdent(mask)
 const scale=[mix(1.25,.75,r),u<.6?mix(.75,1.25,smooth(u/.6)):mix(1.25,1,smooth((u-.6)/.4)),
  mix(1,.75,r),mix(.75,1.25,r),mix(1.25,extra?1:.75,smooth(u/.92))][j]
 // The first two paths preserve L/Z (and B/Z in stereo). Once B is
 // measured, the only remaining ambiguity has f and Z scaling together.
 const ref=[500,500,100,64],values=[500*(j<2?1:scale),500*scale,100*(j<2?scale:1),64*(j===1?scale:1)]
 const [f,z,l,b]=values,d=f*b/z,w=f*l/z
 const change=test&&v===1?150*(apply?1:smooth(2*u)):0
 const w2=f*l/(z+change),ref2=50000/(500+change)
 const cueError=[f-500,w2-ref2,z-500,w-100][v]
 const cueName=['焦距差','移动后宽度差','接触深度差','重复拍摄宽度差'][v]
 const c=eye(P(),null,0,500),est=eye(P(),null,0,f),p=P(0,0,-500),q=P(0,0,-z)
 rig(c,A,{z:93,rays:false})
 if(j>=2)rig(est,O,{ghost:true,z:93,rays:false})
 label(c.pos,'左眼',A,-12,33)
 if(stereo){
  rig(eye(P(b,0,0),null,0,f),j===1?O:A,{plane:false,size:.8})
  bracket(P(0,39,0),P(b,39,0),j===1?O:Y)
  label(P(b,39,0),'眼距 '+mm(b),j===1?O:Y,-15,-38)
 }
 plainBox(p,[100,60,1],A,null)
 plainBox(q,[l,.6*l,2],O,null)
 for(const sign of [-1,1]){
  const a=P(sign*50,0,-500),e=P(sign*l/2,0,-z)
  for(let i=0;i<=+stereo;i++){
   line([P(i*64,0,0),a],A,.77)
   line([P(i*b,0,0),e],O,.95,5)
   dot(e.clone().lerp(P(i*b,0,0),r),Y,3.4)
  }
  dot(e,O,3.7)
 }
 bracket(P(-l/2,-.3*l-14,-z),P(l/2,-.3*l-14,-z),O)
 label(P(0,-.3*l-14,-z),'物宽 '+mm(l),O,14,33)
 label(P(0,.3*l,-z),'候选 '+mm(z),O,18,-40)
 label(p,'参考 500 mm',A,-27,-35)
 if(test&&v===1){
  for(const [a,col] of [[p,A],[q,O]]){
   const to=a.clone().add(P(0,0,-change))
   if(change>1)plainBox(to,[100,60,1],col,null)
   const off=P(-50,30,0)
   beam(a.clone().add(off),to.clone().add(off),col,1.3)
   line([P(),to.clone().add(P(50,0,0))],col,.82,4)
  }
  label(P(-50,30,-500-change),'移远 '+mm(change,0),Y,-12,41)
 }else if(test&&v===2){
  const tip=P(50+(apply?0:90*(1-smooth(2*u))),0,-500)
  hand(tip);dot(tip,Y,5)
  line([tip,P(50,0,-z)],Y,.92,5)
  label(tip,'指尖深度 500 mm',Y,14,-35)
 }else if(j>=2){
  label(P(0,0,-93),'焦距 '+px(f),O,21,-39)
  if(test&&v===0)label(P(-72,-54,-93),'标定 500 px',Y,-23,29)
 }
 // Align image origins so the disparity really is the distance between centers.
 const h=panel(0,'传感器叠图',stereo?'视差 '+px(d):'宽 '+px(w),
  change?'下排是移远后的左图。蓝框是观测，橙框是预测。':
  stereo?'上排左眼，下排右眼。金线量两框中心的横向差。':'仅有左眼，大小不同的平面也能投出同样的框。',
  stereo&&!change?-32:0,0,230,153)
 h.grid(6,4)
 function frame(y,x0,x,a,b){
  h.rect(x0-a/2,y-.30*a,x0+a/2,y+.30*a,A,2.4,'#51dcff19')
  h.rect(x-b/2,y-.30*b,x+b/2,y+.30*b,O,1.8,null,true)
  h.cross([x0,y],A);h.dot([x,y],O,5,false)
 }
 frame(stereo?-38:0,0,0,100,w)
 if(stereo){
  if(change)frame(38,0,0,ref2,w2)
  else{
   frame(38,-64,-d,100,w)
   h.line([0,-38],[0,0],Y,1,true);h.line([-d,38],[-d,0],Y,1,true)
   h.line([0,0],[-d,0],Y,2)
  }
 }
 const g=panel(1,'四个未知量',basis.length+' 个自由度',
  apply&&extra?'数字为候选值，蓝点是求出的唯一值。':
  j<2?'橙色表示不唯一。每个数字只是当前示例值。':'已知眼距后，物宽等于眼距乘图宽再除以视差。',0,0,290,133)
 for(let i=0;i<4;i++){
  const y=(i-1.5)*32,color=unique[i]?A:O,small=g.w<170
  const x=small?-59:-43,span=small?88:140
  const name=['焦距 f','深度 Z','物宽 L','眼距 B'][i]
  g.text([-136,y],small?name.slice(0,2):name,W,0,'left')
  g.line([x-.29*span,y],[x+.29*span,y],'#426273',2)
  if(unique[i])g.dot([x+span*(vals[i]/ref[i]-1),y],A,5,false)
  const moving=!unique[i]||Math.abs(vals[i]-values[i])>.01
  g.dot([x+span*(values[i]/ref[i]-1),y],moving?O:A,3)
  g.text([small?-20:8,y],n(values[i],g.w<136?0:1)+(i?' mm':' px'),moving?O:A,0,'left')
  g.text([133,y],fixed[i]?'给定':unique[i]?'能求':'多解',color,0,'right')
 }
 const detail=['标定给出焦距 500 px。','原宽除以新宽等于 (Z + 位移) / Z。','指尖与接触面都已独立标定。','原地重复测宽，方程没有增加。'][v]
 fields('剩余自由度',String(basis.length),test?cueName:'左眼宽度差',
  sg(test?cueError:w-100,2)+(test&&v===2?' mm':' px'),
  (test?detail:'左眼宽 100 px。'+(stereo?'右图再给出 64 px 视差。':''))+
  (test&&!apply?'新线索暂不参与求解。':unique[1]?'求得深度 '+mm(vals[1])+'，橙框正向它对齐。':'深度仍可变化。'))
 est.clipNear=100
 insideCamera(est,'候选左眼 · 蓝框为参考平面')
 setViews(P(28,0,-310),1100,q,[.9,.49,.6],420,[.63,.31,1])
 return ['物宽和深度一起缩小，左眼看到的宽度始终是 100 像素。',
  '连眼距也按比例改变，两眼的画面都能保持不变。',
  '眼距一确定就能算出物宽。焦距和深度仍能一起变。',
  ['下图的宽和视差都没变。看上图光心前的小框，候选焦距和标定值 500 px 有差。','移远同样的距离，第一张图相同的两组解，第二张宽度会不同。',
   '指尖停在已知深度，图像吻合的橙面却能穿过它。','再拍一次相同画面，每一个候选仍能通过。'][v],
  ['用标定焦距锁定比例，橙面只能落在 500 毫米处。','用两张图的宽度比求深度，再反求焦距。',
   '已知接触深度固定了平面的位置，再由图宽反求焦距。','重复方程没能排除多解，焦距和深度还能一起变。'][v]][j]
}

// Damped Gauss-Newton in the same units as the free lesson. The prior is
// an extra residual, never a direct assignment to either parameter.
function residuals(f,z,v,strength){
 const rows=[[100*f/z-100,100/z,-100*f/z**2]]
 if(!strength)return rows
 let cue
 if(v===0)cue=[(f-500)/3,1/3,0]
 else if(v===3)cue=[100*f/(z+150)-50000/650,100/(z+150),-100*f/(z+150)**2]
 else cue=[(z-(v===2?560:500))/3,0,1/3]
 rows.push(cue.map(a=>strength*a))
 return rows
}
const cost=(f,z,v,strength)=>Math.hypot(...residuals(f,z,v,strength).map(row=>row[0]))
function descend(start,v,strength){
 const path=[start]
 for(let i=0;i<6;i++){
  const [f,z]=path.at(-1)
  let a=1e-5,d=1e-5,b=0,g=0,h=0
  for(const [r,x,y] of residuals(f,z,v,strength)){
   a+=x*x;d+=y*y;b+=x*y;g+=r*x;h+=r*y
  }
  const det=a*d-b*b,df=(b*h-d*g)/det,dz=(b*g-a*h)/det
  let t=1
  while(t>1e-6&&cost(f+t*df,z+t*dz,v,strength)>cost(f,z,v,strength))t*=.5
  path.push([f+t*df,z+t*dz])
 }
 return path
}
// Give the long first step enough screen time. Interpolate parameters only,
// then re-evaluate the height at every intermediate point on the surface.
function stepPath(path,u){
 const times=[0,.52,.72,.83,.91,.96,1]
 let i=0
 while(i<5&&u>times[i+1])i++
 const t=smooth((u-times[i])/(times[i+1]-times[i]))
 return [...path.slice(0,i+1),path[i].map((a,k)=>mix(a,path[i+1][k],t))]
}
function valley({j,u,variant:v,fields,math}){
 const strength=j<2?0:j===2?smooth(u):1
 const start=descend([625,430],v,0),val=start.at(-1)[0]
 const probe=u<.46?mix(val,380,smooth(u/.46)):mix(380,600,smooth((u-.46)/.54))
 const track=j===0?stepPath(start,u):j===1?[[val,val],...(u<.46?[]:[[380,380]]),[probe,probe]]:
  j===2?[[600,600]]:stepPath(descend([600,600],v,1),u)
 const [f,z]=track.at(-1),total=cost(f,z,v,strength),prior=[500,500,560,500][v]
 const base=(x,y)=>P(1.25*(x-500),0,1.25*(500-y))
 const height=(x,y)=>base(x,y).setY(39*Math.log1p(cost(x,y,v,strength)/1.7))
 const anchor=base(340,340),fx=base(660,340),zy=base(340,660)
 for(const pt of [fx,zy,anchor.clone().setY(185)])beam(anchor,pt,N,1)
 label(fx,'焦距 f →',W,10,22);label(zy,'深度 Z',W,-15,16)
 label(anchor.clone().setY(185),'越低误差越小',W,-18,-26)
 // Orthogonal sections of the real objective. The highlighted diagonal
 // is the original family of zero-width-error solutions, lifted by the cue.
 for(let i=0;i<=16;i++){
  const a=340+20*i
  for(const swap of [false,true]){
   const points=samples(65,t=>swap?height(a,340+320*t):height(340+320*t,a))
   line(points,i%4===0?A:'#83bed6',i%4===0?.63:.35)
  }
 }
 const diagonal=samples(81,t=>height(340+320*t,340+320*t))
 line([base(340,340),base(660,660)],N,.9,5)
 line(diagonal,A,1)
 for(let i=0;i<80;i+=4)dot(diagonal[i],A,2.25)
 if(j>=2){
  const target=height(prior,prior)
  beam(base(prior,prior),target,Y,1.15)
  if(v===2){dot(target,R,4.5);label(target,'错先验 560',R,30,-65)}
  for(const p of [390,450,600,640])line([base(p,p),height(p,p)],Y,.65,5)
 }
 const origin=height(500,500)
 dot(origin,Y,5);label(origin,'真值 500',Y,-16,47)
 const q=height(f,z),path=[]
 for(let i=1;i<track.length;i++){
  const [a,b]=track[i-1],[x,y]=track[i]
  path.push(...samples(25,t=>height(mix(a,x,t),mix(b,y,t))))
 }
 if(path.length)line(path,O,1)
 if(j===0||j===3)dot(height(...track[0]),W,4)
 line([base(f,z),q],O,1,5)
 dot(q,O,7)
 label(q,'当前深度 '+mm(z),O,24,-43)
 const move=v===3?300:150,w=100*f/z,w2=100*f/(z+move),ref2=50000/(500+move)
 const h=panel(0,'两张图的宽度','留出差 '+sg(w2-ref2,2)+' px',
  '蓝线是观测，橙线是预测。下排移远 '+move+' mm，始终不参与拟合。',0,0,238,119)
 for(const [y,a,b,name] of [[-29,100,w,'拟合'],[29,ref2,w2,'留出']]){
  h.text([-82,y],name,W,0,'right')
  const gap=Math.max(10,7.5/h.s)
  for(const [dx,width,c] of [[-gap,a,A],[gap,b,O]]){
   h.line([-width/2,y+dx],[width/2,y+dx],c,4)
   h.text([78,y+dx],n(width,2),c,0,'left')
  }
 }
 const g=panel(1,'沿蓝线剖开',j<2?'原谷底为零':'最低点 '+prior,
  '横轴为焦距和深度的相同数值。纵轴为残差大小，灰虚线预示加线索后。',0,0,283,133)
 const profile=(t,s)=>[-112+224*t,43-90*cost(340+320*t,340+320*t,v,s)/[55,55,75,9][v]]
 g.line([-112,-51],[-112,43],N,1)
 g.line([-112,43],[112,43],N,1)
 if(strength<1)g.path(samples(81,t=>profile(t,1)),N,1.4,null,true)
 g.path(samples(81,t=>profile(t,strength)),A,2)
 for(const x of [340,500,660])g.text([(x-500)*.7,57],String(x),N)
 g.dot(profile(.5,strength),Y,4)
 if(Math.abs(z-f)<.02)g.dot(profile((z-340)/320,strength),O,5,false)
 if(j>=2&&v===2)g.dot(profile((prior-340)/320,strength),R,3)
 if(j<2)g.text([0,14],'整条蓝线同样好',A)
 const cue=['标定焦距 500 px','接触深度 500 mm','误报的接触深度 560 mm','移远 150 mm 后的图宽'][v]
 const [observed,added]=residuals(f,z,v,strength).map(row=>row[0])
 math('图宽误差 '+n(observed,2)+' px　新约束折算 '+n(added||0,2)+' px　合计 √(两项平方和)')
 fields('合计残差',n(total,3),'深度偏差',sg(z-500,2)+' mm',
  '焦距 '+px(f,2)+'，图宽 '+px(w,2)+'。'+(j<2?'只拟合第一张图。':'加入'+cue+'。'+
  (v===3?'两次图宽误差等权。':'先验差 '+(v===0?'3 px':'3 mm')+' 相当于图宽差 1 px。'))+
  (v===2&&j===3?'留出图能揭示这个偏差。':'三维高度用对数压缩。'))
 insideCamera(eye(P(0,640,1),P(),0,410),'俯瞰代价面 · 橙点是当前解')
 setViews(P(0,75,0),1020,q,[.83,.59,1],460,[.56,.85,1],1.76)
 return ['求解器先下坡。图宽逐渐吻合，深度却停在约 542 毫米。',
  '沿谷底同时改焦距和深度，残差一直是零，算法无从选择。',
  ['标定焦距给偏离 500 的解加上代价，谷底只剩一个最低点。',
   '已知指尖碰在 500 毫米处，其他深度就要付出代价。',
   '指尖深度多报 60 毫米，最低点也被拉离了金色真值。',
   '两组解移远 150 毫米后，图宽不再相同，谷底被抬起。'][v],
  v===2?'拟合误差为零，深度却错了 60 mm。留出误差要和同条件的重复测量波动比，不能只看一个像素阈值。':
  '从错开 100 毫米的解重新下坡，这次留出图也对齐了。'][j]
}

// Calibration uses only the first 100 draws at 350 mm. During the trip,
// keep the first held-out disparity error fixed so the two rays move smoothly.
function verify({s,j,u,variant:v,fields,math,numbers}){
 const [bias,sd]=[[1.5,.1],[0,1.2],[-1.5,.1]][v],far=s.far??900
 const [training,held]=depthTrials(far,bias,sd)
 const calibrated=350/mean(training)
 const r=smooth(u),k=mix(1,calibrated,j<2?0:j===2?r:1)
 const travel=j<3?0:j===3?r:1,z=mix(350,far,travel)
 const count=j===0||j===3?1:j===1||j===4?1+Math.floor(99*u):100
 const firstError=F*B/held[0]-F*B/far
 const nearD=F*B/350,nowD=F*B/z
 if(j>=2)math('视差 '+n(nearD,1)+' → '+n(nowD,1)+' px　'+(bias?'固定偏差':'抖动标准差')+'占比 '+n(100*Math.abs(bias||sd)/nearD,1)+'% → '+n(100*Math.abs(bias||sd)/nowD,1)+'%')
 const raw=j===3?[F*B/(F*B/z+firstError)]:(j<3?training:held).slice(0,count)
 const e=raw.map(a=>k*a-z),avg=mean(e),dev=Math.sqrt(mean(e.map(x=>(x-avg)**2)))
 const p95=e.map(Math.abs).sort((a,b)=>a-b)[Math.ceil(.95*count)-1]
 if(j===4&&count>1)numbers('平均偏差和 P95 分别看什么？',(say,grid,jump)=>{
  say('平均偏差保留正负号，能发现整体偏近还是偏远。P95 先取绝对值，再从小到大排，关注较大的错误。')
  const rank=Math.ceil(.95*count)
  say('当下共 '+count+' 次。第 '+rank+' 小的误差是 '+mm(p95,2)+'，有至少 95% 的误差不超过它。')
  jump([['第 10 次',9/99],['第 50 次',49/99],['全部 100 次',1]])
 })
 const near=P(-46,0,-350),end=P(62,0,-far),pt=near.clone().lerp(end,travel)
 const left=eye(),right=eye(P(B*k,0,0)),last=pt.clone().multiplyScalar(1+e.at(-1)/z)
 const reconstructed=pt.clone().multiplyScalar(1+avg/z)
 rig(left,A,{type:'head',plane:false});rig(right,O,{type:'second',plane:false})
 bracket(P(0,42,0),P(B*k,42,0),O)
 label(P(32,42,0),'采用眼距 '+mm(B*k,2),O,16,-25)
 // The rail and the target are in world coordinates. The small transverse
 // marks correspond to known distances, independent of the stereo images.
 const rail=d=>P(-87,32,-d)
 beam(rail(350),rail(far),N,1.4)
 for(let d=350;d<far;d+=50)beam(rail(d),rail(d).add(P(0,d%100===50?12:6,0)),N,1.2)
 beam(rail(far),rail(far).add(P(0,12,0)),N,1.2)
 line([rail(z),P(-87,0,-z),pt],A,.88,5)
 dot(rail(z),A,4)
 if(travel>.15){dot(near,A,5);label(near,'校准点',A,-16,-26)}
 if(travel<.7)label(rail(far),'独立量尺',N,20,-27)
 plainBox(pt.clone().add(P(0,0,-1)),[56,56,2],A,null)
 for(const d of [-1,1])line([pt.clone().add(P(24,24*d,0)),pt.clone().add(P(-24,-24*d,0))],A,.95)
 dot(pt,A,7)
 label(pt,(j<3?'校准 ':j===3?'移远 ':'留出 ')+mm(z,0),A,19,-42)
 const phase=j===0?r:(u*4)%1
 for(const cam of [left,right]){
  line([cam===left?left.pos:P(B,0,0),pt],A,.7,5)
  pathRay(cam.pos,last,phase,O)
 }
 dot(last,O,4);dot(reconstructed,Y,3.6)
 // Enlarge axial error beside the true point. The ruler is separate from
 // the physical rays and the enlargement factor is explicit.
 const extent=Math.max(...training.map(a=>Math.abs(a-350)),...training.map(a=>Math.abs(a*calibrated-350)))
 const extentFar=Math.max(...held.map(a=>Math.abs(a*calibrated-far)))
 const limit=1.16*mix(extent,extentFar,travel),magnify=107/limit
 const tick=(x,y=0)=>P(pt.x,y-105,-z-x*magnify)
 line([pt,tick(0)],A,.65,5)
 line([tick(-limit),tick(limit)],N,.95)
 for(let i=-2;i<=2;i++)beam(tick(.5*i*limit,-6),tick(.5*i*limit,6),i===0?A:N,1)
 for(let i=0;i<e.length;i++){
  const v=e[i]
  line([tick(v,-12),tick(v,12)],O,.65)
 }
 beam(tick(0),tick(avg),O,2.1);dot(tick(0),A,4.8);dot(tick(avg),O,4)
 label(tick(avg),'均差 '+sg(avg,2)+' mm',O,12,36)
 label(tick(-limit),'误差尺 ×'+n(magnify,1),N,-18,28)
 const cap=Math.max(limit,...e.map(Math.abs))*1.04
 const h=panel(0,j<3?'近处重复测量':j===3?'移动中单次测量':'留出重复测量',count+' 次',
  '每点一次。竖轴是深度误差，蓝线为独立量具的零点，金线为平均值。',0,0,280,129)
 const loc=(i,a)=>[-94+2.04*i,-48*a/cap]
 for(const d of [-cap,0,cap]){
  h.line(loc(0,d),loc(99,d),d? '#345166':A,d?1:1.6)
  h.text([-100,loc(0,d)[1]],sg(d),d?N:A,0,'right')
 }
 e.forEach((a,i)=>h.dot(loc(i,a),O,count===1?4:1.85))
 h.line(loc(0,avg),loc(99,avg),Y,1.5,true)
 const predict=(x,t)=>t*F*B/(F*B/x+bias)-x
 const span=1.12*Math.max(3,Math.abs(predict(far,1)),Math.abs(predict(far,k)),Math.abs(avg),Math.abs(mean(training)-350))
 const g=panel(1,'距离与偏差','固定 '+sg(bias,1)+' px',
  '横轴为距离，纵轴为误差。虚线是校准前，橙线是当前眼距下无抖动的推算，金点是样本均差。',0,0,290,130)
 const xy=(x,y)=>[-95+(x-350)*211/(far-350),-6-41*y/span]
 for(const d of [-span,0,span]){
  g.line(xy(350,d),xy(far,d),d?'#345166':A,1.2)
  g.text([-102,xy(350,d)[1]],sg(d),d?N:A,0,'right')
 }
 for(const x of [350,far])g.text([xy(x,0)[0],53],x+' mm',W,g.w<230?8:0)
 g.path(samples(51,p=>{const x=mix(350,far,p);return xy(x,predict(x,k))}),O,1.8)
 g.path(samples(51,p=>{const x=mix(350,far,p);return xy(x,predict(x,1))}),N,1.5,null,true)
 if(j>=3)g.dot(xy(350,mean(training)*k-350),Y,3.7)
 g.line(xy(z,0),xy(z,avg),Y,1.1);g.dot(xy(z,avg),Y,4.3)
 const detail='视差抖动标准差 '+px(sd,2)+'。'+
  (count===1?'本次视差 '+px(F*B/raw[0],2)+'，算得 '+mm(z+avg,2)+'。':
   '深度标准差 '+mm(dev,2)+'，绝对误差的 95 分位为 '+mm(p95,2)+'。')+
  (j>=3?'眼距只用近处数据校准。':'量具测得近处为 350 mm。')
 fields(count===1?'单次深度差':j<3?'近处平均偏差':'远处平均偏差',sg(avg,2)+' mm',
  count===1?'本次视差':j===4?'绝对误差 P95':'深度标准差',
  count===1?px(F*B/raw[0],2):mm(j===4?p95:dev,2),detail)
 insideCamera(left,'左眼 · 两条估计射线交于橙点')
 setViews(P(18,-12,-far*.49),far*1.34+150,pt,[.88,.65,.6],437,[1,.35,.24],1.62)
 return [['视差总是偏大，橙色射线提前相交，深度被低估。','视差有随机抖动，两条射线的交点跟着移动。','视差总是偏小，橙色射线相交得更远。'][v],
  v===1?'近处重复一百次，观察单次误差围绕平均值散开。':'一百次结果挤在一起，却集体偏离了量具的蓝线。',
  '只调采用的眼距，让近处平均值回到蓝线。远处数据没有参与。',
  v===1?'把标记移远，同样的视差抖动会对应更大的深度变化。':'眼距保持不动。标记移远后，固定视差偏差占比越来越大。',
  v===1?'在留出位置重测。平均值接近零也可能伴随很大的单次误差。':'同样偏 1.5 px，远处占比更大。近处调好的眼距补不回来。'][j]
}

// Compare unordered front corners. A changing local name is not an image
// measurement. Only a visible print or an identified contact has an identity.
const cx=383.5,cy=287.5
function polygon(h,q,c,fill=null,dashed=false){
 h.path([...q,q[0]],c,1.65,fill,dashed)
}
function symmetry({j,u,s,variant:v,fields}){
 const r=smooth(u),show=j>=2,high=show&&(v===1||v===3)
 const progress=j<2?0:j===2?r:1,stage=j===0?Math.PI*r:Math.PI
 const lift=v===0?49*progress:0,touch=v===2&&show
 const standoff=115*(1-(j===3?1:smooth(u/.73)))
 const identified=touch&&standoff<1e-6,actual=s.turn===180?-1:1
 const c=eye(),center=P(0,0,-390),front=rectFace(0,0,-366,176,66)
 const back=rectFace(0,0,-414,176,66),mask=rectFace(0,lift,-250,103,29)
 const camHeight=!high?0:v===1?268*progress:j===2?166*progress:mix(166,268,r)
 const cam=high?eye(P(0,camHeight,-56*progress),center):c
 const mark=d=>P(51*d,0,-366),tip=d=>P(88*d,0,-390)
 function hit(eye,p,z){return eye.pos.clone().lerp(p,(z-eye.pos.z)/(p.z-eye.pos.z))}
 function clear(eye,p){
  const both=[-250,-252].map(z=>hit(eye,p,z))
  return both.every(a=>Math.abs(a.x)>51.5)||both.every(a=>a.y>lift+14.5)||both.every(a=>a.y<lift-14.5)
 }
 const printed=v<2,seen=printed&&clear(cam,mark(actual))
 const evidence=seen?mark:identified?tip:null
 const observed=front.map(c.pix)
 const rotate=(p,a)=>P(p.x*Math.cos(a)-p.y*Math.sin(a),p.y*Math.cos(a)+p.x*Math.sin(a),p.z)
 const corners=a=>front.map(p=>c.pix(rotate(p,a)))
 const silhouette=a=>{
  const q=corners(a)
  return Math.max(...observed.map(p=>Math.min(...q.map(t=>gap(p,t)))))
 }
 const err=silhouette(stage),named=gap(observed[0],corners(stage)[0])
 const score=d=>Math.max(silhouette(d===1?0:Math.PI),evidence?gap(cam.pix(evidence(d)),cam.pix(evidence(actual))):0)
 const tie=!evidence,side=d=>d<0?'向左':'向右',dirs=[-1,1]
 rig(c,A,{name:'主机位',z:65})
 plainBox(center,[176,66,48],A,'#b99062').rotation.z=stage
 plainBox(P(0,lift,-251),[103,29,2],N,'#455869')
 label(P(0,lift,-250),'挡板',N,-12,-38)
 if(high&&camHeight>12)rig(cam,Y,{name:'复核机位',z:52,size:.8})
 if(!show){
  const rim=front.map(p=>p.clone().setZ(-364))
  line([...rim,rim[0]],A,.97,4)
  for(const p of rim)dot(p,A,3.1)
  const trial=rotate(P(88,0,-361),stage)
  beam(P(0,0,-361),trial,O,1.45)
  for(const y of [-7,7])beam(trial,rotate(P(72,y,-361),stage),O,1.75)
  label(trial,'假设的 A 端',O,21,35)
  for(let i=0;i<4;i++){
   const a=rotate(rim[i],stage)
   dot(a,O,3.9)
   if(j===0)line(samples(21,t=>rotate(rim[i],t*stage)),O,.56)
   else{
    const b=rim[(i+2)%4]
    line([c.pos,b],A,.75)
    const t=smooth(4*u-i)
    if(t>0&&t<1)dot(c.pos.clone().lerp(b,t),Y,5)
    if(t===1)dot(b,Y,3.6)
   }
  }
 }else{
  for(const d of dirs){
   const a=P(88*d,48,-390)
   beam(P(0,48,-390),a,O,1.25)
   for(const dz of [-6,6])beam(a,P(74*d,48,-390+dz),O,1.5)
   label(a,'A '+side(d),O,18*d,-26)
   if(printed&&!clear(c,mark(d)))line([c.pos,hit(c,mark(d),-250)],N,.86,5)
  }
  if(touch){
   const p=tip(actual).add(P(actual*standoff,0,0))
   hand(p,actual===1?0:Math.PI)
   label(p,identified?'已确认碰到 A 端':'接近中',identified?Y:W,actual*18,43)
  }
  if(evidence){
   const point=evidence(actual)
   dot(point,Y,5)
   pathRay(cam.pos,point,j===2?r:1,Y)
   if(j===3){
    const wrong=evidence(-actual)
    line([cam.pos,wrong],O,.91,5)
    dot(wrong,O,3.5)
    const a=point.clone().lerp(wrong,r).setZ(-359)
    beam(point.clone().setZ(-359),a,R,1.65)
    dot(a,R,3.2)
    label(wrong,'另一解差 '+px(score(-actual)),O,-actual*20,43)
   }
  }else if(high){
   for(const i of [0,1])pathRay(cam.pos,front[i],r,Y)
  }
 }
 const h=panel(0,'主机位',show?(seen&&!high?'金点可见':printed?'金点被挡':identified?'确认接触':'无纹理'):'转过 '+n(stage*180/Math.PI,0)+'°',
  !show?'蓝色为固定观测。橙框转到半圈时重新重合。':
  high?'主机位不动，右图从另一个高度复核。':'灰色挡板盖住的区域不提供标记信息。',cx,cy,365,!show?278:190)
 polygon(h,observed,A,'#26596b')
 if(!show)polygon(h,corners(stage),O,null,true)
 if(touch){
  const p=c.pix(tip(actual).add(P(actual*standoff,0,0)))
  h.line(p,[p[0]+actual*84,p[1]],W,9)
  h.dot(p,identified?Y:R,4.4)
 }
 polygon(h,mask.map(c.pix),N,'#455869')
 if(seen&&!high)h.dot(c.pix(mark(actual)),Y,4)
 if(!show){
  const q=corners(stage)
  for(let i=0;i<4;i++){
   const p=q[i],nearest=observed.reduce((a,b)=>gap(p,a)<gap(p,b)?a:b)
   h.line(p,nearest,Y,1.15);h.dot(nearest,A,5,false)
   h.dot(p,j===1&&4*u>=i+1?Y:O,3)
  }
  const g=panel(1,'轮廓误差',px(err,2),'每个角找最近的角，取最大像素差。两端的最低值都是零。',0,0,275,127)
  const angle=t=>[-109+t*218,37-81*silhouette(t*Math.PI)/150]
  g.line([-109,37],[109,37],N,1)
  g.path(samples(91,angle),A,2)
  for(const t of [0,.5,1]){
   g.text([angle(t)[0],52],180*t+'°',N)
   g.dot(angle(t),A,3)
  }
  g.dot(angle(stage/Math.PI),O,5,false)
  fields('轮廓最大差',px(err,2),'强按同名角匹配',px(named,2),
   '没有标签的角只能按位置匹配。强行指定第一个角的身份，半圈时会报出虚假的差异。')
 }else{
  const g=panel(1,high?'复核机位':'两种预测',tie?'两解并存':'A 端'+side(actual),
   tie?'橙线标记假设的 A 端，两种方向都能解释可见轮廓。':'金点为独立观测。橙圈是各方向的预测，红线量出两点的距离。',0,0,618,266)
  for(const d of dirs){
   const x=d*153,at=p=>{const q=cam.pix(p);return [x+q[0]-cx,q[1]-cy]}
   if(high&&cam.pos.y>33)polygon(g,[back[0],back[1],front[1],front[0]].map(at),A,'#255168')
   polygon(g,front.map(at),A,'#36687c')
   // As the camera rises the projected screen slides below the target.
   // Clip the screen to the image, leaving room for the numeric readout.
   const [x0,y0]=g.xy([x-145,-85])
   g.g.save();g.g.beginPath();g.g.rect(x0,y0,290*g.s,170*g.s);g.g.clip()
   polygon(g,mask.map(at),N,'#455869')
   g.g.restore()
   const a=at(tip(d))
   g.line([a[0]-d*19,a[1]],[a[0]+d*11,a[1]],O,3)
   if(evidence){
    const p=at(evidence(actual)),q=at(evidence(d))
    if(j===3)g.line(p,[mix(p[0],q[0],r),mix(p[1],q[1],r)],R,2)
    g.dot(p,Y,3.1);g.dot(q,O,5.2,false)
   }
   g.text([x,-108],side(d),W);g.text([x,109],px(score(d)),score(d)<.001?A:O)
  }
  g.line([0,-112],[0,112],N,1,true)
  fields('A 向左最大差',px(score(-1),2),'A 向右最大差',px(score(1),2),
   tie?'轮廓在两个方向完全相同。'+(printed?'挡板遮住了金点。':'缺少端点身份信息。'):
   (seen?high?'复核机位越过挡板看见金点。':'金点露出。':'独立追踪确认指尖碰到 A 端。')+'观测支持 A 端'+side(actual)+'。')
 }
 insideCamera(c,'主机位 · 灰板会遮住标记')
 setViews(P(0,75,-198),890,center,[.78,.48,1],448,[.45,.38,1],1.8)
 return ['把橙色候选转半圈，四个角回到了原来的位置。',
  '逐个沿视线核对，原来左上的角可以由右下角顶替。',
  ['抬高挡板，靠近 A 端的金点露出了位置。','复核相机升高后，视线越过挡板，看到了金点。',
   '指尖靠近还不够。独立追踪确认碰的是 A 端，才能认出它。',
   '高处能多看见一个面，但无纹理的方柱依旧完全对称。'][v],
  v===3?'继续换高度，两种方向的轮廓仍相同，必须保留两解。':
  '把两种预测分别和金点比较，只有 A 端'+side(actual)+'的预测重合。'][j]
}

export const films={
 what:{steps:['只看左眼','加上右眼','量出眼距','另找线索','再试一组'],variants:['标定焦距','移远再拍','指尖深度','原地再拍'],draw:what},
 valley:{steps:['先下坡','沿谷底走','加一条约束','重新优化'],variants:['标定焦距','标定接触','接触偏60mm','已知位移'],draw:valley},
 verify:{steps:['两线相交','重复测量','只校近处','把标记移远','独立验收'],variants:['固定偏大','随机抖动','固定偏小'],draw:verify},
 symmetry:{steps:['半圈翻转','按位置配对','寻找线索','核对两解'],variants:['抬起挡板','高处复核','已知接触端','没有纹理'],draw:symmetry}
}
