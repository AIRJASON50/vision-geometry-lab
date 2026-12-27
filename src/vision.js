import * as T from './vendor/three.module.min.js'
import {P,rad,A,O,Y,W,R,N,n,sg,eye,line,dot,beam,label,rig,block,board,insideCamera,setViews} from './scene.js'
import {panel,outline} from './plot.js'

const C=383.5,D=287.5,px=(v,d=1)=>n(v,d)+' px',mm=(v,d=1)=>n(v,d)+' mm'
const intrinsic=c=>new T.Matrix3().set(c.f,0,c.cx,0,c.fy,c.cy,0,0,1)
const cv=p=>P(p.x,-p.y,-p.z)
function geometry(l,r,u){
 // Change basis on both sides. In the vision convention Xr = R Xl + t.
 const turn=p=>cv(cv(p).applyQuaternion(l.q).applyQuaternion(r.inv))
 const rot=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeBasis(
   turn(P(1,0,0)),turn(P(0,1,0)),turn(P(0,0,1))))
 const {x,y,z}=cv(r.local(l.pos))
 const E=new T.Matrix3().set(0,-z,y,z,0,-x,-y,x,0).multiply(rot)
 const F=intrinsic(r).invert().transpose().multiply(E).multiply(intrinsic(l).invert())
 const a=P(u[0],u[1],1).applyMatrix3(F),len=Math.hypot(a.x,a.y)
 return len>1e-10?a.multiplyScalar(1/len):null
}
function triangulate(l,r,u,v){
 const dir=(c,w)=>c.ray(w[0],w[1],1).sub(c.pos).normalize()
 const a=dir(l,u),b=dir(r,v),w=r.pos.clone().sub(l.pos)
 const cos=a.dot(b),det=a.clone().cross(b).lengthSq()
 if(det<1e-12 || w.lengthSq()<1e-12)return null
 const t=(w.dot(a)-cos*w.dot(b))/det,h=(cos*w.dot(a)-w.dot(b))/det
 if(t<=0||h<=0)return null
 const i=l.pos.clone().addScaledVector(a,t),j=r.pos.clone().addScaledVector(b,h)
 return {i,j,mid:i.clone().lerp(j,.5)}
}
const pair={b:64,z:520,yaw:-10,roll:14,along:0,off:0}
const epipolar={
 id:'epipolar',nav:'非平行双目',title:'右眼转了，去哪里找同一个点？',
 intro:'左眼看见一个金点。把它沿左眼射线前后移动，右图里的轨迹就在一条极线上。两台相机朝向不同，极线也可能倾斜。',
 todo:'拖深度，看右图金点沿线滑动。试「沿线认错」和「偏离极线」，比较橙圈到线的距离与三角化结果。',
 params:[['yaw','右眼水平转角',-16,16,1,pair.yaw,'°'],['roll','右眼绕光轴转角',-24,24,1,pair.roll,'°'],['z','金点的左眼深度',320,760,5,pair.z,'mm'],['b','光心间距',0,120,2,pair.b,'mm']],
 presets:[['平行双目',{...pair,yaw:0,roll:0}],['转动右眼',pair],['沿线认错',{...pair,along:36}],['偏离极线',{...pair,off:36}],['只转不移',{...pair,b:0}]],
 initial:{along:0,off:0},
 formula:'E = [t]× R　 F = K右⁻ᵀ E K左⁻¹<br>ℓ右 = F p左　 p右ᵀ ℓ右 = 0',
 math:'R、t 把左相机坐标变到右相机，[t]× 表示与 t 做叉乘。本质矩阵 E 作用于归一化坐标，基础矩阵 F 用两台相机的内参 K 转到像素坐标。p = (u, v, 1)ᵀ。极线 (a, b, c) 满足 au + bv + c = 0。',
 why:'已知两机位姿，分别把匹配像素还原成空间射线。两线相交就取交点，错开就取最近两点的中点作近似。纯旋转时两光心重合，E 与 F 都为零，任意深度都给出同一对像素。',
 how:'原图横坐标之差混入了旋转，不能直接套用水平双目深度公式。极线只能筛掉一部分错配。沿线选错纹理也能得到相交的射线，要再核对局部图案或其他视角。',
 draw(s,fields){
   const l=eye(P(-s.b/2,0,0)),r=eye(P(s.b/2,0,0),null,s.yaw)
   r.q.multiply(new T.Quaternion().setFromAxisAngle(P(0,0,-1),s.roll*rad))
   r.inv.copy(r.q).invert()
   const p=l.ray(C+56,D-64,s.z),u=l.pix(p),v=r.pix(p),e=geometry(l,r,u)
   const slope=e?-e.x/e.y:0,scale=Math.hypot(1,slope)
   const at=x=>[x,(-e.z-e.x*x)/e.y]
   const m=e?[v[0]-(s.along+s.off*slope)/scale,v[1]+(s.off-s.along*slope)/scale]:v
   const dist=e?Math.abs(e.x*m[0]+e.y*m[1]+e.z):null
   const q=triangulate(l,r,u,m),bad=e&&(s.along||s.off)
   const center=p.clone().add(P(0,-22.6,-19.95))
   rig(l,A,{z:76,size:.72,ghost:!s.b});rig(r,O,{z:110,size:.72})
   block(center,A);beam(l.pos,r.pos,W,1.1)
   for(const [cam,col,pos,z] of [[l,A,u,76],[r,O,m,110]]){
     const image=cam.ray(pos[0],pos[1],z)
     dot(image,col,3.4);line([cam.pos,cam.world(P(0,0,-200))],col,.7,5)
     beam(cam.pos,q?(cam===l?q.i:q.j):cam.ray(pos[0],pos[1],s.z*1.12),col,1)
   }
   if(e){
     const segment=[-.5,767.5].map(x=>r.ray(...at(x),110))
     beam(...segment,Y,1.05);label(segment[1],'右图极线',Y,12,-25)
     dot(r.ray(v[0],v[1],110),Y,2.4)
   }
   if(bad&&q){
     line([l.pos,p,r.pos],Y,.9,5);beam(q.i,q.j,R,1.2);dot(q.mid,R,5)
     label(q.mid,'估计 '+mm(-q.mid.z),R,16,32)
   }
   dot(p,Y,5);label(p,'真值 '+mm(s.z,0),Y,-15,-28)
   label(l.pos.clone().lerp(r.pos,.5),s.b?'基线 '+mm(s.b,0):'同一光心',W,12,36)
   for(let j=0;j<2;j++){
     const h=panel(j,j?'右图 · 匹配':'左图 · 金点',j?'横差 '+px(u[0]-m[0]):'u '+n(u[0])+'  v '+n(u[1]),
       j?(e?'黄线为极线，橙圈为选取的对应点。':'基线为零，右图只剩一个确定的方向。'):'蓝虚线标出左眼像素所在行，两图比例相同。')
     h.grid();h.cross([C,D],N);h.rect(-.5,-.5,767.5,575.5,N);h.clip()
     h.line([0,u[1]],[767,u[1]],A,1,true);outline(h,j?r:l,center,A)
     if(j&&e){
       h.line(at(0),at(767),Y,1.8)
       for(const z of [150,220,320,540,920,2400])h.dot(r.pix(l.ray(u[0],u[1],z)),Y,2,false)
       if(s.off)h.line(v,m,R,2)
     }
     h.dot(j?v:u,Y,3.6)
     if(j)h.dot(m,O,6.6,false)
     h.text(j?m:u,j?'右 '+px(m[0]):'左 '+px(u[0]),j?O:A,-20)
   }
   fields('点到极线',e?px(dist,2):'无极线','三角化深度',q?mm(-q.mid.z):'不可定',
     !e?'只有旋转，即便横差非零也无法测距。':!q?'视线平行或最近点不在两个镜头前方，深度无效。':
       '真值 '+mm(s.z,0)+'，深度差 '+sg(-q.mid.z-s.z)+' mm。'+(s.off?'射线相隔 '+mm(q.i.distanceTo(q.j))+'，应拒绝这次匹配。':s.along?'错配仍在线上，两条射线在错误位置相交。':'由两条空间射线求交，未套用原图横差公式。'))
   insideCamera(r,e?'右眼 · 金线穿过真实投影':'右眼 · 纯旋转，极线退化')
   setViews(P(0,25,-s.z*.47),Math.max(850,s.z*1.58),r.ray(...m,110),[.92,.55,.54],335,[.42,.24,1])
 }
}

