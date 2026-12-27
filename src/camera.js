import * as T from './vendor/three.module.min.js'
import {P,A,O,N,W,Y,F,eye,level,box,group,label,line,dot,beam,n,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'
import {pixel,pixelFilm} from './pixel.js'

// Ideal thin-lens optics in mm. The opening sequence shows the housing;
// the later cutaway replaces the real compound lens by its effective plane.
const dark='#233445',steel='#83999e',black='#101c29',cyan='#7cebd1',red='#fb785b'
const tau=2*Math.PI,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const cylinder=new T.CylinderGeometry(1,1,1,60),sphere=new T.SphereGeometry(1,46,24)
const cache=new Map()
function part(g,geom,p,xyz,color,a=1){
 const id=color+'-'+a
 if(!cache.has(id))cache.set(id,new T.MeshStandardMaterial({color,roughness:.42,metalness:.32,transparent:a<1,opacity:a,depthWrite:a===1,side:T.DoubleSide}))
 const o=new T.Mesh(geom,cache.get(id));o.position.copy(p);o.scale.set(...xyz);g.add(o)
 return o
}
function disc(g,x,y,z,r,w,col,rot=true){
 const o=part(g,cylinder,P(x,y,z),[r,w,r],col)
 if(rot)o.rotation.z=Math.PI/2
 return o
}
const ring=(x,r,k=0)=>Array.from({length:65},(_,i)=>P(x,Math.sin(tau*i/64)*r,Math.cos(tau*i/64)*r+k))
function housing(split){
 const body=group(level,P(0,30*split,-80*split)),barrel=group(level,P(-22*split,56*split,0))
 box(body,P(50,0,0),38,75,122,dark);box(body,P(49,35,0),39,7,123,steel)
 box(body,P(48,16,52),48,44,28,black);box(body,P(36,-5,53),32,64,25,black)
 disc(body,21,-5,53,12,63,black,false)
 for(let j=-28;j<25;j+=3)box(body,P(8.9,j,53),1.1,.6,7,'#455566')
 box(body,P(49,41,-3),37,14,37,dark);box(body,P(50,49,-3),30,3,26,black)
 box(body,P(46,51,-3),17,1,17,steel)
 for(let z of [-45,29,50]){disc(body,z===50?29:48,41,z,z===50?7:11,6,black,false);disc(body,z===50?29:48,44.4,z,z===50?5:9,1.2,z===50?red:steel,false)}
 for(let zz of [-53,-50,-47,-44,-41])box(body,P(30.4,19,zz),1,9,1.4,steel)
 box(body,P(70,-1,-4),4,61,94,black);box(body,P(72,-1,-4),1,55,88,'#3e6c82')
 for(let yy of [25,15,5,-5,-15])disc(body,71,yy,53,3.1,3,'#5f7380')
 for(let [x,r,l,c] of [[29,34,5,steel],[21,32,14,black],[14,32.2,1.6,cyan],[4,32,18,dark],[-6,32.7,2,black],[-11,33,8,dark],[-16,32.7,2,black],[-17.3,31.5,.9,steel],[-18,30.3,1.3,black],[-18.8,27,.5,'#344b5c'],[-19.2,25,.8,black]])disc(barrel,x,0,0,r,l,c)
 for(let j=0;j<64;j++){
  let t=tau*j/64,grip=box(barrel,P(4,32.1*Math.sin(t),32.1*Math.cos(t)),15,.9,1.3,'#495c6c')
  grip.rotation.x=-t
 }
 part(barrel,sphere,P(-19,0,0),[3.2,22,22],'#245574')
 part(barrel,sphere,P(-22,8,7),[.33,3,7],'#57abbb',.78)
}
function arrows(input,output,end,t,col){
 const from=t<.65?input:output,to=t<.65?output:end
 if(t>.65)beam(input,output,col,.32)
 const q=from.clone().lerp(to,clamp(t<.65?t/.65:(t-.65)/.35))
 beam(from,q,col,.36)
 if(t<.994)dot(q,W,.85)
}
function lensFrame(x,r){
 const plate=group(level,P())
 part(plate,sphere,P(x,0,0),[4.1,23,23],'#60cfee',.32)
 line(ring(x,23),A,.86)
 for(let j=0;j<6;j++){
   const a=j*tau/6,b=(j+1)*tau/6
   const p=t=>P(-.18,Math.sin(t)*r,Math.cos(t)*r)
   line([p(a),p(b)],Y,1)
 }
 // Annular stop adjacent to the principal plane.
 for(let d=r;d<22;d+=.56)line(ring(-.5,d),'#75919f',.58)
}
const mm=x=>n(x,1)+' mm'
function drawCamera(s,fields,phase=5){
 const x=s.range,f=36,focus=f*x/(x-f),pos=48+s.shift,r=s.ap/2
 const split=ease((phase-.45)/.5),cutaway=phase>=1
 const q=P(-x,25,0),flipped=P(focus,-25*focus/x,0),center=P(pos,-25*pos/x,0)
 const blur=2*r*Math.abs(1-pos/focus)
 if(!cutaway){
  housing(split)
  if(split>.14){
   const c=P(48,0,0)
   box(level,P(50,0,0),4,41,53,dark);box(level,c,.7,24,36,'#44b9cb')
   for(let i=-15;i<=15;i+=3)line([P(47,-12,i),P(47,12,i)],A,.6)
   for(let y=-12;y<=12;y+=3)line([P(47,y,-18),P(47,y,18)],A,.62)
   label(c,'感光芯片',A,12,36)
   line([P(-22*split,56*split,0),c,P(50,30*split,-80*split)],N,.86,4)
  }
  label(P(-17-22*split,20+56*split,10),'镜头',A,-14,-28)
  label(P(43,38+30*split,31-80*split),'机身',W,13,-39)
  label(P(29,44+30*split,50-80*split),'快门按钮',Y,14,30)
 }else{
  lensFrame(0,r)
  box(level,P(pos+3,0,0),5,42,54,dark)
  box(level,P(pos+.1,0,0),.22,24.4,36.4,'#286681')
  for(let z=-18;z<=18;z+=2)line([P(pos,-12,z),P(pos,12,z)],A,.48)
  for(let y=-12;y<=12;y+=2)line([P(pos,y,-18),P(pos,y,18)],A,.48)
  for(let z of [-24,24])for(let y=-16;y<18;y+=3)box(level,P(pos+.06,y,z),.8,1.5,2,'#eab466')
  label(P(0,22,0),'等效镜片',A,-20,-39);label(P(-.3,-r,0),'光圈',Y,-30,37)
  label(P(pos,10,8),'感光芯片',A,16,-35)
  line([P(-x,0,0),P(pos,0,0)],N,.72,3)
 }
 // A small two-colour pole in the scene.
 box(level,P(-x,0,0),4,48,4,steel)
 dot(q,Y,4.5);dot(P(-x,-25,0),red,4.5)
 box(level,P(-x,-32,0),26,7,29,'#678096')
 label(q,'发光点',Y,-14,-25)
 const a=clamp((phase-1)*.65),b=clamp((phase-2)*.36+.65)
 const reach=phase<2?a:b
 if(cutaway){
   for(let k=0;k<8;k++){
    const lens=P(0,r*Math.cos(k*tau/8),r*Math.sin(k*tau/8)),hit=lens.clone().lerp(flipped,pos/focus)
    arrows(q,lens,hit,reach,Y)
   }
   if(phase>=3){
     dot(center,O,.88);label(center,blur<.05?'聚成一点':'光斑直径 '+mm(blur),O,19,38)
     if(blur>.02)line(ring(pos-.28,blur/2).map(e=>e.add(P(0,center.y,0))),O,1)
     const c=P(-x,-25,0),dst=P(pos,25*pos/x,0)
     for(let y of [-r,r])arrows(c,P(0,y,0),P(0,y,0).lerp(P(focus,-flipped.y,0),pos/focus),clamp(phase-3),red)
     if(phase>=4)dot(dst,red,.85)
   }
 }
 let g=panel(0,'物体','距镜片 '+mm(x),'上端黄，下端红。',0,0,100,78)
 g.line([0,-25],[0,25],steel,5);g.dot([0,-25],Y,5);g.dot([0,25],red,5)
 g.line([-13,33],[13,33],steel,6)
 const h=panel(1,'感光面上的像',phase>=3?'光斑 '+mm(blur):'等待光线','镜片让上、下两点的光束交叉。',0,0,41,28)
 h.grid(18,12);h.rect(-18,-12,18,12,A)
 if(phase>=3){
    const [x,y]=h.xy([-18,-12]);h.g.beginPath();h.g.rect(x,y,36*h.s,24*h.s);h.g.clip()
    h.dot([0,-center.y],Y,Math.max(2,blur*.5*h.s))
    if(phase>=4){h.line([0,center.y],[0,-center.y],steel,2);h.dot([0,center.y],red,Math.max(2,blur*.5*h.s))}
 }
 fields('光束会聚处',mm(focus),'芯片离镜片',mm(pos),'会聚处到感光面的距离为 '+mm(Math.abs(focus-pos))+'。理想几何光斑直径 '+mm(blur)+'。')
 insideCamera(eye(P(pos-27,0,0),P(pos,0,0),0,431),'芯片正面 · 上红下黄')
 setViews(P(-25-(s.range-144)*.45,0,0),343+(s.range-144)*1.35,P(35,0,0),[-.64,.29,1],190,[-.7,.25,1],1.51,[0,0,1])
}
export const camera={
 id:'camera',nav:'拆开相机',title:'相机里面有什么？',
 intro:'镜头把物体发来的光聚到芯片上。芯片就像一块带刻度的感光面，只有放到光束会聚的位置，细节才清楚。',
 todo:'移动感光面。再缩小光圈，看光斑有什么变化。',
 params:[['range','物体到镜片',130,210,1,144,'mm'],['shift','芯片偏离原位置',-10,12,.5,0,'mm'],['ap','光圈直径',4,38,1,28,'mm']],
 presets:[['对焦',{range:144,shift:0,ap:28}],['失焦',{range:144,shift:10,ap:28}],['缩小光圈',{range:144,shift:10,ap:7}]],
 formula:'1 / f = 1 / 物距 + 1 / 像距',
 math:'理想薄透镜焦距 36 mm。物距 144 mm 时，来自同一个点的光在镜后 48 mm 会合。芯片若更远，光束已经重新张开。',
 why:'物体的每一点都向多个方向发光或反射光。镜头收集同一点的光，光圈控制通过的范围。收小光圈能减小失焦斑，也会减少进光量。实际还有衍射和像差。',
 how:'外壳参考相机结构绘制。剖面用一片理想薄透镜代表整组镜片，忽略镜片厚度、遮挡和衍射。真实相机常移动部分镜片对焦。这里改芯片位置方便观察。',draw:drawCamera
}
const cameraFilm={
 steps:['看外观','打开光圈','光线会合','上下颠倒','移动芯片'],
 samples:()=>({name:'观察位置',positions:[['外观',0,0],['拆解',0,.98],['光路',2,.985],['倒像',3,.998],['光斑',4,.6]]}),
 variants:['合焦','失焦','失焦＋小光圈'],
 draw({j,u,t,variant,fields}){
   const a=variant===2?7:28,h=variant?10:0
   const shift=j===4?(variant===0?8*Math.sin(Math.PI*u):h*ease(u)):0
   drawCamera({range:144,ap:j===1?4+(a-4)*ease(u):a,shift},fields,j+u)
   return ['机身装着芯片，前面的镜头负责收光。看它们怎样分开。','黄点的光向四周散开，只有穿过光圈的一部分进入镜头。','镜片改变光的方向。来自同一物点的光在镜后 48 mm 处相遇。','上端的光落在下方，下端的光落在上方。芯片先接到倒像。',variant===0?'光束交叉后上下倒置。芯片离开焦面时，光点会散开。':variant===1?'芯片后移 10 mm，同一个点铺开成一片，图像变糊。':'同样失焦，缩小光圈后光斑变小，进光量也减少。'][j]
 }
}
export const beginner=[camera,pixel]
export const films={camera:cameraFilm,pixel:pixelFilm}
