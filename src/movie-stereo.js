import {P,A,O,Y,W,R,N,B,F,eye,rig,level,box,beam,dot,line,label,n,sg,insideCamera,setViews} from './scene.js'
import {panel} from './plot.js'

const mm=x=>n(x,2)+' mm',px=x=>n(x,2)+' px'
const ease=(u,a=0,b=1)=>{
 const t=Math.max(0,Math.min(1,(u-a)/(b-a)))
 return t*t*(3-2*t)
}
const colors=['#193048','#67a4b7','#fff1ae'],pitch=7,near=500,far=860
const barX=i=>(i-12)*pitch

// Render the front of a striped card. Images contain projected edges and
// brightness only. No world coordinates or depth are passed to the matcher.
function photograph(camera,pattern,z){
 const at=x=>camera.pix(P(x,0,-z))
 return pattern.map((tone,i)=>{
  const x=barX(i),[u,v]=at(x)
  return {tone,u,v,lo:at(x-pitch/2)[0],hi:at(x+pitch/2)[0]}
 })
}
function patches(image,v){
 const out=[]
 for(let i=2;i<image.length-2;i++){
  const {tone,u,v:row}=image[i]
  if(tone===2&&Math.abs(row-v)<1e-6)
   out.push({u,v:row,tones:image.slice(i-2,i+3).map(b=>b.tone)})
 }
 return out
}
function match(images){
 const marks=patches(images[0],images[0][0].v)
 const ref=marks[Math.floor(marks.length/2)],options=patches(images[1],ref.v)
 for(const p of options)p.cost=p.tones.filter((c,i)=>c!==ref.tones[i]).length
 // Deliberately keep the leftmost minimum, even if there is a tie.
 const best=options.reduce((a,b)=>a.cost<=b.cost?a:b)
 return {ref,options,best,tie:options.filter(p=>p.cost===best.cost).length>1}
}
function scan(row,ref,options,best,u){
 // Pause on each bright stripe, then slide the window to the best one.
 const phase=u/.15,i=Math.min(Math.floor(phase),options.length-1)
 const a=options[i],b=options[i+1]||best
 const t=i===options.length-1?ease(u,.75,.86):ease(phase-i,.58,1)
 if(t===0)return a
 if(t===1)return b
 const x=a.u+(b.u-a.u)*t,width=row[0].hi-row[0].lo
 const tones=ref.tones.map((_,k)=>row.find(p=>p.hi>x+(k-2)*width).tone)
 return {u:x,tones,cost:tones.filter((c,k)=>c!==ref.tones[k]).length}
}

// For a rectified pair the horizontal slopes are dx/dZ. Solve
// xL + slopeL*Z = xR + slopeR*Z using only the measured pixel pair.
function intersect(l,r,left,right){
 const slope=(c,u)=>c.ray(u,left.v,1).x-c.pos.x
 const delta=slope(l,left.u)-slope(r,right),b=r.pos.x-l.pos.x
 if(b<=0||delta<1e-10)return null
 return l.ray(left.u,left.v,b/delta)
}

