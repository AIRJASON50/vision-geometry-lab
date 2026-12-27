import {P,A,O,Y,N,W,eye,rig,level,box,dot,label,line,beam,n,sg,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'
import {clockExperiment} from './handeye.js'
const ease=x=>.5-.5*Math.cos(Math.PI*x)
const sync={
 steps:['向右推','到达最右再折返','向左拉','再对齐'],variants:['慢 40 ms','快 40 ms','原地不动'],
 draw({base,j,u,variant:v,math}){
  const a=[-.45,.4,.60,1.45,2],angle=(a[j]+u*(a[j+1]-a[j]))*Math.PI
  const dt=(v===1?-40:40)*(j===3?1-ease(u):1),clock=angle/5
  const x=v===2?0:100*Math.sin(angle),y=v===2?0:100*Math.sin(angle-5*dt/1000)
  base({paused:v!==2,speed:0,dt},clock)
  math('手 '+sg(y,2)+' − 物体 ('+sg(x,2)+') ≈ '+sg(y-x,2)+' mm　时差 '+sg(dt,1)+' ms')
  // Two synchronized rulers let the direction of a timing error reverse with velocity.
  for(let [i,c,q] of [[0,A,x],[1,O,y]]){
   let a=P(q+50.2,57-23*i,-520)
   line([P(-49.8,a.y,-520),P(150.2,a.y,-520)],c,.9,6);dot(a,c,4)
   line([a,P(a.x,-39,-520)],c,.72,3)
  }
  beam(P(x+50.2,57,-520),P(y+50.2,34,-520),Y,1)
  if(v===2)return j<3?'手物都不动。两个时刻读到的位置始终相同。':'改了时间戳，画面仍不变。静态片段无法测出延迟。'
  return [v?'记录取到稍后的手，指尖走在接触面前面。':'记录中的手取自稍早时刻，方柱已经向右推过了它。','换向处速度接近零。即使时间差没变，位置差也缩小了。','运动方向反转，同一个时间差让间隙和穿入互换。',u<1?'时差正在缩小。点右箭头到终点，检查是否归零。':'时差归零，指尖和表面重新重合。'][j]
 }
}
const clockfit={
 steps:['比较两条轨迹','逐个试延迟','看最低点','反向验证'],variants:['停住再折返','全程匀速','记录提前'],
 draw({base,j,u,variant:v,fields}){
  const cfg={turn:v!==1,lag:v===2?-30:40,shift:12}
  const run=clockExperiment({...cfg,probe:0}),best=run.best?.x??0
  const probe=Math.round([0,-80+160*u,80+(best-80)*ease(u),best][j])
  const cur=clockExperiment({...cfg,probe})
  base({...cfg,probe})
  const rows=j===3?cur.test:cur.fit,row=rows[Math.round(u*50)],z=(j===3?-440:-114)-row.t*.235
  const p=P(row.obs,-56,z),q=P(row.pred,-56,z)
  dot(p,A,6);dot(q,O,4);beam(p,q,Y,1.8)
  fields(j===3?'反向检验误差':'当前试算延迟',j===3?n(cur.trial.check,2)+' mm':sg(probe,0)+' ms',j===2&&!run.best?'同样好的延迟':'拟合出的平移',j===2&&!run.best?'整段范围':sg(cur.trial.shift,1)+' mm','每试一次延迟，将对应时刻的位置差取平均，得到最优常量平移。拟合误差 '+n(cur.trial.cost,2)+' mm，反向检验 '+n(cur.trial.check,2)+' mm。'+(run.best?'最低点位于 '+sg(best,0)+' ms。':'只用匀速段无法区分延迟和安装偏移。'))
  return ['蓝点是记录，橙圈是预测。沿轨迹从前往后走一秒。','每换一个延迟，就用平均位置差补平移。看剩下的误差。',run.best?'停车后再折返，时间差造成的偏移会换方向，只有谷底能同时对齐。':'匀速时，错过的距离永远一样。每个延迟都能靠平移抵消。',run.best?'冻结刚才的两个数，在反方向的轨迹上再算一次。':'任取同样好的零延迟，拟合误差为零。换方向后就露出了偏差。'][j]
 }
}
const rolling={
 steps:['打开第一行','逐行曝光','拼成画面','比较两端'],variants:['逐行扫描','整帧同时','长曝光','整体延迟'],
 draw({j,u,variant:v,fields}){
  const c=eye(),z=360,f=c.f,H=150,half=12,top=c.pix(P(0,H,-z))[1],bottom=575-top,clock=v===0?36:0,exp=v===2?28:1,lag=v===3?15:0
  const x=t=>1.55*t,T=y=>lag+clock*(y/575-.5),row=y=>top+(bottom-top)*y
  const t=v===0?(j===0?.13*u:j===1?.13+.87*u:1):(j===0?u:1)
  const a=T(row(t)),sensor=110,tip=P(x(a),H-2*H*t,-z)
  rig(c,A,{z:sensor});box(level,P(x(a),0,-z-3),half*2,H*2,6,'#3aabc0')
  label(P(x(a),H,-z),'竖直的杆',A,15,-37);label(P(),'相机',W,-20,28)
  const h=panel(0,'芯片记录','已读杆身 '+n(t*100,0)+'%','同一行内，亮度按曝光期间的占用时间累积。',383.5,287.5,465,492)
  const l=panel(1,'各行的曝光时间','首末行相隔 '+n(clock,0)+' ms','每条短线是一行的曝光区间。横轴为时间。',0,0,75,36)
  h.grid();l.grid();l.line([0,-15],[0,15],N,1,true)
  for(let k of [-20,0,20])l.text([k,16],k+' ms',W)
  // Exact occupancy of each sampled column for a translating rectangular bar.
  const slices=72,ww=half*f/z,mid=y=>383.5+x(T(y))*f/z,blur=x(exp)*f/z
  const p=y=>c.ray(mid(y),y,sensor-.8)
  const cut=v===0?t:j===0?u:1
  for(let i=0;i<slices;i++){
   const y=row((i+.5)/slices),ts=T(y)
   if(i%4===0)l.line([ts-exp/2,28*(i/slices-.5)],[ts+exp/2,28*(i/slices-.5)],i/slices>cut?N:O,2.8)
   if(i/slices>cut)continue
   const a=row(i/slices),b=row((i+1)/slices),center=mid(y)
   for(let uu=Math.floor(center-ww-blur/2);uu<=center+ww+blur/2;uu+=1.5){
    const f=Math.max(0,Math.min(uu+ww,center+blur/2)-Math.max(uu-ww,center-blur/2))/blur
    if(f>0)h.line([uu,a],[uu,b],'rgba(75,218,244,'+f+')',Math.max(.78,h.s*1.7))
   }
   if(i%3===0){
    const q=p(y),axis=P((center-383.5)*z/f,H-2*H*(i+.5)/slices,-z+2)
    beam(q.clone().add(P(-ww*sensor/f,0,0)),q.clone().add(P(ww*sensor/f,0,0)),O,.68)
    dot(axis,O,1.92)
   }
  }
  if(j<2){
   const at=v===0?t:cut,src=v===0?tip:P(x(a),H-2*H*at,-z)
   beam(P(),src,Y,.8);dot(p(row(at)),Y,2.6)
   line([P(-70,src.y,-z+1),P(70,src.y,-z+1)],Y,.98)
   h.line([258,row(at)],[510,row(at)],Y,1.5)
  }
  if(j>=2){
   const d=j===2?ease(u):1
   line([p(top),p(row(d))],Y,1)
   h.line([mid(top),top],[mid(row(d)),row(d)],Y,1.7)
   h.line([383.5,top],[383.5,bottom],W,1,true)
   beam(P(x(T(top)),H,-z+4),P(x(T(bottom)),-H,-z+4),O,1.1)
   if(j===3){const b=P(x(T(bottom)),-H,-z+4);beam(b,b.clone().setX(b.x+(x(T(top))-b.x)*u),Y,1.4)}
  }
  fields('杆底相对杆顶',sg(mid(bottom)-mid(top))+' px','一行内的运动',n(blur)+' px','速度 1.55 mm/ms。先算杆顶和杆底对应的曝光时间差，再乘速度和 f/Z。这里模拟逐行曝光与匀速横移，整帧曝光的逐行显示只表示读出次序。')
  insideCamera(c,'镜头视角');setViews(P(0,0,-199),744,P(0,0,-sensor),[.8,.27,1],298)
  return v===0?['直杆向右移动。最上面一行先记下杆顶的位置。','下方的行拍得晚，此时杆已往右走了一段。','把各行按原来行号排好，竖直的杆在照片里斜了。','杆顶和杆底没在同一时刻曝光，整帧平移无法拉直它。'][j]:[
    '所有行同时曝光。芯片仍可以逐行读出。',v===2?'这一行在曝光期间扫过多列，边界被平均成一条过渡带。':'读出顺序变了，各行记录的时刻仍相同。',v===3?'整幅图拍晚了，整根杆向右移，斜率不变。':'各行共享同一个曝光区间，杆底和杆顶的中心仍然对齐。',v===2?'曝光越长，边缘越糊。看上下两端，这根杆没有倾斜。':'同一时间偏差能平移整根杆，不能让上下端产生相对横移。'][j]
 }
}
export const films={'7':sync,clockfit,rolling}
