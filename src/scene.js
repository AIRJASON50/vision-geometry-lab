import * as T from './vendor/three.module.min.js'
import {OrbitControls} from './vendor/OrbitControls.js'
export const $=id=>document.getElementById(id),P=(...a)=>new T.Vector3(...a),rad=Math.PI/180,F=500,Fy=500,B=60;
export const A='#51dcff',O='#ff9c46',Y='#ffcf5e',W='#eaf7ff',R='#ff5f5a',N='#8daaba';
export const n=(x,j=1)=>(Math.abs(x)<0.5*Math.pow(10,-j)?0:x).toFixed(j).replace('-','−'),sg=(x,j=1)=>(x>=.5*10**(-j)?'+':'')+n(x,j);
export function eye(pos=P(),look=null,yaw=0,f=F,cx=383.5,cy=287.5,k=0,pitch=0){
 const q=new T.Quaternion();if(look)q.setFromRotationMatrix(new T.Matrix4().lookAt(pos,look,P(0,1,0)));
 q.multiply(new T.Quaternion().setFromAxisAngle(P(0,1,0),-yaw*rad));
 if(pitch)q.multiply(new T.Quaternion().setFromAxisAngle(P(1,0,0),pitch*rad));
 const inv=q.clone().invert(),fy=f*Fy/F;
 const world=v=>v.clone().applyQuaternion(q).add(pos);
 function dir(u,v,z){return P((u-cx)*z/f,-(v-cy)*z/fy,-z)}
 function pix(pt){
 const d=pt.clone().sub(pos).applyQuaternion(inv),z=-d.z,x=d.x/z,y=-d.y/z,m=1+k*(x*x+y*y);
 return [f*m*x+cx,fy*m*y+cy,z]}
 return {pos,q,inv,f,fy,cx,cy,k,world,pix,ray:(u,v,z)=>world(dir(u,v,z)),local:v=>v.clone().sub(pos).applyQuaternion(inv)}
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,1,1,7000),host=$('view'),overlay=$('overlay'),gl=document.createElement('canvas')
let renderer=null
try{if(gl.getContext('webgl2',{alpha:true,antialias:true}))renderer=new T.WebGLRenderer({canvas:gl,antialias:true,alpha:true})}catch(e){}
host.appendChild(gl);gl.setAttribute('aria-label','三维观察相机，可拖动旋转与缩放')
const ctl=new OrbitControls(cam,gl);ctl.enableDamping=false;ctl.minDistance=32;ctl.maxDistance=3300;ctl.zoomSpeed=1.1;ctl.maxPolarAngle=Math.PI*.94
const level=new T.Group(),room=new T.Group();scene.add(level,room)
scene.add(new T.HemisphereLight('#dff4ff','#a6c8de',1.63))
for(const [x,y,z,col,v] of [[100,500,100,'#fff3d9',2.5],[-250,250,-440,'#b2dfff',1.4]]){const l=new T.DirectionalLight(col,v);l.position.set(x,y,z);scene.add(l)}
let inside=null,guideObjects=[];let marks=[],focus=P(),views={},view='orbit',labels=true,axesOrigin=P(),w=1,h=1,dpr=1,savedZoom=1;
const geo={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,14,10),cyl:new T.CylinderGeometry(1,1,1,18),plane:new T.PlaneGeometry(1,1)},mats=new Map()
function mat(c,a=1,flat=false){
 const key=[c,a,flat].join(':');if(!mats.has(key)){
  const p={color:c,transparent:a<1,opacity:a,depthWrite:a>=1,side:flat?T.DoubleSide:T.FrontSide}
  mats.set(key,flat?new T.MeshBasicMaterial(p):new T.MeshStandardMaterial({...p,roughness:.62,metalness:.11}))
 }return mats.get(key)
}
function solid(g,t,p,s,c,a=1,flat=false){const o=new T.Mesh(geo[t],mat(c,a,flat));o.position.copy(p);o.scale.set(...s);g.add(o);return o}
const box=(g,p,x,y,z,c,a=1)=>solid(g,'box',p,[x,y,z],c,a),ball=(g,p,r,c,a=1,flat=false)=>solid(g,'ball',p,[r,r,r],c,a,flat);
function pipe(g,a,b,r,c,flat=false){
 const v=b.clone().sub(a),o=solid(g,'cyl',a.clone().lerp(b,.5),[r,v.length(),r],c,1,flat);
 o.quaternion.setFromUnitVectors(P(0,1,0),v.normalize());return o
}
function trace(g,pts,c,a=1,dash=0){
 const key='line'+c+'-'+a+'-'+dash;
 if(!mats.has(key)){const opt={color:c,transparent:true,opacity:a,depthWrite:false};mats.set(key,dash?new T.LineDashedMaterial({...opt,dashSize:dash,gapSize:dash*.7}):new T.LineBasicMaterial(opt))}
 const o=new T.Line(new T.BufferGeometry().setFromPoints(pts),mats.get(key));if(dash)o.computeLineDistances();g.add(o);return o
}
export const line=(pts,...args)=>trace(level,pts,...args)
export const dot=(p,c=Y,r=4)=>ball(level,p,r,c,1,true)
export function beam(p,q,c=A,width=1){if(p.distanceTo(q)>.001){let o=pipe(level,p,q,width,c,true);o.userData.ends=[p,q];guideObjects.push(o)}}
export function label(p,title,c=W,x=14,y=-22){marks.push({p:p.clone(),title,c,x,y})}
function group(g,p,q){const o=new T.Group();g.add(o);o.position.copy(p);if(q)o.quaternion.copy(q);return o}
export function resetScene(){
 level.traverse(o=>{if(o.isLine)o.geometry.dispose()});level.clear();inside=null;guideObjects=[];marks=[];room.visible=false
}
const light='#cfdfec',dark='#233947',steel='#667d8c',rim='#e4eef5'
function buildRoom(){
 box(room,P(0,-106,-404),802,20,842,'#735749')
 box(room,P(0,-95,-404),805,3,844,'#bc976e')
 box(room,P(0,-93.25,-397),741,1.3,714,'#2d535c')
 for(let i=-7;i<=7;i++){
   trace(room,[P(i*50,-92.51,-747),P(i*50,-92.51,-47)],'#a6e6db',.21)
   trace(room,[P(-350,-92.51,-397+i*50),P(350,-92.51,-397+i*50)],'#a6e6db',.21)
 }
 for(let i of [-1,1])for(let j of [-1,1]){
    const x=i*336,z=-397+j*327;
    box(room,P(x,-92.1,z),26,.6,26,rim)
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if((a+b)%2===0)box(room,P(x+7*a,-91.64,z+7*b),7,.4,7,dark)
 }
}
buildRoom()
export function table(){room.visible=true}
function frame(g,camera,z,u0=0,u1=768,v0=0,v1=576){return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>camera.ray(u-.5,v-.5,z))}
export function rig(camera,col=A,{type='single',z=78,plane=true,rays=true,ghost=false,name='',size=1}={}){
 const g=group(level,camera.pos,camera.q);g.scale.setScalar(size);guideObjects.push(g)
 if(!ghost){
   if(type==='head'){
     box(g,P(32,0,30),146,47,40,dark);box(g,P(32,0,20),149,42,20,light);
     for(let s of [-1,1]){solid(g,'ball',P(32+s*67,0,22),[10,20,12],light);box(g,P(32+s*70,0,54),10,21,59,steel)}
     box(g,P(32,0,10),124,31,5,'#101e2d')
   }else if(type!=='second'){
     box(g,P(0,0,24),53,35,31,dark);box(g,P(0,0,17),55,34,12,rim);
     box(g,P(0,0,10),49,29,4,steel);box(g,P(-13,19,27),14,4,9,steel)
   }
   pipe(g,P(0,0,1),P(0,0,11),13,'#0c2236');pipe(g,P(0,0,.9),P(0,0,3.1),10,col);
   pipe(g,P(0,0,-.5),P(0,0,1),8,'#112331');ball(g,P(0,0,-1.2),2.3,col,1,true)
 }else{trace(g,[P(-16,-12,0),P(-16,12,0),P(16,12,0),P(16,-12,0),P(-16,-12,0)],col,1)}
 if(name)label(camera.pos,name,col,-36,-36)
 if(!plane)return;
 const corners=frame(g,camera,z);
 if(!ghost){
   const cen=corners[0].clone().lerp(corners[2],.5);
   solid(level,'plane',cen,[768*z/camera.f,576*z/camera.fy,1],col,.12,true).quaternion.copy(camera.q);
 }
 line([...corners,corners[0]],col,.95,ghost?4:0)
 if(rays)for(let p of corners)line([camera.pos,p],col,.5,ghost?4:0);
 return corners
}
export function screenGrid(camera,points,z,col){
 for(const l of points)line(l.map(p=>{const t=camera.pix(p);return camera.ray(t[0],t[1],z)}),col,.88)
}
export function chartGrid(z=500){
 let rows=[];
 for(let d of [0,1]){const a=d?4:5,b=d?5:4;
 for(let k=-a;k<=a;k++){let pts=[];for(let j=-24;j<=24;j++){let v=j*b*60/24;pts.push(P(d?v:k*60,d?k*60:v,-z))}rows.push(pts)}}
 return rows
}
export function board(z=500){
 const pts=chartGrid(z);
 box(level,P(0,0,-z-5),630,510,9,'#dce3de');
 for(let i=0;i<10;i++)for(let j=0;j<8;j++)if((i+j)%2===0)box(level,P((i-4.5)*60,(j-3.5)*60,-z-.3),60,60,.5,'#345b6c')
 for(let p of pts)line(p,A,.5)
 for(let x of [-300,300])for(let y of [-240,240])dot(P(x,y,-z),Y,5);
 return pts
}
export function block(center,col=A,ghost=false,size=[100.4,45.2,39.9],q=null){
 const g=group(level,center,q),[a,b,d]=size
 if(!ghost){
  box(g,P(),a,b,d,'#d8b586');
  box(g,P(-a*.32,b/2+.35,0),a*.10,.7,d,'#20869a');box(g,P(-a*.32,0,d/2+.35),a*.10,b,.7,'#20869a')
  box(g,P(a*.25,0,d/2+.4),a*.144,b*.26,.7,'#f8e7b2')
 }else box(g,P(),a,b,d,col,.20)
 const r=a/2,t=b/2,s=d/2
 for(let z of [-s,s])trace(g,[P(-r,-t,z),P(r,-t,z),P(r,t,z),P(-r,t,z),P(-r,-t,z)],col,1)
 for(let x of [-r,r])for(let y of [-t,t])trace(g,[P(x,y,-s),P(x,y,s)],col,1)
 return g
}
export function hand(tip,ang=0,ghost=false){
 const g=group(level,tip);g.rotation.y=ang;
 const metal=ghost?O:'#425463',joint=ghost?O:'#1a2738',shell=ghost?O:'#c3d1d7',pad=ghost?O:'#e75141',alpha=ghost?.37:1;
 function cub(p,x,y,z,c){return box(g,p,x,y,z,c,alpha)}
 function link(a,b,r,c){let ob=pipe(g,a,b,r,c);if(ghost)ob.material=mat(O,.37);return ob}
 function sphere(p,r,c){ball(g,p,r,c,alpha)}
 cub(P(120,1,27),68,29,82,metal);cub(P(121,15,27),57,5,70,shell);cub(P(144,17,27),11,4,66,joint)
 link(P(149,0,27),P(188,0,27),20,joint);link(P(159,0,27),P(164,0,27),21,shell);
 link(P(175,0,27),P(211,0,27),18,metal)
 for(let i=0;i<4;i++){
   const z=i*20,points=i?[P(92,0,z),P(69+i*3,2,z),P(60+i*3,-20,z),P(77+i*3,-33,z)]:[P(91,0,z),P(54,0,z),P(28,0,z),P(10,0,z)];
   points.forEach((p,j)=>{
    if(j<3){let q=points[j+1];link(p,q,8,j===2?pad:shell);sphere(p,8.7,joint);link(p.clone().add(P(0,0,-9)),p.clone().add(P(0,0,9)),4,metal)}
    else sphere(p,i?8:10,pad)
   })
 }
 link(P(136,0,-7),P(111,-20,-30),11,shell);link(P(111,-20,-30),P(79,-31,-30),10,metal);link(P(79,-31,-30),P(59,-32,-30),9,pad);
 sphere(P(111,-20,-30),11,joint);sphere(P(59,-32,-30),9,pad)
 return g
}
export function frus(cam,dist,color,axis=true){const p=frame(level,cam,dist);line([...p,p[0]],color,.52,9);for(let q of p)line([cam.pos,q],color,.3,6);if(axis)line([cam.pos,cam.world(P(0,0,-dist))],color,.85,5)}
export function setViews(center,baseDistance,detail,offset,detailDistance=175,nearVector=[.8,.45,.36],fitWidth=1.42,side=[1,0,.0001]){
 const v=offset||[.9,.55,.6];focus=detail||center;
 views={fitWidth,into:views.into,orbit:[center,P(...v).normalize().multiplyScalar(baseDistance)],up:[center,P(0,baseDistance,-.1)],across:[center,P(...side).normalize().multiplyScalar(baseDistance)],near:[focus,P(...nearVector).normalize().multiplyScalar(detailDistance)]}
}
export function insideCamera(c,desc){
 inside={c,desc};views.into=[c.world(P(0,0,-450)),c.pos.clone().sub(c.world(P(0,0,-450)))]
}
function entering(){
 const on=view==="into"&&inside;
 document.body.classList.toggle("inside",!!on);
 ctl.enabled=!on;cam.near=on?(inside.c.clipNear||14):1;cam.fov=on?Math.atan(288/inside.c.fy)*2/rad:37;
 $('viewTitle').textContent=on?inside.desc:'三维世界';$('viewControls').textContent=on?'点击其他视角返回':'拖动旋转　滚轮缩放　右键平移';
 cam.updateProjectionMatrix()
 $('viewtip').textContent=on?inside.desc+' · 点斜视返回':""
 gl.style.cursor=on?'default':'grab';
 for(let ob of guideObjects)ob.visible=!on||(ob.userData.ends?ob.userData.ends.every(p=>p.distanceTo(inside.c.pos)>55):ob.position.distanceTo(inside.c.pos)>100)
 if(on&&inside.c.faceOnly){for(const ob of guideObjects)if(ob.userData.ends&&ob.userData.ends[0].x<inside.c.faceOnly)ob.visible=false}
 if(on){cam.position.copy(inside.c.pos);cam.quaternion.copy(inside.c.q);ctl.target.copy(inside.c.world(P(0,0,-450)))}
}
export function viewMode(which='orbit'){
 if(which==='into'&&!inside)return;view=which;const [c,off]=views[which],s=Math.max(1,Math.min(3.25,((which==="orbit"||which==="up")?views.fitWidth:1.42)/(w/h)));
 ctl.target.copy(c);cam.position.copy(c).addScaledVector(off,s);entering();if(ctl.enabled)ctl.update();
 for(let id of ['orbit','up','across','near','into'])$(id).setAttribute('aria-pressed',String(id===which))
 paint()
}
export function trackFocus(){
 entering()
 if(view==='near'&&focus){cam.position.add(focus.clone().sub(ctl.target));ctl.target.copy(focus);ctl.update()}
}
function mapPt(p){
 const r=p.clone().project(cam);
 return [(r.x+1)*w/2,(1-r.y)*h/2,r.z]
}
function fallback(){
 const g=gl.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h)
 const parts=[];
 scene.updateMatrixWorld();
 scene.traverseVisible(o=>{
  if(!(o.isMesh||o.isLine))return;
  const a=o.geometry.getAttribute('position'),pts=[];
  for(let i=0;i<a.count;i++)pts.push(mapPt(P().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)));
  if(pts.some(p=>p[2]>1||p[2]<-1))return;
  const color=o.material.color.getStyle(),opacity=o.material.opacity;
  if(o.isLine)parts.push({z:Math.max(...pts.map(p=>p[2])),pts,color,opacity,line:true});
  else{
   let vs=pts.sort((x,y)=>x[0]-y[0]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   const chain=v=>{let a=[];for(const p of v){while(a.length>1&&cross(a.at(-2),a.at(-1),p)<=0)a.pop();a.push(p)}a.pop();return a};
   let hull=chain(vs).concat(chain(vs.reverse()));
   if(hull.length)parts.push({z:mapPt(o.getWorldPosition(P()))[2],pts:hull,color,opacity})
  }
 });
 for(let p of parts.sort((a,b)=>b.z-a.z)){
  g.globalAlpha=p.opacity;g.fillStyle=g.strokeStyle=p.color;g.beginPath();
  for(let v of p.pts)g.lineTo(v[0],v[1]);if(p.line)g.stroke();else{g.closePath();g.fill()}
 }
 g.globalAlpha=1
}
export function paint(){
 if(!w)return;cam.updateMatrixWorld();
 if(renderer)renderer.render(scene,cam);else fallback();
 const ctx=overlay.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 if(!labels)return;
 // Keep callouts clear of their own anchors, especially on phone layouts.
 const taken=[];ctx.font=(w<500?'11':'12')+'px system-ui, sans-serif';ctx.lineWidth=1;
 for(const mark of marks){
  const [x,y,d]=mapPt(mark.p);if(d>=1||d<=-1||x<0||x>w||y<0||y>h)continue;
  let tw=ctx.measureText(mark.title).width+16,tx,ty,okay=false;
  for(let [dx,dy] of [[mark.x,mark.y],[mark.x,-mark.y],[-mark.x,mark.y],[-mark.x,-mark.y],[25,-55],[-19,60],[-24,-76],[12,92]]){
   tx=Math.max(8,Math.min(w-tw-8,x+dx-(dx<0?tw:0)));ty=Math.max(60,Math.min(h-52,y+dy));
   if(tx-4<x&&x<tx+tw+4&&Math.abs(y-ty)<17)continue
   if(taken.every(([u,v,r])=>Math.abs(ty-v)>26||u+r<tx-5||tx+tw<u-5)){okay=true;break}
  }
  if(!okay)continue;taken.push([tx,ty,tw]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(Math.max(tx+6,Math.min(tx+tw-6,x)),ty);ctx.strokeStyle=mark.c;ctx.stroke();
  ctx.fillStyle='#0a1d2bed';ctx.beginPath();ctx.roundRect(tx,ty-11,tw,22,5);ctx.fill();ctx.fillStyle=mark.c;ctx.textAlign='left';ctx.fillText(mark.title,tx+8,ty+4)
 }
 const a=w-43,b=h-50;ctx.textAlign='center';ctx.font='10px system-ui';
 for(let [p,c,name] of [[P(1,0,0),'#ff9293','X'],[P(0,1,0),'#8aecba','Y'],[P(0,0,1),'#94bbff','Z']]){
  p.transformDirection(cam.matrixWorldInverse);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+20*p.x,b-20*p.y);ctx.strokeStyle=ctx.fillStyle=c;ctx.stroke();ctx.fillText(name,a+29*p.x,b-29*p.y+3)
 }
}
export function resize(){
 w=host.clientWidth;h=host.clientHeight;dpr=Math.min(devicePixelRatio,1.75);
 if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)}else{gl.width=w*dpr;gl.height=h*dpr}
 overlay.width=w*dpr;overlay.height=h*dpr;cam.aspect=w/h;cam.updateProjectionMatrix();paint()
}
ctl.addEventListener('change',paint);
for(let id of ['orbit','up','across','near','into'])$(id).onclick=()=>viewMode(id);
$('tags').onclick=()=>{labels=!labels;$('tags').setAttribute('aria-pressed',String(labels));paint()};
gl.ondblclick=()=>viewMode('orbit')