function card(pattern,z){
 box(level,P(0,0,-z-4),pattern.length*pitch+5,72,6,'#839dae')
 pattern.forEach((tone,i)=>box(level,P(barX(i),0,-z-1),pitch,60,2,colors[tone]))
}
function screen(c,u,v,col,shift){
 // A cropped virtual image in front of each pinhole, at a common scale.
 const at=(x,y)=>c.ray(x,y,108).add(shift)
 const edge=[[-128,-54],[128,-54],[128,54],[-128,54],[-128,-54]]
 line(edge.map(([x,y])=>at(c.cx+x,c.cy+y)),col,.92)
 line([at(c.cx-128,v),at(c.cx+128,v)],col,.72)
 line([at(c.cx,c.cy-54),at(c.cx,c.cy+54)],N,.8,3)
 const p=at(u,v)
 dot(p,col,2.6)
 return p
}
function drawScene({j,u,cams,pattern,z,ref,right,point,b,scanX,err}){
 const [l,r]=cams,target=P(0,0,-z),cols=[A,O],dirs=[ref.u,right],single=!b
 card(pattern,z)
 dot(target,Y,4)
 rig(l,A,{plane:false})
 if(b){
  rig(r,O,{plane:false})
  beam(l.pos,r.pos,W,1.35)
  label(P(),'基线 B = '+mm(b),W,-12,45)
 }else label(l.pos,'两眼重合 · B = 0',W,-18,40)
 if(j<3){
  const merge=j===2?ease(u,0,.6):0,images=[]
  for(let k=0;k<2;k++){
   if(single&&k&&j===0)continue
   const c=cams[k],col=cols[k],p=k&&j===1?P(scanX,0,-z):target
   const shift=P(-c.pos.x*merge,(k?-19:19)*merge,0)
   const hit=screen(c,dirs[k],ref.v,col,shift)
   images.push(hit)
   if(j===0){
    line([p,c.pos],col,.75,6)
    const head=p.clone().lerp(c.pos,ease(u,k*.22,.7+k*.22))
    beam(p,head,col,1.55)
    dot(head,W,4.6)
    if(b)label(c.pos,k?'右眼':'左眼',col,k?22:-20,-24)
   }else if(j===1){
    beam(c.pos,p,col,k?1.6:1.15)
    if(k){
     const x=2.5*pitch
     line([[-x,-32],[x,-32],[x,32],[-x,32],[-x,-32]].map(([a,y])=>P(a+scanX,y,-z+.6)),O)
     dot(p,O,3.4)
     label(p,'右眼候选',O,21,32)
    }
   }else{
    line([c.pos,c.ray(dirs[k],ref.v,z)],col,.8,5)
   }
  }
  if(j===2){
   const rows=images.map(p=>P(p.x,0,p.z))
   images.forEach((p,k)=>line([p,rows[k]],cols[k],.9,2))
   const end=rows[0].clone().lerp(rows[1],ease(u,.6,.94))
   if(merge===1){
    beam(rows[0],end,Y,1.5)
    label(rows[0],'视差 d = '+px(ref.u-right),Y,30,35)
   }else label(images[0],'对齐两图的主点',W,30,35)
  }
  label(target,j===1?'左眼选中':'目标亮纹',Y,-15,-36)
 }else if(!point){
  const a=l.ray(ref.u,ref.v,220),f=l.ray(ref.u,ref.v,900)
  beam(l.pos,f,A,1.3)
  for(const depth of [260,500,800])dot(l.ray(ref.u,ref.v,depth),W,3.2)
  const choice=a.clone().lerp(f,ease(u))
  dot(choice,O,5.5)
  label(choice,'候选 '+mm(-choice.z),O,16,40)
  label(target,'整条射线都符合',Y,-18,-42)
 }else if(j===4){
  // Translate the right ray parallel to itself. At depth Z the two
  // endpoints are B apart. Their separation on a shared image is d px.
  const slide=ease(u,0,.46),offset=P(-b*slide,0,0)
  const origin=r.pos.clone().add(offset),tip=point.clone().add(offset)
  line([r.pos,point],N,.85,5)
  beam(l.pos,point,A,1.5)
  beam(origin,tip,O,1.5)
  dot(origin,O,3.7)
  beam(point,tip,W,1.6)
  dot(point,Y,4)
  if(slide<1)label(origin,'右射线平移一个 B',O,20,-34)
  else{
   label(tip,'这段也长 B',W,-14,-31)
   const t=.43*ease(u,.46,.86),a=l.pos.clone().lerp(point,t),e=l.pos.clone().lerp(tip,t)
   beam(a,e,Y,2)
   if(t>.18)label(a,'图上相隔 d 像素',Y,22,35)
  }
 }else{
  const reached=j===5?1:ease(u,.32,.9)
  const a=l.ray(ref.u,ref.v,-point.z*(j===3?ease(u,0,.52):1))
  const e=r.ray(right,ref.v,-point.z*reached)
  if(j===3){
   screen(l,ref.u,ref.v,A,P())
   screen(r,right,ref.v,O,P())
  }
  if(err)line([r.pos,target],N,.93,6)
  for(const [c,q,col] of [[l,a,A],[r,e,O]]){
   beam(c.pos,q,col,1.55)
   if(j===3)dot(q,col,3.8)
  }
  if(j===3&&reached<1){
   label(a,'左眼视线',A,-14,-34)
   if(reached>0)label(e,'右眼视线',O,18,32)
  }else{
   if(err){
    beam(point,target,R,1.4)
    label(target,'实际亮纹',Y,-15,-36)
   }
   dot(point,err?O:Y,5)
   label(point,(err?'估计 ':'交点 ')+mm(-point.z),err?O:Y,18,36)
  }
 }
 insideCamera(l,'左眼看亮纹')
 const focus=point&&j>=3?point.clone().lerp(target,.5):target
 setViews(P(0,0,-350),1080,focus,[.94,1,.84],Math.max(305,focus.distanceTo(target)*4),[.48,.55,1],1.55)
}

