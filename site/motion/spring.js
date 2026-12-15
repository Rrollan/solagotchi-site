import * as T from 'three'
const {sin,cos,PI,exp,min,max}=Math
export const clamp=x=>max(0,min(1,x))
const smooth=u=>clamp(u)**2*(3-2*clamp(u))
const bell=(x,c,w)=>exp(-((x-c)**2)/(w*w))
export function tailRig(root){
 // Stations on the centerline, in glTF rest space. The weight ramps straddle
 // a whole cross section; paint transitions share the exact same deformation.
 const spine=[[.04,-.06,0],[.48,-.3,-.39],[.965,-.35,-.52],[1.47,-.163,-.54],[1.87,.23,-.53],[2.00,.7,-.42],[1.938,1.075,-.31],[1.593,1.33,-.14],[1.30,1.32,-.02]]
 const parts=[]
 root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry, p=g.attributes.position,n=g.attributes.normal
  const rest=p.array.slice(),norm=n.array.slice(),D=g.morphAttributes.position?.[0],weights=[]
  for(let i=0;i<p.count;i++){
   let x=p.getX(i)-.98,y=p.getY(i)-.42
   let th=Math.atan2(y,x)
   if(th>2.65)th-=2*PI
   const u=clamp((th+2.775)/4.33)
   for(let j=0;j<spine.length;j++)weights.push(smooth((u-[0,.086,.224,.363,.488,.612,.729,.841,.939][j]+.064)/.135))
  }
  p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage)
  parts.push({o,rest,norm,p,n,D,weights})
 })
 const angles=spine.map(()=>[0,0,0,0])
 return (t,action,a,turn)=>{
  for(let j=0;j<spine.length;j++){
   const u=j/8,d=.36*u,s=a-d
   const z=t-d,phase=z*2*PI/4.8
   let bend=(.012+.022*u)*sin(phase*3)+.027*sin(phase*5-.5)*u
   let reach=.015*sin(phase*2-.6)+.012*sin(phase*4)*u
   // Each section reacts a little later. At the stop, the tip overshoots and returns.
   bend+=.055*bell(z,1.02,.17)-.032*bell(z,1.43,.18)+.021*bell(z,2.9,.24)
   reach+=turn*(.05+.074*u)
   if(action==='tail'&&s>0){
    bend+=(-.074*bell(s,.117,.086)+.165*bell(s,.37,.127)-.107*bell(s,.605,.101)+.067*bell(s,.78,.09)-.029*bell(s,.994,.122))*(.28+u)
    reach+=.14*sin(10*s)*sin(PI*clamp(s/1.23))*(.8+u)
   }
   if(action==='jump'){
    bend+=(-.041*bell(s,.26,.106)-.046*bell(s,.42,.12)+.081*bell(s,.725,.18)-.078*bell(s,.998,.1)+.04*bell(s,1.18,.126))*(.52+u)
    reach+=.064*bell(s,.755,.26)
   }
   if(action==='nose')bend+=.087*sin(14*max(0,s))*sin(PI*clamp(s/.82))*(.16+u)
   const cs=angles[j];cs[0]=cos(bend);cs[1]=sin(bend);cs[2]=cos(reach);cs[3]=sin(reach)
  }
  for(const {o,rest,norm,p,n,D,weights} of parts){
   const m=o.morphTargetInfluences?.[0]||0
   for(let i=0,k=0;i<p.count;i++,k+=3){
    const dx=m*(D?.array[k]||0),dy=m*(D?.array[k+1]||0),dz=m*(D?.array[k+2]||0)
    let x=rest[k]+dx,y=rest[k+1]+dy,z=rest[k+2]+dz,nx=norm[k],ny=norm[k+1],nz=norm[k+2]
    for(let j=spine.length-1;j>=0;j--){
     const weight=weights[i*spine.length+j]
     if(weight===0)continue
     const point=spine[j],M=angles[j]
     let X=x-point[0],Y=y-point[1],Z=z-point[2],q=X*M[0]-Y*M[1],r=nx*M[0]-ny*M[1]
     x+=weight*(q*M[2]-Z*M[3]-X);y+=weight*(X*M[1]+Y*M[0]-Y);z+=weight*(q*M[3]+Z*M[2]-Z)
     ny+=weight*(nx*M[1]+ny*M[0]-ny);nx+=weight*(r*M[2]-nz*M[3]-nx);nz+=weight*(r*M[3]+nz*M[2]-nz)
    }
    p.setXYZ(i,x-dx,y-dy,z-dz);n.setXYZ(i,nx,ny,nz)
   }
   p.needsUpdate=n.needsUpdate=true
  }
 }
}
export function jump(nodes,t){
 const root=nodes.Pip,head=nodes.Head
 const down=bell(t,.229,.089),launch=bell(t,.345,.062),hit=bell(t,.995,.064),recover=bell(t,1.113,.088)
 const flight=clamp((t-.323)/.616)
 const airborne=4*flight*(1-flight)
 const lag=sin(PI*flight)
 const k=1-.144*down+.113*launch-.139*hit+.067*recover-.019*bell(t,1.26,.071)
 root.scale.set(1/Math.sqrt(k),k,1/Math.sqrt(k))
 root.position.y=airborne*1.14
 root.rotateY(-.107*down-.215*lag-.059*recover)
 nodes.Spine.rotateZ(.116*down-.052*lag+.09*hit)
 head.rotateX(.17*down-.20*bell(t,.47,.13)+.154*bell(t,1.05,.08)-.061*bell(t,1.16,.092))
 head.rotateZ(.11*lag)
 nodes.Wave.rotateZ(.36*down-.215*lag+.27*hit-.105*recover)
 nodes.Palm_pivot.rotateZ(-.27*bell(t,.646,.196))
 for(const [j,o] of [nodes.Heel,nodes.Heel001].entries()){
  const a=j===0?1:-1
  o.rotateX(-(.31+.09*a)*lag)
  o.rotateZ(-a*.4*lag)
  o.position.y+=lag*(.188+.07*a)
  o.position.x-=a*.184*lag
 }
 for(const [i,o] of [nodes.Wind,nodes.Wind001].entries()){
  const s=t-.042*i
  o.rotateZ(-.355*bell(s,.454,.144)+.389*bell(s,.906,.123)-.217*bell(s,1.074,.065)+.09*bell(s,1.18,.075))
 }
 return .92*smooth(t/.34)*smooth((1.384-t)/.414)
}
