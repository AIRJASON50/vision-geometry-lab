import * as T from './vendor/three.module.min.js'
import {P,A,O,Y,W,R,N,rad,n,sg,eye,modeledCamera,rig,ax,block,board,dot,line,beam,label,insideCamera,setViews} from './scene.js'
import {panel,outline} from './plot.js'
import {geometry,triangulate,warp,warpJacobian,unwarp,patchCost,reconstruct,raster,palette,nx,ny,step,fx,base as baseline,U,V,cloudEye} from './vision.js'

const C=383.5,D=287.5,mm=(x,d=1)=>n(x,d)+' mm',px=(x,d=1)=>n(x,d)+' px'
const mix=(a,b,t)=>a+(b-a)*t
const lerp=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)]
const gap=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const between=(p,q,t)=>p.clone().lerp(q,t)
const samples=(k,f)=>Array.from({length:k+1},(_,i)=>f(i/k))
function ease(u,a=0,b=1){
 const x=Math.max(0,Math.min(1,(u-a)/(b-a)))
 return x*x*(3-2*x)
}
function travel(a,b,t,c,width=1){
 const end=between(a,b,t)
 beam(a,end,c,width)
 dot(end,c,4.6)
 return end
}
function sensor(i,title,val,foot){
 const h=panel(i,title,val,foot)
 h.grid();h.rect(-.5,-.5,767.5,575.5,N);h.clip();h.cross([C,D],W)
 return h
}
const right=P(1,0,0),forward=P(0,0,-1)
const faceCenter=p=>p.clone().addScaledVector(forward,19.95)