// Both crops use the same horizontal pixel scale and the same principal point.
function stripes(h,image,cx,y,height){
 for(const b of image)h.rect(b.lo-cx,y-height,b.hi-cx,y+height,colors[b.tone],.5,colors[b.tone])
 h.line([-128,y],[128,y],W,1,true)
}
function sensors({j,images,cams,ref,right,candidate,locked,tie}){
 for(let k=0;k<2;k++){
  const col=k?O:A,cx=cams[k].cx,image=images[k],p=k?candidate:ref
  const x=(k?right:ref.u)-cx,width=(image[0].hi-image[0].lo)*2.5
  const title=k?j?'右眼找同纹':'右眼成像':j?'左眼取五条':'左眼成像'
  const foot=!j?'虚线是同一行，v = '+px(ref.v):!k?'以亮纹为中心，记下五条的颜色。':
   locked&&tie?'两处都吻合，取最左边会认错。':'红框表示与左眼不同的条纹。'
  const h=panel(k,title,k&&j?'不同 '+p.cost+' / 5':'u = '+px(cx+x),foot,0,0,260,116)
  const y=j?-14:0
  h.grid(8,4)
  stripes(h,image,cx,y,j?16:28)
  h.line([0,-54],[0,20],N,1,true)
  h.rect(x-width,y-(j?22:33),x+width,y+(j?22:33),col,2)
  h.dot([x,y],col,3.8,false)
  h.text([x,j?-36:-33],j?'u = '+n(cx+x,2):k?'右眼':'左眼',col,-11)
  if(j){
   const dx=20
   for(let i=0;i<5;i++){
    const a=(i-2.5)*dx,diff=p.tones[i]!==ref.tones[i]
    h.rect(a,23,a+dx-1,50,diff?R:col,diff?2.4:1,colors[p.tones[i]])
   }
   h.line([x-width,y+22],[-50,23],col)
   h.line([x+width,y+22],[50,23],col)
  }else h.text([0,33],'主点 '+n(cx),N,11)
 }
}
function disparity({images,cams,ref,right,d,j,u}){
 const cx=cams[0].cx,L=ref.u-cx,Q=right-cx
 const h=panel(0,'两图对齐主点','d = '+px(d),'上图是左眼，下图是右眼。两图横轴刻度相同。',0,0,260,116)
 h.grid(8,4)
 const t=j===2?ease(u,0,.65):1
 for(const [i,x,y,col] of [[0,L,-32,A],[1,Q,32,O]]){
  stripes(h,images[i],cx,y,12)
  h.dot([x,y],col,4,false)
  h.line([x,y],[x,y*(1-t)],col,1.7,true)
 }
 h.line([0,-55],[0,55],N,.9,true)
 const end=L-d*(j===2?ease(u,.55,.89):1)
 h.line([L,0],[end,0],Y,2.3)
 if(t===1)h.text([(L+Q)/2,0],d?'d':'d = 0',Y)
 h.text([L,-44],'左 '+n(ref.u,2),A,-10)
 h.text([Q,44],'右 '+n(right,2),O,10)
}
function ruler({u,best,right,ref,d,offset,tie}){
 const h=panel(1,'横坐标相减',offset?'右点左偏 1 px':'左减右',
  !d?'同一列，横向差为零。':tie?'匹配错了，量到的是两条不同亮纹的间距。':
  offset?'放大右眼的读数，右移为正方向。':'从右眼的列数，数到左眼的列数。',0,0,240,110)
 const left=-94,last=94
 const margin=Math.min(46,h.h/2-10)
 h.text([0,0],'d = '+n(ref.u,2)+' − '+n(right,2),W,-margin)
 const span=offset?1:Math.max(10,Math.ceil(d/10)*10),scale=188/span
 const start=offset?best.u-1:right,end=offset?best.u:ref.u
 const x=v=>left+scale*(v-start)
 h.line([left,0],[last,0],N)
 for(let i=0;i<=10;i++)h.line([left+i*18.8,-5],[left+i*18.8,5],N)
 h.line([x(right),0],[x(right)+(x(end)-x(right))*ease(u,.28,.94),0],Y,2.5)
 h.dot([x(end),0],A,4)
 h.dot([x(right),0],O,4,false)
 h.text([x(right),0],n(right,2),O,-17)
 h.text([x(end),0],n(end,2),A,17)
 h.text([0,0],offset?'右眼偏移 '+px(right-best.u):'d = '+px(d),Y,margin)
}
function depthDiagram({j,u,b,point,cams}){
 if(!point){
  const h=panel(1,'重合射线','B = d = 0','沿这条射线选点，两眼看到的列数都不变。',0,0,240,110)
  h.line([-102,8],[102,8],A,2)
  for(const depth of [260,500,800]){
   const x=-102+depth*.225
   h.dot([x,8],W,3.4)
   h.text([x,8],n(depth,0),W,-17)
  }
  h.dot([-102+(220+680*ease(u))*.225,8],O,5)
  h.text([0,0],'d / f = B / Z = 0',Y,-44)
  h.text([0,0],'候选深度 (mm)',N,39)
  return
 }
 const translate=j===4,e=translate?ease(u,0,.46):0
 const h=panel(1,translate?'平移右射线':'反投影',translate?'方向不变':'俯视示意',
  translate?(e===1?'d/f = B/Z，所以 d = fB/Z。':'右射线平移 B，方向不变。'):'像素确定方向。两条视线的交点给出深度。',0,0,240,118)
 const x=m=>m*100/b+50*e,left=[x(cams[0].pos.x),40],r=[x(cams[1].pos.x)-100*e,40]
 const tip=[x(point.x),-36],q=[x(point.x)-100*e,-36]
 const along=(a,v,t)=>a.map((k,i)=>k+(v[i]-k)*t)
 if(translate){
  h.line([x(cams[1].pos.x),40],tip,N,1,true)
  h.line(tip,q,W,2)
  if(e>.7)h.text(along(tip,q,.5),'B',W,-11)
 }
 h.line(left,along(left,tip,translate?1:ease(u,0,.52)),A,2)
 h.line(r,along(r,q,translate?1:ease(u,.32,.9)),O,2)
 h.dot(left,A,3.7)
 h.dot(r,O,3.2)
 if(!translate){
  h.line(left,r,W)
  h.text([0,51],'基线 B',W)
  if(u>=.9){h.dot(tip,Y,4);h.text(tip,'交点',Y,-12)}
 }else if(e===1){
  const t=.43*ease(u,.46,.86)
  h.line(along(left,tip,t),along(left,q,t),Y,2.5)
  h.text([0,51],'共同起点',W)
  if(t>.35)h.text(along(left,along(tip,q,.5),t),'d',Y,-12)
 }
}
function triangles({u,d,b,point}){
 const h=panel(0,'相似三角形','d / f = B / Z','焦距 f = '+px(F)+'。两轴比例作了示意缩放。',0,0,240,118)
 const x=-144*point.x/b,apex=[x,46]
 const base=t=>[-72,72].map(a=>[x+(a-x)*t,46-82*t])
 const triangle=(t,col,fill)=>{
  const [a,b]=base(t)
  h.path([apex,a,b,apex],col,1.7,fill)
 }
 triangle(1,A,'#51dcff15')
 const t=1-.57*ease(u,.35,.85)
 triangle(t,Y,'#ffcf5e22')
 h.line([x,-36],apex,N,1,true)
 h.text([0,-36],'B = '+mm(b),A,-14)
 h.text([96,21],'Z',A)
 h.line([78,-36],[78,46],A)
 if(t<.6){
  h.line([-44,base(t)[0][1]],[-44,46],Y)
  h.text([-56,28],'f',Y)
  h.text([x*(1-t),base(t)[0][1]],'d = '+px(d),Y,-10)
 }
}
function comparison({cams,point,offset,tie,z,d}){
 const [l,r]=cams,sample=P(0,0,-near),[u,v]=l.pix(sample),right=r.pix(sample)[0]
 const nearLoss=near+intersect(l,r,{u,v},right-1).z
 const rows=tie?[['实际',z,A],['错配',-point.z,R]]:
  [['近处 '+near,offset?nearLoss:u-right,A],['现在 '+n(z,0),offset?z+point.z:d,O]]
 const h=panel(1,tie?'深度对比':offset?'多 1 px 少算':'距离和视差',tie?'mm':'距离 (mm)',
  tie?'重复条纹也能给出交点。错配让交点提前。':offset?'同样多算一个像素，目标越远，深度少算得越多。':'目标后退，两个像素位置靠拢，视差变小。',0,0,240,116)
 const scale=198/(tie?far:offset?24:u-right)
 rows.forEach(([name,value,col],i)=>{
  const y=i*54-38
  h.text([-102,y],name,W,0,'left')
  h.text([102,y],offset||tie?mm(value):px(value),col,0,'right')
  h.rect(-100,y+15,100,y+26,'#233e50',1,'#233e50')
  h.rect(-100,y+15,-100+value*scale,y+26,col,1,col)
 })
}

