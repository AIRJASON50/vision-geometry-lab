import {$} from './scene.js'
import {films} from './movies.js'

// Rendering is stateless with respect to playback. Every point in time must
// also be reachable by scrubbing from the end or selecting a single step.
const tickCount=1000
export function makePlayer(render,halt,controls){
 let key,story,active=false,run=0,p=0,variant=0,rate=1,last=0,cursor=-1
 const timeline=$('timeBar')
 function stop(){
  cancelAnimationFrame(run);run=0
  $('runFilm').textContent=p===1?'↻ 重播':'▶ 播放'
  $('runFilm').setAttribute('aria-pressed','false')
 }
 function move(next){
  p=Math.max(0,Math.min(1,next))
  if(p>=1||!run)stop()
  render()
 }
 function frame(now){
  if(!active||!run)return
  if(!last)last=now-17
  if(now-last>=42){
    const dt=Math.min(now-last,260);last=now
    move(p+dt*rate/(story.steps.length*3600))
  }
  if(run)run=requestAnimationFrame(frame)
 }
 function play(){
  if(!active)return
  if(run){stop();return}
  if(p>=1)p=0
  last=0
  $('runFilm').textContent='Ⅱ 暂停'
  $('runFilm').setAttribute('aria-pressed','true')
  run=requestAnimationFrame(frame)
 }
 const pauseAt=next=>{stop();move(next)}
 $('runFilm').onclick=play
 $('filmSpeed').onchange=e=>{rate=Number(e.target.value)}
 timeline.oninput=e=>{pauseAt(Number(e.target.value)/tickCount)}
 $('backFrame').onclick=()=>pauseAt(Math.max(0,(cursor-1)/story.steps.length))
 $('forwardFrame').onclick=()=>pauseAt(Math.min(1,(cursor+1)/story.steps.length))
 function toggle(enabled,refresh=true){
  halt();stop();active=enabled&&!!story
  $('lessonModes').hidden=!story
  $('transport').hidden=$('filmGuide').hidden=!active
  $('settings').hidden=$('try').hidden=$('intro').hidden=active
  $('actFilm').setAttribute('aria-pressed',String(active))
  $('actTune').setAttribute('aria-pressed',String(!active))
  document.body.classList.toggle('watching',active)
  $('numerics').open=false
  $('readouts').hidden=key!=='rig'||active
  $('play').hidden=active||key!=='rig'
  $('a0').style.cursor=key==='1'&&!active?'crosshair':'default'
  if(refresh){controls();render(true)}
 }
 $('actFilm').onclick=()=>toggle(true)
 $('actTune').onclick=()=>toggle(false)
 function fill(id,titles,cb){
  const nodes=titles.map((title,k)=>{
    const el=document.createElement('button');el.textContent=title;el.onclick=()=>cb(k)
    if(id==='steps'){let mark=document.createElement('b');mark.textContent=String(k+1);el.prepend(mark)}
    return el
  });$(id).replaceChildren(...nodes)
 }
 function load(id,manual=false){
  key=id;story=films[key];p=0;cursor=-1;variant=0
  if(story){
   fill('steps',story.steps,k=>pauseAt(k/story.steps.length))
   fill('routes',story.variants,k=>{
    variant=k;stop();render(true)
   })
   $('routes').hidden=story.variants.length<2
  }
  toggle(!manual,false)
 }
 let checkpoints=''
 function showSamples(j,u){
  const spec=story.samples?.(variant)
  $('micro').hidden=!spec
  if(!spec)return
  const id=key+':'+variant
  if(checkpoints!==id){
   checkpoints=id
   $('micro').firstChild.textContent=spec.name
   $('micro').lastChild.replaceChildren(...spec.positions.map(([label,step,f])=>{
    const b=document.createElement('button');b.textContent=label
    b.onclick=()=>pauseAt((step+f)/story.steps.length)
    return b
   }))
  }
  spec.positions.forEach(([,step,f],k)=>$('micro').lastChild.children[k].setAttribute('aria-pressed',String(step===j&&Math.abs(f-u)<.01)))
 }
 function draw(s,fields,base){
  const total=story.steps.length,raw=p*total,j=Math.min(total-1,Math.floor(raw+1e-9)),u=Math.max(0,raw-j)
  if(cursor!==j){
    cursor=j
    for(const [k,node] of [...$('steps').children].entries()){
     node.setAttribute('aria-pressed',String(k===j));node.classList.toggle('done',k<j)
    }
    $('position').textContent=(j+1)+' / '+total
    $('stepName').textContent=story.steps[j]
  }
  for(const [k,node] of [...$('routes').children].entries())node.setAttribute('aria-pressed',String(variant===k))
  $('backFrame').disabled=!j;$('forwardFrame').disabled=p>=1
  timeline.value=Math.round(tickCount*p)
  timeline.setAttribute('aria-valuetext',(j+1)+' / '+total+' '+story.steps[j]+' '+Math.round(u*100)+'%')
  showSamples(j,u)
  let calculation=''
  const math=line=>{calculation=line}
  const msg=story.draw({s,t:p,j,u,variant,fields,base,math})
  $('arithmetic').hidden=!calculation
  if($('arithmetic').textContent!==calculation)$('arithmetic').textContent=calculation
  if(msg!==$('stepWhy').textContent)$('stepWhy').textContent=msg
  const line=story.steps[j]+'　'+msg
  if($('phoneWhy').textContent!==line)$('phoneWhy').textContent=line
  if(key==='tri')for(let i=0;i<6;i++)$('use-'+i).hidden=true
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {load,draw,stop,active:()=>active,toggle}
}