// Each sample covers 6 × 6 source pixels. At 320/640 mm the true shifts
// are exactly 16/8 samples. The matcher sees only the two intensity arrays.
const nx=108,ny=60,step=6,fx=480,base=64
const U=i=>C+(i-(nx-1)/2)*step,V=j=>D+(j-(ny-1)/2)*step
const cloudEye=x=>eye(P(x,0,0),null,0,fx)
function texture(cam,s){
 const img=new Uint8Array(nx*ny)
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const x=cam.pos.x+4*(i-(nx-1)/2),y=4*(j-(ny-1)/2)
   const near=Math.abs(x-s.x)<80&&Math.abs(y)<64
   // At twice the depth, double only the displacement from this eye.
   const xx=near?x-s.x:cam.pos.x+2*(x-cam.pos.x)
   // Hash the surface coordinates, so both sensors see the same pattern.
   let k=Math.imul(xx+503,73856093)^Math.imul(j+7,19349663)^(near?12345:0)
   k=Math.imul(k^(k>>>16),0x45d9f3b)
   img[j*nx+i]=Math.abs(xx)<s.blank/2?245:36+((k^(k>>>16))&191)
 }
 return img
}
function patchCost(a,b,u,shift){
 let cost=0
 for(let k=-nx;k<=nx;k+=nx)
   for(let x=u+k-1;x<=u+k+1;x++)cost+=Math.abs(a[x]-b[x+shift])
 return cost
}
function match(a,b,sign){
 const map=new Uint8Array(a.length)
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
   const u=j*nx+i
   if(a[u]===a[u-1]&&a[u]===a[u+1])continue
   let best=Infinity,next=Infinity,disp=0
   for(let d=1;d<=22;d++){
     const shift=sign*d
     if(i+shift<1||i+shift>=nx-1)break
     const cost=patchCost(a,b,u,shift)
     if(cost<best){next=best;best=cost;disp=d}
     else if(cost<next)next=cost
   }
   if(best===0 && Number.isFinite(next) && next-best>=50)map[u]=disp
 }
 return map
}
function reconstruct(origin,s,voxels){
 const l=cloudEye(origin),r=cloudEye(origin+base)
 const a=texture(l,s),b=texture(r,s),d=match(a,b,-1),rev=match(b,a,1)
 let valid=0,example=null
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const k=j*nx+i,shift=d[k]
   if(!shift||rev[k-shift]!==shift){d[k]=0;continue}
   valid++
   const depth=fx*s.assume/(step*shift),p=l.ray(U(i),V(j),depth)
   if(!example||Math.hypot(i-58,j-30)<example.dist)example={i,j,shift,p,dist:Math.hypot(i-58,j-30)}
   const key=[p.x,p.y,p.z].map(t=>Math.floor(t/4)).join(',')
   let v=voxels.get(key)
   if(!v){v={sum:P(),count:0,show:false};voxels.set(key,v)}
   v.sum.add(p);v.count++;v.show||=i%4===2&&j%4===2
 }
 return {a,b,d,l,r,valid,example}
}
const palette=Array.from({length:256},(_,k)=>'rgb('+[k*.78,k*.94,k].join(',')+')')
function raster(h,data,left,top,color){
 const {g,s}=h,[x,y]=h.xy([left,top])
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   g.fillStyle=color(data[j*nx+i]);g.fillRect(x+i*s,y+j*s,s+.25,s+.25)
 }
}
const clear={x:0,blank:0,assume:64,frames:1}
const cloud={
 id:'cloud',nav:'深度和点云',title:'为什么点云在物体边缘破了洞？',
 intro:'合成场景里，橙色前板距相机 320 mm，蓝色后墙距相机 640 mm。从两张纹理图逐行匹配，把每个可信的视差换成深度，再把像素还原为空间点。',
 todo:'试「白色竖带」看无纹理区域。再比较「单帧」和「再拍一帧」，转到俯视看后墙。最后改估计基线，观察两层点云的距离。',
 params:[['x','前板左右移动',-64,64,4,0,'mm'],['blank','无纹理带宽',0,160,8,48,'mm'],['assume','估计基线',48,80,1,64,'mm'],['frames','合并帧数',1,2,1,1,'帧']],
 presets:[['单帧',clear],['白色竖带',{...clear,blank:120}],['再拍一帧',{...clear,frames:2}],['比例偏大',{...clear,frames:2,assume:76}]],initial:{},
 formula:'d = u左 − u右　 Z = fx B / d<br>P世界 = Rᵀ (Z K⁻¹ p左) + C',
 math:'在校正图中央每隔 6 px 采样，共 108 × 60 点，fx = 480 px。同行试移 1 至 22 格，累加 3 × 3 亮度绝对差。本例无噪声，只收差值和为零的匹配。横向无纹理、次佳太接近或反向找不回原点都留空，边界仍可能误配。',
 why:'遮挡边界可能只有一眼可见，纯色块又有多个相似答案。R 从世界转到左眼，C 是左眼光心的世界坐标。第二帧整对相机向左移 96 mm，按已知位姿将两帧点放进同一世界坐标系，在 4 mm 立方格内取平均。换视角能补部分遮挡，未必能补纯色区。',
 how:'这里用合成图做小窗口匹配。FoundationStereo 用学习到的特征从校正左右图估计视差，毫米尺度仍依赖内参与基线。单目先验从一幅图推测深度，有些模型也能预测公制值，但缺少这对相机的几何测量，需要独立验尺。',
 draw(s,fields){
   const voxels=new Map(),first=reconstruct(0,s,voxels)
   const {a,b,d,l,r,valid,example}=first
   const rigs=[first],firstSize=voxels.size
   if(s.frames===2)rigs.push(reconstruct(-96,s,voxels))
   for(const frame of rigs){
     const ghost=frame!==first
     rig(frame.l,A,{size:.67,plane:false,ghost});rig(frame.r,O,{size:.67,plane:false,ghost})
     beam(frame.l.pos,frame.r.pos,ghost?N:W,.9)
   }
   // Outlines are the true surfaces. Sparse marks are samples of voxel means.
   const outlinePlane=(x,z,w,h,col)=>{
     const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>P(x+i*w,j*h,-z))
     line(corners,col,.9,7);return corners
   }
   const near=outlinePlane(s.x,320,80,64,O),far=outlinePlane(0,640,432,240,A)
   for(const {sum,count,show} of voxels.values())if(show){
     const p=sum.multiplyScalar(1/count)
     dot(p,-p.z<450?O:A,-p.z<450?4.2:4.8)
   }
   label(near[2],'前板真值 320 mm',O,16,-25)
   label(far[3],'后墙真值 640 mm',A,-12,-26)
   label(l.pos,'真实基线 64 mm',W,12,34)
   if(s.frames===2)label(rigs[1].l.pos,'第二帧',N,-16,34)
   const h=panel(0,'合成左右图','间隔 6 px','同一行找相似小块。金圈标出一对通过检查的点。',112,30,228,94)
   for(const [arr,x,name] of [[a,0,'左'],[b,116,'右']]){
     raster(h,arr,x,0,k=>palette[k]);h.rect(x,0,x+nx,ny,N)
     h.text([x+nx/2,-9],name,W)
   }
   const depths=Array.from(new Set(d)).filter(t=>t>0).map(t=>fx*s.assume/(step*t))
   const legend=depths.length>1?'橙 '+mm(Math.min(...depths),0)+'，蓝 '+mm(Math.max(...depths),0)+'。':'橙近蓝远。'
   const k=panel(1,'首帧 · 深度','有效 '+n(valid/d.length*100)+'%',legend+'深色为缺测。',nx/2,ny/2,nx,ny)
   raster(k,d,0,0,t=>!t?'#112637':fx*s.assume/(step*t)<450?O:A)
   if(example){
     const {p,i,j,shift}=example
     for(const cam of [l,r])beam(cam.pos,p,Y,.85)
     dot(p,Y,6);label(p,'估计 '+mm(-p.z),Y,-12,30)
     for(const x of [i+.5,116+i+.5-shift]){
       h.line([x-10,j+.5],[x+10,j+.5],Y,1.4);h.dot([x,j+.5],Y,5,false)
     }
     k.dot([i+.5,j+.5],W,4,false)
     h.text([112,ny+9],'视差 '+px(shift*step,0),Y)
   }
   fields('融合后有点的格子',voxels.size+' 格','深度比例',n(s.assume/base*100,1)+'%',
     (example?'金点深度 '+mm(-example.p.z)+'。':'未找到可信点。')+'首帧保留 '+valid+' / '+d.length+' 点。'+
     (s.assume!==base?'基线误差会改变深度比例，格子变多也可能是两帧错位。':
       (s.frames===2?'第二帧新增 '+(voxels.size-firstSize)+' 格。':'')+'三维图抽样显示，虚线框为真值。'))
   insideCamera(l,'首帧左眼 · 抽样点云')
   setViews(P(25,0,-395),1540,P(s.x,0,-s.assume*5),[.95,.48,.68],470,[.48,.28,1])
 }
}

