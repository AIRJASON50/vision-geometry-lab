// Original memory cues. Always show the scope with the cue during review.
export const cues={
 camera:'孔管光多光少，焦面管点大点小。',pixel:'一格攒光，一行读数，邻格补色。',
 1:'一眼定方向，线上缺距离。',2:'焦距管放大，主点管平移。',3:'斜入射会折，放大率变才会弯。',
 optics2:'先减裁边，再算缩放。',extrinsic:'先看从哪到哪，再谈旋转平移。',
 4:'同点左右找，近差大，远差小。',epipolar:'极线缩范围，纹理认同点。',5:'头动桌不动，回投还要看背景。',
 rig:'手上看共动，桌上看位移。',what:'一项动，另一项能抵消，就还要找新证据。',
 tri:'一线没深浅，两线看夹角，多线比垂距。',calib:'正拍量大小，斜拍分远近。',cloud:'先认同一点，再把像素放回线。',pnp:'已知形和尺，反推转和移。',
 contour:'顺边滑难辨，跨边挪才显。',handeye:'单轴藏偏移，换轴看差异。',
 clockfit:'匀速像偏移，换向验延迟。',9:'挪一点看多帧，转一帧看多点。',scale:'全景同倍放，照片量不出长。',valley:'下坡降误差，谷底找多解。',
 6:'腕机跟着走，还得从外瞅。',emf:'线圈到指腹，还差一段路。',7:'同样慢一拍，换向偏差反过来。',
 rolling:'逐行拍会斜，曝光久会糊。',8:'正面看重合，侧面量间隔。',symmetry:'轮廓分不清，找纹理和端点。',verify:'重复看抖动，换尺查偏差。'
}
const routes=[
 ['快速入门',['camera','pixel','1','4','tri','9','verify']],
 ['标定镜头',['camera','2','3','optics2','calib','extrinsic','handeye']],
 ['恢复三维',['1','epipolar','4','cloud','pnp','contour','9']],
 ['手物接触',['rig','5','6','emf','7','clockfit','8']],
 ['排查错解',['what','scale','valley','rolling','symmetry','verify']]
]
const $=id=>document.getElementById(id)
const button=(name,go)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=go;return b
}
let chosen=0
export function lessonFlow(id,lessons,go){
 const l=k=>lessons.find(o=>o.id===k).nav
 $('verse').textContent=cues[id]
 if(!routes[chosen][1].includes(id))chosen=routes.findIndex(([_,ids])=>ids.includes(id))
 const [name,ids]=routes[chosen],index=ids.indexOf(id)
 function draw(){
  $('roads').replaceChildren(...routes.map(([name],i)=>{
    const b=button(name,()=>{chosen=i;draw()})
    b.setAttribute('aria-pressed',String(chosen===i));return b
  }))
  $('road').replaceChildren(...routes[chosen][1].map((k,i)=>{
    const b=button((i+1)+'  '+l(k),()=>go(k))
    if(k===id)b.setAttribute('aria-current','page')
    return b
  }))
 }
 draw()
 $('prior').replaceChildren()
 if(index>0)$('prior').append(button('← '+l(ids[index-1]),()=>{chosen=routes.findIndex(([n])=>n===name);go(ids[index-1])}))
 $('nextHop').replaceChildren()
 if(index+1<ids.length)$('nextHop').append(button(l(ids[index+1])+' →',()=>{chosen=routes.findIndex(([n])=>n===name);go(ids[index+1])}))
 $('pathName').textContent=name+'　'+(index+1)+' / '+ids.length
}
