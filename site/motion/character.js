import {jump,tailRig,clamp} from './spring.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const el=document.getElementById('pip')
const stage = document.getElementById('pet')
const ren=new T.WebGLRenderer({canvas:el,antialias:true,alpha:true,powerPreference:'low-power'})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-3.1,3.1,3.1,-3.1,.01,80)
const vec=new T.Vector3()
let aspect,base
function size(){
 const w=el.clientWidth,h=el.clientHeight
 aspect=w/h
 ren.setPixelRatio(Math.min(2,devicePixelRatio,1232/Math.max(w,h)));ren.setSize(w,h,false)
 base=Math.max(2.99,2.79/aspect)
}
size();addEventListener('resize',size)
scene.add(new T.HemisphereLight(0xfffafa,0xffe6da,1.77))
function sun(x,y,z,c,i){
 let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);return l
}
const key=sun(-4.6,6,4.6,0xffefcf,2.1)
sun(5,1.8,2.5,0x95bcff,.76)
sun(1,4.7,-4.2,0xfff3d5,2.0)
sun(-1,-.6,6,0xffeefc,.36)
key.castShadow=true
key.target.position.set(0,2.65,0);scene.add(key.target)
const sm=key.shadow;sm.mapSize.set(768,768)
Object.assign(sm.camera,{left:-3.8,right:3.8,bottom:-3.8,top:3.8,near:.05,far:16})
sm.normalBias=.026;sm.bias=-.00028;sm.radius=3;sm.intensity=.57
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap
function contact(x,z,rx,rz,a){
 const plane=new T.Mesh(new T.PlaneGeometry(rx,rz),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{strength:{value:a}},
  vertexShader:'varying vec2 xy; void main(){xy=uv-0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 xy; uniform float strength;void main(){gl_FragColor=vec4(.19,.083,.17,strength*exp(-dot(xy,xy)*18.));}'
 }))
 plane.position.set(x,-.014,z);plane.rotation.x=-Math.PI*.5;scene.add(plane)
 return plane
}
const ground=contact(.09,0,5.6,3.6,.15)
const left=contact(-.6,.09,1.87,1.48,.29),right=contact(.6,.09,1.87,1.48,.29)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let yaw=0, rot=0, pitch=.10, tilt=pitch, run=true, fx='', age=0
let onScreen=false, playing=!document.documentElement.classList.contains('paused'), timer=0
const mobile=matchMedia('(pointer:coarse)').matches
new GLTFLoader().load(new URL('./pip.glb',import.meta.url).href,g=>{
 const pip=g.scene, mixer=new T.AnimationMixer(pip),clip=g.animations[0],act=mixer.clipAction(clip)
 scene.add(pip)
 const nodes={}
 pip.traverse(o=>{
  nodes[o.name]=o
  if(!o.isMesh)return
  o.frustumCulled=false
  let name=o.material.name
  o.castShadow=!['Catchlight','Ink','Candy','Cocoa'].includes(name)
  o.receiveShadow=!['Catchlight','Ink','Porcelain'].includes(name)
  o.material.roughness=Math.max(.48,o.material.roughness)
 })
 const head=nodes.Head,tail=nodes.Comet_tail,ray=new T.Raycaster()
 const flex=tailRig(tail)
 let turn=0,velocity=0,shift=.25,fade=1
 // All procedural accents are additive to a sampled GLB pose.
 // Save the underlying local transforms to prevent accumulating rotations while paused.
 const bones=[]
 pip.traverse(o=>{
  if(o!==pip&&(o.isGroup||!o.isMesh||o.morphTargetInfluences||o.name.startsWith('Wind'))){
   const sample=()=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),w:o.morphTargetInfluences?.slice()})
   bones.push({o,last:sample(),base:sample(),from:sample()})
  }
 })
 function remember(o,s){
  s.p.copy(o.position);s.q.copy(o.quaternion);s.s.copy(o.scale)
  if(s.w)for(let i=0;i<s.w.length;i++)s.w[i]=o.morphTargetInfluences[i]
 }
 function blend(o,s,u){
  o.position.lerp(s.p,u);o.quaternion.slerp(s.q,u);o.scale.lerp(s.s,u)
  if(s.w)for(let i=0;i<s.w.length;i++)o.morphTargetInfluences[i]+=(s.w[i]-o.morphTargetInfluences[i])*u
 }
 function transition(){
  fade=reduced?1:0
  for(const b of bones){const temp=b.from;b.from=b.last;b.last=temp}
 }
 act.play()
 let prev=performance.now(),t=1.22
 const lengths={jump:1.74,tail:1.68,nose:1.23,wink:1.48}
 const actions=['jump','wink','tail','nose']
 let count=0
 function react(kind){
  transition()
  fx=kind;age=0;run=true
  if(kind==='wink')t=.67
  else t=0
 }
 stage.addEventListener('pip-tap',e=>{
  let kind=e.detail?.kind||actions[count++%actions.length]
  if(e.detail && e.detail.clientX && kind!=='jump'){
   const event=e.detail
   const r=el.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height),cam)
   let ob=ray.intersectObject(pip,true)[0]?.object
   let names=''
   while(ob){names+=ob.name+'/';ob=ob.parent}
   if(/Comet/.test(names))kind='tail'
   else if(/Nostril|Cheeks|Butter_chin|Mango/.test(names))kind='nose'
  }
  react(kind)
 })
 if(!mobile){
  stage.addEventListener('pointermove',e=>{
   const b=stage.getBoundingClientRect()
   yaw=((e.clientX-b.left)/b.width-.5)*.83
   pitch=.10+((e.clientY-b.top)/b.height-.5)*.29
  })
  stage.addEventListener('pointerleave',()=>{yaw=0;pitch=.10})
 }
 function schedule(){
  if(timer || !onScreen || document.hidden || !playing)return
  timer=requestAnimationFrame(tick)
 }
 function tick(now){
  timer=0
  if(!onScreen || !playing || document.hidden)return
  const dt=Math.max(0,Math.min(.052,(now-prev)/1000));prev=now
  let framing=0
  if(fx){
   age+=dt
   if(fx==='jump'){
    t=age<.24?age*1.82:age<.43?.437+(age-.24)*2.41:age<.91?.895+(age-.43)*1.11:1.428+(age-.91)*.947
   }
   if(fx==='wink')t=Math.min(1.74,.67+age*.74)
   if(age>lengths[fx]){fx='';run=true}
  }else if(run)t=(t+dt*.87)%clip.duration
  mixer.setTime(Math.min(clip.duration-.0001,t))
  for(const b of bones)remember(b.o,b.base)
  if(fx==='jump'){
   framing=jump(nodes,age)
   const shut=Math.exp(-(((age-1.004)/.06)**2))
   if(shut>.001){
    for(const key of ['Upper_lid','Lower_lid','Upper_lid001','Lower_lid001']){
     const w=nodes[key].morphTargetInfluences
     for(let i=0;i<w.length;i++)w[i]=Math.max(0,1-Math.abs(i+1-shut*5))
    }
    for(const key of ['Wink','Wink001']){
     let o=nodes[key],k=Math.max(.0001,clamp((shut-.75)*4))
     o.scale.set(k,k,1);o.position.z=-.21*(1-k)
    }
   }
  }
  if(fx==='tail'&&tail){
    const a=age/1.68
    nodes.Spine.rotateZ(.091*Math.sin(4*Math.PI*a)*Math.sin(a*Math.PI))
    tail.rotateY(.094*Math.sin(5*Math.PI*a)*Math.sin(a*Math.PI))
    head.rotateZ(-.1*Math.sin(4*Math.PI*a)*Math.sin(a*Math.PI))
  }
  if(fx==='nose'){
    const a=age/1.23
    head.rotateX(.34*Math.sin(3*a*Math.PI)*Math.sin(a*Math.PI)*(1-a))
    head.rotateZ(.16*Math.sin(a*Math.PI)**2)
    head.rotateY(-.17*Math.sin(4*Math.PI*a)*Math.sin(a*Math.PI))
  }
  if(run)fade=clamp(fade+dt/.19)
  for(const b of bones){
   if(fade<1)blend(b.o,b.from,1-fade*fade*(3-2*fade))
   remember(b.o,b.last)
  }
  const k=reduced?1:1-Math.exp(-dt*16)
  rot+=(yaw-rot)*k;tilt+=(pitch-tilt)*k
  const delta=rot-pip.rotation.y
  if(!reduced){
   const step=Math.min(.033,dt)
   velocity+=(-turn*95-velocity*13)*step+Math.max(-.8,Math.min(.8,delta*2.45))
   turn+=velocity*step
  }
  flex(t,fx,age,turn)
  ground.material.uniforms.strength.value=.15-.077*nodes.Pip.position.y
  pip.rotation.y=rot
  const h=base*(1+.19*framing),center=2.58+2.58*.19*framing
  cam.position.set(.07,center+18*Math.sin(tilt),18*Math.cos(tilt));cam.lookAt(.07,center,0)
  Object.assign(cam,{left:-h*aspect,right:h*aspect,top:h,bottom:-h});cam.updateProjectionMatrix()
  for(const [heel,s] of [[nodes.Heel,left],[nodes.Heel001,right]]){
    if(!heel)continue
    heel.getWorldPosition(vec);s.position.x=vec.x;s.position.z=vec.z
    s.material.uniforms.strength.value=.32*Math.exp(-Math.max(vec.y,0)*5.8)
  }
  ren.render(scene,cam)
  for(const b of bones)blend(b.o,b.base,1)
  stage.classList.add('ready')
  schedule()
 }
 new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;schedule()}).observe(stage)
 document.addEventListener('visibilitychange',schedule)
 window.addEventListener('pet-motion',e=>{playing=e.detail;schedule()})
 el.addEventListener('webglcontextlost',()=>stage.classList.remove('ready'))
},undefined,()=>{stage.classList.remove('ready')})
