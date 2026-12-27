import {P,A,O,Y,N,W,F,B,eye,level,box,rig,beam,dot,label,line,n,setViews,insideCamera,sg} from './scene.js'
import {panel} from './plot.js'
const S=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(x,0)))
const C=383.5,D=287.5
const frame=(c,z)=>[[-.5,-.5],[767.5,-.5],[767.5,575.5],[-.5,575.5],[-.5,-.5]].map(([x,y])=>c.ray(x,y,z))
const ray={
 steps:['取一格','向外延长','换个距离','补一条约束'],variants:['只有像素','已知平面','焦距猜错'],
 draw({j,u,variant:v,fields,math}){
  const c=eye(),plane=140,e=S(u),uv=[533,179],k=v===2?1.22:1
  const g=eye(P(),null,0,F*k)
  const z=j===0?plane:j===1?plane+160*e:j===2?300+400*e:v?700-200*e:700-400*e
  const p=g.ray(...uv,z),b=g.ray(...uv,plane),ref=c.ray(...uv,500),cross=g.ray(...uv,500)
  math(j===0?'蓝框是正像，橙框是倒像。两框到光心等距。':
   j===1?'(水平坐标 533 − 主点 383.5) ÷ 焦距 '+n(g.f,1)+' ≈ '+n(p.x/z,3):
   '前进 '+n(z,1)+' mm，向右 '+n(p.x,1)+' mm，斜距 '+n(p.length(),1)+' mm')
  if(j===0){
   const rear=b.clone().negate()
   line(frame(g,plane).map(v=>v.negate()),O,.94)
   line([rear,b],Y,1.8)
   dot(rear,O,5);label(rear,'后方倒像',O,0,30)
   dot(rear.clone().lerp(b,e),Y,5)
  }
  rig(g,A,{z:plane});line([P(),P(0,0,-745)],N,.9,6)
  dot(b,Y,4);label(b,'像素中心',Y,25,-22);label(P(),'光心',A,-19,29)
  line(frame(g,plane),A,.72)
  beam(P(),p,Y,1);if(j!==0)dot(p,Y,6)
  if(j>=1){label(p,'Z = '+n(z,0)+' mm',Y,22,-26);line([p,P(0,0,-z)],O,.78,4)}
  if(j>=2){dot(g.ray(...uv,300),O,6);label(g.ray(...uv,300),'近点',O,6,28)}
  if(j===3){
   dot(g.ray(...uv,700),O,6);label(g.ray(...uv,700),'远点',O,19,29)
   if(v){
    for(let i=-3;i<=3;i++)for(let d of [0,1])line([-3,3].map(a=>cross.clone().add(P((d?a:i)*36,(d?i:a)*36,0))),A,.68)
    dot(cross,A,6);label(cross,'已知平面',A,-12,46)
    if(v===2){line([P(),ref],A,1,5);beam(ref,cross,O,1.8);dot(ref,A,5);label(ref,'实际落点',A,-15,-34)}
   }
  }
  const h=panel(0,'从镜头看','u = 533 · v = 179','蓝十字是主点。像素编号从 0 开始。')
  h.grid();h.rect(-.5,-.5,767.5,575.5,N);h.cross([C,D],A);h.line([C,D],uv,N,1,true);h.dot(uv,Y,4)
  if(j>=2)h.dot(g.pix(g.ray(...uv,300)),O,8,false)
  const f=panel(1,'沿光轴切开','Z = '+n(z,0)+' mm','前方虚像平面和芯片记录同一组方向。',365,-100,800,340)
  const r=pt=>[-pt.z,-Math.hypot(pt.x,pt.y)]
  f.line([0,0],[760,0],N,1,true);f.line([plane,-240],[plane,52],A,1.6);f.dot([0,0],W)
  f.line([0,0],r(g.ray(...uv,735)),N,1,true);f.line([0,0],r(p),Y,2);f.dot(r(b),Y);f.text([plane,42],'虚像平面',A)
  if(j>=2){let q=r(g.ray(...uv,300));f.dot(q,O,6,false);f.text(q,'300',O,18)}
  if(j===3&&v){f.line([500,-265],[500,56],A,1.5);f.text([500,33],'500 mm',A);if(v===2){f.line([0,0],r(ref),A,1.5,true);f.dot(r(ref),A)}}
  f.dot(r(p),Y);f.text(r(p),n(z,0),Y,-15)
  if(j===0){
   const side=panel(1,'沿光轴看剖面','针孔模型','沿同一条直线读方向。移动的点演示换画法。',0,0,388,202)
   const front=r(b),rear=[-front[0],-front[1]]
   side.line([-183,0],[183,0],N,1,true)
   for(const [x,c] of [[-plane,O],[plane,A]])side.line([x,-98],[x,98],c,2)
   side.line(rear,front,Y,1.7);side.dot([0,0],W,3)
   side.dot(rear,O,4);side.dot(front,A,4)
   side.dot([front[0]*(2*e-1),front[1]*(2*e-1)],Y,5)
   side.text([0,0],'光心',W,-18);side.text([-plane,-55],'倒像',O);side.text([plane,52],'正像',A)
  }
  fields('候选点回投 (u, v)','533, 179',j===3&&v?'平面上定位偏差':'可能的深度',j===3&&v?n(ref.distanceTo(cross))+' mm':'整条射线','以像素中心为代表方向。单格实际对应一小束光。在已知焦距与主点的针孔模型下，X/Z = (u − cx)/fx。')
  insideCamera(g,'由光心出发');setViews(j===0?P():P(95,44,-340),j===0?850:1100,b,[.89,.45,.47],328)
  return ['把倒像上的点穿过光心延到前方，上下、左右都翻过来。看向物体的直线没变。','主点是镜头正前方落在图上的点。横向偏离主点多少像素，除以像素焦距，就是每前进 1 mm 要向右走多少。','把深度从 300 拉到 700 mm。两个点仍落在同一格。',['照片没给出沿线的距离。远点和近点都能解释它。','如果点在已知平面上，射线与平面的交点就给出位置。','焦距猜大了，射线更靠近光轴。深度虽对，交点仍偏了。'][v]][j]
 }
}
const lens={
 steps:['定方向','相似三角形','改变内参','反推焦距'],variants:['变焦','主点平移','只看中心'],
 draw({j,u,variant:v,fields,math}){
  const a=j+S(u),b=Math.max(0,Math.min(1,a-2)),fx=F+(v===1?0:135*b),dc=v===1?65*b:0
  const x=v===2?0:250,c=eye(),g=eye(P(),null,0,fx,C+dc,D),m=fx*.32,pt=P(x,0,-500),q=P(x*m/500,0,-m),b0=P(0,0,-m),uv=g.pix(pt),p0=[C+dc,D]
  math('u ≈ '+n(C+dc)+' + '+n(fx)+' × '+x+' / 500 = '+n(uv[0])+' px')
  rig(c,A,{plane:false});line(frame(g,m),A,1);line(frame(c,F*.32),N,.8,5);line([P(),P(0,0,-500)],N,1,4)
  line([P(),pt,P(0,0,-500)],N,1.2);beam(P(),pt.clone().multiplyScalar(Math.min(1,a)),Y,1.45)
  dot(pt,Y,7);dot(q,Y,4);dot(b0,A,3);label(pt,x?'X = 250 mm':'X = 0',Y,13,-28)
  label(P(0,0,-250),'Z = 500 mm',W,-8,41);label(q,'像点',Y,20,-24)
  if(j>=1){
   const end=500+(m-500)*Math.min(1,a-1)
   line([P(),P(0,0,-end),P(end*x/500,0,-end),P()],O,1)
   beam(P(),b0,A,1.15);beam(b0,q,O,1.65);label(b0,'主点',A,-3,27)
  }
  const h=panel(0,'画面坐标','u = '+n(uv[0])+' px','像点横坐标 = 主点位置 + 到主点的有向距离。')
  h.grid();h.rect(0,0,767,575,N);h.line([0,D],[767,D],N,1);h.cross([C,D],W);h.dot(c.pix(pt),N,6,false)
  h.line(p0,uv,O,2.5);h.dot(uv,Y,4);h.cross(p0,A);h.text(p0,'cx '+n(p0[0]),A,21);h.text(uv,'u '+n(uv[0]),Y,-19)
  const f=panel(1,'两个三角形共用一个角','X / Z = '+n(x/500,2),'取同一投影比例，图中两轴采用一致的绘图单位。',243,-108,610,334)
  f.path([[0,0],[500,0],[500,-x],[0,0]],N,1.7,'#dddddd0b');f.text([500,-x*.5],'X',W,0,'left',6)
  f.text([354,0],'Z',W,16);f.dot([0,0],W,3)
  if(j>=1){f.path([[0,0],[m,0],[m,-q.x],[0,0]],A,2,'#51dcff18');f.line([m,0],[m,-q.x],O,3)
   f.text([m/2,0],'f',A,16);f.text([m,-q.x],'u − cx',O,-15)}
  fields('离主点的距离',n(uv[0]-p0[0])+' px','反推 f',j<3?'待测':x?n((uv[0]-p0[0])*500/x)+' px':'无法确定','这里画的是正立虚像面。横轴焦距 f 用像素表示，图上 1 px 对应 0.32 个绘图单位。已知主点和 X/Z 时，用 (u − cx) ÷ (X/Z) 求 f。')
  insideCamera(g,'看固定标记');setViews(P(78,0,-256),925,q,[.5,1,.48],360)
  return ['固定光心和物点。连线的斜率只取决于横向偏移与深度之比。','沿同一条斜边缩小三角形。两条直角边的比值不变。',['拉远虚像面，斜线在面上走得更远，物体就显得更大。','左右移动画幅边框，主点和像点一起平移，两者距离不变。','点恰好在光轴上。无论虚像面离多远，像点都在主点。'][v],x?'已知 X/Z 为一半。量出像点到主点的距离，乘二就得到焦距。':'中心点让等式变成 0 = f × 0。要再量一个偏离光轴的点。'][j]
 }
}
const world={
 steps:['移动头显','换到世界系','原路投回','对照桌面'],variants:['偏角随头动','固定平移','桌面已测量'],
 draw({base,j,u,variant:v}){
  const a=S(u),x=175*(-Math.cos(Math.PI*(j+a))),f=j===0?a:v===2&&j===3?1-a:1
  // Keep the estimated angle continuous even at the counterfactual correction.
  const tx=v===1?31*f:0,yaw=v===1?0:3*f,drift=v!==1?f:0
  base({hx:x,yaw,tx,drift})
  const p=P(0,-70,-520),cam=eye(P(x,0,0)),g=eye(P(x+tx,0,0),null,yaw+drift*2*x/175),q=g.world(cam.local(p))
  const r=j===1?g.pos.clone().lerp(q,a):j===2?q.clone().lerp(g.pos,a):cam.pos.clone().lerp(p,a)
  if(j!==3)dot(r,Y,6)
  else{
   for(let d of [0,1])for(let k=-2;k<=2;k++)line([-2,2].map(m=>p.clone().add(P(53*(d?k:m),-23,53*(d?m:k)))),N,.65)
   beam(p,q,Y,1.5);label(p.clone().lerp(q,.5),'相差 '+n(q.distanceTo(p))+' mm',Y,0,-63)
  }
  return ['头在动，桌上的方柱没动。每一帧量到的位置都相对当时的镜头。','照着估计的头姿把点放回桌面。橙色虚线用了这套头姿。','用刚才的变换倒着算，误差被抵消。左图轮廓仍然重合。',['看桌上的网格。偏角随头变，橙色方柱也在桌上滑。','移动的方向和距离都对，但整体错开 31 mm。静止检查发现不了它。','用独立测得的桌面坐标纠正偏角。此处演示逐渐去掉已知误差。'][v]][j]
 }
}
const wrist={
 steps:['指尖和镜头','引入偏差','换一双眼看','校正或保留'],variants:['腕位平移','镜头转动','焦距猜大'],
 draw({base,j,u,variant:v,fields,math}){
  const e=S(u),k=j===0?0:j===1?e:j===3&&v===0?1-e:1
  const wx=v===0?32*k:0,ay=v===1?8*k:0,fk=v===2?32*k:0
  base({wx,ay,fk})
  const ref=P(50.2,-70,-520),tip=ref.clone().add(P(wx,0,0)),at=tip.clone().add(P(135,73,94)),c=eye(at,tip,ay,365*(1+fk/100))
  const pt=P(-50.2,-70,-520),off=eye(at,tip,0,365).pix(pt)[0],diff=c.pix(pt)[0]-off
  const du=eye().pix(tip)[0]-eye().pix(ref)[0]
  if(!v&&j<3){
   const before=eye(ref.clone().add(P(135,73,94)),ref,0,365)
   const center=P(0,-70,-520)
   math('腕机画面 · 指尖偏 0 px，固定方柱的像偏 '+sg(c.pix(center)[0]-before.pix(center)[0],2)+' px')
  }
  if(j===0)dot(at.clone().lerp(tip,e),Y,5)
  if(j===2){beam(P(),tip,O,.75);dot(P().lerp(tip,e),Y,4)}
  if(v===2||j===3){line([at,pt],O,1,4);dot(pt,O,4);label(pt,'离轴端点',O,-20,-32)}
  if(j===3&&v===0)fields('头显 Δu',sg(du,2)+' px','反推腕位误差',sg(du*520/F,2)+' mm','已知深度 Z = 520 mm，固定头显观测到的横移量乘上 Z/f 就是手腕平移误差。')
  if(v===2)fields('轴上指尖偏差','0 px','端点横向偏差',sg(diff,2)+' px','腕机正对指尖。用中心校准焦距没有约束力，离轴端点才提供线索。')
  return ['看腕机到指尖的连线。它跟着手走，头显留在原地。',['把腕机和手一起移开，指尖在腕机画面里几乎不动。','只转镜头，指尖在腕机图像里滑动，真实指尖仍在原处。','只拉长焦距。轴上的指尖不动，离轴端点移向边缘。'][v],v?'头显没看到指尖位移，这时移动整只手会破坏真实接触。':'头显位置独立，能看见手和物体之间的缝隙。',['已知深度时，用头显像素差乘深度再除焦距，把手移回去。','空间接触仍然成立。应检查腕机朝向和主点，两者可能混淆。','只凭这个指尖，焦距取多少都行。要找已知的离轴点。'][v]][j]
 }
}
const contact={
 steps:['两眼观察','焦距偏了','追平轮廓','切到侧面'],variants:['焦距偏长','焦距偏短','指尖也有偏差'],
 draw({base,j,u,variant:v,math,numbers}){
  const e=S(u),df=(v===1?-3:3)*(j<1?0:j===1?e:1),align=j<2?0:j===2?e:1,dx=v===2&&j===3?15*e:0
  base({df,align,dx})
  const gap=500*df*align/100-dx
  const ratio=F*(1+df/100)/(500+5*df*align)
  math(j===0?'薄片正对平行双目，每个角都在同一深度。':
    '宽 = 100 × f/Z ≈ '+n(100*ratio,2)+' px　视差 = B × f/Z ≈ '+n(B*ratio,2)+' px')
  numbers('为什么连两眼的位置差也没变？',say=>{
   say('轮廓重合指同一只眼里估计与观测重合。两眼之间仍有视差。薄片中心在两眼正中。左眼看它偏右 B/2，右眼看它偏左 B/2。投到图上，两边各乘 f/Z。')
   say('离主点　左 +'+n(B/2*ratio,2)+' px，右 −'+n(B/2*ratio,2)+' px。左右相减，得到 '+n(B*ratio,2)+' px。')
   say('每个角都和中心一样深。整张薄片都能这样抵消。换成有厚度的物体，前后通常不能同时对齐。')
  })
  if(j===0)dot(P(-B/2,0,0).lerp(P(0,0,-500),e),Y,5)
  if(j===3){
   // Show a magnified cross section in the second panel, while keeping the 3D orbit free.
   const h=panel(1,'从侧面量深度','间隔 '+sg(gap,1)+' mm','蓝线是原表面。橙线是把轮廓对齐后推算的表面。',493,0,91,47)
   h.grid();h.line([450,0],[535,0],N,1,true)
   for(const [z,c] of [[500,A],[515+(v===1?-30:0),O]]){h.line([z,-18],[z,18],c,2.4);h.text([z,-17],z+'',c)}
   const p=500+dx
   h.dot([p,0],Y,4);h.text([p,0],'指尖',Y,18)
   h.line([p,6],[p+gap*e,6],Y,3)
  }
  return ['两只眼都看这块薄片，指尖刚好落在它的前表面。','固定物体，只改焦距。估出的轮廓和观测开始分开。','两眼看到的宽度和左右视差都含 f/Z。两眼一起猜错焦距，深度按同一比例改就能抵消。',v===2?'手也跟着移，间隙逐渐消失。共同的深度偏差仍在。':v?'轮廓重合，指尖却穿过了估计面 15 mm。':'轮廓重合，侧面却有 15 mm 空隙。两眼轮廓没约束指尖。'][j]
 }
}
export const films={'1':ray,'2':lens,'5':world,'6':wrist,'8':contact}
