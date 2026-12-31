const make=(name,text,host=panel)=>{let el=document.createElement(name);el.textContent=text;host.append(el);return el}
function button(label,fn,host=panel,cls=''){let el=make('button',label,host);el.onclick=fn;el.className=cls;return el}
function entry(label,details,fn,host=panel){let el=button(label,fn,host,'entry');make('small',details,el);return el}
function split(){let div=make('div','');div.className='split';return div}
function download(name,text){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function pick(ext,fn){
 const el=make('input','');el.type='file';el.accept=ext;el.ariaLabel='Choose '+ext+' file';el.onchange=async()=>{try{let f=el.files[0];if(!f)return;if(f.size>5000000)throw Error();fn(await f.text(),f.name)}catch{make('p','Could not read the file. Check the format and use a file under 5 MB.')}}
}
const empty=n=>!n.title&&!n.body&&!n.refs.length
function loadNote(n,preview=false,caret){
 if(modal.open)modal.close()
 if(current.id!==n.id&&empty(current))state.notes=state.notes.filter(x=>x!==current)
 openNote(n)
 if(caret!==undefined){edit.setSelectionRange(caret,caret);layout()}
 if(preview)toggle()
}
$('new').onclick=()=>loadNote(empty(current)?current:blank())
function samples(){
 dialog('Examples','<small>Open an editable copy in your notebook.</small>')
 examples.forEach(n=>entry(n.title,n.kind+' · '+words(n)+' words',()=>loadNote({...blank(),title:n.title,body:n.body,refs:n.refs.slice()},true)))
 make('hr','');make('small','Start from a template')
 templates.forEach(([label,body])=>button(label,()=>loadNote({...blank(),body},false,body.indexOf('\n')+2)))
 const link=make('a','');link.className='published-entry';link.href='reflections-on-2026/';link.target='_blank';link.rel='noopener'
 make('small','From the blog · Samarth P',link)
 make('span','Reflections on 2026',link)
}
$('samples').onclick=samples
function notebook(archived=false){
 dialog(archived?'Archive':'Notebook','<input id="search" aria-label="Search notes" placeholder="Search titles and text…"><small>Autosaved in this browser only</small>')
 let bar=split()
 button(archived?'Notebook':'Examples',()=>archived?notebook():samples(),bar)
 button(archived?'Import':'Import & backup',transfer,bar)
 if(!archived)button('Archive',()=>notebook(true),bar)
 let list=make('div','')
 function render(){
  list.replaceChildren()
  for(let n of state.notes){
   if(!!n.archived!==archived||!(n.title+' '+n.body).toLowerCase().includes($('search').value.toLowerCase()))continue
   entry(n.title||n.body.trim().slice(0,50)||'Untitled note',new Date(n.created).toLocaleDateString()+' · '+words(n)+' words'+(n===current?' · Current':'')+(archived?' · Restore':''),()=>{n.archived=false;loadNote(n)},list)
  }
  if(!list.children.length)make('p',archived?'No matching archived notes.':'No matching notes.',list)
 }
 $('search').oninput=render;render()
 if(!archived&&!empty(current))button('Archive current note',()=>{
  current.archived=true;loadNote(state.notes.find(n=>!n.archived)||blank());toast('Moved to archive')
 })
}
$('notes').onclick=()=>notebook()
function transfer(){
 dialog('Import & backup','<small>Includes archived notes and your citation library. Store a copy before clearing browser data.</small>')
 button('Back up notebook',()=>download('Margin-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({format:'margin-1',notes:state.notes,library:state.library})),panel,'green')
 make('hr','');make('small','Import Markdown or plain text')
 pick('.md,.txt,.markdown',(s,name)=>{
 let h=s.match(/^# (.+)\r?\n/);loadNote({...blank(),title:h?h[1]:name.replace(/\.[^.]+$/,''),body:h?s.slice(h[0].length).trimStart():s},true)})
 make('small','Restore a backup alongside existing notes. Identical notes are skipped.')
 pick('.json',s=>{
 let data=JSON.parse(s)
 if(data.format!=='margin-1'||!Array.isArray(data.notes)||!Array.isArray(data.library))throw Error()
 let notes=data.notes.map(n=>{
  if(typeof n.title!=='string'||typeof n.body!=='string'||!Number.isFinite(n.created)||!Array.isArray(n.refs)||!n.refs.every(r=>typeof r==='string'))throw Error()
  return {...blank(),title:n.title,body:n.body,refs:n.refs,created:n.created,archived:!!n.archived}
 }).filter(n=>!state.notes.some(x=>x.title===n.title&&x.body===n.body&&JSON.stringify(x.refs)===JSON.stringify(n.refs)))
 let library=data.library.map(p=>{
 if(!['title','author','url','key'].every(k=>typeof p[k]==='string'))throw Error()
 return {title:p.title,author:p.author,url:p.url,key:p.key,bib:typeof p.bib==='string'?p.bib:''}})
 state.notes.push(...notes);merge(library);persist();notebook();toast(notes.length+' notes restored')
 })
 button('Import BibTeX',bib)
}
function merge(items){
 let count=0
 for(let p of items){
 let old=state.library.find(q=>paperText(q)===paperText(p))
 if(!old){state.library.push(p);count++}else if(!old.bib&&p.bib)Object.assign(old,p)
 }
 return count
}
function bib(){
 dialog('Import BibTeX','<small>Paste entries or choose a .bib file. Titles, authors, years and links are kept in this browser.</small><textarea id="bib" placeholder="@article{…}" aria-label="BibTeX"></textarea>')
 function parse(s){
 try{
 let data=bibtexParse.toJSON(s+'\n').filter(x=>x.entryTags).map(x=>{
 let tags=Object.fromEntries(Object.entries(x.entryTags).map(([k,v])=>[k.toLowerCase(),String(v).replace(/[{}]/g,'').trim()]))
 let id=tags.eprint||''
 return {bib:bibtexParse.toBibtex([x]),key:x.citationKey||'',title:tags.title,author:[tags.author?.replace(/ and /g,'; '),tags.year].filter(Boolean).join(', '),url:tags.url||(tags.doi?'https://doi.org/'+tags.doi:id?'https://arxiv.org/abs/'+id:'')}
 }).filter(p=>p.title)
 if(!data.length)throw Error()
 let count=merge(data);persist();citations();make('small',count+(count===1?' new source added.':' new sources added.'))
 }catch{make('p','No importable entries. Check the braces and title fields.')}
 }
 button('Add to library',()=>parse($('bib').value),panel,'green');pick('.bib',parse)
}
function citeSource(r){if(!current.refs.includes(r))current.refs.push(r);let gap=range[0]>0&&/[^\s([]/.test(edit.value[range[0]-1]);insert((gap?' ':'')+'['+(current.refs.indexOf(r)+1)+']')}
function manual(){
 dialog('New source','<form><label>Paper title<input id="paperTitle" required></label><label>Authors and year<input required id="author" placeholder="Vaswani et al., 2017"></label><label>URL or DOI (optional)<input id="url" placeholder="https://arxiv.org/abs/…"></label><button class="green">Save and cite</button></form>')
 panel.querySelector('form').onsubmit=e=>{
 e.preventDefault();let url=$('url').value.trim().replace(/^10\./,'https://doi.org/10.')
 if(url&&!/^https?:\/\/\S+$/i.test(url)){ $('url').setCustomValidity('Enter a URL or DOI');$('url').reportValidity();$('url').oninput=()=>$('url').setCustomValidity('');return}
 let p={title:$('paperTitle').value.trim(),author:$('author').value.trim(),url,key:''}
 merge([p]);citeSource(paperText(p))}
}
function citations(){
 dialog('Cite a paper','<input id="query" aria-label="Find a paper" placeholder="Search title, author or citation key…">')
 let bar=split();button('Add manually',manual,bar);button('Import BibTeX',bib,bar)
 let results=make('div','')
 function filter(){
 let seen=new Set(),query=$('query').value.toLowerCase()
 results.replaceChildren()
 for(let [label,items] of [['In this note',current.refs],['Your library',state.library],['Example sources',papers]]){
 let added=false
 for(let item of items){
 let r=typeof item==='string'?item:paperText(item)
 if(seen.has(r)||!(r+' '+(item.key||'')).toLowerCase().includes(query))continue
 seen.add(r);if(!added){make('p',label,results);added=true}
 entry(item.title||r,item.author||'Cite again',()=>citeSource(r),results)
 }}
 if(!seen.size)make('p','No matching papers. Add a source above.',results)
 }
 $('query').oninput=filter;$('query').onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click()};filter()
}
$('cite').onclick=citations
function settings(){
 dialog('Writing desk','')
 let row=split()
 ;['Lake','Highlands','Forest'].forEach((label,i)=>{
 let b=button(label,()=>{state.scene=i;style();persist();settings()},row,'scene');b.style.backgroundImage='linear-gradient(transparent,#15190cb0),url('+['lake','mist','forest'][i]+'.jpg)';b.setAttribute('aria-pressed',state.scene===i)})
 for(let [key,label,options] of [['mode','Movement',['Typewriter','Free scroll']],['font','Typeface',['Courier Prime','Newsreader','DM Sans','Plex Mono']],['size','Text size',['Default',16,18,20,22,24]],['paper','Paper',['Parchment','Porcelain','Sage']],['lamp','Lighting',['Daylight','Lamplight']],['spell','Spell check',['Off','On']]]){
 let row=make('label',label);row.className='option';let sel=make('select','',row);options.forEach((o,i)=>sel.add(new Option(o,key==='size'&&i?o:i)));sel.value=Number(state[key]||0);sel.onchange=()=>{state[key]=Number(sel.value);style();inkStyle();persist();layout();document.fonts.ready.then(layout)}
 }
 button('Keyboard shortcuts',shortcuts)
 button(document.body.classList.contains('quiet')?'Leave focus mode':'Focus mode',()=>{document.body.classList.toggle('quiet');modal.close();toast('Esc to leave focus mode')})
}
$('settings').onclick=settings
function shortcuts(){
 dialog('Keyboard shortcuts','<small>Use ⌘ on Mac or Ctrl on Windows and Linux.</small>')
 for(let [label,key] of [['Search notebook','P'],['Cite a paper','K'],['Insert math','E'],['Preview or edit','Enter'],['Export note','S'],['Focus mode','/']]){
 let row=make('p',label);row.className='row';make('kbd','⌘ '+key,row)}
 make('small','Use Markdown for headings, tables and emphasis. Type $…$ for inline math or $$…$$ for a displayed equation.')
}
let hideTimer
function awake(){clearTimeout(hideTimer);document.body.classList.remove('writing')}
window.addEventListener('pointermove',awake);window.addEventListener('pointerdown',awake)
edit.addEventListener('input',()=>{document.body.classList.add('writing');clearTimeout(hideTimer);hideTimer=setTimeout(awake,2200)})
const samplesAudio=[]
let rainGain
function enable(){
 if(!window.AudioContext)return
 if(!ctx){
 ctx=new AudioContext({latencyHint:'interactive'})
 for(let i=0;i<10;i++)fetch('key'+i+'.wav').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>samplesAudio[i]=b).catch(()=>{})
 }
 if(ctx.state==='suspended')ctx.resume()
}
function air(){
 if(!ctx)return
 if(!rainGain&&state.rain){
 let b=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),a=b.getChannelData(0),x=0
 for(let i=0;i<a.length;i++){x=.974*x+.026*(Math.random()*2-1);a[i]=x*1.8}
 let src=ctx.createBufferSource();src.buffer=b;src.loop=true;rainGain=ctx.createGain();rainGain.gain.value=0;src.connect(rainGain).connect(ctx.destination);src.start()
 }
 if(rainGain)rainGain.gain.setTargetAtTime(state.audio?state.rain*.005:0,ctx.currentTime,.09)
}
function clack(key){
 if(!state.audio||!state.keys)return
 enable();if(!ctx)return
 let i=key===true||key==='Enter'?9:key===' '?7:key==='Backspace'?8:Math.floor(Math.random()*7)
 let g=ctx.createGain();g.connect(ctx.destination);g.gain.value=state.keys*.006
 if(samplesAudio[i]){
 let src=ctx.createBufferSource();src.buffer=samplesAudio[i];src.playbackRate.value=.96+Math.random()*.08;src.connect(g);src.start()
 }else{
 let osc=ctx.createOscillator();osc.type='triangle';osc.frequency.value=320;g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.035);osc.connect(g);osc.start();osc.stop(ctx.currentTime+.04)
 }}
for(let event of ['pointerdown','keydown'])window.addEventListener(event,()=>{if(state.audio){enable();air()}},{once:true,capture:true})
for(let el of [title,edit])el.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.isComposing&&(e.key.length===1||['Backspace','Enter'].includes(e.key)))clack(e.key)})
function mixer(){
 dialog('Sound mixer','')
 for(let [label,key] of [['Typewriter','keys'],['Brown noise','rain']]){
 let row=make('label',label),value=make('span','  '+state[key]+'%',row),v=make('input','',row)
 v.type='range';v.value=state[key];v.oninput=()=>{enable();state.audio=true;state[key]=Number(v.value);value.textContent='  '+v.value+'%';air();style();persist()};if(key==='keys')v.onchange=()=>clack()
 }
 let row=split();button(state.audio?'Mute all':'Unmute',()=>{enable();state.audio=!state.audio;air();style();persist();mixer()},row)
 button('Test key',()=>{state.audio=true;air();style();persist();clack();mixer()},row)
}
$('sound').onclick=mixer

function manuscript(bibliography){
 let entries=[],keys=new Map()
 let body=current.body.replace(/```[\s\S]*?```|`[^`\n]*`|\[(\d+)\](?!\()/g,(raw,num)=>{
  if(!num||!current.refs[num-1])return raw
  if(!keys.has(num)){
   let r=current.refs[num-1],p=[...state.library,...papers].find(p=>paperText(p)===r)
   let key=p?.key||'source'+num
   if(!/^[a-zA-Z0-9_:+.-]+$/.test(key))key='source'+num
   while([...keys.values()].includes(key))key+='_'
   keys.set(num,key)
   let entry=p?.bib?.trim()
   if(entry)entry=entry.replace(/^(@\w+\s*\{)[^,]*,/,(_,start)=>start+key+',')
   else {
    let fields={title:p?.title||r,author:p?.author.replace(/,?\s*\d{4}$/,''),year:p?.author.match(/\d{4}$/)?.[0],url:p?.url}
    entry='@misc{'+key+',\n'+Object.entries(fields).filter(([,v])=>v).map(([k,v])=>'  '+k+' = {'+v.replace(/[{}]/g,'')+'}').join(',\n')+'\n}'
   }
   entries.push(entry)
  }
  return '[@'+keys.get(num)+']'
 })
 if(bibliography)download('references.bib',entries.join('\n\n')+'\n')
 else download((current.title||'Note')+'.md','---\nbibliography: references.bib\n---\n\n'+(current.title?'# '+current.title+'\n\n':'')+body)
}

// Only apply the mask after the image loads, so text stays visible offline.
const ribbon=new Image()
function inkStyle(){
 const enabled=state.font===0&&ribbon.naturalWidth>0&&matchMedia('screen and (forced-colors: none)').matches
 document.body.classList.toggle('ribbon',enabled)
 const mask=enabled?'url("ink.png") 0 0 / 384px 384px repeat':'none'
 edit.style.webkitMask=mask
 edit.style.mask=mask
}
ribbon.onload=inkStyle
ribbon.src='ink.png'
matchMedia('screen and (forced-colors: none)').addEventListener('change',inkStyle)
