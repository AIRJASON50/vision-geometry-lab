import {$,P,rad,F,B,A,O,Y,W,N,n,sg,eye,rig,block,line,label,beam,dot,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'
// Exact constraints are linear after taking logs. The null space provides
// alternative solutions even when reprojection is numerically perfect.
const names=['焦距 f','深度 Z','物宽 L','眼距 B']
const initial=[500,500,100,64]
const units=['px','mm','mm','mm']
const bits=['右眼 RGB','已知焦距','已知眼距','已知物宽','前后移动 150 mm','已标定的接触深度']
export const choices=bits
export function solveIdent(mask) {
 const [f,z,l,b]=initial
 const w1=f*l/z,d=f*b/z,w2=f*l/(z+150)
 const mat=[[1,-1,1,0,Math.log(w1)]]
 if(mask&1)mat.push([1,-1,0,1,Math.log(d)])
 const fixed=[mask&2,mask&32,mask&8,mask&4]
 fixed.forEach((a,j)=>{if(a)mat.push([0,1,2,3].map(k=>+(j===k)).concat(Math.log(initial[j])))})
 if(mask&16)mat.push([0,1,0,0,Math.log(150/(w1/w2-1))])
 let piv=[]
 for(let j=0;j<4;j++){
   const r=piv.length,k=mat.findIndex((row,t)=>t>=r&&Math.abs(row[j])>1e-9)
   if(k<0)continue
   ;[mat[r],mat[k]]=[mat[k],mat[r]]
   const s=mat[r][j]
   mat[r]=mat[r].map(t=>t/s)
   mat.forEach((row,t)=>{if(t!==r){const v=row[j];mat[t]=row.map((a,h)=>a-v*mat[r][h])}})
   piv.push(j)
 }
 const basis=[]
 for(let j=0;j<4;j++)if(!piv.includes(j)){
   const b=[0,0,0,0];b[j]=1
   piv.forEach((p,r)=>b[p]=-mat[r][j]);basis.push(b)
 }
 const unique=initial.map((_,i)=>basis.every(b=>Math.abs(b[i])<1e-8))
 const vals=initial.map((_,i)=>unique[i]?Math.exp(mat[piv.indexOf(i)][4]):null)
 return {basis,fixed,unique,vals}
}
function draw(s,fields){
 const {basis,fixed,unique,vals}=solveIdent(s.mask),idx=s.key
 const free=basis.find(b=>Math.abs(b[idx])>1e-7)
 const move=free?free.map(u=>u/free[idx]):[0,0,0,0]
 // Use the reference only as one example of a non-unique solution.
 const a=initial.map((v,j)=>unique[j]?vals[j]:v*(s.factor/100)**move[j])
 const [f,z,l,b]=a,stereo=!!(s.mask&1),w=f*l/z,d=f*b/z
 $('coef').replaceChildren()
 for(let j=0;j<4;j++){
   const item=document.createElement('button')
   item.dataset.variable=j;item.className=fixed[j]?'fix':unique[j]?'yes':'no'
   item.setAttribute('aria-pressed',String(j===idx))
   item.innerHTML='<b>'+names[j]+'</b><span>'+(fixed[j]?'给定':unique[j]?'可反求':'不唯一')+'</span><strong>'+n(a[j])+' '+units[j]+'</strong>'
   $('coef').appendChild(item)
 }
 for(let j=0;j<6;j++)$('cue'+j).setAttribute('aria-pressed',String(!!(s.mask&(1<<j))))
 $('input-factor').disabled=!free
 $('out-factor').textContent=free?names[idx]+' × '+n(s.factor/100,2):names[idx]+' 已确定'
 const c=eye(P(),null,0,500),q=P(0,0,-z),p=P(0,0,-500)
 rig(c,A,{z:82});block(p,A,false,[100,60,1]);block(q,O,true,[l,l*.6,1])
 label(p,'参考面',A,-18,-44);label(q,'候选面',O,26,44);label(P(),'左眼',A,-12,28)
 for(let j=0;j<=(stereo?1:0);j++){
  const ref=eye(P(j*64,0,0),null,0,500),est=eye(P(j*b,0,0),null,0,f)
  if(j){rig(ref,A,{z:38,size:.66,plane:false});label(ref.pos,'右眼',A,12,-24)}
  rig(est,O,{ghost:true,z:82,plane:!j})
  for(let k of [-1,1]){line([ref.pos,P(k*50,0,-500)],A,.93);line([est.pos,P(k*l/2,0,-z)],O,.9,4)}
 }
 for(let j=0;j<2;j++){
   const measured=!j||stereo||!!(s.mask&16)
   const dx=j&&stereo?-d:0,x0=j&&stereo?-64:0,shift=j&&!stereo?150:0
   const w0=50000/(500+shift),ww=f*l/(z+shift)
   const h=panel(j,j?(stereo?'右眼':'后退 150 mm'):'左眼',measured?'参加求解':'留出检查',j&&stereo?'两图标记中心之差为 '+n(d,2)+' px。':(j?'移远后的':'原图')+'参考宽 '+n(w0,2)+'，候选宽 '+n(ww,2)+' px。',x0,0,192,105)
   h.grid();h.rect(x0-w0/2,-.3*w0,x0+w0/2,.3*w0,A,2.4,'#51dcff12')
   h.rect(dx-ww/2,-.3*ww,dx+ww/2,.3*ww,O,1.8,null,true)
   h.cross([x0,0],A);h.dot([dx,0],O,6,false)
 }
 const res=Math.max(Math.abs(w-100),stereo?Math.abs(d-64):0,(s.mask&16)?Math.abs(f*l/(z+150)-50000/650):0)
 fields('剩余独立自由度',String(basis.length),'参与拟合的最大差',n(res,3)+' px',free?'现在改变'+names[idx]+'，橙面按同样的观测条件重算。候选值只是可行解之一。':(unique.every(Boolean)?'四个量都被约束。关掉一项，检查哪些量重新出现多解。':'所选量已经确定。点另一格「不唯一」，查看它能如何改变。')+(stereo&&(s.mask&16)?'第二时刻的宽度也已使用。':''))
 insideCamera(c,'参考左眼');setViews(P(0,0,-255),1000,q,[.95,.68,.52],441)
}
const inspect={id:'what',nav:'哪些量能求',title:'手里的信息足够确定深度吗？',
 intro:'相机正对平面，只看水平宽度。先有左眼图像，再逐项加入右眼、已知长度或一次真实移动。下面四格会按当前方程重新计算。',
 todo:'试「只有双目」，再加入已知眼距。此时物宽已可反求，深度仍不唯一。点「深度 Z」拖动比例，最后再加入焦距。',
 params:[['factor','改变选中的未知量',75,130,1,120,'%']],
 presets:[['只有单目',{mask:0,key:1}],['只有双目',{mask:1,key:1}],['有眼距',{mask:5,key:1}],['标定双目',{mask:7,key:1}],['已知物宽',{mask:10,key:1}]],
 initial:{mask:5,key:1},draw,
 formula:'图像宽 w = f L / Z<br>视差 d = f B / Z<br>物宽 L = B w / d',
 math:'对乘除关系取对数，求独立方程并检查哪些变量还能改变。后退 150 mm 时，原宽度与新宽度的比是 (Z + 150) / Z。只要焦距和朝向不变，这个比值就能给出深度。',
 why:'本例左眼始终已知，目标中心在左眼光轴。方柱面正对、无畸变、两眼焦距相同且主点已知。判定只适用于这组观测。换成多张斜拍或非平面点，结论会改变。',
 how:'只有指尖位置、接触面和相机系都已独立标定时，接触才给出公制深度。勾选此项等于在这个特例里给出 Z。由同一段图像估出的结果不能当成另一把独立的尺。'}
// Use the same two independent noise sequences for the free controls and film.
export function depthTrials(far,bias,sd){
 let seed=3102;const rng=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return (seed+.5)/4294967296}
 const draw=()=>Math.sqrt(-2*Math.log(rng()))*Math.sin(2*Math.PI*rng())
 return [350,far].map(t=>Array.from({length:100},()=>F*B/(F*B/t+bias+sd*draw())))
}
const stats={id:'verify',nav:'独立验收',title:'重复拍得很稳定，就能证明距离准吗？',
 intro:'用标称头显参数模拟一百次双目匹配。每次给视差加随机误差，另加一项每次都相同的偏差。用已知距离的独立标记检查重建。',
 todo:'比较「重复很稳」和「随机抖动」。再试「近处校准」，只调基线，让近处平均深度过关。请检查远处的误差。',
 params:[['err','固定视差偏差',-3,3,.25,1.5,'px'],['sd','随机误差标准差',0,2,.05,.1,'px'],['far','留出目标深度',500,1100,10,900,'mm']],
 presets:[['理想观测',{err:0,sd:0,fix:0}],['重复很稳',{err:1.5,sd:.1,fix:0}],['随机抖动',{err:0,sd:1.2,fix:0}],['近处校准',{err:1.5,sd:.1,fix:1}]],initial:{fix:0},
 formula:'深度 Z = f B / d<br>小误差近似 |ΔZ| ≈ Z² |Δd| / (f B)',
 math:'固定随机种子以便比较。均值偏差检查系统误差，离散程度检查重复性，绝对误差的 95 分位表示约 95% 的样本误差不超过该值。距离越远，同一像素误差代价越大。',
 why:'调基线相当于给深度乘一个常数。固定的视差偏差却在分母里。近处恰好抵消的两种误差，到了远处一般不会再抵消。',
 how:'把没参与调参的距离、时刻、图像边缘和另一台相机留作验收。若传感器共享同一标定偏差，也要用量具或标定物额外核对。模拟分布不能当成设备实测精度。',
 draw(s,fields){
  const avg=a=>a.reduce((m,v)=>m+v,0)/a.length
  const z=[350,s.far],est=depthTrials(s.far,s.err,s.sd)
  const k=s.fix?350/avg(est[0]):1,err=est.map((a,j)=>a.map(v=>v*k-z[j]))
  const lim=Math.max(2,...err.flat().map(Math.abs))*1.18
  const L=eye(),right=eye(P(B,0,0));rig(L,A,{type:'head',plane:false});rig(right,A,{type:'second',plane:false})
  for(let j of [0,1]){
   const p=P(j?45:-45,0,-z[j]);dot(p,A,7);label(p,(j?'留出 ':'近处 ')+z[j]+' mm',A,j?-20:6,-41)
   line([L.pos,p,right.pos],A,.8)
   const h=panel(j,j?'留出距离':'校准距离','偏差 '+sg(avg(err[j]))+' mm','竖轴为毫米误差，横轴是 100 次模拟测量。',50,0,127,68)
   h.line([-1,0],[100,0],A,1.3);h.text([0,-27],'+'+n(lim,0),N,0,'right');h.text([0,27],n(-lim,0),N,0,'right')
   err[j].forEach((v,i)=>{let q=p.clone().multiplyScalar(1+v/z[j]);dot(q,O,1.65);h.dot([i,-v/lim*27],O,1.55)})
   const m=p.clone().multiplyScalar(1+avg(err[j])/z[j]);label(m,'平均 '+n(-m.z)+' mm',O,17,45)
  }
  const e=avg(err[1]),dev=Math.sqrt(avg(err[1].map(x=>(x-e)**2))),p95=err[1].map(Math.abs).sort((a,b)=>a-b)[94]
  fields('远处平均偏差',sg(e)+' mm','远处绝对误差 P95',n(p95)+' mm','远处标准差 '+n(dev)+' mm。采用的眼距 '+n(B*k,2)+' mm。'+(s.fix?'近处均值已对齐，远处完全没有参与。':'蓝线对应独立量具给出的零误差。'))
  insideCamera(L,'左眼');setViews(P(0,0,-s.far*.53),s.far*1.57+50,P(45,0,-s.far),[.98,.56,.37],470)
 }}
export const ident=[inspect,stats]
