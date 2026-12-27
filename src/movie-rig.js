import {P,A,O,Y,N,W,B,dot,line,beam,label,n,sg} from './scene.js'
import {sceneRig,motion,channels,take,ring} from './six-views.js'
const smooth=x=>.5-.5*Math.cos(x*Math.PI)
const markAt=p=>P(0,26.3,0).applyQuaternion(p.q).add(p.center)
const sample=(j,u,times)=>times[j]+(times[j+1]-times[j])*u
const rig={
 steps:['靠近','捏住抬起','横移转身','放下松开'],variants:['随手看','只看头显','跟踪桌角'],
 draw({s,j,u,variant:v,fields}){
  const phase=sample(j,u,[0,14,42,81,100]),cam=s.cam??(v===0?5:0)
  const m=sceneRig({...s,phase,cam}),{cams,pose,mark,hands}=m
  const pt=v===2?P(175,-90,-554):mark
  const show=cams.map(c=>m.visible(c,pt))
  const at0=motion(14,0),old=markAt(at0),anchor=v===2?pt:old
  const id=cam===2||cam===3?0:1,h=hands[id]
  const ref=pt.clone().sub(h.tx).applyQuaternion(h.txQ.clone().invert())
  // Reconstruct the same point at grip closure using the rigid hand-to-block transform.
  const local=pt.clone().sub(pose.center).applyQuaternion(pose.q.clone().invert())
  const err=local.distanceTo(anchor.clone().sub(at0.center).applyQuaternion(at0.q.clone().invert()))
  if(v===2){dot(pt,Y,6);label(pt,'桌面固定点',Y,-12,-23)}
  const points=Array.from({length:51},(_,k)=>markAt(motion(phase*k/50,0)))
  if(phase>14)line(points,A,1)
  for(let i=0;i<6;i++)if(show[i]==='可见'&&(i===cam||v===1&&i<2)){
   beam(cams[i].pos,pt,i===cam?Y:A,.96)
   dot(cams[i].pos.clone().lerp(pt,u),Y,4)
  }
  if(!s.clean){beam(h.tx,pt,O,.8);dot(pt,Y,3);label(pt,v===2?'桌面点':'方柱标记',Y,9,-28)}
  take(s,{...m,mark:pt,visibility:show},null,show)
  fields('相对世界的位移',n(pt.distanceTo(anchor))+' mm','相对方柱的位移',n(err)+' mm',channels[cam]+'里该点'+show[cam]+'。相对握紧时计算位移。此刻相对于手背 Tx 的位置为 ('+[ref.x,ref.y,ref.z].map(x=>n(x)).join(', ')+') mm。腕机视场和动作均为示意。')
  return v===2?['桌面点在世界里不动。先看从光心到桌面的视线。','手腕向上抬，桌面点却在腕机画面里向外移动。','用方柱做坐标系，静止的桌面点也有了位移。','同一时刻，固定头显看到的桌面点始终不动。'][j]:
   ['两手靠近时，方柱还在桌上。腕机先跟着手移动。','抓牢以后，手和方柱一起抬起。头显看见高度变化。',v===1?'头显留在原位。两眼中的顶标随方柱横移，再比较腕机。':'握持不变时，顶标在腕机里几乎不动，在头显里却划出弧线。','方柱停回桌面，手开始松开。腕机与顶标又有了相对运动。'][j]
 }
}
const scale={
 steps:['从同一解出发','整体放大','加一把尺','按比例还原'],variants:['只看 RGB','量两眼间距','量手背到指尖'],
 draw({j,u,variant:v,base,fields}){
  const e=smooth(u),k=j===0?1:j===1?1+.20*e:j===2?1.20:v?1.20-.20*e:1.20-.40*e
  const m=base({phase:j===0?17+33*e:50,metric:j>=2?v:0,ratio:k*100})
  const a=v===2?m.hands[1].tx:m.cams[0].pos,b=v===2?m.hands[1].rx[1]:m.cams[1].pos
  const len=a.distanceTo(b),p=m.head.pos,unit=q=>q.clone().sub(p).multiplyScalar(k).add(p),q=unit(a),r=unit(b)
  if(j>=2&&v){
   const l=j===2?e:1
   beam(a,a.clone().lerp(b,l),A,1.8);dot(a,A,4);dot(b,A,4)
   beam(q,q.clone().lerp(r,l),O,1.2);label(a.clone().lerp(b,.5),'已知 '+n(len,2)+' mm',A,-33,-53)
   if(j===3)fields('候选长度',n(len*k,2)+' mm','还需乘以',n(len/(len*k),3),'在整体等比缩放的候选中，用实测长度除以模型长度，乘回所有相机间距和坐标。这里的实测值取自模拟参考场景。')
  }
  return ['以两眼中点为原点，先看蓝色参考物和六个镜头。','物体放大 20%，相机间距也放大 20%。宽和深一除，比例没变。',['没有一段已知长度，画面无法决定图中的一单位是几毫米。','把双目间距固定，射线起点不能再跟着缩放，画面出现偏差。','手背到接收器的毫米读数独立于照片。候选把这段也拉长了。'][v],v?'用已知长度除以候选长度，按这个比例缩回去。':'再从放大改成缩小，六路投影仍一样。更多无尺度的照片也没用。'][j]
 }
}
const emf={
 steps:['从手背出发','找到接收器','走到指腹','检查接触'],variants:['指腹偏外','手腕偏移','手腕转偏'],
 draw({base,j,u,variant:v,math}){
  const k=smooth(u),a=j<2?0:j===2?k:v===0?1:1-k
  const {base:origin,estTx,estRx,estTip,ref}=base({phase:50,dx:v===1?18*a:0,turn:v===2?7*a:0,pad:v===0?10*a:0})
  if(v===0&&j>=2)math('从方柱右端面向外量　+'+n(10*a,2)+' mm 留缝，负值才是穿入。')
  const p=[origin,estTx,estRx,estTip,ref]
  const from=j===0?P(0,259,24):p[j],to=p[j+1]
  beam(from,from.clone().lerp(to,k),Y,1.65);dot(from.clone().lerp(to,k),Y,5)
  if(j===3)label(estTip.clone().lerp(ref,.5),'差 '+n(ref.distanceTo(estTip))+' mm',Y,24,-52)
  return ['先把腕部追踪结果换到世界系，再用安装关系找到手背发射器 Tx。','从 Tx 出发，沿它报告的相对位移走到食指接收器 Rx。',['从接收器向方柱找指腹。少往里走，估计的指腹就停在端面外。','手腕偏了，发射器、接收器、指腹一起平移。','手腕转偏，距转轴越远的指尖，走过的弧就越长。'][v],v?'用外部观测纠正腕位，接收器与指腹一起回到参考位置。':'接收器一直没动。推算的指腹向外偏了 10 mm，单看接收器发现不了。'][j]
 }
}
export const films={rig,scale,emf}
