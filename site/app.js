const $ = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const pet = $('#pet')
const player = $('#screening')
const video = player.querySelector('video')
const motion = $('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = reduced.matches
let loaded = false

// Static artwork stays visible while WebGL loads and for reduced motion.
function updateMotion(){
  document.documentElement.classList.toggle('paused',paused)
  motion.textContent = paused ? 'Enable motion' : 'Pause motion'
  motion.setAttribute('aria-pressed', String(paused))
  window.dispatchEvent(new CustomEvent('pet-motion',{detail:!paused && !player.open}))
  if(!paused && !loaded && 'WebGL2RenderingContext' in window && !navigator.connection?.saveData){
    loaded = true
    import('./actor.js').catch(()=>pet.classList.remove('ready'))
  }
}
motion.addEventListener('click',()=>{paused=!paused;updateMotion()})
reduced.addEventListener('change',()=>{paused=reduced.matches;updateMotion()})
updateMotion()
let mood = 0
const art=['age0','age1','age2','age3','pip']
pet.addEventListener('click',event=>{
  if(!paused && pet.classList.contains('ready')){
    pet.dispatchEvent(new CustomEvent('pip-tap',{detail:event}))
  }else{
    pet.classList.remove('ready')
    pet.querySelector('img').src='site/'+art[mood++%art.length]+'.webp'
  }
  if(paused || !Element.prototype.animate) return
  for(let i=0;i<8;i++){
    const spark = document.createElement('span')
    spark.textContent='✦'
    const angle=(Math.PI*2*i)/8
    spark.style.cssText='position:absolute;left:47%;top:46%;pointer-events:none;font:700 2.4em Fredoka;color:'+['#ffb704','#f74472','#8728ee'][i%3]
    pet.append(spark)
    const dx=pet.clientWidth*.45*Math.cos(angle),dy=pet.clientHeight*.45*Math.sin(angle)
    spark.animate([{transform:'scale(.2)',opacity:0},{opacity:1,offset:.25},{transform:'translate('+dx+'px,'+dy+'px) rotate(90deg)',opacity:0}],{duration:750,easing:'ease-out'}).onfinish=()=>spark.remove()
  }
})
const ribbon=$('.belt')
ribbon.append(ribbon.firstElementChild.cloneNode(true))

const nav=$('#nav'), menu=$('.hamburger')
function showMenu(open){
  menu.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('visible',open)
}
menu.onclick=()=>showMenu(!nav.classList.contains('visible'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))showMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('visible')){showMenu(false);menu.focus()}})
// Keep the Android download in reach after the main buttons leave the screen.
const mast = $('.mast')
const appActions = $('.actions')
const sectionLinks = Array.from(nav.children).map(link=>[link, $(link.hash)])
function markNav(){
  const top = mast.getBoundingClientRect().bottom
  const install = appActions.getBoundingClientRect().bottom < top
  const line = Math.min(innerHeight*.38,top+145)
  let current = sectionLinks[0][0]
  for(const [link,section] of sectionLinks){
    if(section.getBoundingClientRect().top<=line)current=link
  }
  mast.classList.toggle('pinned',scrollY>20)
  mast.classList.toggle('install',install)
  for(const [link] of sectionLinks){
    if(link.classList.contains('active')===(link===current) && link.hasAttribute('aria-current')===(link===current))continue
    link.classList.toggle('active',link===current)
    if(link===current)link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}
addEventListener('load',markNav)
markNav()

const steps = all('[data-step]')
const stage = $('.stage')
let age = 0
function preview(next){
  age = (next + steps.length) % steps.length
  steps.forEach((step,index)=>{
    step.setAttribute('aria-pressed',String(index===age))
    step.classList.toggle('cleared',index<age)
  })
  const title = steps[age].querySelector('b').textContent
  const xp = steps[age].querySelector('small').textContent
  $('.rail i').style.transform='scaleX(' + age/(steps.length-1) + ')'
  stage.dataset.age=String(age)
  $('.rank').textContent=title
  $('#level-status').textContent=title+', '+xp
  const actor=$('.actor')
  actor.getAnimations().forEach(a=>a.cancel())
  fly(actor,[{transform:'scale(1.07,.84)'},{transform:'translateY(-7%) scale(.94,1.065)',offset:.38},{transform:'scale(1.04,.97)',offset:.72},{transform:'scale(1)'}],{duration:525,easing:'cubic-bezier(.21,.66,.32,1)'})
}
steps.forEach((step,i)=>{
  step.onclick=()=>preview(i)
  step.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
    event.preventDefault()
    preview(({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:steps.length-1})[event.key])
    steps[age].focus({preventScroll:true})
  })
})
stage.onclick=()=>preview(age+1)

