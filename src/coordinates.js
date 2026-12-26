// The grip in this teaching scene is rigid. Compare the selected point with the
// same material point when the grip first closes, without rebuilding WebGL objects.
import {$,P,n,dot,label,A} from './scene.js'
const targets=['方柱顶标','右食指 Rx','左食指 Rx','右指腹','左指腹','右后桌角']
const axes=['世界','右手背 Tx','左手背 Tx','左眼','右眼','左腕上','左腕下','右腕下','右腕上']
const at=(p,v)=>v.clone().applyQuaternion(p.q).add(p.center)
function relative(x,t,q){
 return x.clone().sub(t).applyQuaternion(q.clone().invert())
}
function cv(p){return P(p.x,-p.y,-p.z)}
const f=v=>n(v,1),coords=p=>p.toArray().map(f).join('  /  ')
export function bindProbe(redraw){
 const table=$('tracked')
 for(const [idx,frame] of axes.entries()){
   const row=document.createElement('div')
   row.className='reading'
   row.innerHTML='<b>'+frame+'</b><span></span><span></span><span></span>'
   row.id='meas'+idx;table.append(row)
 }
 targets.forEach((x,j)=>$('material').append(new Option(x,j)))
 $('material').onchange=redraw
}
export function probe(m,state,anchor){
 const {cams,hands,pose,mark}=m
 const j=Number($('material').value),point=[mark,hands[1].rx[1],hands[0].rx[1],hands[1].tip,hands[0].tip,P(336,-91.42,-724)][j]
 const local=relative(point,pose.center,pose.q)
 const sign=[0,1,-1,1,-1,0][j]
 const opening=pose.open-anchor.open
 // Hands part along object X. Bring a point rigidly attached to a hand
 // back to the closed-grip object frame. The table stays fixed in world space.
 const then=j===5?point:at(anchor,local.clone().sub(P(sign*opening,0,0)))
 function inCurrentRig(side){
   const inHand=relative(then,anchor.center,anchor.q)
   return at(pose,inHand.add(P(side*opening,0,0)))
 }
 function write(id,now,was,pixels){
   const cells=$('meas'+id).children
   cells[1].textContent=coords(now)
   cells[2].textContent=f(now.distanceTo(was))+' mm'
   cells[2].className=now.distanceTo(was)<.05?'minor':''
   cells[3].textContent=pixels
 }
 write(0,point,then,'—')
 for(let k of [0,1]){
   const hand=hands[1-k],localToTx=x=>relative(x,hand.tx,hand.txQ)
   write(1+k,localToTx(point),localToTx(inCurrentRig(k?-1:1)),j===k+1?'EMF 相对位置':'几何换算')
 }
 cams.forEach((c,i)=>{
   const old=i<2?then:inCurrentRig(i<4?-1:1)
   const [u,v,z]=c.pix(point)
   const status=z<=0?'镜头后方':(u<0||u>=768||v<0||v>=576)?'画外':f(u)+' / '+f(v)
   write(3+i,cv(c.local(point)),cv(c.local(old)),status)
 })
 if(j&&!state.clean){
   dot(point,A,3.45)
   label(point,targets[j],A,5,-64)
 }
 $('where').textContent='动作 '+n(state.phase,0)+'%'
 $('whyFrame').textContent=j===5?'桌角固定在世界里。头显在这段演示里也固定不动。抬手时只有腕机相对桌角移动。':j===0?'从握住到抬起，方柱相对世界移动，跟两只手的相对位置保持不变。松开后，观察哪几行开始变化。':j<3?'接收器随指套运动。这里假设关节角不变，同一只手的 Tx 与 Rx 之间的读数不变。真实抓取时弯曲手指会改变这个读数。':'松开时指腹离开了方柱，接收器和指腹之间的几何偏移仍然存在。试着切换到同一只手的 Rx，比较两者的坐标。'
 return j?point:null
}
