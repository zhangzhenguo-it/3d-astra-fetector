// Static Schwarzschild observer. Distances in GM/c². Every ray lies in
// the plane of the centre, observer and pixel. Integrate once from infinity
// and let the moving observer enter that same orbit at its own polar angle.
// q = b/r stays of order one even for very large impact parameters b.
export const criticalImpact=3*Math.sqrt(3)
export const captureSamples=512,escapeSamples=1024
export const rayWidth=captureSamples+escapeSamples
export const stepsPerRadian=48
export const rayHeight=18*stepsPerRadian+3
const near=Math.log(1e-6),far=Math.log(1e3)

// Place each side of the critical ray on its own logarithmic grid. Never
// interpolate the captured and escaping branches across the shadow edge.
export function impactAt(column:number){
  if(column<captureSamples)return criticalImpact*(1-Math.exp(near*column/(captureSamples-1)))
  return criticalImpact*(1+Math.exp(near+(far-near)*(column-captureSamples)/(escapeSamples-1)))
}
export function impactColumn(b:number){
  const d=b/criticalImpact-1
  const log=Math.max(near,Math.log(Math.abs(d)))
  return d<0?log/near*(captureSamples-1):
    captureSamples+(Math.min(far,log)-near)/(far-near)*(escapeSamples-1)
}

// Row zero contains the angle at escape or at the horizon. Remaining
// rows contain q at uniform increments of polar angle. RK4 integration
// through the point of closest approach needs no root choice or sign flip.
export function buildRayTable(){
  const data=new Float32Array(rayWidth*rayHeight)
  integrateRayColumns(data,1,rayWidth)
  return data
}

// Each impact parameter is independent. A preload can integrate sets of
// columns on separate frames without changing the resulting table.
export function integrateRayColumns(data:Float32Array,start:number,end:number){
  const h=1/stepsPerRadian
  for(let i=start;i<end;i++){
    const b=impactAt(i),k=3/b
    const captured=i<captureSamples
    let q=0,v=1
    for(let j=1;j<=rayHeight-2;j++){
      const a=q*(k*q-1)
      const x=q+v*h*.5,y=v+a*h*.5
      const c=x*(k*x-1)
      const z=q+y*h*.5,w=v+c*h*.5
      const d=z*(k*z-1)
      const u=q+w*h,l=v+d*h
      const f=u*(k*u-1)
      const next=q+h*(v+2*y+2*w+l)/6
      data[(j+1)*rayWidth+i]=next
      // Extrapolate one extra cell through the boundary for interpolation
      // between adjacent rays with marginally different escape angles.
      if(captured?next>=b*.5:next<=0){
        const end=captured?b*.5:0
        data[i]=(j-1+(end-q)/(next-q))*h
        if(j+2<rayHeight)data[(j+2)*rayWidth+i]=next+(next-q)
        break
      }
      q=next
      v+=h*(a+2*c+2*d+f)/6
    }
  }
}