function draw({j,u,variant,fields,math}){
 const b=variant===1?0:B,offset=variant===2
 const cams=[eye(P(-b/2,0,0)),eye(P(b/2,0,0))]
 const z=near+(far-near)*(j===5?ease(u,0,.88):0)
 const code=[1,0,2,1,0]
 const pattern=[0,0,2,1,1,...(variant===3?code:[0,1,2,0,0]),...code,0,0,2,1,0,0,1,2,0,1]
 const images=cams.map(c=>photograph(c,pattern,z))
 const {ref,options,best,tie}=match(images)
 const locked=j!==1||u>=.86
 const candidate=j===0?options[Math.floor(options.length/2)]:locked?best:scan(images[1],ref,options,best,u)
 const right=candidate.u-(offset&&j>=2?(j===2?ease(u,.36,.88):1):0)
 const d=ref.u-right,point=intersect(...cams,ref,right)
 // Only the search highlight is mapped back to the display card.
 const row=images[1],scanX=pattern.length*pitch*((right-row[0].lo)/(row.at(-1).hi-row[0].lo)-.5)
 const state={j,u,b,cams,pattern,z,images,ref,right,best,candidate,locked,tie,offset,d,point,scanX,err:tie||offset}
 if(j===0)math('两光心相距 '+mm(b)+'　 ·　焦距 '+px(F))
 if(j===1)math('比对相邻 5 条纹，亮度不同的有 '+candidate.cost+' 条。'+(tie?'两处同分，左侧优先。':''))
 if(j===2||j===3)math('d = '+n(ref.u,2)+' − '+n(right,2)+' = '+px(d))
 if(j===4)math(point?'d / f = B / Z　→　d × Z = f × B':'0 / f = 0 / Z　任意正深度都符合')
 if(j===5)math(!point?'B 和 d 都为 0，无法相除。':'Z ≈ '+n(F,2)+' × '+n(b,2)+' ÷ '+n(d,2)+' ≈ '+mm(F*b/d)+'\n'+(offset?'多 1 px　500 mm 处少算 '+mm(near-F*b/(F*b/near+1))+'，860 mm 处少算 '+mm(far-F*b/(F*b/far+1)):tie?'错配后少算 '+mm(z-F*b/d):'像素单位约掉，结果和基线同为毫米。'))
 drawScene(state)
 if(j<2)sensors(state)
 else{
  if(j===4&&point)triangles(state)
  else disparity(state)
  if(j===2)ruler(state)
  else if(j===5&&point)comparison(state)
  else depthDiagram(state)
 }
 if(j===0){
  fields('左眼横坐标',px(ref.u),'右眼横坐标',px(right),
   b?'两眼已校正，焦距和主点相同。光心相距 '+mm(b)+'，同一亮纹落在同行的不同列。':'两眼在同一位置，朝向也相同。同一亮纹落在完全相同的像素上。')
  return b?'同时拍同一点。两眼已水平校正，焦距和主点相同，亮纹在同一行左右错开。':'两眼光心重合，两幅图中亮纹的位置也重合。'
 }
 if(j===1){
  fields('当前右眼列',px(right),'不同条纹',candidate.cost+' / 5',
   !locked?'每次对准一条亮纹，比较它和两侧共五条颜色。颜色不同的条数越少，匹配越好。':
   tie?'有两处完全一样。这里故意取最左边的一处，认错了亮纹。':'只有一处五条颜色全对，记下它的横坐标。')
  return !locked?'只沿右图同一行搜索，逐一比对五条颜色。':tie?'两处图案一样，选最左边那处就认错了。':'五条颜色都相同，找到右图中的同一条亮纹。'
 }
 if(j===2){
  fields('视差 d',px(d),'基线 B',mm(b),'d = u左 − u右 = '+n(ref.u,2)+' − '+n(right,2)+' ≈ '+px(d)+'。')
  return !b?'主点对齐后亮纹重叠，两眼视差为零。':offset?'右眼读数向左偏一个像素，视差就多一个像素。':
   tie?'右眼认成左边的另一条亮纹，量出的视差偏大。':'对齐两图的主点，左眼列数减去右眼列数就是视差 d。'
 }
 if(!point){
  fields('视差 d',px(d),'深度 Z','无法确定','B = 0，d = 0。任意正深度都满足 d = fB/Z，不能用 0 除以 0 求深度。')
  return ['两条反投影射线完全重叠，每一点都能同时对上。','没有基线，三角形塌成一条线，任意深度都符合。','亮纹后退，两眼仍看同一列。零视差无法定出深度。'][j-3]
 }
 if(j===3){
  fields('左眼横坐标',px(ref.u),'右眼横坐标',px(right),
   '从光心穿过各自像素。'+(u<.9?'单条视线只确定方向，等第二条视线与它相交。':
    tie?'两条线在错误的位置相交。同行无法排除错配。':offset?'右眼偏了一个像素，交点落到亮纹前面。':'两条视线在同一条亮纹处相交。'))
  return u<.32?'从左眼像素往回看，整条线上的点都可能。':tie?'右眼认错亮纹，两条射线仍能相交，交点却偏近。':
   offset?'右眼视线稍偏，交点就提前了。':'从右眼像素再引一条射线，两线交点确定空间位置。'
 }
 if(j===4){
  fields('焦距 f',px(F),'基线 B',mm(b),'小三角形的底和高是 d、f，大三角形的是 B、Z。底高比相同，d/f = B/Z，所以 d = fB/Z。')
  return u<.46?'把右射线平移到左光心，远端也平移了一个基线 B。':'小三角形的底是视差 d、高是焦距 f。大三角形的底是眼距 B、高是深度 Z。底高比相同。'
 }
 const estimate=F*b/d
 fields('视差 d',px(d),'算得深度 Z',mm(estimate),
  'Z = fB/d ≈ '+px(F)+' × '+mm(b)+' ÷ '+px(d)+'。'+
  (tie||offset?'与实际相差 '+sg(estimate-z,2)+' mm。':'像素单位约掉，留下基线的单位毫米。'))
 return tie?'错配使视差偏大，换算出的距离比实际短。':offset?'远处视差更小，多一个像素，算出的深度就少得更多。':
  '目标后退，视差 d 变小。深度沿镜头正前方量，斜着量通常更长。'
}

export const films={
 '4':{
  steps:['两眼成像','同行找亮纹','量出视差','反投找交点','相似三角形','换算成毫米'],
  samples:()=>({name:'停在同一次测量',positions:[['匹配',1,.943],['视差',2,.96],['交点',3,.965],['500 mm',5,0],['860 mm',5,1]]}),
  variants:['正常匹配','无基线','远处多1像素','认错亮纹'],
  draw
 }
}
