import {P,A,O,Y,N,W,eye,level,box,line,dot,beam,label,n,setViews,insideCamera} from './scene.js'
import {panel} from './plot.js'
const cols=12,rows=8,pitch=21,mid=4*cols+6,capacity=1000
const cs=['#fc6d65','#46ce94','#539bff'],code=['R','G','B']
const channel=(x,y)=>(x%2)+(y%2),clip=x=>Math.max(0,Math.min(1,x))
const center=(x,y,z=0)=>P((x-5.5)*pitch,(3.5-y)*pitch,z)
const rgb=arr=>'rgb('+arr.map(x=>Math.round(255*clip(x))).join(',')+')'
const grid=(h,x,y,c,fill)=>h.rect(x+.015,y+.015,x+.985,y+.985,c,.65,fill)
const rim=(x,y,z)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]].map(([i,j])=>center(i-.5,j-.5,z))
function colorAt(x,y,dx,stripes){
 if(stripes){const c=(x%1)<.5?.96:.04;return [c,c,c]}
 const r=Math.exp(-.19*((x-6.4-dx)**2+(y-4.4)**2))
 return [.05+.92*r,.11+.49*r,.23-.11*r]
}
// Integrate incident irradiance over each square, then sample its filter.
// The Bayer reconstruction averages immediate neighbours of the missing colour.
function expose(s,elapsed){
 const vals=[]
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  let ch=channel(x,y),v=0
  for(let a=0;a<8;a++)for(let b=0;b<8;b++)v+=colorAt(x+(a+.5)/8,y+(b+.5)/8,s.dx,s.bars)[ch]/64
  const q=Math.min(capacity,v*elapsed*100)
  vals.push({x,y,ch,v,q,dn:Math.round(q/capacity*255)})
 }
 for(let p of vals){
  const adj=[]
  for(let y=Math.max(p.y-1,0);y<Math.min(rows,p.y+2);y++)for(let x=Math.max(p.x-1,0);x<Math.min(cols,p.x+2);x++)adj.push(vals[y*cols+x])
  p.color=cs.map((_,k)=>{
   if(p.ch===k)return p.dn
   const ns=adj.filter(a=>a.ch===k);return Math.round(ns.reduce((v,n)=>v+n.dn,0)/ns.length)
  })
 }
 return vals
}
function illuminate(s,fields,phase){
 const start=phase<1,q=clip(phase-1),elapsed=q*s.exp
 const vals=expose(s,elapsed),m=vals[mid],read=clip(phase-2),rgbMix=clip(phase-3)
 const lift=52-36*clip(phase)
 box(level,P(0,0,-11),cols*pitch+13,rows*pitch+13,12,'#23676e')
 for(let p of vals){
  const {x,y,ch,q,dn}=p,c=cs[ch],where=z=>center(x,y,z)
  box(level,where(-3),20.3,20.3,4,'#10263b')
  const height=q/capacity*14
  if(height>.01)box(level,where(height*.5),13,13,height,'#ffbc43',.92)
  box(level,where(lift),19,19,1.5,c,start?.75:.37)
  if(read>0&&y*cols+x<read*cols*rows){
   // Quantise display tint only to keep the Three.js material cache bounded.
   const k=rgbMix?rgb(p.color.map(v=>Math.round(v/32)/8)):c
   box(level,where(-18),17.5,17.5,1,k)
  }
 }
 const cur=center(6,4,lift),end=center(6,4,0)
 for(let j=0;j<6;j++){
   const entry=cur.clone().add(P(0,0,60)),t=(phase*2.1+j/6)%1
   const start=entry.clone().add(P((j%3-1)*6,(Math.floor(j/3)-.5)*9,0))
   const path=[start,start.clone().setZ(lift),start.clone().setZ(0)]
   if(j<2)line(path,W,.53,4)
   if(phase<2){
    const v=t<.6?path[0].clone().lerp(path[1],t/.6):path[1].clone().lerp(path[2],(t-.6)/.4)
    if(t<.6||j%3===0||s.bars)dot(v,t<.6?W:cs[m.ch],1.52)
   }
 }
 line(rim(6,4,lift+1),Y);line(rim(6,4,0),Y)
 label(center(1,0,lift),'彩色滤片',W,-10,-38)
 label(cur,'第 7 列 · 第 5 行',Y,13,-45)
 label(center(11,6,-2),'感光单元',A,18,32)
 if(phase>=2){
   const row=Math.min(7,Math.floor(read*8))
   const p=center(-.6,row,lift+3),b=center(11.6,row,lift+3)
   beam(p,b,W,.85);label(b,'读出第 '+(row+1)+' 行',W,13,-20)
 }
 const fill=phase>=3
 let h=panel(0,phase<1?'连续的光斑':'滤色阵列 · RAW',phase<1?'放大示意':('曝光 '+n(elapsed,1)+' ms'),phase<1?'金框是一格的面积。':'每格只记录自己的一个数。',6,4,12.45,8.55)
 if(phase<1){
  const {g,xy,s:unit}=h
  for(let y=0;y<rows*6;y++)for(let x=0;x<cols*6;x++){
    g.fillStyle=rgb(colorAt((x+.5)/6,(y+.5)/6,s.dx,s.bars))
    g.fillRect(...xy([x/6,y/6]),unit/6+.4,unit/6+.4)
  }
  if(phase>.4)h.grid(12,8)
 }else for(let p of vals)grid(h,p.x,p.y,'#18384c',rgb(cs.map((_,i)=>i===p.ch?p.dn/255:0)))
 h.rect(6,4,7,5,Y,1.9)
 if(fill){
  let k=panel(1,'相邻格补颜色',rgbMix===1?'RGB':'逐列重建','红格实测红色，绿、蓝由邻格估计。',6,4,12.45,8.55)
  for(let p of vals)grid(k,p.x,p.y,'#243545',rgb(p.x+1<=rgbMix*cols?p.color.map(v=>v/255):cs.map((_,i)=>i===p.ch?p.dn/255:0)))
  k.rect(6,4,7,5,Y,1.9)
 }else{
  let k=panel(1,'一格怎样读出亮度',m.q>=capacity?'已饱和':'示例容量 1000 e⁻','光照越强、曝光越久，积累的电荷越多。',0,0,240,99)
  k.rect(-93,-9,93,9,N,1.6);k.rect(-93,-9,-93+186*m.q/capacity,9,Y,1,Y)
  k.text([0,-31],n(m.q,0)+' / 1000 e⁻',Y);k.text([0,31],phase<2?'积累电荷':'8 位数字值  '+m.dn+' / 255',W)
 }
 fields(fill?'红格实测值':'累计电子数（示意）',fill?String(m.dn):n(m.q,0)+' e⁻',fill?'输出 RGB（补色后）':'8 位读数',fill?m.color.join(' / '):phase<2?'尚未读出':String(m.dn),
 '按光强在每格面积和曝光时间上积分，容量上限 1000 个电子。教学中把电荷线性映射到 0 到 255。'+(m.q>=capacity?'已经饱和，无法知道光究竟多强。':''))
 const head=eye(P(0,0,260),P(),0,570)
 setViews(P(0,0,15),438,cur,[.53,-.96,1.15],160,[.36,-.8,.67],1.49)
 insideCamera(head,'正看感光阵列')
}
export const pixel={
 id:'pixel',nav:'像素从哪来',title:'一束光怎样变成一个像素？',
 intro:'感光芯片把连续的光分格测量。每格在曝光期间积累电荷，再读成一个数。图像里某一行、某一列存下的数值就是像素值。',
 todo:'移动光斑，再延长曝光。观察红格何时不再变亮。',
 params:[['exp','曝光时间',1,28,1,8,'ms'],['dx','光斑横移',-3,3,.25,0,'格']],
 presets:[['正常',{exp:8,dx:0,bars:0}],['过曝',{exp:22,dx:0,bars:0}],['细条纹',{exp:8,dx:0,bars:1}]],initial:{bars:0},
 formula:'每格电子数 ∝ 曝光时间 × 该格收到的光功率',
 math:'常见 CMOS 芯片由许多带光电二极管的感光单元组成。光子能产生电荷，读出电路把电荷变成电压，模数转换器再把电压量化为数字。光电转换有损耗和噪声。',
 why:'典型 Bayer 阵列中，一个感光单元前有一种颜色的滤片。去马赛克算法从邻域补出另外两个通道。输出像素是数字图像中的样本，裁剪、缩放或合并后不一定与物理单元一一对应。',
 how:'本例放大 12×8 个单元，颜色按邻格线性平均估计。忽略噪声、黑电平、白平衡和伽马。真实相机的图像分辨率和位深要从实际数据检查。',
 draw(s,fields){illuminate(s,fields,4)}
}
export const pixelFilm={
 steps:['把光分格','积累电荷','读成数字','补出颜色','检查丢失'],
 variants:['普通光斑','过曝','细条纹'],
 draw({j,u,variant,fields,math}){
   const p=j+u,settings={dx:0,bars:+(variant===2),exp:variant===1?22:8}
   illuminate(settings,fields,p)
   if(j>=2){
    const m=expose(settings,settings.exp)[mid]
    math(j>=3?'红 '+m.dn+'　绿 '+m.color[1]+'　蓝 '+m.color[2]+'　·　后两项由邻格补出':'取整（'+n(m.q,1)+' ÷ 1000 × 255）= '+m.dn)
   }
   return ['光斑原本连续。芯片分成许多小格，分别测量落在每格里的光。','金框是一格红色滤片。透过的光在硅里产生电荷，黄色高度表示累计量。','电路读出电荷，转换成数。这里用 8 位，最暗是 0，最亮是 255。','红格只直接测红色。用周围的绿格和蓝格估计另外两种颜色。',
   ['一张图的像素坐标来自行列编号。单靠一个亮度值，得不到光源距离。','电荷装满后，再加光也只能读到 255。高光里的差别丢了。','每格覆盖半白半黑，细条纹和均匀灰面读数相同，条纹消失了。'][variant]][j]
 }
}