// Two fixed marks on the front faces. Only the camera pose changes.
const extrinsic={
 steps:['移动光心','转向近点','绕光轴转','沿新轴量','反用变换'],
 variants:['向右移','向上移','向后退'],
 draw({j,u,variant,fields,math,numbers}){
  if(j>=3)math('若相机坐标 = R × 世界坐标 + t，先减 t，再反转方向。Rᵀ 是把旋转矩阵行列互换，刚好会转回去。')
  const near=P(-32,40,-380),far=P(115,76,-660)
  const offset=[P(65,0,0),P(0,65,0),P(0,0,70)][variant]
  const stage=(i,t)=>j>i?1:j===i?t:0
  function at(t){
   const pos=offset.clone().multiplyScalar(stage(0,t))
   const q=new T.Quaternion().slerp(eye(pos,near).q,stage(1,t))
   q.multiply(new T.Quaternion().setFromAxisAngle(forward,32*rad*stage(2,t)))
   return modeledCamera(pos,q)
  }
  const f=ease(u),cam=at(f),start=at(0),id=new T.Quaternion()
  numbers('看 R 的三行，试着转回去',(say,grid)=>{
   const cameraAxes=[P(1,0,0),P(0,-1,0),P(0,0,-1)].map(a=>a.applyQuaternion(cam.q))
   const t=cameraAxes.map(a=>-a.dot(cam.pos))
   const vec=a=>a.map(v=>n(v,2)).join(', ')
   say('R 是一张 3 × 3 的数表。每行写一根相机轴在世界里的方向。每列读下来，就成了 Rᵀ 的一行。最后一列是额外的平移 t，单位 mm。')
   grid([['相机轴','世界 X','世界 Y','世界 Z','t'],...cameraAxes.map((a,i)=>[['右','下','前'][i],...a.toArray().map(v=>n(v,2)),n(t[i],1)])])
   say('换回去时，把每个相机读数乘上它的轴方向，再相加。这三根轴互相垂直、长度都是 1，刚好能拼回原向量。取世界 X 分量时，读的就是表格的 X 列。三列依次拿来当行，这就是转置。')
   say('把相机光心 (0, 0, 0) 转回世界，先减 t，再用 Rᵀ。世界 X 就用第一列分别乘 −t 的三个数，再相加。')
   say('X ≈ '+cameraAxes.map((a,i)=>n(a.x,2)+'×('+n(-t[i],1)+')').join(' + ')+' ≈ '+mm(cam.pos.x))
   say('射线只需转方向。把相机方向乘 Rᵀ，射线从世界光心 C 出发。平移量不加在方向上。')
   say('世界里的光心 = ('+vec(cam.pos.toArray())+') mm。为便于读图，显示数字做了舍入。')
  })
  const local=cam.local(far),z=-local.z,uv=cam.pix(far)
  const wrong=modeledCamera(cam.local(P()),cam.inv),bad=wrong.pix(far)
  const nearUV=cam.pix(near),marks=[[near,Y],[far,A]]
  const plane=p=>cam.ray(p[0],p[1],122)
  rig(cam,A,{z:122,size:.88})
  ax(P(),id,49);ax(cam.pos,cam.q,63)
  if(cam.pos.length()>1){
   line([P(),cam.pos],W,.85,4)
   label(P(),'世界原点',W,-35,40)
  }
  label(cam.pos,'光心 C',A,-20,-41)
  const axis=cam.world(P(0,0,-z))
  line([cam.pos,axis],W,.8,6)
  const path=j<=2?samples(26,t=>at(f*t)):[]
  const h=sensor(0,'当前镜头','近点 u '+px(nearUV[0]),'金点近，蓝点远。白十字是光轴落点。')
  for(const [p,color] of marks){
   const center=faceCenter(p),v=cam.pix(p)
   block(center,color);dot(p,color,5);dot(plane(v),color,3.2)
   beam(cam.pos,p,color,.86)
   if(path.length){
    const trace=path.map(c=>c.pix(p))
    h.path(trace,color,2);h.dot(trace[0],color,4,false)
    line(trace.map(plane),color,.9)
   }
   outline(h,cam,center,color);h.dot(v,color,4)
  }
  label(near,'近点',Y,-25,-35)
  label(far,'远点',A,18,-27)
  if(j<3){
   // Show genuine arcs about the current optical axis, including the roll.
   if(j>0){
    const probe=j===1?P(0,0,-246):P(0,115,-185)
    const arc=path.map(c=>c.world(probe))
    line(arc,O,1);dot(arc.at(-1),O,4)
    line([j===1?cam.pos:cam.world(P(0,0,-185)),arc.at(-1)],O,.9)
   }
   const k=sensor(1,'本步前后','远点移动 '+px(gap(start.pix(far),uv)),
     '空圈标起点，橙线连到当前投影。')
   for(const [p,col] of marks){
    const a=start.pix(p),b=cam.pix(p)
    outline(k,start,faceCenter(p),N)
    k.path(path.map(c=>c.pix(p)),O,2);k.dot(a,W,5,false);k.dot(b,col,4)
    k.text(b,px(gap(a,b)),col,p===near?21:-21)
   }
   const look=cam.world(forward).sub(cam.pos)
   const action=[
    '光心沿世界 '+['X','Y','Z'][variant]+' 轴移动 '+mm(cam.pos.length())+'，两块方柱不动。',
    '水平转 '+sg(Math.atan2(look.x,-look.z)/rad)+'°，俯仰 '+sg(Math.asin(look.y)/rad)+'°。金点距主点 '+px(gap(nearUV,[C,D]))+'。',
    '相机顺时针滚转 '+n(32*f)+'°。远点距主点 '+px(gap(uv,[C,D]))+'，半径不变。'
   ][j]
   fields('近点本步移动',px(gap(start.pix(near),nearUV)),'远点本步移动',px(gap(start.pix(far),uv)),action)
  }else if(j===3){
   // Expand P - C in the moving camera basis. Positive image y points down.
   const across=cam.world(P(local.x,0,-z)),joints=[cam.pos,axis,across,far]
   const k=panel(1,'远点的相机坐标','单位 mm','先量向前的深度，再量向右、向下的偏移。',0,0,370,154)
   const dims=[['深度 Z',z,'#94bbff'],['向右 X',local.x,'#ff9293'],['向下 Y',-local.y,'#8aecba']]
   for(let i=0;i<3;i++){
    const [name,value,col]=dims[i],y=i*47-47,x=-16
    const a=joints[i],b=joints[i+1],t=ease(u,i/3,(i+1)/3)
    line([a,b],col,.72,5)
    if(t>0){
     travel(a,b,t,col,1.6)
     label(between(a,b,.5),name+' '+mm(value*t),col,i?14:-18,i===2?30:-26)
    }
    k.text([-68,y],name,col,0,'right')
    k.line([x-44,y],[x+120,y],N,1,true);k.line([x,y-7],[x,y+7],W)
    k.line([x,y],[x+value*t*.175,y],col,5)
    if(t>0)k.text([180,y],n(value*t),W,0,'right')
   }
   fields('远点横坐标 u',px(uv[0]),'远点纵坐标 v',px(uv[1]),
    '用远点减去光心，再沿镜头三根轴读数。投影时，X 和 Y 都要除以深度 '+mm(z)+'。')
  }else{
   rig(wrong,O,{ghost:true,z:122,size:.88})
   line([cam.pos,wrong.pos],O,.8,6)
   const end=travel(wrong.pos,far,f,O,1.4)
   label(wrong.pos,'把逆变换当位姿',O,19,42)
   if(f>.25)dot(wrong.ray(bad[0],bad[1],122),O,4)
   const k=sensor(1,'变换方向用反','远点误差 '+px(gap(uv,bad)),'蓝色为正确投影，橙虚线为错误投影。')
   for(const [p] of marks){
    outline(k,cam,faceCenter(p),A);outline(k,wrong,faceCenter(p),O)
    const a=cam.pix(p),b=wrong.pix(p)
    k.dot(a,A,3);k.line(a,b,R,2);k.dot(lerp(a,b,f),Y,3);k.dot(b,O,5,false)
   }
   if(end.distanceTo(far)>15)line([end,far],O,.7,5)
   fields('近点投影误差',px(gap(nearUV,wrong.pix(near))),'远点投影误差',px(gap(uv,bad)),
    '世界到相机的平移列 t = −RC。橙色镜头在绘图坐标中把位姿变换方向用反了。')
  }
  insideCamera(cam,'真实镜头 · 两块方柱固定')
  setViews(P(18,25,-315),1120,j===3?axis:cam.pos,[.96,.42,.53],506,[.51,.24,1])
  return [
   ['相机向右走，两个点都向左跑。近点跑得更远。','相机抬高，两点都下移，近点下移得更多。','相机后退，两点都向主点靠拢，方柱也变小。'][variant],
   '光心停住，镜头转向金点。金点逐渐对准白十字。',
   '绕光轴滚转，中心金点不动，蓝点绕它画弧。',
   '沿相机的新坐标轴分解同一条视线，得到远点坐标。',
   '把反方向的变换当位姿，橙色镜头看到的两个点都偏了。'
  ][j]
 }
}

