// Optical distances in mm. Incident direction = (1, y, z), where
// y and z are slopes. With an entrance stop before the glass every
// chief ray intersects the axis at the stop. Trace its meridional plane.
export const R=50,T=18,N=1.6
export const focal=1/((N-1)*(2/R-(N-1)*T/(N*R*R)))
export const sensor=T+focal*(1-(N-1)*T/(N*R))
export function traceChief(slope,stop) {
 const tilt=Math.atan(slope)
 let x=-stop,r=0,u=tilt,events=[]
 for(const [vx,rad,ratio] of [[0,R,1/N],[T,-R,N]]){
   const cx=vx+rad,dx=cx-x,ct=Math.cos(u),st=Math.sin(u)
   const b=dx*ct-r*st
   const disc=rad*rad-(dx*st+r*ct)**2
   if(disc<0)throw new RangeError('outside glass')
   const dist=b-Math.sign(rad)*Math.sqrt(disc)
   x+=dist*ct;r+=dist*st
   const normal=-Math.asin(r/rad),angle=u-normal
   const transmitted=Math.asin(ratio*Math.sin(angle))
   if(!Number.isFinite(transmitted)||dist<0||Math.abs(r)>22)throw new RangeError('ray outside lesson domain')
   u=normal+transmitted
   events.push({x,r,normal,angle,transmitted,u})
 }
 const h=r+Math.tan(u)*(sensor-x)
 return {events,h,scale:slope>1e-10?h/(focal*slope):1}
}
