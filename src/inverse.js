import * as T from './vendor/three.module.min.js'
import {$,P,rad,F,B,A,O,Y,W,N,n,sg,eye,rig,block,beam,line,dot,label,ax,insideCamera,setViews,modeledCamera} from './scene.js'
import {panel,outline} from './plot.js'
const C=383.5,D=287.5
function pose(s,fields){
 const pos=P(s.x,s.y,s.z),p=P(87,25,-480)
 const q=new T.Quaternion().setFromEuler(new T.Euler(s.pitch*rad,-s.turn*rad,-s.roll*rad,'YXZ'))
 const actual=modeledCamera(pos,q),ref=eye()
 const t=actual.local(P()),pt=actual.local(p),u=actual.pix(p)
 const m=q.clone().invert(),inv=modeledCamera(t,m)
 const chosen=s.flip?inv:actual
 const hit=chosen.pix(p)
 block(p);dot(p,Y,5);rig(actual,A,{z:98});rig(inv,O,{plane:false,ghost:true})
 ax(pos,q,44);ax(P(),new T.Quaternion(),52)
 line([pos,p],A,.95);line([t,p],O,.96,6)
 label(P(),'世界原点',W,-27,-55);label(pos,'光心 C',A,30,-21)
 label(p,'固定方柱',Y,-20,-45);label(t,'把逆变换当位姿',O,-22,47)
 for(let j=0;j<2;j++){
  const k=panel(j,j?'把变换方向反用':'正确观察','中心 u = '+n((j?inv:actual).pix(p)[0])+' px',j?'橙线为错误投影，蓝线为正确投影。':'横移、旋转镜头时，方柱本身不动。')
  k.grid();k.clip();k.cross([C,D],N)
  outline(k,actual,p,A);if(j)outline(k,inv,p,O)
  k.dot((j?inv:actual).pix(p),j?O:Y,3)
 }
 const wrong=inv.pix(p),d=Math.hypot(u[0]-wrong[0],u[1]-wrong[1])
 fields('光轴深度 Z',n(-pt.z)+' mm','方向用反的偏差',n(d)+' px','光心 C = ('+[s.x,s.y,s.z].join(', ')+') mm。世界原点在镜头坐标中为 ('+[t.x,-t.y,-t.z].map(v=>n(v)).join(', ')+') mm。')
 insideCamera(actual,'镜头 · 正确方向');setViews(P(28,10,-212),953,pos,[.86,.55,.51],431)
}
const scale0={x:0,y:0,z:0,turn:0,pitch:0,roll:0}
const extrinsic={id:'extrinsic',nav:'坐标系与六自由度',title:'相机向右走，图像里的物体往哪走？',
 intro:'位置有三个方向，朝向也有三个独立转角，合在一起叫六自由度。下方显示同一块方柱。右图故意把变换方向用反。',
 todo:'点「全零」，再选「右移」。切换「转向方柱」，看平移和转动怎样互相抵消。图外的点不会出现在照片中。',
 params:[['x','光心 X 向右',-105,105,1,65,'mm'],['y','光心 Y 向上',-70,70,1,0,'mm'],['z','光心 Z 向后',-70,70,1,0,'mm'],['turn','水平向右转',-14,14,1,0,'°'],['pitch','向上仰',-12,12,1,0,'°'],['roll','顺时针滚转',-35,35,1,0,'°']],
 presets:[['全零',scale0],['右移',{...scale0,x:65}],['转向方柱',{...scale0,x:65,turn:3,pitch:3}],['绕光轴转',{...scale0,roll:29}]],
 formula:'X相机 = R X世界 + t = R (X世界 − C)<br>X世界 = Rᵀ X相机 + C，C = −Rᵀ t',
 math:'这里 R 把世界方向转到相机。C 是世界中的光心，t 是世界原点在相机里的坐标。三维场景沿右、上、后画轴。读像素时相机沿右、下、前为正，R 已含这次换轴。橙色错误示例在绘图坐标中把位姿用反。',
 why:'相机向右平移时，固定目标相对镜头向左走。水平转动也会改变横坐标。对前后两个不同深度的点，平移的影响大小不同。一个中心点对上，不能证明整台相机对了。',
 how:'先检查变换量对应哪个坐标系、方向和长度单位，再把几个已知点投回画面。把光心代入世界到相机的矩阵应得到原点。光轴前方的点在光学坐标系要有正深度。',draw:pose}