// Six small images share the world renderer. Exclude helpers and camera housings
// from this diagram's sensor views; the hands, caps, block and table do occlude.
export {level,box,ball,group,pipe,trace}
export function modeledCamera(pos,q,f=F,fy=f*Fy/F){
 const c=eye(pos,null,0,f);c.q.copy(q);c.inv.copy(q).invert()
 return c
}
export function ax(p,q,length=28){
 for(const [axis,tint] of [[P(1,0,0),'#fa706b'],[P(0,1,0),'#69df9d'],[P(0,0,1),'#689fff']]){
  const pt=axis.multiplyScalar(length).applyQuaternion(q).add(p)
  beam(p,pt,tint,.95);dot(pt,tint,1.6)
 }
}
export function toSensors(cams,objects,draw){
 const keep=new Set(objects),vis=level.children.map(o=>o.visible)
 for(const o of level.children)o.visible=keep.has(o)
 scene.updateMatrixWorld()
 const before=cam.clone(),ar=4/3,oldW=w,oldH=h,oldR=dpr
 const width=Math.min(320,Math.floor(gl.width/4)*4,Math.floor(gl.height/3)*4),height=width/ar;
 if(renderer){
  renderer.setScissorTest(true);renderer.setScissor(0,0,width/dpr,height/dpr);renderer.setViewport(0,0,width/dpr,height/dpr)
 }else {w=width;h=height;dpr=1}
 try{
  for(let i=0;i<6;i++){
   const c=cams[i],a=$('sensor-'+i),g=a.getContext('2d');
   cam.copy(before);cam.position.copy(c.pos);cam.quaternion.copy(c.q)
   cam.near=2;cam.aspect=ar;cam.fov=2*Math.atan(288/c.fy)/rad;cam.updateProjectionMatrix()
   cam.projectionMatrix.elements[0]=2*c.f/768;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   cam.updateMatrixWorld()
   if(renderer)renderer.render(scene,cam);else fallback()
   g.fillStyle='#c3d6df';g.fillRect(0,0,a.width,a.height)
   g.drawImage(gl,0,renderer?gl.height-height:0,width,height,0,0,a.width,a.height)
   g.save();g.scale(a.width/768,a.height/576);draw(i,g,c);g.restore()
  }
 }finally{
  w=oldW;h=oldH;dpr=oldR;cam.copy(before)
  if(renderer){renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)}
  level.children.forEach((o,j)=>o.visible=vis[j])
 }
}
