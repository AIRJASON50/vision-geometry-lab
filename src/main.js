import {review} from './review.js'
import {lessonFlow} from './memory.js'
import {atlas} from './atlas.js'
import {makePlayer} from './player.js'
import {beginner} from './camera.js'
import {waveLesson,drawWave} from './wave.js'
import {simplify} from './first-look.js'
import {glassLesson,drawGlass,follow,endLight} from './glass.js'
import {bindProbe} from './coordinates.js'
import {ident,choices} from './ident.js'
import {systems,channels} from './six-views.js'
import {extra} from './inverse.js'
import {modules as lens} from './vision.js'
import {modules as solves} from './calib.js'
import {modules as timing} from './handeye.js'
import {modules as fail} from './failures.js'
import {quiz,related,transfer} from './quiz.js'
import {insideCamera,$,P,rad,F,Fy,B,A,O,Y,W,R,N,n,sg,eye,line,dot,beam,label,resetScene,table,rig,screenGrid,board,block,hand,setViews,viewMode,trackFocus,paint,resize} from './scene.js'
import {lessons} from './chapters.js'
import {panel,outline,strip} from './plot.js'
import {bundle} from './ba.js'
let i=0,s={},unproject=null,t=0,frameId,last,choice=-1;
const C=383.5,D=287.5,center=[C,D],unit=(x,k=1)=>n(x,k)+' mm',px=(x,k=1)=>sg(x,k)+' px',signed=(x,k=1)=>sg(x,k)+' mm';
function fields(a,b,c,d,e){for(let [id,txt] of Object.entries({n0:a,v0:b,n1:c,v1:d,result:e}))$(id).textContent=txt
 if(glassActive()||waveActive())$('glassReading').textContent=e
}
function stereo(pitch=0,yaw=0){
 let l=eye(P(-B/2,0,0)),r=eye(P(B/2,0,0),null,yaw,F,C,D,0,pitch);
 rig(l,A,{type:'head',plane:false});rig(r,A,{type:'second',plane:false});
 beam(l.pos,r.pos,A,1.5);label(P(),'双目光心间距 60 mm',A,-24,-54);return [l,r]
}
function rays(){
 const c=eye(),p=c.ray(s.u,s.v,s.z),z=144,b=c.ray(s.u,s.v,z),m=P(0,0,-z),end=P(0,0,-s.z)
 rig(c,A,{z});line([c.pos,P(0,0,-Math.max(600,s.z+45))],N,.92,6)
 beam(c.pos,p,Y,1.25);line([p,end],A,1,5);
 dot(c.pos,W,3.4);dot(b,Y,4);dot(p,Y,8);dot(m,A,3);dot(end,A,3)
 label(c.pos,'光心',W,20,30);label(m,'主点',A,-20,34);label(b,'像素',Y,18,-29);
 label(p,'空间点',Y,-15,-35);label(end,'深度 '+unit(s.z,0),A,-15,36)
 const h=panel(0,'相机画面 · 点击选点','u '+n(s.u)+'　v '+n(s.v),'蓝十字为主点。金色像素决定射线方向。')
 h.grid();h.cross(center,A,7);h.line(center,[s.u,s.v],Y,1.1,true);h.dot([s.u,s.v],Y,4)
 h.text([0,0],'u →',N,11,'left',8);h.text([0,40],'v ↓',N,16,'left',8)
 unproject=h.world
 const len=Math.hypot(p.x,p.y),maxH=len*780/s.z
 const k=panel(1,'射线剖面','等比例','角度由像素和内参决定。蓝线为前方虚像平面。',415,-maxH*.48,920,Math.max(420,maxH+155))
 let u=[s.z,-len],v=[z,u[1]*z/s.z]
 k.line([0,0],[840,0],N,1.4,true);k.line([z,-192],[z,170],A,2);k.line([0,0],u,Y,1.8)
 k.dot([0,0],W);k.dot([z,0],A,4);k.dot(v,Y,3);k.dot(u,Y,5)
 k.text([0,0],'光心',W,15);k.text([z,0],'主点',A,20);k.text([z,58],'成像面',A,0)
 k.text(u,'空间点',Y,-14);k.text([780,0],'光轴',N,16)
 fields('相机系 X，Y',n(p.x)+'，'+n(-p.y),'光心到点的距离',unit(p.length()),'X、Y 单位为 mm。深度为 '+unit(s.z,0)+'。'+(len<.1?'在光轴上，距离等于深度。':'直线距离比深度长 '+unit(p.length()-s.z)+'。'))
 insideCamera(c,"从光心沿光轴看");setViews(P(p.x*.37,p.y*.37,-Math.max(520,s.z)/2),Math.max(920,s.z*1.43,p.length()*1.48),b,[.97,.18,.43],330)
}
function optics(distort){
 const c=eye(),d=distort?eye(P(),null,0,F,C,D,s.k):eye(P(),null,0,s.f,C+s.cx,D+s.cy)
 const a=board(),plane=174,pt=P(distort?s.r*500/F:250,0,-500),u=c.pix(pt),v=d.pix(pt)
 rig(c,A,{z:plane});if(!distort)rig(d,O,{z:plane,ghost:true})
 // Hold pixel coordinates fixed on the reference screen for the two overlays.
 screenGrid(c,a,plane,A)
 for(let row of a)line(row.map(p=>{let [x,y]=d.pix(p);return c.ray(x,y,plane-.4)}),O,.96,3.4)
 beam(P(),pt,Y,.78);dot(pt,Y,7);dot(c.ray(...u.slice(0,2),plane),Y,3.4);dot(c.ray(...v.slice(0,2),plane),O,3)
 label(P(),'同一光心',W,20,27);label(P(-230,204,-500),'固定网格',A,-10,-27)
 label(P(0,105,-plane),'像素叠图',W,30,-20)
 for(let j=0;j<2;j++){
   let h=panel(j,j?'参考与估计叠图':'参考图像',j?'Δu '+px(v[0]-u[0]):'焦距 '+n(F)+' px',j?(distort?'边缘的橙线弯曲，中心几乎不变。':'橙色虚线为假设内参投出的网格。'):'标记和网格都固定在空间里。')
   h.rect(-.5,-.5,767.5,575.5,'#3c5e78');h.clip()
   for(let r of a)h.path(r.map(c.pix),A,1.1)
   if(j){for(let r of a)h.path(r.map(d.pix),O,1.5,null,true);h.dot(v,O,5,false)}
   h.dot(u,Y,3.4);h.cross(center,W,5)
 }
 const du=v[0]-u[0],dv=v[1]-u[1]
 if(distort)fields('距中心',n(s.r,0)+' px','横向偏差',px(du,2),Math.abs(du)<.005?'标记没有可见偏移。试着把标记移到图像边缘，再调畸变。':'标记投影向'+(du<0?'中心收缩':'边缘扩张')+'。同一系数下，横向距离翻倍，这条水平轴上的偏移量会增至八倍。')
 else fields('标记横向偏差',px(du,2),'标记纵向偏差',px(dv,2),'画面中心的横向偏差是 '+px(s.cx)+'。标记距光轴 250 mm，焦距变化额外贡献 '+px((s.f-F)/2)+'。')
 insideCamera(c,"参考相机");setViews(P(0,0,-256),1280,P(0,0,-plane),[.93,.36,.86],488)
}
function depth(){
 const [l,r]=stereo(s.pitch,s.yaw),p=P(0,0,-s.z),u=l.pix(p),v=r.pix(p)
 const parallel=eye(r.pos),match=[v[0]-s.dd,v[1]]
 // Move the observed ray into a parallel virtual right camera. Depth is unknown.
 const corrected=parallel.pix(r.ray(match[0],match[1],1))
 const active=s.rect?corrected:match,disp=u[0]-active[0],z=F*(B+s.db)/disp
 const q=l.ray(u[0],u[1],z),r2=eye(P(B/2+s.db,0,0)),miss=Math.abs(active[1]-u[1])>1e-6
 const bad=r2.ray(active[0],active[1],z)
 for(let c of [l,r])beam(c.pos,p,A,.86)
 if(s.db)dot(r2.pos,O,2.7)
 if(miss){
   dot(p,A,4);dot(bad,O,4);beam(r2.pos,bad,O,.69);line([p,bad],W,1,2)
   label(bad,'忽略安装角的射线',O,30,33);label(p,'实际目标',A,-13,-34)
 }else{
   line([l.pos,q,r2.pos],O,1,4);beam(p,q,O,1.15);dot(p,A,5);dot(q,O,3.6)
   label(p,'参考 '+unit(s.z,0),A,-30,-37);label(q,(s.rect?'校正后 ':'估计 ')+unit(z),O,-21,35)
 }
 const note=miss?'右眼点偏离了左眼所在行，水平视差公式失效。':s.rect?'蓝点是原始观测，橙圈是校正后的匹配。':'蓝点是原始观测，橙圈是使用的匹配。'
 for(let j=0;j<2;j++){
   let h=panel(j,j?'右眼 · '+(s.rect?'校正后':'原图'):'左眼 · 固定','u '+n(j?active[0]:u[0],2),j?note:'同一图像行用蓝色虚线表示。两张图的裁剪相同。',C,D,152,76)
   h.grid(8,4);h.cross(center,N);h.line([C-76,D],[C+76,D],A,1,true)
   let a=j?v:u;h.dot(a,A,4);h.text(a,n(a[0],2),A,a[1]>D+5?18:-18)
   if(j){
    h.dot(active,O,7,false)
    if(miss)h.line([active[0],D],active,O,1.8,true)
    else h.text(active,n(active[0],2),O,a[1]>D+5?-18:20)
   }
 }
 const rawDiff=v[1]-u[1]
 if(miss)fields('两眼纵向差',px(rawDiff,2),'直接套水平视差公式','条件不符','忽略安装角后两条反投影射线错开了。点「用已知角度校正」重投影右眼观测，保留原有匹配和基线误差。')
 else fields('采用的视差',n(disp,2)+' px','深度偏差',signed(z-s.z,2),'原图纵向差 '+px(rawDiff,2)+'。'+(s.rect?'已按已知角度重投影。':s.yaw?'忽略右眼水平转角，两点同高仍会算错。':'理想视差 '+n(F*B/s.z,2)+' px。')+'算得 '+unit(z,2)+'。')
 insideCamera(r,'实际右眼');setViews(P(0,0,-Math.max(s.z,z)/2+22),Math.max(840,s.z*1.67,z*1.72),p.clone().lerp(q,.5),[.94,1,.39],Math.max(110,Math.abs(z-s.z)*2.8),[.45,1,.1])
}
function world(){
 table()
 const p=P(0,-70,-520)
 function at(x){
  const cam=eye(P(x,0,0)),angle=s.yaw+(s.drift?Number(s.drift)*x*2/175:0),est=eye(P(x+s.tx,0,0),null,angle)
  const q=est.world(cam.local(p));return {cam,est,q,angle}
 }
 const {cam,est,q,angle}=at(s.hx)
 rig(cam,A,{plane:false,name:'头显位置'});rig(est,O,{ghost:true,plane:false})
 block(p);block(q,O,true,undefined,est.q)
 beam(cam.pos,p,A,1);line([est.pos,q],O,1,5);line([P(-175,0,0),P(175,0,0)],N,.95,6)
 let trail=Array.from({length:71},(_,j)=>at(-175+j*5).q)
 line(trail,O,.84);dot(q,O,4);dot(p,A,4)
 label(p,'桌面固定点',A,-24,-28);label(q,'估计位置',O,18,37)
 let h=panel(0,'头显 · 物体轮廓','轮廓重合','同一套错误位姿用于放置和回投，误差抵消。',C,D+67,540,166)
 h.grid();outline(h,cam,p);outline(h,est,q,O,est.q)
 let a=Math.max(57,...trail.map(r=>1.24*Math.abs(r.x))),b=Math.max(27,...trail.map(r=>1.4*Math.abs(r.z+520)))
 let g=panel(1,'俯看桌面 · 中心位置','偏角 '+sg(angle,2)+'°','橙线表示从左向右移动头显时的估计轨迹。',0,0,2*a,2*b)
 g.grid();g.line([-a,0],[a,0],N,1,true);g.path(trail.map(r=>[r.x,r.z+520]),O,1.8);g.dot([0,0],A);g.dot([q.x,q.z+520],O,6,false)
 let spread=Math.max(...trail.map((a)=>Math.max(...trail.map(b=>a.distanceTo(b)))))
 fields('当前中心位置误差',unit(q.distanceTo(p),2),'横移全程最大位移',unit(spread,2),'参考点始终静止。'+(s.drift?'本例的偏角随头部位置改变。':'偏角保持固定。')+(Math.abs(angle)<1e-5&&!s.drift?'固定的平移偏差会造成固定错位。':'请对照桌面轨迹，区分位置偏差和运动中的漂移。'))
 insideCamera(cam,"参考头显");setViews(P(0,-36,-273),1030,p,[.74,.62,.65],340)
}
function wrist(){
 const p=P(0,-70,-520),tip=P(50.2,-70,-520),move=P(s.wx,0,0),tt=tip.clone().add(move)
 const head=eye(),at=tip.clone().add(P(135,73,94)),w=eye(at,tip,0,365),v=eye(at.clone().add(move),tt,s.ay,365*(1+s.fk/100))
 // Lift this scene above the table so bent digits have space in the schematic.
 block(p);hand(tip);if(s.wx)hand(tt,0,true)
 rig(head,A,{plane:false});rig(w,A,{size:.54,z:37});rig(v,O,{size:.54,z:37,ghost:true})
 beam(head.pos,tip,A,.64);beam(at,tip,A,.8);line([v.pos,v.world(P(0,0,-190))],O,1,4)
 label(at,'随手腕移动的相机',W,13,-33);label(head.pos,'头显',A,-22,-33);label(tip,'指尖接触点',Y,-20,-42)
 dot(tip,Y,3);dot(tt,O,2)
 let h=panel(0,'头显 · 局部投影','指尖 Δu '+px(head.pix(tt)[0]-head.pix(tip)[0]),'圆点是指尖，短线是手指。橙色为空间估计。',C+28,D+69,228,108);
 h.grid();outline(h,head,p,A,null,tip);outline(h,head,p,O,null,tt)
 let d=v.pix(tt)[0]-w.pix(tip)[0],e=v.pix(p)[0]-w.pix(p)[0]
 let g=panel(1,'腕机 · 局部投影','指尖 Δu '+px(d),'腕机与手一起平移时，手指在本机图像里不动。',C-22,D-8,488,285)
 g.grid();outline(g,w,p,A,null,tip);outline(g,v,p,O,null,tt);g.cross(center,W,3)
 fields('腕机中方柱中心 Δu',px(e,2),'指尖相对表面',Math.abs(s.wx)<.001?'接触':(s.wx>0?'间隙 ':'穿入 ')+unit(Math.abs(s.wx),0),s.wx?'手腕和腕机共同平移 '+signed(s.wx,0)+'。头显可以看到指尖偏移。':'腕位没变。只改腕机的安装角或焦距，三维接触保持不变，改变的是腕机内的投影。')
 insideCamera(w,"参考腕机");setViews(P(77,-37,-298),900,tip,[-.74,.60,.66],335,[-.4,1,.5])
}
function sync(){
 const moving=s.play||s.paused,delay=s.dt/1000,x=moving?100*Math.sin(5*t):0,v=moving?500*Math.cos(5*t):s.speed,
   x2=moving?100*Math.sin(5*(t-delay)):-v*delay,gap=x2-x
 const p=P(x,-40,-520),tip=P(x+50.2,-40,-520),tt=P(x2+50.2,-40,-520),c=eye()
 table();block(p);hand(tip);if(Math.abs(gap)>.05)hand(tt,0,true)
 line([P(-170,-40,-520),P(145,-40,-520)],N,1,5);dot(tip,A,3.7);dot(tt,O,3)
 label(p,'物体与参考手同步',A,-22,-50);label(tt,'记录中的指尖',O,-30,54)
 if(Math.abs(v)>1){let b=p.clone().add(P(0,37,0)),a=b.clone().add(P(v/6,0,0));beam(b,a,Y,1.1);for(let y of [5,-5])beam(a,a.clone().add(P(-Math.sign(v)*8,y,0)),Y,1)}
 const h=panel(0,'头显 · 局部投影','v = '+sg(v,0)+' mm/s','橙圈取自另一个时刻。蓝点为当前实际接触点。',C+34,D+42,454,141)
 h.grid();outline(h,c,p,A,null,tip);outline(h,c,p,O,null,tt)
 const a=panel(1,'沿运动方向切开','Δt = '+sg(s.dt,1)+' ms','正值表示指尖与物体分离，负值表示穿入。',gap/2,0,Math.max(102,Math.abs(gap)+85),72)
 strip(a,gap)
 fields('指尖横向偏差',signed(gap,2),'接触状态',Math.abs(gap)<.005?'接触':gap>0?'悬空':'穿入',moving?'往返演示。橙色指尖和方柱使用不同的时间戳。':(v===0?'静止时仅靠这张画面，无法判定是否有延迟。':'手部记录相对画面'+(delay>0?'滞后 ':delay<0?'超前 ':'同步 ')+n(Math.abs(s.dt),0)+' ms，指尖'+(Math.abs(gap)<.005?'与物体刚好接触。':gap>0?'离开了表面。':'落到了物体内部。')))
 insideCamera(c,"头显");setViews(P(74,-35,-510),700,tip,[-.19,.94,.64],210)
}
function mask(cam,pt){
 return [[-50,30],[50,30],[50,-30],[-50,-30],[-50,30]].map(([x,y])=>cam.pix(pt.clone().add(P(x,y,0))))
}
function IOU(a,b){
 let area=r=>(r[2][0]-r[0][0])*(r[2][1]-r[0][1]),span=k=>Math.max(0,Math.min(a[2][k],b[2][k])-Math.max(a[0][k],b[0][k]))
 let x=span(0)*span(1);return 100*x/(area(a)+area(b)-x)
}
function touch(){
 const pair=stereo(),f=F*(1+s.df/100),z=500*(1+Number(s.align||0)*(f/F-1)),p=P(0,0,-500),q=P(0,0,-z),tip=P(0,0,-500-s.dx),gap=z-500-s.dx
 block(P(0,0,-500.5),A,false,[100,60,1]);block(P(0,0,-z-.5),O,true,[100,60,1]);hand(tip,-Math.PI/2);
 label(P(0,26,-500),'参考面',A,-38,-22);label(P(0,-24,-z),'估计面',O,37,14);label(tip,'指尖',Y,-40,-31);
 if(Math.abs(gap)>.05){
   let a=P(0,15,-500-s.dx),b=P(0,15,-z)
   beam(a,b,Y,.41);for(let pt of [a,b])beam(pt.clone().add(P(0,2,0)),pt.clone().add(P(0,-2,0)),Y,.26)
   label(a.clone().lerp(b,.5),(gap>0?'间隙 ':'穿入 ')+unit(Math.abs(gap)),Y,36,-20)
 }
 beam(tip,q,Y,1.2);dot(tip,Y,3.4);dot(q,O,2.7)
 let a=[]
 for(let j=0;j<2;j++){
  let c=pair[j],fit=eye(c.pos,null,0,f),r=mask(c,p),u=mask(fit,q)
  a.push(IOU(r,u))
  let h=panel(j,j?'右眼 · 物体轮廓':'左眼 · 物体轮廓','IoU '+n(a[j],2)+'%',j?'同一平面。双目共用相同的焦距误差。':'完整平面投影，忽略手部遮挡。橙色虚线为估计。',C+(j?-30:30),D,169,91)
  h.grid();h.path(r,A,2.8,'#4cd6ff1a');h.path(u,O,2,null,true)
  h.text([C+(j?-30:30),D],n(u[1][0]-u[0][0],2)+' px',W);
  for(let sign of [-1,1]){line([c.pos,p.clone().add(P(50*sign,30,0))],A,.78);line([c.pos,q.clone().add(P(50*sign,30,0))],O,.88,5)}
 }
 fields('估计的物体深度',unit(z,2),'指尖相对估计面',Math.abs(gap)<.005?'接触':(gap>0?'间隙 ':'穿入 ')+unit(Math.abs(gap),2),(a[0]>99.99999?'两眼轮廓都完全对齐。':'指尖与表面的距离不计入轮廓评分。')+'指尖的深度是 '+unit(500+s.dx,1)+'。'+(gap>0?'物体在指尖后面。':gap<0?'手指越过了表面。':'指尖与估计面重合。'))
 insideCamera(pair[0],"左眼");setViews(P(0,0,-265),880,tip.clone().lerp(q,.5),[.96,.39,.29],160,[1,.07,.015])
}
function calibrate(){
 const {cams,truth,fit,theta,rms,parts,mid}=bundle(s)
 for(let j=0;j<3;j++){
  const c=cams[j];rig(c,A,{plane:false,size:.86})
  label(c.pos,'第 '+(j+1)+' 帧',j===1?O:A,10,30);beam(c.pos,truth[4],A,.92)
  line([c.pos,fit[4]],O,.8,5);
  for(let k of [0,2,6,8])line([c.pos,truth[k]],A,.22)
 }
 rig(mid,O,{plane:false,ghost:true})
 line([mid.pos,mid.world(P(0,0,-590))],O,1,5)
 for(let j=0;j<9;j++){dot(truth[j],A,6.2);dot(fit[j],O,4);line([truth[j],fit[j]],W,.87)}
 label(truth[0],'固定标记',A,-22,-25);label(fit[8],'估计位置',O,18,25)
 const h=panel(0,'中间帧 · 九个标记','误差 '+n(parts[1],2)+' px','蓝点为观测位置。橙圈为估计的点重新投回图像的位置。',C,D,408,218)
 h.grid()
 for(let j=0;j<9;j++){
  let r=cams[1].pix(truth[j]),u=mid.pix(fit[j]);h.line(r,u,N,1.1);h.dot(r,A,3.6);h.dot(u,O,5.6,false)
 }
 const g=panel(1,'三帧各自的重投影误差','均方根 · px','每帧 9 点。三柱分别平方，取平均再开根号，得到 27 处的均方根。',0,0,310,165)
 const den=Math.max(10,...parts)
 g.line([-145,47],[145,47],N)
 for(let j=0;j<3;j++){
   let x=(j-1)*102,b=47-parts[j]/den*97
   g.rect(x-19,b,x+19,47,O,1,'#d28444');g.text([x,b],n(parts[j],2),W,-13);g.text([x,66],['首帧','中间帧','末帧'][j],N,2)
 }
 fields('求得的中间帧偏角',sg(theta,2)+'°','全部 27 点均方根',n(rms,2)+' px',['当前的估计同时包含相机朝向误差和静态点位置误差。','只移动三维点去匹配中间图。检查首尾两帧的误差，评估这次修改。','固定了首尾相机和三帧的光心。无噪声模拟中，可以把偏角和各点位置一起恢复。'][s.mode])
 insideCamera(cams[1],"中间帧参考相机");setViews(P(0,0,-260),1000,truth[4],[.56,.64,.99],596)
}
const renderers=[rays,()=>optics(false),()=>optics(true),depth,world,wrist,sync,touch,calibrate]
lessons.forEach((l,k)=>l.id=String(k+1))
for(let l of [...systems,...ident,...extra,...lens,...solves,...timing,...fail]){lessons.push(l);renderers.push(()=>l.draw(s,fields))}
simplify(lessons)
for(const l of beginner){lessons.push(l);renderers.push(()=>l.draw(s,fields))}
const navShort={extrinsic:'坐标变换',4:'双目深度',epipolar:'极线几何',rig:'六路相机',optics2:'裁剪与缩放'}
for(const l of lessons)if(navShort[l.id])l.nav=navShort[l.id]
const radialLesson=lessons[2]
lessons[2]=glassLesson
const glassActive=()=>i===2&&lessons[i]===glassLesson
const waveActive=()=>i===2&&lessons[i]===waveLesson
renderers[2]=()=>glassActive()?drawGlass(s,fields):waveActive()?drawWave(s,fields):optics(true)
$('wave').onclick=()=>{lessons[2]=waveLesson;select(2)}
function waveReplay(){
 stop()
 const start=performance.now()
 let prev=-1
 function step(now){
  const value=Math.min(100,Math.max(0,Math.floor((now-start)/44)))
  if(value!==prev){
    s.moment=prev=value;controls();refresh()
    $('traceLight').textContent=value<100?'↺ 重新慢放':'▶ 再看一次'
  }
  if(value<100)frameId=requestAnimationFrame(step)
 }
 frameId=requestAnimationFrame(step)
}
$('physical').onclick=()=>{lessons[2]=glassLesson; select(2)}
$('empirical').onclick=()=>{lessons[2]=radialLesson; select(2)}
$('traceLight').onclick=()=>waveActive()?waveReplay():follow()
const tiers=[
 ['看懂几何','像素怎样对应空间点',['camera','pixel','1','2','3','optics2','extrinsic','4','epipolar','5','rig']],
 ['动手求解','从观测反推参数',['what','tri','calib','cloud','pnp','contour','handeye','clockfit','9']],
 ['判断可信度','为什么误差消不掉',['scale','valley','6','emf','7','rolling','8','symmetry','verify']]
]
const byId=id=>lessons.findIndex(x=>x.id===String(id)),order=tiers.flatMap(x=>x[2]).map(byId)
const courseNumber=k=>String(order.indexOf(k)+1).padStart(2,'0')
const tierIndex=k=>tiers.findIndex(x=>x[2].includes(lessons[k].id))
const step=k=>order.indexOf(k)
const toLesson=(key,go=true)=>{let k=byId(key);if(k>=0)select(k,go)}
const playCycle=()=>{if(!s.loop)return;let now=performance.now()
 if(now-last>80){s.phase=Math.min(100,s.phase+Math.min(3,Math.max(1,Math.round((now-last)/85))));last=now;if(s.phase===100)s.loop=false;controls();refresh();if(!s.loop)return}
 frameId=requestAnimationFrame(playCycle)
}
const player=makePlayer(refresh,stop,controls)
function drawWith(patch={},clock=0){
 const prev=s,oldTime=t
 try{s={...prev,...patch};t=clock;return renderers[i]()}finally{s=prev;t=oldTime}
}
function refresh(reset=false){
 resetScene();unproject=null
 if(player.active())player.draw(s,fields,drawWith)
 else renderers[i]();
 if(reset)viewMode('orbit')
 else if(lessons[i].id==='camera'&&player.active()&&Number($('timeBar').value)<800&&$('into').getAttribute('aria-pressed')==='true')viewMode('across')
 else{trackFocus();paint()}
}
function controls(){
 const l=lessons[i];$('ident').hidden=l.id!=='what'
 if(l.six){
  $('play').hidden=l.id!=='rig'||player.active();$('play').textContent=s.loop?'Ⅱ 暂停':'▶ 播放'
  $('show').textContent=['视场关','六路视场','单路视场'][s.show??2]
  for(let key of ['emf','clean','axes','show','play'])$(key).setAttribute('aria-pressed',String(key==='emf'?s.emf!==false:key==='show'?s.show!==0:key==='play'?!!s.loop:!!s[key]))
  channels.forEach((_,k)=>{const b=$('use-'+k);b.hidden=l.id!=='tri'||player.active();b.textContent=(s.views&(1<<k))?'✓ 参与求解':'留出验证'})
 }
 $('rectify').hidden=i!==3;$('rectify').textContent=s.rect?'撤销角度校正':'用已知角度校正';$('rectify').setAttribute('aria-pressed',String(!!s.rect))
 lessons[i].params.forEach(([key,name,a,b,step,value,unit])=>{
  let el=$('input-'+key),precision=Math.max(step%1?String(step).split('.')[1].length:0,s[key]%1?1:0)
  if((s.paused||s.play)&&key==='speed')el.disabled=true;else el.disabled=false
  el.value=s[key];$('out-'+key).textContent=(el.disabled?(s.paused?'已暂停':'往返中'):n(s[key],precision)+(unit?' '+unit:''))
 })
 lessons[i].presets.forEach(([name,patch],j)=>{
  let node=$('sample'+j),active=Object.entries(patch).every(([k,v])=>(typeof v==='number'?Math.abs((s[k]??0)-v)<1e-7:(s[k]===v)))
  if(i===6){if(s.paused)active=false;else if(s.play)active=!!patch.play;else if(patch.play)active=false}
  node.classList.toggle('sel',active);node.setAttribute('aria-pressed',String(active))
  if(patch.play)node.textContent=s.play?'暂停往返':(s.paused?"继续往返":name)
 })
}
function animate(now){
 if(!s.play||i!==6)return
 if(now-last>50){t+=(Math.min(now-last,120)*.00032);last=now;refresh()}
 frameId=requestAnimationFrame(animate)
}
function stop(){
 cancelAnimationFrame(frameId);s.play=0;s.loop=false
}
let requestedTune=false
function select(j,go=false){
 stop();endLight();t=0;
 if(j!==2)lessons[2]=glassLesson
 i=j;const a=lessons[i]
 $('lensTabs').hidden=i!==2
 $('traceLight').hidden=!(glassActive()||waveActive())
 $('traceLight').textContent=waveActive()?'▶ 慢放':'▶ 跟着光走'
 $('wave').setAttribute('aria-pressed',String(waveActive()))
 $('physical').setAttribute('aria-pressed',String(glassActive()))
 $('empirical').setAttribute('aria-pressed',String(lessons[2]===radialLesson))
 $('technical').open=false;$('numerics').open=false
 $('numerics').hidden=glassActive()||waveActive();$('glassReading').hidden=!$('numerics').hidden
 $('proceed').textContent=waveActive()?'换到「直线为何弯」，追踪三个方向的光线。':a.procedure?('继续试　'+a.procedure):'移动光阑，光会经过镜片的不同位置。画面里的弯曲程度会随之改变。换到「调畸变系数」，可以单独看向里压和向外拉。'
 $('next').classList.toggle('waveNext',waveActive())
 const legend=waveActive()?['入射方向','出射方向','波峰']:glassActive()?['理想落点','折射后','光线']:['参考','估计 / 偏差','观测点']
 document.querySelectorAll('.legend span').forEach((o,k)=>o.textContent=legend[k])

 s=Object.fromEntries(a.params.map(([k,l,m,x,d,v])=>[k,v]));Object.assign(s,a.initial)
 const section=tierIndex(i)
 const route=waveActive()?'?demo=wave':i===2&&a===radialLesson?'?demo=radial':'#'+a.id
 if(location.search+location.hash!==route)history[go&&route.startsWith('#')?'pushState':'replaceState'](null,'',location.pathname+route)
 $('pick').value=a.id
 $('readouts').hidden=a.id!=='rig';if(a.id==='rig')$('material').value='0'
 const is6=!!a.six;$('six').hidden=!is6;document.querySelector('.sensors').hidden=is6
 $('nav').style.setProperty('--count',tiers[section][2].length)
 for(let [k,b] of Array.from($('nav').children).entries()){
  b.hidden=tierIndex(k)!==section
  if(k===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 for(let [j,b] of [...$('tiers').children].entries())b.setAttribute('aria-pressed',String(j===section))
 for(let [id,txt] of Object.entries({which:courseNumber(i)+'　'+a.nav,title:a.title,intro:a.intro,try:a.todo,how:a.how,math:a.math,why:a.why}))$(id).textContent=txt
 document.title=a.nav+' · 视觉几何实验室'
 quizCard(a.id)
 atlas(a.id,lessons,id=>toLesson(id))
 lessonFlow(a.id,lessons,id=>toLesson(id))
 $('readingBtn').onclick=()=>{$('paperShelf').scrollIntoView({block:'start'})}
 $('eq').innerHTML=a.formula;$('sliders').replaceChildren();$('samples').replaceChildren()
 for(const [key,name,min,max,step,v,unit] of a.params){
  let row=document.createElement('label')
  row.innerHTML='<span class="param">'+name+'<output id="out-'+key+'"></output></span><input type="range" aria-label="'+name+'" id="input-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'">'
  const el=row.querySelector('input')
  el.oninput=()=>{s[key]=Number(el.value);if(key==='phase'||waveActive())stop();if(key==="speed"){stop();s.paused=0};controls();refresh()}
  $('sliders').appendChild(row)
 }
 a.presets.forEach(([name,patch],k)=>{
  const b=document.createElement('button');b.textContent=name;b.id='sample'+k
  b.onclick=()=>{
    let was=s.play;stop();s.rect=false;
    if(patch.play&&was){s.paused=1}
    else{s.paused=0;Object.assign(s,patch)}
    controls();refresh();
    if(s.play){last=performance.now();frameId=requestAnimationFrame(animate)}
  }
  $('samples').appendChild(b)
 })
 $('into').textContent=a.id==='camera'?'看倒像':a.six?'进镜头':waveActive()?'正视':glassActive()?'感光面':i===5?'腕机内':i===3?'右眼内':i===7?'左眼内':'镜头内';$('a0').style.cursor=i===0?'crosshair':'default'
 $('prev').disabled=step(i)===0;$('next').textContent=waveActive()?'再看直线为何弯 →':step(i)===order.length-1?'核验清单 →':'下一节　'+lessons[order[step(i)+1]].nav+' →'
 player.load(a.id,requestedTune);controls();requestedTune=false;resize();refresh(true);if(go)window.scrollTo(0,0)
}
function quizCard(id){
 let q=waveActive()?['光在玻璃里变慢，一定会转向吗？','一定','不一定',2,'垂直入射时，各处同时减速，光继续直行。']:quiz[id];$('test').hidden=!q;$('sources').hidden=false;$('sources').textContent='延伸阅读'
 for(let [title,url] of related(id)){let a=document.createElement('a');a.textContent=title;a.href=url;a.target='_blank';a.rel='noreferrer';$('sources').append(a)}
 if(!q)return
 const first=q,more=transfer[id],challenge=$('challenge')
 function ask(item){
  $('test').querySelector('b').textContent=item===first?'先猜再试':'换个条件'
  $('answer').hidden=challenge.hidden=true
  $('question').textContent=item[0]
  $('answers').replaceChildren()
  for(const j of [1,2]){
   const b=document.createElement('button')
   b.textContent=item[j]
   b.onclick=()=>{
    for(const a of $('answers').children)a.className=''
    const correct=j===item[3]
    b.className=correct?'good':'bad'
    $('answer').hidden=false
    $('answer').textContent=(correct?'判断正确。':'再想一步。')+item[4]
    if(more){
     challenge.hidden=false
     challenge.textContent=item===first?'换个条件再算':'回到原题'
     challenge.onclick=()=>{ask(item===first?more:first);$('answers').firstChild.focus()}
    }
   }
   $('answers').append(b)
  }
 }
 ask(first)
}
tiers.forEach(([title,subtitle,ids],j)=>{
 const t=document.createElement('button');t.innerHTML='<b>0'+(j+1)+'</b>'+title+'<small>'+subtitle+'</small>'
 t.onclick=()=>toLesson(ids[0]);$('tiers').append(t)
 const column=document.createElement('section');column.innerHTML='<h2>0'+(j+1)+'　'+title+'</h2>'
 const og=document.createElement('optgroup');og.label=title
 for(const id of ids){
  const k=byId(id),l=lessons[k],b=document.createElement('button');b.innerHTML=courseNumber(k)+'　'+l.nav+'<small>'+l.title+'</small>'
  b.dataset.id=id;b.onclick=()=>toLesson(id);column.append(b);og.append(new Option(courseNumber(k)+'　'+l.nav,id))
 }
 $('jumpgrid').append(column);$('pick').append(og)
})
lessons.forEach(({nav,title},j)=>{
 let b=document.createElement('button');b.innerHTML='<span>'+courseNumber(j)+'</span>'+nav;b.title=title;b.style.order=step(j);b.dataset.key=lessons[j].id;b.onclick=()=>select(j)
 $('nav').appendChild(b)
})
for(let k=0;k<6;k++){
 const c=document.createElement('div');c.className='cam';c.id='channel-'+k
 c.innerHTML='<button id="target-'+k+'"><b>'+k+'　'+channels[k]+'</b><canvas id="sensor-'+k+'" width="320" height="240"></canvas><small id="status-'+k+'"></small></button><button id="use-'+k+'" hidden></button>'
 $('feeds').append(c)
 $('target-'+k).onclick=()=>{s.cam=k;refresh();viewMode('into');if(innerWidth<680)$('stage').scrollIntoView({block:'start'})}
 $('use-'+k).onclick=()=>{s.views^=1<<k;controls();refresh()}
}
for(let key of ['emf','clean','axes','show'])$(key).onclick=()=>{
 if(key==='show')s.show=((s.show??2)+2)%3
 else if(key==='emf')s.emf=s.emf===false
 else s[key]=!s[key];controls();refresh()
}
$('play').onclick=()=>{
 if(s.loop)stop();else{if(s.phase===100){s.phase=0;refresh()}s.loop=true;last=performance.now();playCycle()}controls()
}
$('pick').onchange=e=>toLesson(e.target.value);$('prev').onclick=()=>select(order[step(i)-1],true)
$('next').onclick=()=>{if(waveActive()){$('physical').click();return}if(step(i)===order.length-1){$('levels').open=true;$('levels').scrollIntoView()}else select(order[step(i)+1],true)}
$('levelBtn').onclick=()=>{$('levels').open=true;$('levels').scrollIntoView({block:'start'})}
$('pathName').onclick=()=>$('mapBtn').click()
$('mapBtn').onclick=()=>{$('look').value='';$('look').dispatchEvent(new Event('input'));$('map').open=true;$('map').scrollIntoView({block:'start'})}
for(let b of document.querySelectorAll('[data-go]'))b.onclick=()=>toLesson(b.dataset.go)
$('reset').onclick=()=>{requestedTune=!player.active();select(i)}
for(let key of ['refs','guide'])$(key+'Btn').onclick=()=>{$(key).open=true;$(key).scrollIntoView({block:'start'})}
$('a0').onclick=e=>{
 if(i!==0||player.active()||!unproject)return;
 let [u,v]=unproject(e.offsetX,e.offsetY)
 if(u<-.5||u>767.5||v<-.5||v>575.5)return
 s.u=Math.max(0,Math.min(767,Math.round(u)));s.v=Math.max(0,Math.min(575,Math.round(v)));controls();refresh()
}
// The assembled housing blocks the sensor. Jump to the exposed, illuminated
// sensor for this view and return to the optical cross-section on rewind.
$('into').addEventListener('click',()=>{
 if(lessons[i].id==='camera'&&player.active()){
  if(Number($('timeBar').value)<800)player.seek(.8)
  viewMode('into')
 }
})
const initial=()=>{
 const at=new URLSearchParams(location.search).get('at')
 const sub=new URLSearchParams(location.search).get('demo')
 if(!location.hash&&(sub==='wave'||sub==='radial')){lessons[2]=sub==='wave'?waveLesson:radialLesson;select(2);return}
 const v=byId(location.hash.slice(1));if(v===2)lessons[2]=glassLesson
 select(v>=0?v:byId('camera'))
 if(v>=0&&at&&/^(?:100|\d{1,2})(?:\.\d+)?$/.test(at))player.seek(Number(at)/100)
}
choices.forEach((label,k)=>{
 const b=document.createElement('button');b.textContent=label;b.id='cue'+k;b.onclick=()=>{s.mask^=1<<k;controls();refresh()};$('cues').append(b)
})
$('coef').onclick=e=>{let b=e.target.closest('button');if(!b)return;s.key=Number(b.dataset.variable);controls();refresh()}
bindProbe(()=>refresh())
for(let [key,value] of [['snapshot',17],['carry',45],['openHand',98]])$(key).onclick=()=>{stop();s.phase=value;controls();refresh()}
const demo=new URLSearchParams(location.search).get('demo');initial();addEventListener('hashchange',()=>{initial();scrollTo(0,0)})
review(order.map(k=>lessons[k].id),id=>toLesson(id),()=>lessons[i].id,()=>{player.stop();endLight();stop();controls()})
if(demo==='review')$('reviewBtn').click()
const monitor=new ResizeObserver(()=>{resize();refresh()})
monitor.observe($('stage'));monitor.observe($('a0'));document.fonts.ready.then(()=>refresh())
$('rectify').onclick=()=>{s.rect=!s.rect;controls();refresh()}


if(demo==='contact'){requestedTune=true;select(7);viewMode('near')}

if(demo==='yaw'){requestedTune=true;select(3);$('sample4').click()}

if(demo==='map')$('mapBtn').click();if(demo==='evidence'){$('levels').open=true;$('levels').scrollIntoView()}