// Pixel edges are at half integers. Resampling changes the tick spacing on
// the original image plane, never the angular extent of the retained rays.
const optics2={
 steps:['投到像面','裁掉左上','重排像素','还原方向','投回棋盘'],
 variants:['裁后缩小','只压横向','漏减裁边','忽略畸变'],
 draw({j,u,variant,s,fields,math,numbers}){
  const cam=eye(P(),null,0,s.f),z=188,target=P(240,-180,-500)
  const coeff=[-.22,.035,-.0175],f=ease(u)
  const L=2*Math.round((s.crop||160)/2*(j===0?0:j===1?f:1)),H=L/2
  const sx=1-.5*(j<2?0:j===2?f:1),sy=variant===1?1:sx
  const w=(768-L)*sx,h=(576-H)*sy,fx=cam.f*sx,fy=cam.fy*sy
  const roi=([x,y])=>[(x-L+.5)*sx-.5,(y-H+.5)*sy-.5]
  const [cx,cy]=roi([C,D])
  if(j===1)math('横向主点随左边界移动　'+C+' − '+L+' = '+n(C-L,1)+' px')
  if(j===2){
   math('主点 ≈ ('+n(C-L,1)+' + ½) × '+n(sx,3)+' − ½ ≈ '+n(cx,2)+' px')
  }
  const wrong=variant===2&&j>=3,skip=variant===3&&j>=3
  const ox=wrong?cx+sx*L:cx,oy=wrong?cy+sy*H:cy
  const fov=(Math.atan((cx+.5)/fx)+Math.atan((w-cx-.5)/fx))/rad
  const plane=([x,y])=>cam.ray(x,y,z),raw=([x,y])=>[C+cam.f*x,D+cam.fy*y]
  function project(p){
   const ideal=cam.pix(p),xy=[(ideal[0]-C)/cam.f,(ideal[1]-D)/cam.fy]
   return {ideal,sensed:raw(warp(...xy,...coeff))}
  }
  const {ideal,sensed}=project(target),m=roi(sensed)
  const progress=j<3?0:j===3?ease(u,.15,.94):1
  function invert([x,y]){
   const xd=(x-ox)/fx,yd=(y-oy)/fy,trace=[]
   if(skip||j<3)return {xd,yd,k:0,curr:[xd,yd],ok:true}
   const solution=unwarp(xd,yd,...coeff,trace)
   const pass=progress*(trace.length-1),k=Math.floor(pass)
   const curr=lerp(trace[k],trace[Math.min(k+1,trace.length-1)],pass-k)
   return {xd,yd,k,curr,ok:!!solution}
  }
  const {xd,yd,k,curr,ok}=invert(m)
  if(j>=3&&!skip)numbers('怎样把弯曲的像点还原？',(say,grid)=>{
   const trace=[]
   unwarp(xd,yd,...coeff,trace)
   say('先把有畸变的方向当作猜测。让猜测经过镜头模型，看它离实测像素多远。根据水平、竖直各动一点产生的变化，反算一次修正，再重复。')
   grid([['猜测','方向 x','方向 y','偏差 px'],...trace.map(([x,y],i)=>{
    const [a,b]=warp(x,y,...coeff)
    return [String(i),n(x,4),n(y,4),n(Math.hypot((a-xd)*fx,(b-yd)*fy),4)]
   })])
   if(trace.length>1){
    const [x,y]=trace[0],[a,b]=warp(x,y,...coeff)
    const [xx,xy,yy]=warpJacobian(x,y,...coeff)
    const dx=trace[1][0]-x,dy=trace[1][1]-y
    say('看第一步。猜测和目标的差按水平方向、竖直方向分开算。把 x 或 y 单独增加一点，量出成像变化率，用它近似这一步。')
    const equation=(a,b,r)=>n(a,4)+' Δx + ('+n(b,4)+') Δy ≈ '+n(r,5)
    say(equation(xx,xy,xd-a)+'\n'+equation(xy,yy,yd-b))
    say('解两条一次方程得 Δx ≈ '+n(dx,5)+'，Δy ≈ '+n(dy,5)+'。加回猜测得到 ('+n(x+dx,4)+', '+n(y+dy,4)+')，再算一次。')
   }
   say(wrong?'像素偏差很小，主点却用错了。把射线投回棋盘才能查出方向错了。':'表里是各步算完的结果，动画在这些位置之间插值。x 和 y 是横向、纵向位移除以深度。')
  })
  const restored=raw(curr),hit=cam.ray(...restored,500)
  const point=plane(ideal),image=plane(sensed),back=plane(restored)
  const rows=board(500).map(row=>row.map(project)),correctedRows=[]
  const inside=([x,y],w,h)=>x>=-.5&&x<=w-.5&&y>=-.5&&y<=h-.5
  rig(cam,A,{z});dot(target,Y,8);label(target,'固定标记',Y,14,31)
  const frame=[[L-.5,H-.5],[767.5,H-.5],[767.5,575.5],[L-.5,575.5]].map(plane)
  for(let i=0;i<4;i++){
   beam(frame[i],frame[(i+1)%4],Y,1.15)
   line([cam.pos,frame[i]],Y,.62,5)
  }
  label(frame[0],'保留区域',Y,-18,-32)
  label(frame[1],'针孔水平视场 '+n(fov)+'°',W,13,-28)
  line([cam.pos,target],A,.96,6)
  for(const row of rows){
   const points=row.filter(p=>inside(roi(p.sensed),w,h))
   if(points.length>1)line(points.map(p=>plane(p.sensed)),O,.88)
   if(j<3||skip)continue
   // Correct retained samples only. A failed solve splits the curve.
   let run=[]
   const flush=()=>{
    if(run.length>1){
     line(run.map(xy=>plane(raw(xy))),A,.94)
     correctedRows.push(run)
    }
    run=[]
   }
   for(const p of row){
    const pos=roi(p.sensed)
    if(inside(pos,w,h)){
     const inv=invert(pos)
     if(inv.ok&&inside(raw(inv.curr),768,576)){run.push(inv.curr);continue}
    }
    flush()
   }
   flush()
  }
  if(j===0){
   travel(target,point,ease(u,0,.64),Y,1.35)
   if(u>=.64)travel(point,image,ease(u,.64,1),O,1.6)
  }
  dot(point,A,3.7);dot(image,O,3)
  if(j>=2){
   // Tick marks are 48 *output* pixels apart, even for asymmetric scaling.
   for(let x=0;x<w;x+=48){
    const a=L-.5+x/sx
    beam(plane([a,575.5]),plane([a,575.5-15/sy]),W,.74)
   }
   for(let y=0;y<h;y+=48){
    const b=H-.5+y/sy
    beam(plane([767.5,b]),plane([767.5-15/sx,b]),W,.74)
   }
   label(frame[2],'白刻度间隔 48 px',W,13,30)
  }
  if(j>=3){
   const tint=wrong||skip?R:Y
   travel(cam.pos,back,j===3?ease(u,0,.52):1,tint,1.28)
   if(j===4){
    travel(back,hit,f,tint,1.55)
    if(f>.97){
     beam(hit,target,R,1.5)
     label(hit,hit.distanceTo(target)<.001?'回到标记':'落点偏了 '+mm(hit.distanceTo(target)),tint,-15,-38)
    }
   }
  }
  const a=panel(0,'原始成像','左裁 '+px(L,0),'蓝线是理想投影，橙线是畸变成像，金框是保留区。')
  a.clip()
  for(const row of rows){
   a.path(row.map(p=>p.ideal),A,1.1);a.path(row.map(p=>p.sensed),O,1.35)
  }
  if(L){
   a.rect(-.5,-.5,L-.5,575.5,N,.5,'#091826cf')
   a.rect(L-.5,-.5,767.5,H-.5,N,.5,'#091826cf')
  }
  a.rect(L-.5,H-.5,767.5,575.5,Y,2);a.cross([C,D],W)
  a.dot(ideal,A,3.5);a.dot(sensed,O,5,false)
  // Keep a constant ratio while resampling, then magnify the result
  // to make the small offsets of the Newton iterations legible.
  const zoom=j<3?0:j===3?ease(u,0,.36):1
  const b=panel(1,j<3?'输出图像':'放大回算',n(w,0)+' × '+px(h,0),
   wrong?'白十字是真主点，红叉漏掉了裁剪平移。':j>=3?
    (skip?'蓝线是理想位置，橙线仍有畸变。':'蓝线是逐次回算的位置，橙线是原始成像。'):
    '白十字为主点 ('+n(cx,2)+', '+n(cy,2)+') px。',C,D,mix(768,w,zoom),mix(576,h,zoom))
  const place=([x,y])=>[x+(768-w)/2,y+(576-h)/2],edge=place([-.5,-.5])
  b.rect(...edge,...place([w-.5,h-.5]),Y,1.7)
  const [bx,by]=b.xy(edge)
  b.g.beginPath();b.g.rect(bx,by,b.s*w,b.s*h);b.g.clip()
  for(const row of rows){
   b.path(row.map(p=>place(roi(p.sensed))),O,1.25)
   if(skip)b.path(row.map(p=>place(roi(p.ideal))),A,1.15,null,true)
  }
  for(const row of correctedRows)b.path(row.map(([x,y])=>place([fx*x+ox,fy*y+oy])),A,1.3)
  b.cross(place([cx,cy]),W,5);b.dot(place(m),O,4.8,false)
  if(j>=3){
   if(wrong)b.cross(place([ox,oy]),R,6)
   const q=place([fx*curr[0]+ox,fy*curr[1]+oy])
   b.line(place(m),q,Y,2);b.dot(q,Y,3);b.dot(place(roi(ideal)),A,4,false)
  }
  if(j<3){
   fields('输出 fx / fy',n(fx,0)+' / '+px(fy,0),'针孔水平视场角',n(fov,2)+'°',[
    '归一化坐标经径向和切向畸变后，橙点比理想蓝点偏了 '+px(gap(ideal,sensed))+'。',
    '左边去掉 '+px(L,0)+'，上边去掉 '+px(H,0)+'。主点随新原点平移，焦距不变。',
    '宽、高各乘 '+n(sx,2)+'、'+n(sy,2)+'。白刻度逐渐拉开，保留的视线范围不变。'
   ][j])
  }else{
   const residual=gap(warp(...curr,...coeff),[xd,yd])
   fields('使用的主点 u',px(ox,2),'棋盘落点误差',ok?mm(hit.distanceTo(target),2):'无解',
    wrong?'主点忘减裁掉的列、行。即使去畸变收敛，恢复的方向也会偏。':
    skip?'直接把畸变点当作理想像素，投回棋盘时会偏离标记。':
    '用新内参归一化，再迭代去畸变。已完成 '+k+' 次，归一化残差 '+n(residual,5)+'。')
  }
  if(j===2){
   // Same four surviving source cells. Measure from the fixed left edge,
   // then return to a coordinate whose first pixel centre is zero.
   const ruler=panel(0,'左边界放大','前 4 格','第一格中心是 0，左边界是 −½。',2,0,5.1,3.45)
   const row=(y,s,col)=>{
    for(let i=0;i<4*s-1e-7;i++){
     const x=i/s
     ruler.rect(x,y-.32,Math.min(4,x+1/s),y+.32,col,1.2)
     if(x+.5/s<=4)ruler.dot([x+.5/s,y],col,2.7)
    }
    ruler.text([0,y-.36],'−½',W,-9)
    ruler.text([.5/s,y-.36],'0',col,-9)
   }
   row(-.54,1,A);row(1.03,sx,O)
   ruler.line([0,-1],[0,1.4],Y,1.5)
   ruler.line([.5,-.54],[.5,1.03],Y,1.5,true)
   ruler.dot([.5,1.03],Y,3)
   ruler.text([3,1.03],n(.5*sx-.5,2),Y,-21)
  }
  insideCamera(cam,'原图视角 · 金框内送去缩放')
  setViews(P(0,0,-258),1300,j===4?target:P(0,0,-z),[.87,.37,.87],636,[.14,.09,1])
  return [
   '金点先投到理想蓝点，镜头畸变让实际落点偏到橙圈。',
   '从左边和上边裁掉图像，主点跟着换坐标，视场变窄。',
   '先加半格，从左边界量。按新格宽换算后，再减半格，从新中心编号。黄点是原来的第 0 格中心。',
   wrong?'主点漏减裁边，从红叉量出的方向就错了。':skip?'跳过去畸变，射线就按橙圈的方向出发。':'从新主点量偏移，除以焦距，再迭代还原理想方向。',
   wrong||skip?'射线偏离金点，回到同一块棋盘也会找错位置。':'沿还原后的方向投回棋盘，射线恰好穿过金点。'
  ][j]
 }
}

