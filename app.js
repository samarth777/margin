const $=id=>document.getElementById(id), edit=$('body'),title=$('heading'),view=$('viewport'),mirror=$('mirror'),modal=document.querySelector('dialog'),panel=$('panel'),article=document.querySelector('article'),out=document.querySelector('output')
const paths={book:'M4 4Q4 2 6 2H20V22H6Q4 22 4 20ZM8 2V22M11 7H17M11 11H15M2 7H5M2 12H5M2 17H5',plus:'M12 4V20M4 12H20',quote:'M4 6H10V13Q10 19 4 20L7 14H4ZM14 6H20V13Q20 19 14 20L17 14H14Z',code:'M7 6L1 12 7 18M17 6L23 12 17 18M14 3L10 21',eye:'M1 12Q12 -4 23 12Q12 28 1 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',save:'M12 2V15M7 10L12 15 17 10M3 15V21H21V15',settings:'M3 6H7M11 6H21M3 12H14M18 12H21M3 18H5M9 18H21M7 4H11V8H7ZM14 10H18V14H14ZM5 16H9V20H5Z',sound:'M2 9H6L12 4V20L6 15H2ZM16 8Q20 12 16 16M19 5Q26 12 19 19',mute:'M2 9H6L12 4V20L6 15H2ZM16 9L22 15M22 9L16 15',timer:'M21 14A9 9 0 1 1 3 14A9 9 0 1 1 21 14M9 1H15M12 1V5M18 7L20 5M12 14L16 10',close:'M5 5L19 19M19 5L5 19',pause:'M8 5V19M16 5V19',pen:'M3 21L5 15 18 2 22 6 9 19ZM15 5L19 9'}
function icon(el,key){el.querySelector('svg')?.remove();el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>')}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
function texture(){
 const c=document.createElement('canvas');c.width=c.height=440;const ctx=c.getContext('2d'),a=ctx.createImageData(440,440)
 for(let i=0;i<a.data.length;i+=4){a.data[i]=a.data[i+1]=a.data[i+2]=Math.random()*100;a.data[i+3]=Math.random()*18}
 ctx.putImageData(a,0,0);for(let j=0;j<1150;j++){ctx.fillStyle='rgba(81,62,35,'+Math.random()*.26+')';ctx.fillRect(Math.random()*440,Math.random()*440,Math.random()*2,.4+Math.random())}
 document.body.style.setProperty('--texture','url('+c.toDataURL()+')')
}
function fern(){
 const c=$('sprig').getContext('2d');c.translate(125,393);c.rotate(.34);c.scale(.94,1)
 function stem(length,w,depth){
 c.save();let n=depth?16:14
 for(let t=0;t<n;t++){
 c.rotate((depth?.027:.019));c.strokeStyle='#48553c';c.lineWidth=w*(1-.82*t/n);c.beginPath();c.moveTo(0,1);c.lineTo(0,-length/n);c.stroke();c.translate(0,-length/n)
 if(t<(depth?4:1))continue
 for(let s of [-1,1]){
 c.save();c.scale(s,1);c.translate(0,s*length/n*.21);c.rotate(1.28-t/n*.63+Math.random()*.12)
 let l=length*(1-t/n)**.7*(.34+Math.random()*.055)
 if(depth)stem(l*Math.min(1,(t-2)*.28),1.6,0)
 else{c.fillStyle='rgba('+(50+Math.random()*45)+',91,57,.86)';c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-3,-l*.2,-4,-l*.72,0,-l);c.quadraticCurveTo(4,-l*.65,0,1);c.fill()}
 c.restore()
 }}
 c.restore()}
 stem(411,5,1)
}
texture();fern()
let wait,saveDelay,reading=false,range,ctx,noise
function toast(t){out.textContent=t;out.hidden=false;clearTimeout(wait);wait=setTimeout(()=>out.hidden=true,2400)}
const blank=()=>({id:crypto.randomUUID(),title:'',body:'',created:Date.now(),refs:[]})
let stored;try{stored=JSON.parse(localStorage.getItem('margin.v1'))}catch{}
let state=stored||{notes:[blank()],font:0,size:0,audio:true,paper:0}
state.library??=[];state.keys??=50;state.rain??=0;state.scene??=0;state.mode??=0
let current=state.notes[0],conflict=false
window.addEventListener('storage',e=>{if(e.key==='margin.v1' && e.newValue!==JSON.stringify(state)){
 conflict=true;$('warning').hidden=false;$('warning').textContent='Notebook changed in another tab. Saving paused. Export this draft before reloading.'
}})
function persist(){clearTimeout(saveDelay);saveDelay=null;if(conflict)return;try{localStorage.setItem('margin.v1',JSON.stringify(state))}catch{$('warning').hidden=false;$('warning').textContent='Storage full. Export your notebook to keep these changes.'}}
function update(){current.body=edit.value;current.title=title.value;clearTimeout(saveDelay);saveDelay=setTimeout(persist,200)}
window.addEventListener('pagehide',()=>{if(saveDelay)persist()});document.addEventListener('visibilitychange',()=>{if(saveDelay)persist()})
function style(){
 let css=document.body.style
 $('scene').style.backgroundImage='url('+['lake','mist','forest'][state.scene]+'.jpg)'
 document.body.classList.toggle('plain',!!state.mode)
 document.body.classList.toggle('lamp',!!state.lamp)
 edit.spellcheck=!!state.spell;css.setProperty('--font',['Courier, monospace','News, serif','DM, sans-serif','Plex, monospace'][state.font]);css.setProperty('--paper',['#f6f1e5','#faf9f4','#e4e9de'][state.paper])
 if(state.size)css.setProperty('--size',state.size+'px');else css.removeProperty('--size')
 icon($('sound'),state.audio?'sound':'mute');$('sound').title='Sound mixer'
}
function titleStyle(){
 document.body.classList.toggle('titled',!!title.value||document.activeElement===title)
}
function layout(){
 titleStyle()
 if(reading)return
 let p=edit.selectionDirection==='backward'?edit.selectionStart:edit.selectionEnd
 let marker=document.createElement('span');marker.textContent=edit.value[p] && edit.value[p]!=='\n'?edit.value[p]:'\u200b'
 mirror.replaceChildren(edit.value.slice(0,p),marker,edit.value.slice(p+(marker.textContent==='\u200b'?0:1)))
 edit.style.height=mirror.offsetHeight+34+'px'
 const m=marker.getBoundingClientRect(),r=mirror.getBoundingClientRect()
 $('guide').style.left=m.left+'px'
 const before=view.scrollTop
 let dy=m.top-r.top
 if(state.mode){
 let y=edit.getBoundingClientRect().top+dy
 if(y>innerHeight-125)view.scrollTop+=y-innerHeight+160
 if(y<90)view.scrollTop+=y-125
 }else view.scrollTop=Math.max(0,dy)
 const shift=view.scrollTop-before
 if(Math.abs(shift)>20 && Math.abs(shift)<45 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('paper').animate([{transform:'translateY('+shift+'px)'},{transform:'none'}],{duration:146,easing:'ease-out'})
 }
}
function focusBody(){edit.focus({preventScroll:true});layout()}
function openNote(note){
 if(reading)toggle()
 view.scrollTop=0
 current=note;state.notes=[note,...state.notes.filter(x=>x!==note)]
 title.value=note.title;edit.value=note.body;$('date').textContent=new Date(note.created).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})
 edit.setSelectionRange(edit.value.length,edit.value.length);focusBody();persist()
}
edit.oninput=()=>{update();layout()};title.oninput=update
edit.onkeyup=e=>{if(e.key.startsWith('Arrow')||['Home','End'].includes(e.key))layout()}
edit.onselectionchange=()=>{if(document.activeElement===edit&&!dragging)layout()}
let dragging=false;edit.onpointerdown=()=>dragging=true;window.onpointerup=()=>{if(dragging){dragging=false;requestAnimationFrame(layout)}}
window.onresize=layout;$('addTitle').onclick=()=>{document.body.classList.add('titled');title.focus()}
title.onblur=titleStyle;title.onfocus=()=>{titleStyle();view.scrollTop=0};title.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();focusBody()}}
style();openNote(current);document.fonts.ready.then(layout)
function dialog(name,html){
 document.body.classList.remove('writing');if(!modal.open){range=[edit.selectionStart,edit.selectionEnd];modal.showModal()}
 panel.innerHTML='<h2>'+name+'</h2>'+html;panel.querySelector('input,textarea')?.focus()
}
$('close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left||e.target===modal&&e.clientX>modal.getBoundingClientRect().right)modal.close()}
modal.onclose=()=>{range=null;if(!reading&&!modal.open)focusBody()}
function insert(t,back=0){
 if(modal.open)modal.close();edit.focus({preventScroll:true});if(range)edit.setSelectionRange(...range);range=null
 if(!document.execCommand('insertText',false,t))edit.setRangeText(t,edit.selectionStart,edit.selectionEnd,'end')
 const p=edit.selectionEnd-back;edit.setSelectionRange(p,p);update();layout()
}
const words=x=>x.body.trim().match(/\S+/g)?.length||0
$('math').onclick=()=>{
 dialog('Equation','<textarea id="latex" aria-label="LaTeX" placeholder="Enter LaTeX"></textarea><div id="result"></div><button class="green" id="display">Insert display equation</button><button id="inline">Insert inline</button>')
 let field=$('latex');field.value=edit.value.slice(...range)
 function show(){let ok=!!field.value.trim();try{katex.render(field.value,$('result'),{displayMode:true})}catch{$('result').textContent='Check the LaTeX syntax.';ok=false}
 $('display').disabled=$('inline').disabled=!ok}
 field.oninput=show;show();$('display').onclick=()=>insert('\n$$\n'+field.value.trim()+'\n$$\n');$('inline').onclick=()=>insert('$'+field.value.trim()+'$ ')
}
$('code').onclick=()=>{range=[edit.selectionStart,edit.selectionEnd];let selected=edit.value.slice(...range);insert('\n```python\n'+selected+'\n```\n',selected?0:5)}
function references(){return current.refs.map((r,i)=>current.body.includes('['+(i+1)+']')?'\\['+(i+1)+'\\] '+r:'').filter(Boolean).join('\n\n')}
function markdown(){let refs=references();return current.body+(refs?'\n\n## References\n\n'+refs:'')}
const readTitle=document.createElement('h1')
readTitle.id='readTitle';title.after(readTitle);readTitle.hidden=true
function toggle(){
 readTitle.hidden=reading;readTitle.textContent=title.value
 reading=!reading;document.body.classList.toggle('reading',reading);article.hidden=!reading;title.readOnly=reading;icon($('preview'),reading?'pen':'eye');$('preview').title=reading?'Return to writing':'Preview (⌘ Enter)'
 $('preview').setAttribute('aria-label',reading?'Edit note':'Preview')
 $('preview').lastChild.nodeType===3&&$('preview').lastChild.remove()
 if(reading)$('preview').append('Edit')
 if(!reading){focusBody();return}
 let eq=[]
 let src=markdown().replace(/```[\s\S]*?```|`[^`\n]+`|\$\$([\s\S]+?)\$\$|\$([^\n$]+?)\$/g,(m,d,i)=>{if(m.startsWith('`'))return m;eq.push([d||i,!!d]);return '<span data-formula="'+(eq.length-1)+'"></span>'})
 article.innerHTML=DOMPurify.sanitize(marked.parse(src),{FORBID_TAGS:['img','style','video','audio','form','input','svg'],FORBID_ATTR:['style','id','name']})
 article.querySelectorAll('[data-formula]').forEach(el=>{let x=eq[el.dataset.formula];if(Array.isArray(x))katex.render(x[0],el,{displayMode:x[1],throwOnError:false})})
 article.querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'})
 article.querySelectorAll('table').forEach(el=>{let wrap=document.createElement('div');wrap.className='tablewrap';el.before(wrap);wrap.append(el)})
 if(!src.trim())article.textContent='Your note is empty.'
 view.scrollTop=0
}
$('preview').onclick=toggle
$('export').onclick=()=>{
 dialog('Export note','<small>'+words(current)+' words · '+current.refs.length+' saved source'+(current.refs.length===1?'':'s')+'</small><button id="download" class="green">Download Markdown</button><button id="copy">Copy Markdown</button><button id="print">Print or save as PDF</button>')
 if(current.refs.some((_,i)=>current.body.includes('['+(i+1)+']'))){
 let row=split()
 button('Pandoc Markdown',()=>manuscript(false),row)
 button('BibTeX file',()=>manuscript(true),row)
 make('small','Keep the Markdown and references.bib in the same folder. Check author names for manually added sources.')
 }
 let text=(current.title?'# '+current.title+'\n\n':'')+markdown()
 $('download').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download=(current.title||'Research note')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);modal.close()}
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(text);modal.close();toast('Copied Markdown')}catch{dialog('Copy Markdown','<textarea id="copyText"></textarea>');$('copyText').value=text;$('copyText').select()}}
 $('print').onclick=()=>{modal.close();if(!reading)toggle();document.fonts.ready.then(()=>window.print())}
}
let duration=1500,remaining=duration,end=0
function tick(){
 if(end){remaining=Math.max(0,Math.ceil((end-Date.now())/1000));if(!remaining){end=0;remaining=duration;toast('Session complete');clack(true)}}
 $('time').textContent=[Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':')
 let label=end?'Pause timer':'Start timer';if($('timer').title!==label){$('timer').title=label;icon($('timer'),end?'pause':'timer')}
}
setInterval(tick,500)
$('timer').onclick=()=>{end=end?0:Date.now()+1000*remaining;tick();if(!reading)focusBody()}
$('time').onclick=()=>{dialog('Session timer','');for(let n of [15,25,45,60]){let b=document.createElement('button');b.textContent=n+' minutes';b.onclick=()=>{end=0;remaining=duration=n*60;tick();modal.close()};panel.append(b)}}
document.onkeydown=e=>{
 if(modal.open||e.isComposing)return
 if(e.key==='Escape'&&document.body.classList.contains('quiet')){document.body.classList.remove('quiet');return}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='p'&&!reading){e.preventDefault();$('notes').click();return}
 if((e.metaKey||e.ctrlKey)&&e.key==='/'){e.preventDefault();document.body.classList.toggle('quiet');return}
 if(reading&&e.key==='Escape')toggle()
 if(e.metaKey||e.ctrlKey){let action=({e:'math',k:'cite',enter:'preview',s:'export'})[e.key.toLowerCase()];if(action&&( !reading||['preview','export'].includes(action))){e.preventDefault();$(action).click()}}
}
