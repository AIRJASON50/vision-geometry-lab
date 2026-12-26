import {$,A,Y,O,N,W,P} from './scene.js'
// Sensor projection coordinates are continuous pixels (or local mm for a section).
export function panel(i,t,value,foot,centerX=383.5,centerY=287.5,width=768,height=576){
 const a=$('a'+i),g=a.getContext('2d'),w=a.clientWidth,h=a.clientHeight,d=Math.min(2,devicePixelRatio)
 $('t'+i).textContent=t;$('o'+i).textContent=value;$('f'+i).textContent=foot;
 a.setAttribute('aria-label',t+'，'+value+'。'+foot)
 a.width=w*d;a.height=h*d;g.scale(d,d);g.lineCap='round';g.lineJoin='round';
 g.fillStyle='#0b1c2b';g.fillRect(0,0,w,h)
 const s=Math.min((w-8)/width,(h-6)/height),xy=p=>[w/2+(p[0]-centerX)*s,h/2+(p[1]-centerY)*s]
 const world=(x,y)=>[centerX+(x-w/2)/s,centerY+(y-h/2)/s]
 function path(pts,c,l=1.2,fill=null,dashed=false){
  g.strokeStyle=c;g.lineWidth=l;g.setLineDash(dashed?[5,3]:[]);g.beginPath()
  for(let p of pts)g.lineTo(...xy(p));if(fill){g.closePath();g.fillStyle=fill;g.fill()}g.stroke();g.setLineDash([])
 }
 function rect(x0,y0,x1,y1,c,l=1,fill=null,dashed=false){path([[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]],c,l,fill,dashed)}
 function line(p,q,c,l,dash=false){path([p,q],c,l,null,dash)}
 function dot(p,c,r=4,solid=true){g.beginPath();g.arc(...xy(p),r,0,Math.PI*2);g.strokeStyle=g.fillStyle=c;g.lineWidth=1.8;if(solid)g.fill();else g.stroke()}
 function cross(p,c,r=5){for(let k of [0,1]){let m=p.slice(),b=p.slice();m[k]-=r/s;b[k]+=r/s;line(m,b,c,1.6)}}
 function text(p,title,c=W,dy=0,align='center',dx=0){let [x,y]=xy(p);g.font=(w<220?'10':'12')+'px system-ui,sans-serif';g.textAlign=align;g.textBaseline='middle';
 const tw=g.measureText(title).width,lf=align==='left'?0:align==='right'?tw:tw/2;
 x=Math.max(lf+3,Math.min(w-tw+lf-3,x+dx));y=Math.max(10,Math.min(h-9,y+dy));
 g.fillStyle='#0b1c2bdd';g.fillRect(x-lf-2,y-7,tw+4,15);g.fillStyle=c;g.fillText(title,x,y)}
 function grid(n=8,m=6){for(let i=0;i<=n;i++)line([centerX+width*(i/n-.5),centerY-height/2],[centerX+width*(i/n-.5),centerY+height/2],'#294353',.8)
 for(let j=0;j<=m;j++)line([centerX-width/2,centerY+height*(j/m-.5)],[centerX+width/2,centerY+height*(j/m-.5)],'#294353',.8)}
 function clip(){g.beginPath();g.rect((w-s*width)/2,(h-s*height)/2,s*width,s*height);g.clip()}
 return {g,w,h,s,xy,world,path,rect,line,cross,dot,text,grid,clip}
}
export function outline(h,cam,center,c=A,q=null,tip=null){
 let points={}
 for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1]){
  let v=P(x*50.2,y*22.6,z*19.95);if(q)v.applyQuaternion(q);
  const key=[x,y,z];points[key]=cam.pix(v.add(center))
  for(let j=0;j<3;j++){let k=key.slice();k[j]*=-1;if(points[k])h.line(points[key],points[k],c,c===O?1.8:1.4,c===O)}
 }
 if(tip){
  const t=cam.pix(tip),v=cam.pix(tip.clone().add(P(68,0,0)))
  h.line(t,v,c,3,c===O);h.dot(t,c,c===O?6:4,c!==O);
  for(let j of [28,54])h.dot(cam.pix(tip.clone().add(P(j,0,0))),c,3)
 }
}
export function strip(h,gap,axis='X'){
 const m=gap>=0?Y:'#f98974';
 h.rect(-42,-16,0,16,A,1.6,'#224654');h.line([0,-27],[0,27],A,1.7,true);
 h.rect(gap,-10,gap+38,10,O,1.7,'#e9723833');h.dot([gap,0],O,3);
 h.text([-15,0],'物体',A);h.text([gap+14,0],'指尖',O)
 h.line([0,20],[gap,20],m,2);h.line([gap,13],[gap,22],O,1.3)
 h.text([gap/2,24],(Math.abs(gap)<.005?'接触':gap>0?'间隙 ':'穿入 ')+(Math.abs(gap)<.005?'':Math.abs(gap).toFixed(1)+' mm'),m,6)
 h.text([0,-23],axis+' 方向剖面',N,-1)
}
