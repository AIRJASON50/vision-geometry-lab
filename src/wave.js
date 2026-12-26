import {$,P,A,O,W,N,Y,rad,level,box,label,line,dot,beam,n,insideCamera,setViews,eye} from './scene.js'
import {panel} from './plot.js'
export const waveLesson={
 id:'3',nav:'镜头畸变',title:'光为什么会转弯？',
 intro:'光在玻璃里传播得慢。斜着入射时，同一道波峰的一端先进入玻璃，另一端还在空气里往前赶，波峰的方向就变了。',
 todo:'慢放一次。再试「垂直入射」，两端会同时减速。',
 params:[['incident','入射角',0,60,1,42,'°'],['index','右侧折射率',1,1.8,.05,1.6,''],['moment','慢放进度',0,100,1,50,'%']],
 presets:[['垂直入射',{incident:0,index:1.6}],['斜着入射',{incident:42,index:1.6}],['两边都是空气',{incident:42,index:1}]],
 formula:'光速 v = c / n　　sin θ₁ = n₂ sin θ₂（空气取 n₁ = 1）',
 math:'金线连接同一时刻到达的波峰位置，光沿垂直于波峰的方向传播。白色虚线垂直于玻璃表面，叫法线。所有角度都从法线量起。',
 why:'玻璃中光波的传播速度取决于材料和波长。光从空气斜射入玻璃时，传播方向偏向法线。垂直入射时，即使速度改变，传播方向也不变。',
 how:'这里只看局部平面。换到「直线为何弯」，看同样的折射规律怎样作用在朝向不同的曲面上。本图用相对距离和慢放时间，忽略反射与色散。'
}
export function wavePoint(y,t,sine,index){
 const inside=t+y*sine>=0
 const k=inside?index:1
 const dy=sine/k,dist=(t+y*sine)/k
 return P(Math.sqrt(1-dy*dy)*dist,y-dy*dist,0)
}
export function drawWave(s,fields){
 const alpha=s.incident*rad,a=Math.sin(alpha),k=s.index,beta=Math.asin(a/k)
 const t=(s.moment-50)*2.8
 const front=(b,dt=t)=>wavePoint(b,dt,a,k)
 const middle=front(0),name=k===1?'空气':'玻璃'
 box(level,P(137,0,0),274,374,98,'#63cee8',k===1?.03:.15)
 line([P(0,-187,0),P(0,187,0)],A,.9)
 line([P(-285,0,0),P(270,0,0)],N,.9,5)
 const original=front(0,-246),bent=front(0,222)
 for(let x of [-90,0,90]){
   const u=P(0,x,0),l=u.clone().add(original),r=u.clone().add(bent)
   line([l,u],A,x?.42:.95);line([u,r],O,x?.42:.95)
 }
 function arrow(v,c){
   const end=v.clone(),d=v.clone().normalize().multiplyScalar(v.x<0?-1:1),orth=P(-d.y,d.x,0)
   for(let m of [-1,1])beam(end,end.clone().addScaledVector(d,-12).addScaledVector(orth,m*5),c,1.4)
 }
 arrow(bent,O)
 arrow(original.clone().multiplyScalar(.58),A)
 const draw=(dt,selected)=>{
   const pts=[front(-90,dt)]
   if(a>1e-9&&Math.abs(dt/a)<90)pts.push(P(0,-dt/a,0))
   pts.push(front(90,dt))
   for(let i=1;i<pts.length;i++){
    const f=pts[i-1],g=pts[i]
    if(selected){
     beam(f,g,Y,2.7)
     const e=P(0,0,36)
     for(let z of [1,-1]){
       const u=f.clone().addScaledVector(e,z),v=g.clone().addScaledVector(e,z)
       line([f,u,v,g],Y,.75)
     }
    }else line([f,g],W,.22)
   }
 }
 for(let i=-3;i<=3;i++)if(i!==0&&Math.abs(t+36*i)<194)draw(t+36*i,false)
 draw(t,true)
 for(let b of [-90,0,90])dot(front(b),Y,5.5)
 label(P(-195,120,0),'空气',A,-18,-19)
 label(P(137,97,0),name+'   '+n(100/k,1)+'%',O,0,-22)
 label(P(-190,0,0),'法线',N,-20,24)
 label(front(-90),'同一道波峰',Y,-22,37)
 const hp=panel(0,'同一段时间内走多远','空气取 100%',k===1?'两边同速，波峰方向不变。':'相同时间内，光在玻璃中走得更短。',0,0,248,108)
 for(let i=0;i<2;i++){
   const u=i?1/k:1,txt=i?name:'空气',color=i?O:A,y=i?20:-20
   hp.line([-67,y],[105,y],'#375464',8)
   hp.line([-67,y],[-67+172*u,y],color,8);hp.text([-74,y],txt,color,0,'right')
   hp.text([-67+172*u,y],n(100*u,1)+'%',color,-16)
 }
 const g=panel(1,'传播方向','相对法线',a===0?'光垂直入射。两端同时抵达界面。':k>1?'进入玻璃后，光线偏向法线。':'界面两边折射率相同，光线直行。',0,0,246,165)
 g.line([0,-80],[0,80],A,1.3);g.line([-120,0],[120,0],N,1,true)
 for(const [j,rot,col] of [[-1,alpha,A],[1,beta,O]]){
   const v=[j*86*Math.cos(rot),j*86*Math.sin(rot)]
   g.line([0,0],v,col,2.4);g.dot(v,col,3.5)
   g.path(Array.from({length:23},(_,h)=>[j*30*Math.cos(rot*h/22),j*30*Math.sin(rot*h/22)]),col)
   g.text(v,n(rot/rad,1)+'°',col,-15*j)
 }
 fields('入射角',n(s.incident,1)+'°','折射角',n(beta/rad,1)+'°',!a?'正对界面时，两端同时进入，光线不转弯。':k===1?'两边同速，斜着入射也不转弯。':'波峰转过 '+n((alpha-beta)/rad,1)+'°，传播方向也转过同样的角度。')
 setViews(P(),795,middle,[.27,.18,1],550,[.03,.06,1])
 insideCamera(eye(P(0,0,630),P(),0,611),'正看界面')
}