// Brown–Conrady with one radial and two tangential coefficients.
function warp(x,y,k,p,q){
 const r=x*x+y*y,m=1+k*r
 return [x*m+2*p*x*y+q*(r+2*x*x),y*m+p*(r+2*y*y)+2*q*x*y]
}
export function warpJacobian(x,y,k,p,q){
   const xx=1+k*(3*x*x+y*y)+2*p*y+6*q*x
   const xy=2*k*x*y+2*p*x+2*q*y
   const yy=1+k*(x*x+3*y*y)+6*p*y+2*q*x
   return [xx,xy,yy]
}
function unwarp(u,v,k,p,q,trace){
 let x=u,y=v
 for(let i=0;i<=12;i++){
   if(trace)trace.push([x,y])
   const [a,b]=warp(x,y,k,p,q),dx=a-u,dy=b-v
   if(Math.hypot(dx,dy)<1e-11)return [x,y,i]
   // Solve J Δ = warp(x,y) − (u,v). J is symmetric for this model.
   const [xx,xy,yy]=warpJacobian(x,y,k,p,q)
   const det=xx*yy-xy*xy
   if(!Number.isFinite(det)||Math.abs(det)<1e-10)break
   x-=(yy*dx-xy*dy)/det;y-=(xx*dy-xy*dx)/det
 }
 return null
}
const plain={f:480,crop:0,k:0,p:0,sx:1,sy:1}
const resized={...plain,crop:160,sx:.5,sy:.5}
const optics2={
 id:'optics2',nav:'镜头与裁剪',title:'裁一块图再缩放，内参怎么改？',
 intro:'先看 768 × 576 原图，金框是保留的区域（ROI）。左边裁掉 L 列，上边裁掉 L/2 行，再分别缩放宽和高。对同一个金点，比较镜头成像和迭代去畸变的结果。',
 todo:'对比「原图」与「缩小一半」的视场角。再试「只压横向」，看 fx 与 fy 如何分开。打开「混合畸变」，观察哪边弯得更厉害。',
 params:[['f','原图水平焦距',400,600,5,480,'px'],['crop','左侧裁掉 L',0,224,8,160,'px'],['k','径向 k₁',-.3,.24,.01,-.22,''],['p','切向 p₁',-.05,.05,.005,.035,'']],
 initial:{sx:.5,sy:.5},
 presets:[['原图',plain],['缩小一半',{...plain,sx:.5,sy:.5}],['只压横向',{...plain,sx:.5}],['裁后缩小',resized],['混合畸变',{...resized,k:-.22,p:.035}],['仅切向',{...resized,p:.045}]],
 formula:'f′ = s f　 c′ = s (c − L + ½) − ½<br>m = 1 + k₁ r²　 r² = x² + y²<br>xᵈ = mx + 2p₁xy + p₂(r² + 2x²)<br>yᵈ = my + p₁(r² + 2y²) + 2p₂xy',
 math:'对 K 的两轴分别用各自的缩放比 s 和裁掉的列数或行数 L。像素中心从 0 编号，半像素项保持图像边界对齐。理想水平视场角为左右边界到主点的距离各除以 fx、取反正切再相加，居中时即 2 atan(宽 / 2fx)。竖直方向换用高与 fy。',
 why:'x、y 是除以深度后的理想坐标。径向项随半径变化，切向项模拟偏心，这里联动 p₂ = −p₁/2。先用新内参去掉像素尺度和主点，再用牛顿法反求能投到畸变点的 x、y。只改变裁剪和采样时，归一化畸变系数保持不变。',
 how:'先确认图像处理顺序与像素中心约定。图里只对保留下来的采样点反算，无法找回裁掉的内容。回算误差检验同一模型的数值求逆，真实标定还要用独立图像检查。视场角按理想针孔计算。',
 draw(s,fields){
   const c=eye(P(),null,0,s.f),L=s.crop,H=L/2,w=(768-L)*s.sx,h=(576-H)*s.sy
   const fx=c.f*s.sx,fy=c.fy*s.sy,cx=(C-L+.5)*s.sx-.5,cy=(D-H+.5)*s.sy-.5
   const fov=(size,f,pp)=>(Math.atan((pp+.5)/f)+Math.atan((size-.5-pp)/f))/rad
   const ax=fov(w,fx,cx),ay=fov(h,fy,cy),coeff=[s.k,s.p,-s.p/2]
   const toROI=([a,b])=>[(a-L+.5)*s.sx-.5,(b-H+.5)*s.sy-.5]
   const project=([x,y])=>[fx*x+cx,fy*y+cy]
   const inside=([x,y])=>x>=-.5&&x<=w-.5&&y>=-.5&&y<=h-.5
   let maxError=0,iterations=0,failed=0
   function sample(point){
     const uv=c.pix(point),[x,y]=warp((uv[0]-C)/c.f,(uv[1]-D)/c.fy,...coeff)
     const raw=[x*c.f+C,y*c.fy+D],d=toROI(raw),ideal=toROI(uv)
     let corrected=null
     if(inside(d)){
       const inv=unwarp((d[0]-cx)/fx,(d[1]-cy)/fy,...coeff)
       if(inv){
         corrected=project(inv);iterations=Math.max(iterations,inv[2])
         maxError=Math.max(maxError,Math.hypot(corrected[0]-ideal[0],corrected[1]-ideal[1]))
       }else failed++
     }
     return {uv,raw,d,ideal,corrected}
   }
   const z=180,rows=board(500).map(row=>row.map(sample)),point=P(240,-180,-500),m=sample(point)
   const plane=([u,v])=>c.ray(u,v,z)
   rig(c,A,{z})
   const frame=[[L-.5,H-.5],[767.5,H-.5],[767.5,575.5],[L-.5,575.5]].map(plane)
   for(let i=0;i<4;i++){
     beam(frame[i],frame[(i+1)%4],Y,1.15)
     line([c.pos,frame[i]],Y,.68,5)
   }
   for(const row of rows){
     const visible=row.filter(({raw:[u,v]})=>u>=-.5&&u<=767.5&&v>=-.5&&v<=575.5)
     if(visible.length>1)line(visible.map(t=>plane(t.raw)),O,.85)
   }
   beam(c.pos,point,Y,.85);dot(point,Y,7)
   dot(plane(m.uv),A,3.5);dot(plane(m.raw),O,2.9)
   label(frame[0],'保留区域',Y,-16,-30);label(point,'固定标记',Y,15,27)
   label(c.pos,'原图 fx '+px(c.f,0),A,14,32)
   label(frame[1],'理想水平视场 '+n(ax)+'°',W,18,-25)
   const a=panel(0,'原图 · fx / fy',n(c.f)+' / '+px(c.fy),
     '蓝线为理想网格，橙线为镜头成像。金框内送去缩放。')
   a.rect(-.5,-.5,767.5,575.5,N);a.clip()
   for(const row of rows){
     a.path(row.map(t=>t.uv),A,1.25)
     if(s.k||s.p)a.path(row.map(t=>t.raw),O,1.4)
   }
   if(L){
     a.rect(-.5,-.5,L-.5,575.5,'#233649',.5,'#091826a6')
     a.rect(L-.5,-.5,767.5,H-.5,'#233649',.5,'#091826a6')
   }
   a.rect(L-.5,H-.5,767.5,575.5,Y,2);a.cross([C,D],W)
   a.dot(m.uv,Y,3);a.dot(m.raw,O,5,false)
   const b=panel(1,'迭代校正',w+' × '+h+' px',
     '主点 ('+n(cx,2)+', '+n(cy,2)+') px。白十字为主点，蓝线为回算结果。',(w-1)/2,(h-1)/2,w,h)
   b.rect(-.5,-.5,w-.5,h-.5,N);b.clip()
   for(const row of rows){
     b.path(row.map(t=>t.d),O,1.1,null,true)
     let run=[]
     for(const t of [...row,null]){
       if(t?.corrected)run.push(t.corrected)
       else{if(run.length>1)b.path(run,A,1.5);run=[]}
     }
   }
   b.cross([cx,cy],W,6)
   if(m.corrected){b.line(m.d,m.corrected,Y,2);b.dot(m.d,O,5,false);b.dot(m.corrected,Y,3.5)}
   fields('输出 fx / fy',n(fx,1)+' / '+px(fy,1),'针孔视场 · 横 / 纵',n(ax)+'° / '+n(ay)+'°',
     '宽高各乘 '+n(s.sx,1)+'、'+n(s.sy,1)+'。'+(m.corrected?'金点校正移动 '+px(Math.hypot(m.d[0]-m.corrected[0],m.d[1]-m.corrected[1]),2)+'。':'金点不可用。')+
     (failed?failed+' 点求逆失败。':'最多迭代 '+iterations+' 次，最大回算误差'+(maxError<.0001?'小于 0.0001 px':'为 '+px(maxError,4))+'。'))
   insideCamera(c,'原图针孔视角 · 金框为裁剪边界')
   setViews(P(0,0,-263),1280,P(0,0,-z),[.82,.36,.9],600,[.1,.08,1])
 }
}
// The films and the interactive lessons use the same camera and matching model.
export {geometry,triangulate,warp,unwarp,patchCost,reconstruct,raster,palette,nx,ny,step,fx,base,U,V,cloudEye}
export const modules=[epipolar,cloud,optics2]