// A fixed left pixel defines a family of 3-D hypotheses. Its right-image
// locus is constructed by projection, independently of the line F p_left.
const epipolar={
 steps:['转动右眼','拉出左射线','画出极线','选择匹配','射线求交'],
 variants:['同一点','沿线认错','偏离极线','只转不移'],
 draw({j,u,variant,s,fields}){
  const pure=variant===3,B=pure?0:(s.b||64)
  const f=ease(u),turn=j?1:f,Z=s.z||520
  const l=eye(P(-B/2,0,0)),r=eye(P(B/2,0,0),null,-11*turn)
  r.q.multiply(new T.Quaternion().setFromAxisAngle(forward,22*turn*rad))
  r.inv.copy(r.q).invert()
  const left=[C+56,D-64],at=z=>l.ray(...left,z),uv=z=>r.pix(at(z))
  const z0=158,z1=786,depth=pure&&j>=3?mix(Z,z0,j===3?f:1-f):Z
  const p=at(depth),center=faceCenter(p),v=r.pix(p),e=geometry(l,r,left)
  const rightPlane=a=>r.ray(a[0],a[1],138)
  const leftPlane=l.ray(...left,82)
  const progress=j===2?f:j>2?1:0
  // Interpolate in inverse depth so the nearest samples don't fly past.
  const zAt=t=>1/mix(1/z0,1/z1,t),probe=at(zAt(progress))
  const candidate=v.slice(0,2)
  if(e){
   const side=Math.sign(e.y)
   if(variant===1){candidate[0]-=48*side*e.y;candidate[1]+=48*side*e.x}
   if(variant===2){candidate[0]+=48*side*e.x;candidate[1]+=48*side*e.y}
  }
  const m=j===3?lerp(uv(z0),candidate,f):j===4?candidate:v
  const q=triangulate(l,r,left,m)
  const diff=e?e.x*m[0]+e.y*m[1]+e.z:0
  const gap3=q?q.i.distanceTo(q.j):null
  rig(l,A,{z:82,size:.75,ghost:pure});rig(r,O,{z:138,size:.75})
  block(center,A);dot(p,Y,5.6)
  label(p,'真值 '+mm(depth,0),Y,12,-29)
  beam(l.pos,r.pos,W,1.1)
  label(between(l.pos,r.pos,.5),pure?'光心重合':'基线 '+mm(B,0),W,-18,40)
  for(const [c,col] of [[l,A],[r,O]])line([c.pos,c.world(P(0,0,-236))],col,.7,5)
  dot(leftPlane,A,3.25);dot(rightPlane(v),Y,3.6)
  const a=sensor(0,'左眼固定','u '+px(left[0]),'蓝虚线标出金点所在行，左右两图的比例相同。')
  const b=sensor(1,'右眼成像',j<3?'行差 '+px(v[1]-left[1]):pure?'只有一个方向':'离线 '+px(Math.abs(diff)),
   j<2?'蓝虚线仍是左眼那一行，金点是右眼投影。':pure?'所有深度都投到同一个右眼像素。':'黄线是极线，金点是真投影，橙圈是候选。')
  for(const [h,c,x] of [[a,l,left],[b,r,v]]){
   h.line([0,left[1]],[767,left[1]],A,1.2,true)
   outline(h,c,center,A);h.dot(x,Y,3.7)
  }
  if(j===0){
   beam(l.pos,p,A,1);beam(r.pos,p,O,1)
   b.line([v[0],left[1]],v,R,2)
   label(rightPlane(v),'右眼转 '+n(-11*turn,0)+'°，滚转 '+n(22*turn,0)+'°',O,12,-39)
  }else if(j===1){
   line([r.pos,p],O,.85,5)
   const tip=travel(l.pos,at(z1),f,A,1.35)
   label(tip,'左眼深度 '+mm(f*z1,0),A,-18,-40)
   for(const z of [z0,210,295,420,600,z1])if(z<=f*z1)dot(at(z),A,3)
  }else{
   line([l.pos,at(z1)],A,1)
   const end=j===2?progress:1
   for(let i=0;i<=8;i++){
    if(i/8>end)break
    const z=zAt(i/8),x=uv(z)
    dot(at(z),A,2.8);b.dot(x,Y,2.4,false)
    if(!pure&&j===2)line([r.pos,at(z)],O,.47)
   }
   if(e){
    const onLine=x=>[x,-(e.x*x+e.z)/e.y]
    const extend=j===2?ease(u,.73,1):1
    const x0=mix(uv(z0)[0],-.5,extend),x1=mix(r.pix(probe)[0],767.5,extend)
    b.line(onLine(x0),onLine(x1),Y,1.8)
    beam(rightPlane(onLine(x0)),rightPlane(onLine(x1)),Y,1.22)
    label(rightPlane(onLine(x1)),'右图极线',Y,20,-25)
   }
   if(j===2){
    const vProbe=r.pix(probe)
    beam(r.pos,probe,O,1.15);dot(probe,O,5);dot(rightPlane(vProbe),O,3.3)
    b.dot(vProbe,O,6,false)
    label(probe,'试探 '+mm(-probe.z,0),O,-20,32)
   }else if(pure){
    beam(r.pos,p,O,1.2)
    dot(at(z1),A,5);label(at(z1),'同像素 '+mm(z1,0),A,-16,35)
    b.dot(m,O,6.6,false)
   }else{
    b.dot(m,O,6.6,false);dot(rightPlane(m),O,3.8)
    if(Math.abs(diff)>.01)b.line(m,[m[0]-diff*e.x,m[1]-diff*e.y],R,2.5)
    if(j===3){
     const ray=r.ray(...m,Math.min(715,r.pix(p)[2]+110))
     beam(r.pos,ray,O,1.1);line([r.pos,p],Y,.8,5)
     label(rightPlane(m),'候选',O,12,35)
    }else if(q){
     line([l.pos,p,r.pos],Y,.9,5)
     travel(l.pos,q.i,ease(u,0,.76),A,1.25)
     travel(r.pos,q.j,ease(u,0,.76),O,1.25)
     if(u>.76){
      if(gap3>.01){
       beam(q.i,q.j,R,1.65);dot(q.i,A,4);dot(q.j,O,4)
       label(q.mid,'相隔 '+mm(gap3),R,-15,35)
      }else{
       dot(q.mid,variant?R:Y,5.5)
       label(q.mid,'求交 '+mm(-q.mid.z),variant?R:Y,-14,36)
      }
     }
    }else{
     // For a very short baseline, the closest points on the two infinite
     // lines can lie behind the cameras. Only their forward rays are valid.
     travel(l.pos,p,f,A,1.25)
     const end=travel(r.pos,r.ray(...m,r.pix(p)[2]),f,O,1.25)
     label(end,'前方无交点',R,18,38)
    }
   }
  }
  if(j<2){
   fields('原图横差',px(left[0]-v[0]),'原图行差',px(v[1]-left[1]),
    pure?'光心重合，横差来自转动。':'右眼的朝向会改变像素坐标，不能用原图横差直接换算深度。')
  }else if(j===2){
   const probeUV=r.pix(probe)
   fields('试探深度',mm(-probe.z),'右图横坐标',px(probeUV[0]),
    e?'逐个投影左射线上的点。它们到 F p左 给出的直线距离为 '+px(Math.abs(e.x*probeUV[0]+e.y*probeUV[1]+e.z),3)+'。':'两条视线共用光心，移动点也画不出一条极线。')
  }else{
   fields('候选到极线',e?px(Math.abs(diff),2):'无极线','求交深度',pure?'不可定':!q||gap3>.01?'无交点':mm(-q.mid.z),
    pure?'同一方向上的点，两幅图都分不出远近。':!q?'两射线没有前方交点。':
    gap3>.01?'两线最近也相隔 '+mm(gap3)+'，应拒绝该匹配。':
    '真值 '+mm(depth,0)+'，求交深度差 '+sg(-q.mid.z-depth)+' mm。极线只能筛掉一部分错配。')
  }
  insideCamera(r,'右眼视角 · 金点为真投影')
  setViews(P(0,42,-348),1190,rightPlane(j===2?r.pix(probe):m),[.88,.54,.43],408,[.39,.23,1])
  return [
   '只转右眼，右图金点就离开了左图的水平行。',
   '从左眼穿过这个像素，射线上每个位置都可能是金点。',
   pure?'沿射线移动试探点，右图也只得到一个像素。':'依次投到右图，左射线上的点连成一条极线。',
   ['右图沿极线搜索，橙圈逐渐套住真投影。','橙圈沿线停在另一个像素，点到线的距离仍为零。','橙圈离开极线，两条射线也随之错开。','光心重合，金点移近，两眼的像素都不变。'][variant],
   ['两条视线相交，交点给出金点的空间位置。','认错点也能相交。比较邻近图案或第三个视角，仍一样就保留两个候选。',q?'两条射线不相交，红线是它们之间的最短距离。':'最近点落在镜头后面，前方两条射线不相交。','金点退远，左右视线依旧重合，深度无法确定。'][variant]
  ][j]
 }
}