for(const btn of all('.choice')){
  btn.onclick=()=>{
    const active=$('.choice.picked')
    if(active===btn)return
    active.classList.remove('picked')
    active.setAttribute('aria-expanded','false')
    btn.classList.add('picked')
    btn.setAttribute('aria-expanded','true')
    const display=$('#display')
    display.src='site/'+btn.dataset.screen+'.webp'
    display.alt=btn.dataset.alt
    $('.device-stage').dataset.shot=String(all('.choice').indexOf(btn))
    if(!paused)display.animate([{transform:'scale(.95)'},{transform:'scale(1)'}],{duration:300,easing:'ease-out'})
  }
}
function showVideo(clip,name){
  const short=clip!=='tour'
  if(!paused && short){
    const cover=document.createElement('div')
    cover.className='wipe'
    cover.setAttribute('aria-hidden','true')
    const color={rush:'#8eeed8',stars:'#7254ea',pack:'#ffe281'}[clip]
    for(let j=0;j<21;j++){
      const tile=document.createElement('i')
      cover.append(tile)
      tile.style.background=color
      const delay=115+95*Math.sin(j*.52)+38*Math.sin(j*2.5)
      tile.animate([{transform:'translateY(0)'},{transform:'translateY(103%)'}],
        {duration:420,easing:'cubic-bezier(.5,0,.88,.48)',fill:'both',delay})
    }
    player.querySelector('.film').append(cover)
    setTimeout(()=>cover.remove(),740)
  }
  player.classList.toggle('short',short)
  $('#video-title').textContent=name
  video.loop=short && !paused
  video.src='site/'+clip+'.mp4'
  player.showModal()
  updateMotion()
  video.play().catch(()=>{})
}
$('.watch').onclick=e=>{if(!player.showModal)return;e.preventDefault();showVideo('tour','Solagotchi in 60 seconds')}
for(const game of all('.game')){
  game.onclick=()=>showVideo(game.dataset.clip,game.querySelector('.game-label').textContent)
}
$('.close').onclick=()=>player.close()
player.addEventListener('click',e=>{
  const r=player.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)player.close()
})
player.addEventListener('close',()=>{
  player.querySelector('.wipe')?.remove()
  video.pause()
  video.removeAttribute('src')
  video.load()
  updateMotion()
})

