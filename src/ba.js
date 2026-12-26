import {eye,P} from './scene.js'

const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
const rms=r=>Math.sqrt(2*dot(r,r)/r.length) // One 2D distance per observation.

// Solve (JᵀJ + D) Δ = −Jᵀr. Keep a small diagonal floor even when an
// unobservable direction (e.g. depth at zero baseline) has zero derivative.
function update(v,r,residual,damping){
 const cols=v.map((_,i)=>{
  const next=v.slice()
  next[i]+=1e-4
  return residual(next).map((e,k)=>(e-r[k])*1e4)
 })
 const M=cols.map((col,i)=>{
  const row=cols.map(other=>dot(col,other))
  row[i]+=1e-5+damping*(1+row[i])
  return [...row,-dot(col,r)]
 })
 const n=v.length
 for(let i=0;i<n;i++){
  let p=i
  for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j
  ;[M[i],M[p]]=[M[p],M[i]]
  const d=M[i][i]
  for(let k=i;k<=n;k++)M[i][k]/=d
  for(let j=0;j<n;j++)if(i!==j){
   const f=M[j][i]
   for(let k=i;k<=n;k++)M[j][k]-=f*M[i][k]
  }
 }
 return v.map((x,j)=>x+M[j][n])
}

// Keep observations fixed. The movie can reproject a trial pose, an
// interpolated pose or a scaled reconstruction with exactly the same metric.
export function bundleRun({err,seed,mode=2,baseline=310,stepPx=0,align=-1,damping=0}){
 const cams=[-baseline/2,0,baseline/2].map(x=>eye(P(x,0,0)))
 const truth=Array.from({length:9},(_,j)=>P((j%3-1)*113,(1-Math.floor(j/3))*76,-445-((j*53)%117)))
 const round=x=>stepPx?Math.round(x/stepPx)*stepPx:x
 const observations=cams.map(c=>truth.map(p=>{
  const [u,v]=c.pix(p)
  return [c.cx+round(u-c.cx),c.cy+round(v-c.cy)]
 }))
 function measure(theta,fit,scale=1){
  const mid=eye(P(),null,theta)
  const model=cams.map((c,i)=>i===1?mid:scale===1?c:eye(c.pos.clone().multiplyScalar(scale)))
  const residual=[],parts=[]
  const projected=model.map((c,i)=>{
   const errors=[]
   const pixels=fit.map((p,j)=>{
    const [u,v]=c.pix(p),obs=observations[i][j]
    errors.push(u-obs[0],v-obs[1])
    return [u,v]
   })
   residual.push(...errors)
   parts.push(rms(errors))
   return pixels
  })
  return {theta,fit,mid,model,projected,residual,parts,rms:rms(residual)}
 }
 const initial=eye(P(),null,err)
 const guess=truth.map((p,i)=>{
  const z=-p.z+seed
  if(mode===1||i===align)return initial.ray(...observations[1][i],z)
  return P(p.x,p.y,-z)
 })
 let v=[err,...guess.flatMap(p=>p.toArray())]
 const evaluate=x=>measure(x[0],truth.map((_,i)=>P().fromArray(x,1+3*i)))
 const history=[evaluate(v)]
 if(mode===2)for(let i=0;i<8;i++){
  const cur=history.at(-1)
  if(Math.max(...cur.residual.map(Math.abs))<1e-8)break
  const next=update(v,cur.residual,x=>evaluate(x).residual,damping*0.2**i)
  const trial=evaluate(next)
  if(!(trial.rms<cur.rms))break
  history.push(trial)
  v=next
  if(cur.rms-trial.rms<1e-10)break
 }
 return {cams,truth,observations,history,measure}
}

// Free controls retain the original three modes and result shape.
export function bundle({err,seed,mode}){
 const {cams,truth,history}=bundleRun({err,seed,mode:mode??0})
 const {fit,theta,rms,parts,mid}=history.at(-1)
 return {cams,truth,fit,theta,rms,parts,mid}
}