// Cache only the three synthetic data sets. No playback state, meshes or
// materials survive a draw. The two cameras move horizontally, so the row
// of a voxel's projection is the same in both frames.
const dataSets=new Map()
function cloudData(variant){
 if(dataSets.has(variant))return dataSets.get(variant)
 const params={x:0,blank:variant===1?96:0,assume:variant===2?76:baseline}
 const voxels=new Map()
 function capture(x){
  const frame=reconstruct(x,params,voxels)
  const rows=Array.from({length:ny},()=>({count:0,points:[]}))
  for(const {sum,count,show} of voxels.values()){
   const p=sum.clone().divideScalar(count)
   const row=rows[Math.round((frame.l.pix(p)[1]-V(0))/step)]
   row.count++
   if(show)row.points.push(p)
  }
  return {...frame,rows,size:voxels.size}
 }
 const first=capture(0),second=capture(-96)
 const data={...params,first,second}
 dataSets.set(variant,data)
 return data
}
function patchView(frame,i,row,shift,title){
 const {a,b}=frame
 const h=panel(0,'左右采样图',title,'金框在左图固定，橙框是右图同行的候选。',112,46,230,106)
 for(const [arr,offset,k,col] of [[a,0,i,Y],[b,116,i-shift,O]]){
  raster(h,arr,offset,0,t=>palette[t])
  const x=offset+k+.5,y=row+.5
  h.line([offset,y],[offset+nx,y],col,1.1,true)
  h.rect(x-2,y-2,x+2,y+2,col,1.8)
  h.line([x,y+2],[offset+54,68],col,1,true)
  const left=offset+39
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
   const u=left+10*(di+1),v=68+10*(dj+1)
   h.rect(u,v,u+10,v+10,'#152837',1,palette[arr[(row+dj)*nx+k+di]])
  }
  h.rect(left,68,left+30,98,col,1.4)
 }
}
function costView(costs,shift){
 const value=costs[shift-1],peak=Math.max(...costs)
 const k=panel(1,'3 × 3 亮度差','当前 '+value,'横轴为试移格数，柱越短越相似，金点表示差值为零。',120,50,240,118)
 k.line([8,88],[232,88],N,1)
 for(let i=0;i<costs.length;i++){
  const x=15+10*i,y=88-80*costs[i]/peak
  if(costs[i])k.line([x,88],[x,y],i+1===shift?O:A,4)
  else k.dot([x,y],Y,3.1)
  if(i+1===shift)k.dot([x,y],O,5.4,false)
  if([1,8,16,22].includes(i+1))k.text([x,101],String(i+1),W)
 }
}
function surface(x,z,w,h,col){
 const rect=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>P(x+i*w,j*h,-z))
 line(rect,col,.94,6);return rect
}
const cloud={
 steps:['谁被挡住','逐格试移','筛掉错配','逐行还原','移机再拍'],
 variants:['遮挡边缘','白色竖带','基线估大'],
 draw({j,u,variant,fields}){
  const {first,second,assume,blank}=cloudData(variant)
  const wrong=assume!==baseline,row=30,good=38,problem=blank?58:31
  const i=j===1||j===3?good:problem
  const index=row*nx+i,valid=first.d[index]
  const point=(col,z)=>first.l.ray(U(col),V(row),z)
  const trueZ=blank||i===good?320:640,p=point(i,trueZ)
  const shift=Math.round(fx*baseline/(trueZ*step))
  const move=j===4?ease(u,0,.35):0
  const l=cloudEye(-96*move),r=cloudEye(baseline-96*move)
  const near=surface(0,320,80,64,O),far=surface(0,640,432,240,A)
  label(near[2],'前板 320 mm',O,17,-30);label(far[3],'后墙 640 mm',A,-16,-26)
  rig(l,A,{plane:false,size:.75});rig(r,O,{plane:false,size:.75})
  beam(l.pos,r.pos,W,1.2);label(l.pos,'真实基线 64 mm',W,-15,34)
  if(blank){
   for(const [z,h] of [[320,64],[640,240]]){
    surface(0,z,blank/2,h,W)
    if(j<3)block(P(0,0,-z-.5),W,true,[blank,h*2,1])
   }
  }
  if(j<3){
   block(P(0,0,-320.6),O,true,[160,128,1])
   block(P(0,0,-640.6),A,true,[864,480,1])
   // Sparse surface texture, distinct from the later matched point cloud.
   for(let a=3;a<nx;a+=6)for(let b=3;b<ny;b+=6){
    const q=l.ray(U(a),V(b),320),z=Math.abs(q.x)<80&&Math.abs(q.y)<64?320:640
    const value=first.a[b*nx+a]
    dot(l.ray(U(a),V(b),z),value>235?W:value>133?N:'#355368',z===320?2.6:3.9)
   }
   dot(p,Y,6)
   if(j===0){
    const hit=r.ray(U(i-shift),V(row),320)
    line([l.pos,p],A,.8,5);line([r.pos,hit],O,.8,5)
    travel(l.pos,p,ease(u,0,.48),A,1.25)
    if(u>=.45)travel(r.pos,hit,ease(u,.45,.88),O,1.35)
    if(!blank){
     line([hit,p],R,1,6);dot(hit,R,5.5)
     label(hit,'右眼在这里被挡住',R,14,32)
    }
    label(p,blank?'两眼都看到纯白':'左眼看到的墙点',Y,18,-30)
    patchView(first,i,row,shift,'按真值对照')
    const k=panel(1,'俯视剖面',blank?'缺纹理':'单眼可见','蓝线来自左眼，橙线来自右眼。',0,330,690,738)
    const top=a=>[a.x,-a.z]
    k.line([-320,640],[320,640],A,3);k.line([-80,320],[80,320],O,5)
    if(blank)k.line([-blank/2,320],[blank/2,320],W,5)
    k.line(top(l.pos),top(between(l.pos,p,ease(u,0,.48))),A,2)
    if(u>.45)k.line(top(r.pos),top(between(r.pos,hit,ease(u,.45,.88))),O,2)
    if(!blank){k.line(top(hit),top(p),R,2,true);k.dot(top(hit),R,4)}
    k.dot(top(p),Y,4);k.dot(top(l.pos),A,4);k.dot(top(r.pos),O,4)
    fields('左眼看到的深度',mm(trueZ,0),'右眼先碰到',mm(-hit.z,0),blank?
     '两眼都拍到了前板，但小块内的亮度相同，无法判断哪一格才是对应点。':
     '按墙点的真实位置反查右图，这个像素拍到的是前板。')
   }else{
    const costs=Array.from({length:22},(_,k)=>patchCost(first.a,first.b,index,-k-1))
    const trial=Math.round(u<.8?mix(1,22,u/.8):mix(22,valid||shift,ease(u,.8,1)))
    const best=Math.min(...costs),ties=costs.filter(v=>v===best).length
    const hit=r.ray(U(i-trial),V(row),320)
    const endpoint=Math.abs(hit.x)<80?hit:r.ray(U(i-trial),V(row),640)
    beam(l.pos,p,A,1.2);beam(r.pos,endpoint,O,1.25);dot(endpoint,O,5.6)
    line([r.pos,p],Y,.84,6)
    label(p,'左图样本',Y,-16,-30);label(endpoint,'向左试移 '+trial+' 格',O,18,35)
    patchView(first,i,row,trial,'试移 '+trial+' 格')
    costView(costs,trial)
    fields('当前试移',px(trial*step,0),'通过双向检查',valid?px(valid*step,0):'留空',
     '最小亮度差 '+best+'，有 '+ties+' 个候选达到。'+
     (valid?'正反匹配一致。每格 '+step+' px，视差为 '+px(valid*step,0)+'。':blank?'横向没有纹理，不能选其中任意一个。':'没有完全相同的纹理块，右眼看不到这个墙点。'))
   }
  }else{
   const secondPhase=j===4&&move===1,frame=secondPhase?second:first
   const rows=Math.floor(ny*(j===3?ease(u,.16,.96):ease(u,.35,.96)))
   let count=0
   for(let y=0;y<ny;y++){
    const source=j===3?(y<rows?first:null):(y<rows?second:first)
    if(!source)continue
    const band=source.rows[y]
    count+=band.count
    for(const q of band.points)dot(q,-q.z<450?O:A,-q.z<450?4:4.8)
   }
   if(rows<ny&&(j===3||secondPhase)){
    const scanner=frame.l,y=V(rows)
    line([scanner.ray(U(0),y,assume*10),scanner.ray(U(nx-1),y,assume*10)],Y,.9)
    for(const x of [U(0),U(nx-1)])line([scanner.pos,scanner.ray(x,y,assume*10)],Y,.5,6)
   }
   if(j===4){
    for(const c of [first.l,first.r])rig(c,N,{plane:false,size:.75,ghost:true})
    line([first.l.pos,l.pos],W,1,5)
    label(first.r.pos,'首帧机位',N,12,37)
   }
   // Moving 96 mm corresponds to 12 or 24 samples at the two depths.
   const projected=frame.l.pix(p),col=Math.round((projected[0]-U(0))/step)
   const d=frame.d[row*nx+col]
   const estimate=d?frame.l.ray(U(col),V(row),fx*assume/(d*step)):null
   const accepted=estimate&&(j===3||rows>row)
   dot(p,Y,5.4)
   if(accepted){
    const t=j===3?ease(u,0,.35):1
    travel(frame.l.pos,estimate,t,Y,1.2)
    const assumed=frame.l.pos.clone().addScaledVector(right,assume)
    if(wrong){beam(frame.r.pos,assumed,R,1.4);dot(assumed,R,4)}
    travel(assumed,estimate,t,wrong?R:Y,1.2)
    label(estimate,'估计 '+mm(-estimate.z,0),wrong?R:Y,16,29)
    if(wrong){line([estimate,p],R,1,5);label(p,'真实位置',Y,-16,-33)}
   }else label(p,blank?'仍在白带内':'首帧缺测',Y,16,32)
   const who=secondPhase?'第二帧':'第一帧'
   const a=panel(0,who+' · 左图','采样间距 '+px(step,0),'金圈是所查样本，黄线标出正在还原的行。',nx/2,ny/2,nx,ny)
   const k=panel(1,who+' · 深度','有效 '+n(frame.valid/frame.d.length*100)+'%',
    '橙色 '+mm(assume*5,0)+'，蓝色 '+mm(assume*10,0)+'，深色为缺测。',nx/2,ny/2,nx,ny)
   raster(a,frame.a,0,0,t=>palette[t])
   raster(k,frame.d,0,0,t=>!t?'#112637':fx*assume/(step*t)<450?O:A)
   for(const h of [a,k]){
    if(j===3||secondPhase){
     if(h===k&&rows<ny)h.rect(0,rows,nx,ny,'#102435',.5,'#071725d9')
     h.line([0,rows],[nx,rows],Y,1.5)
    }
    h.dot([col+.5,row+.5],h===a?Y:W,5.3,false)
   }
   const example=estimate?'视差 '+px(d*step,0)+'，深度 '+mm(-estimate.z,0)+'。':'该点无有效视差。'
   if(j===3)fields('样本深度',mm(-estimate.z,0),'已还原',count+' 格',
    '480 px × '+mm(assume,0)+' ÷ '+px(d*step,0)+' = '+mm(-estimate.z,0)+'。'+
    (wrong?'把基线估大，整片点云向后偏。':'按这个深度把左图像素放回视线上，三维图抽样显示。'))
   else fields('两眼左移',mm(-l.pos.x,0),'融合后新增',(count-first.size)+' 格',example+
    (wrong?'基线估大了 '+n((assume/baseline-1)*100,2)+'%，新格子也可能来自错位。':blank?'白带里的样本仍缺纹理。':'两帧用已知机位对齐，同一 4 mm 格中的点取平均。'))
  }
  insideCamera(l,'左眼视角 · 虚线框为真实表面')
  setViews(P(0,0,-398),1580,p,[.84,.53,.77],507,[.4,.21,1])
  return [
   blank?'白带在两眼都可见，可是相邻像素长得一样。':'左眼能看见金点，右眼的同一条视线被前板截住。',
   '取一块有纹理的前板，沿右图同行试移，累加九格亮度差。',
   blank?'白带有多个零差值候选，无法唯一匹配，只能留空。':'墙点被挡住，试遍候选也找不到同一块纹理。',
   wrong?'基线用大了，相同视差算出更大的深度，点云落到框后。':'用焦距乘基线再除以视差，逐行把像素放回空间。',
   blank?'换机位能绕过遮挡，白带仍缺少可匹配的纹理。':wrong?'两帧用错尺度，重叠的表面也会错位，格子多未必更准。':'双目向左移，绕开遮挡。新视角补回原来看不到的墙点。'
  ][j]
 }
}
export const films={extrinsic,optics2,epipolar,cloud}