// Miniature wallet: the page uses a fixed example, never requests an account.
const lab=$('.lab')
const slider=$('#market')
const artBoard=$('#postcard')
const brush=artBoard.getContext('2d',{alpha:false})
const front=document.createElement('canvas')
front.width=front.height=410
const saved=front.getContext('2d')
const scenes=[]
for(const i of [0,1,4,5,6]){
  const pic=new Image()
  pic.src='site/story-'+i+'.webp'
  scenes[i]=pic
}
let current=-1, requested=-1, animation
function reveal(i){
  if(requested===i)return
  requested=i
  const pic=scenes[i]
  function paint(){
    if(requested!==i||!pic.naturalWidth)return
    cancelAnimationFrame(animation)
    const last=current
    current=i
    saved.drawImage(artBoard,0,0)
    const start=performance.now()
    function melt(now){
      const d=paused||last===-1?1:Math.min(1,(now-start)/530)
      brush.drawImage(pic,0,0,410,410)
      if(d>=1)return
      // Stagger the release of each column. The new frame is visible above it.
      for(let j=0;j<41;j++){
        const lag=.12+.067*Math.cos(.52*j)+.056*Math.sin(j*5.41)
        const p=Math.max(0,(d-lag)/(1-lag))
        const y=Math.floor(410*p*p)
        if(y<410)brush.drawImage(front,j*10,0,10,410-y,j*10,y,10,410-y)
      }
      animation=requestAnimationFrame(melt)
    }
    melt(start)
  }
  if(pic.complete)paint()
  else pic.addEventListener('load',paint,{once:true})
}
const prices=[-11.3,-9.2,-10,-6,-5.3,-7.3,-3.4,-4.1,-.85,-1.1,0,2.5,1.25,4.3,6.6,4.4,7.2,7.5,10.4,8.8,12.4]
const points=prices.map((p,i)=>[i*25,70-4.55*p])
$('.track-line').setAttribute('d','M'+points.join(' '))
let mealTimer=0, finishTimer=0, interacted=false
function plot(){
  clearTimeout(mealTimer)
  clearTimeout(finishTimer)
  const x=+slider.value, j=Math.min(19,Math.floor(x/5))
  const pct=+(prices[j]+(prices[j+1]-prices[j])*(x/5-j)).toFixed(1)
  const y=70-4.55*pct
  $('.trail').setAttribute('d','M'+points.slice(0,j+1).join(' ')+' '+[x*5,y])
  $('#knob').style.cssText='left:'+x+'%;top:'+y/134*100+'%'
  $('#change').value=(pct>0?'+':'')+pct.toFixed(1)+'%'
  slider.setAttribute('aria-valuetext',$('#change').value)
  const mood=pct>2?'sun':pct< -2?'rain':'cloud'
  lab.dataset.sky=mood
  for(const button of all('[data-move]'))button.setAttribute('aria-pressed',String(+button.dataset.move===({sun:100,rain:0,cloud:50})[mood]))
  reveal(({sun:6,rain:5,cloud:0})[mood])
}
slider.addEventListener('input',()=>{interacted=true;plot()})
slider.addEventListener('pointerdown',()=>{interacted=true})
for(const preset of all('[data-move]')){
  preset.onclick=()=>{interacted=true;slider.value=preset.dataset.move;plot()}
}
plot()
$('#portrait').onclick=()=>{
  interacted=true
  clearTimeout(mealTimer)
  clearTimeout(finishTimer)
  if(!paused){
    $('.snack').animate([{transform:'translate(0,0)'},{transform:'translate(-64%,-123%) rotate(-68deg) scale(.62)',offset:.58},{opacity:0,transform:'translate(-76%,-134%) scale(0)'}],{duration:800,easing:'ease-in'})
  }
  reveal(1)
  mealTimer=setTimeout(()=>reveal(4),950)
  finishTimer=setTimeout(plot,3300)
}