// Scalar Gauss-Newton projection of a two-parameter state onto two observations.
const trueF=500,trueZ=500
function obs(f,z,mode){
 const a=[[100*f/z-100,100/z,-100*f/(z*z)]]
 if(mode===1)a.push([(f-trueF)/3,1/3,0])
 if(mode===2)a.push([(z-trueZ)/3,0,1/3])
 if(mode===3)a.push([100*f/(z+150)-100*trueF/650,100/(z+150),-100*f/((z+150)**2)])
 return a
}
const cost=(f,z,mode)=>Math.sqrt(obs(f,z,mode).reduce((t,r)=>t+r[0]**2,0))
function loss(s,fields){
 let f=s.f0,z=s.z0;const path=[[f,z]]
 for(let i=0;i<s.iter;i++){
  let a=.00001,b=0,d=.00001,u=0,v=0
  for(const [r,x,y] of obs(f,z,s.cue)){a+=x*x;b+=x*y;d+=y*y;u+=r*x;v+=r*y}
  const det=a*d-b*b,df=(b*v-d*u)/det,dz=(b*u-a*v)/det
  let step=1;while(step>1e-5&&cost(f+df*step,z+dz*step,s.cue)>cost(f,z,s.cue))step*=.5
  f+=df*step;z+=dz*step;path.push([f,z])
 }
 const c=eye(P(),null,0,trueF),est=eye(P(),null,0,f)
 const p=P(0,0,-trueZ),q=P(0,0,-z)
 rig(c,A,{z:91});rig(est,O,{ghost:true,z:91})
 block(p,A,false,[100,55,.8]);block(q,O,true,[100,55,.8]);beam(P(),p,A,.85)
 for(let a of [-50,50]){line([P(),P(a,0,-trueZ)],A,.94);line([P(),P(a,0,-z)],O,.92,4)}
 label(p,'参考 500 mm',A,-30,-54);label(q,'求解 '+n(z)+' mm',O,38,50)
 if(s.cue===3){block(P(0,0,-650),A,false,[100,55,.8]);block(P(0,0,-z-150),O,true,[100,55,.8]);label(P(0,0,-650),'另一时刻',W,-12,22)}
 let a=panel(0,'焦距与深度的代价','亮色更好','横轴焦距 320–680 px，纵轴深度向上 320–680 mm。',500,500,360,360)
 const g=a.g
 for(let i=0;i<60;i++)for(let j=0;j<60;j++){
  const x=320+6*i,y=320+6*j,v=1/(1+cost(x+3,y+3,s.cue)/4)
  const [gx,gy]=a.xy([x,1000-y-6]);g.fillStyle='rgb('+[13+138*v,37+200*v,58+161*v].map(Math.round).join(',')+')'
  g.fillRect(gx,gy,a.s*6+.8,a.s*6+.8)
 }
 const points=path.map(([f,z])=>[f,1000-z]);a.path(points,O,2);a.dot(points[0],W,3);a.dot(points.at(-1),O,5);a.cross([500,500],Y,6);a.text([324,345],'Z ↑',W,0,'right',-7);a.text([677,655],'f →',W,0,'left',6)
 let b=panel(1,'两种检验','像素宽度','第一行参加拟合。第二行将目标沿光轴移远 150 mm。',0,0,220,116)
 for(let j=0;j<2;j++){
  const y=j?25:-25
  for(let [w,col,dy] of [[100*trueF/(trueZ+150*j),A,-5],[100*f/(z+150*j),O,6]]){
   b.line([-w/2,y+dy],[w/2,y+dy],col,4)
   b.text([55,y+dy],n(w),col,dy*.65,'left',5)
  }
  b.text([-54,y],j?(s.cue===3?'拟合二':'留出'):'拟合一',W,0,'right',-5)
 }
 const other=100*f/(z+150)-100*trueF/650
 fields('第一幅宽度差',sg(100*f/z-100,2)+' px','深度偏差',sg(z-trueZ,2)+' mm','求得 f = '+n(f,2)+' px，Z = '+n(z,2)+' mm。'+(s.cue===3?'另一幅也参加拟合。':'另一幅只用于检查。')+'第二幅宽度差 '+sg(other,2)+' px。')
 insideCamera(c,'第一幅参考相机');setViews(P(0,0,-300),965,p.clone().lerp(q,.5),[1,.48,.42],413)
}
const valley={id:'valley',nav:'为什么优化不动',title:'图宽对齐后，深度为什么还能错？',
 intro:'同一个 100 mm 的正对平面，在第一张图上宽 100 px。把焦距和深度一起交给求解器。左下图每个位置都是一组可能的参数。',
 todo:'选「错误但零损失」，多迭代几次。再选「加一次已知移动」，把步数调回零后逐步增加。金十字是答案，白点是起点，橙点是当前解。',
 params:[['f0','初始焦距',360,640,5,600,'px'],['z0','初始深度',360,640,5,600,'mm'],['iter','迭代次数',0,10,1,5,'步']],
 presets:[['错误但零损失',{cue:0,f0:600,z0:600,iter:5}],['偏离最低点',{cue:0,f0:600,z0:470,iter:5}],['已标定焦距',{cue:1}],['已知接触深度',{cue:2}],['加一次已知移动',{cue:3}]],initial:{cue:0},
 formula:'w₁ = 100 f / Z<br>w₂ = 100 f / (Z + 150)',
 math:'沿 f 和 Z 一起乘相同比例的方向，第一幅宽度完全不变。代码用阻尼高斯–牛顿法求解。焦距和接触模式分别加入已知值附近的软约束。亮度表示合计残差越小越亮。',
 why:'亮线说明有整排同样好的解。单幅宽度无法排除它们。若能独立测得第二次前后位移 150 mm，两幅图的比值随深度改变，亮线缩成亮点。未知的位移没有同样作用。',
 how:'单说「碰到了」没有给出 500 mm。这里假设指腹位置已由独立标定的追踪系统给出，并且接触面和方向已知。若追踪也有偏差，强制贴合会把误差写入物体位姿。',draw:loss}
export const extra=[extrinsic,valley]