function fly(node,frames,options){
  if(paused)return
  return node.animate(frames,options)
}
$('.quote').onclick=()=>$('#playground').scrollIntoView({block:'center',behavior:paused?'auto':'smooth'})
$('.coin').onclick=()=>{
  fly($('.coin svg'),[{transform:'rotateY(0deg)'},{transform:'translateY(-52%) rotateY(370deg) scale(1.28)',offset:.42},{transform:'rotateY(720deg)'}],{duration:855,easing:'cubic-bezier(.3,0,.23,1)'})
  if(paused)pet.click()
  else pet.dispatchEvent(new CustomEvent('pip-tap'))
}
$('.heart').onclick=()=>{
  if(paused){pet.click();return}
  const source=$('.heart').getBoundingClientRect(), target=pet.getBoundingClientRect()
  const dx=target.x+target.width*.46-source.x-source.width/2
  const dy=target.y+target.height*.34-source.y-source.height/2
  for(let i=0;i<6;i++){
    const h=document.createElement('img')
    h.src='site/toy-1.webp'
    h.alt=''
    h.style.cssText='position:absolute;width:10%;left:9%;bottom:21%;pointer-events:none'
    $('.decor').append(h)
    fly(h,[{transform:'scale(.25)'},{transform:'translate('+dx*.45+'px,'+(dy*.8-i*12)+'px) rotate(-14deg) scale(.85)'},{transform:'translate('+(dx+12*i)+'px,'+dy+'px) scale(.3)',opacity:0}],{duration:760,delay:i*65,easing:'ease-out',fill:'both'}).onfinish=()=>h.remove()
  }
  setTimeout(()=>pet.dispatchEvent(new CustomEvent('pip-tap',{detail:{kind:'wink'}})),350)
}
function playScroll(){
  const stage=$('.device-stage'),melt=$('.melt')
  const columns=Array.from({length:27},(_,i)=>{
    const strip=document.createElement('i')
    strip.append(document.createElement('b'))
    melt.append(strip)
    return [strip, .1+.09*Math.cos(.73*i)+.075*Math.sin(5.94*i)]
  })
  const clamp=n=>Math.min(1,Math.max(0,n))
  let scheduled=false
  function render(){
    scheduled=false
    markNav()
    const h=innerHeight
    const loc=$('.hero').getBoundingClientRect()
    const phone=stage.getBoundingClientRect()
    const widget=lab.getBoundingClientRect()
    const pt=melt.getBoundingClientRect()
    const narrow=innerWidth<=760
    const start=narrow?loc.top+loc.height*.38:loc.top
    const k=paused?0:clamp((h*.13-start)/(loc.height*(narrow?.47:.86)))
    const u=paused?1:clamp((h-phone.top)/(phone.height*.79))
    const z=clamp((h-pt.top)/(h*.42))
    if(!interacted && !paused && widget.top<h && widget.bottom>0 && !lab.contains(document.activeElement)){
      const next=Math.round(100*clamp((h-widget.top-h*.025)/Math.min(h*.34,widget.height*.96)))
      if(+slider.value!==next){slider.value=next;plot()}
      if(next===100)interacted=true
    }
    if(loc.bottom>-100||paused){
      $('.sky').style.transform='scale('+(1+k*(narrow?.09:.25))+')'
      pet.style.transform='translateY('+(k*(narrow?-6:6))+'%) scale('+(1+k*(narrow?.11:.19))+')'
      $('.decor').style.transform='translateY('+(-5*k)+'%) scale('+(1+k*(narrow?.045:.14))+')'
    }
    if(phone.bottom>-100||paused){
      stage.style.transform='rotate('+((u-1)*15)+'deg) scale('+(1-.18*(1-u)**2)+')'
      $('.snap').style.transform='translateX('+(1-u)*16+'%) rotate('+(1-u)*21+'deg)'
    }
    if(pt.bottom>-40||paused){
      for(const [el,lag] of columns){
        const y=clamp((z-lag)/(1-lag))
        const ease=1-(1-y)**2
        const wave=Math.sin(Math.PI*y)
        el.style.transform='translateY('+(101-ease*(81-104*lag)-wave*(19+55*lag))+'%)'
        el.firstChild.style.transform='translateY('+(Math.max(0,wave)*55)+'%)'
      }
    }
  }
  function update(){if(!scheduled){scheduled=true;requestAnimationFrame(render)}}
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  addEventListener('pet-motion',update)
  render()
}
playScroll()
const enter=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting) continue
    const el=entry.target
    const delay=el.matches('.game,[data-step]')?Array.from(el.parentNode.children).indexOf(el)*86:0
    fly(el,[{translate:'0 45px',scale:'.87',rotate:'-4deg',opacity:0},{translate:'0 -4px',scale:'1.02',rotate:'1.2deg',opacity:1,offset:.72},{translate:'0 0',scale:'1',rotate:'0deg',opacity:1}],{duration:690,delay,easing:'cubic-bezier(.26,.74,.17,1)',fill:'backwards'})
    enter.unobserve(el)
  }
},{threshold:.15})
all('.game,[data-step],.lab,.curious,.stage,.goodnight,.choice .toy').forEach(el=>enter.observe(el))
