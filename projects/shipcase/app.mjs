import {audit,parse,indexFiles,saveRoster,report,tasks,human,normalize,MAX} from './audit.mjs'
const $=s=>document.getElementById(s)
function el(tag,cls='',str=''){
 const e=document.createElement(tag)
 if(cls)e.className=cls
 e.textContent=str
 return e
}
const labels={all:'All projects',collision:'Conflicts',incomplete:'Missing items',packed:'Packed',recorded:'Receipt logged'}
const demo=[
 ['Cloud Atlas','Frontier Weekend','atlas','sky','demo'],
 ['Low Tide','Fieldwork Jam','tide','low-tide','packed'],
 ['Northline','City Sprint','rail','northline','missing'],
 ['Clay House','Maker Weekend','clay','kiln','received'],
 ['Blue Hour','Open Night','night','sky','demo'],
 ['Patchwork','Commons Lab','patch','patchwork','missing'],
 ['Wind Table','Coastal Code','wind','wind-table','packed'],
 ['Cabinet','Tools Festival','cabinet','cabinet','received']
]
const example=demo.map(([project,event,slug,repo,state])=>({
 project,event,slug,repo:'https://code.example/studio/'+repo,app:'https://demo.example/'+slug,
 eventUrl:'https://events.example/'+slug,film:state==='missing'?'':'https://film.example/'+slug,
 status:state==='received'?'Submitted':'Draft',receipt:state==='received'?'https://entries.example/'+slug:''
}))
const examples=example.flatMap((r,i)=>[r.slug+'.md',...(i===5?[]:[r.slug+'.png'])].map(name=>({name,size:256})))
const editKeys=[
 ['project','Project name'],['event','Event name'],['slug','File prefix'],['status','Organizer status'],
 ['eventUrl','Event URL'],['repo','Repository URL'],['app','Demo URL'],['film','Film URL'],
 ['notes','Entry file name'],['image','Cover file name'],['receipt','Receipt URL'],['receiptFile','Receipt file name']
]
let rows=[],local=[],source='',batch=[],selected=0,filter='all',mode='demo',dirty=false
let editing=0,chosen=[],action=null
const announce=msg=>{$('announce').textContent=msg}
const find=()=>batch.filter(({r,state})=>(filter==='all'||filter===state)&&(r.project+' '+r.event+' '+r.slug).toLocaleLowerCase().includes($('query').value.trim().toLocaleLowerCase()))
function reset(){
 load(example.map(r=>({...r})),examples,'Example batch','demo')
}
function load(data,files,title,kind='real'){
 rows=data;local=files;source=title;mode=kind;dirty=false
 selected=0;filter='all';$('query').value=''
 render()
}
function replace(fn){
 if(mode==='demo'&&!dirty)return fn()
 action=fn
 $('replace').showModal()
}
$('replaceOk').onclick=()=>{$('replace').close();if(action)action();action=null}
$('reset').onclick=()=>replace(reset)
function badge(x){
 const span=el('span','badge '+x.state,human[x.state])
 return span
}
function render(){
 batch=audit(rows,indexFiles(local))
 $('origin').textContent=source+'   /   '+local.length+' '+(mode==='demo'?'sample files':'files')+(dirty?'   /   Edited':'')
 $('memory').textContent=mode==='demo'?'Example data uses fictional links. Changes last until you leave this tab.':'Selected files remain on your device. Save changes before reloading.'
 const buttons=Object.entries(labels).map(([k,label])=>{
  const b=el('button','metric '+k),n=batch.filter(x=>k==='all'||x.state===k).length
  b.dataset.state=k
  b.setAttribute('aria-pressed',String(k===filter))
  b.append(el('span','',label),el('strong','',String(n)))
  const track=el('div','track')
  const fill=el('div','fill')
  fill.style.width=(100*n/batch.length)+'%'
  track.append(fill)
  b.append(track)
  b.onclick=()=>{filter=k;render()}
  return b
 })
 $('stats').replaceChildren(...buttons)
 updateList()
}
function updateList(){
 const shown=find()
 if(!shown.some(item=>item.i===selected))selected=shown[0]?.i??-1
 $('number').textContent=String(shown.length)
 $('empty').hidden=!!shown.length
 $('inspector').hidden=!shown.length
 $('rows').replaceChildren(...shown.map(x=>{
  const b=el('button','ticket')
  b.dataset.index=x.i
  const logo=el('span','folder tint'+(x.i%6),String(x.i+1).padStart(2,'0'))
  const div=el('span','title')
  div.append(el('strong','',x.r.project),el('small','',x.r.event||'Event missing'))
  b.append(logo,div,badge(x),el('span','chev','›'))
  b.onclick=()=>{
    selected=x.i
    display()
    if(matchMedia('(max-width: 820px)').matches){$('inspector').focus({preventScroll:true});$('inspector').scrollIntoView({block:'start'})}
  }
  return b
 }))
 display()
}
function display(){
 if(selected<0)return
 const x=batch[selected]
 for(const b of $('rows').children)b.setAttribute('aria-pressed',String(+b.dataset.index===selected))
 $('paper').className=x.state
 $('locator').textContent='Package '+String(x.i+1).padStart(2,'0')+'   /   '+human[x.state]
 $('project').textContent=x.r.project
 $('event').textContent=x.r.event||'Event missing'
 $('issues').hidden=!x.conflicts.length
 $('issues').replaceChildren(...x.conflicts.map(t=>el('p','',t)))
 $('checks').replaceChildren(...tasks.map(([k,name])=>{
  const y=x.checks[k]
  const state=y.duplicate?'dup':y.ok?'ok':k==='receipt'?'later':'warn'
  const li=el('li',state)
  const sign=el('b','',({ok:'✓',dup:'!',warn:'!',later:'·'})[state])
  sign.setAttribute('aria-hidden','true')
  const label=el('strong','',name)
  label.prepend(el('span','sr',({ok:'Present',dup:'Conflict',warn:'Missing',later:'Awaiting receipt'})[state]+' '))
  const extra=el('span','detail',y.info)
  extra.title=y.info
  li.append(sign,label,extra)
  return li
 }))
 $('count').textContent=(6-x.missing.length)+' of 6 materials'+(x.received?' · Receipt logged':' · No verified receipt')
 $('prefix').textContent='Prefix   /   '+(x.r.slug||'Missing')
 announce('Selected '+x.r.project+'. '+human[x.state]+'. '+x.conflicts.join('. '))
}
$('query').oninput=updateList
$('clear').onclick=()=>{filter='all';$('query').value='';render();$('query').focus()}
function csv(name,contents){
 const file=new Blob(['\ufeff',contents],{type:'text/csv;charset=utf-8'})
 const link=el('a')
 link.href=URL.createObjectURL(file);link.download=name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),2000)
 announce('Prepared '+name)
}
$('export').onclick=()=>csv('shipcase-review.csv',report(batch))
$('save').onclick=()=>{csv('shipcase-roster.csv',saveRoster(rows));dirty=false;render()}
$('download').onclick=$('example').onclick=()=>csv('shipcase-template.csv',saveRoster([{...example[0],status:'Draft',receipt:'',slug:'blue-hour',project:'Blue Hour'}]))
$('help').onclick=()=>$('guide').showModal()
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
function addFiles(files){
 chosen.push(...files)
 const n=chosen.filter(f=>f.name.toLowerCase().endsWith('.csv')).length
 $('selection').textContent=chosen.length+' selected · '+n+' CSV'
 $('scan').disabled=!chosen.length||n>1
 $('warning').textContent=n>1?'Select only one roster CSV. Close and reopen this window to restart.':''
}
$('load').onclick=()=>{chosen=[];addFiles([]);$('files').showModal()}
for(const [id,b] of [['uploads','pick'],['dir','folder']]){
 $(b).onclick=()=>$(id).click()
 $(id).onchange=()=>{addFiles([...$(id).files]);$(id).value=''}
}
if(!('webkitdirectory' in $('dir')))$('folder').hidden=true
for(const name of ['dragenter','dragover','dragleave','drop'])$('drag').addEventListener(name,e=>{
 e.preventDefault()
 $('drag').classList.toggle('over',['dragenter','dragover'].includes(name))
 if(name==='drop')addFiles([...e.dataTransfer.files])
})
$('scan').onclick=async()=>{
 try{
  const roster=chosen.find(f=>/\.csv$/i.test(f.name)),files=chosen.filter(f=>f!==roster&&f.size).map(f=>({name:f.name,size:f.size}))
  if(!roster&&!files.length)throw Error('Select at least one nonempty file.')
  if(roster&&roster.size>4000000)throw Error('Choose a CSV of 4 MB or less.')
  if(!roster&&mode==='demo')throw Error('Choose your roster CSV first. You can add supporting files now or later.')
  const data=roster?parse(await roster.text()):rows
  if(!$('files').open)return
  $('files').close()
  if(roster)replace(()=>load(data,files,roster.name))
  else{local=files;render()}
 }catch(exc){$('warning').textContent=exc.message}
}
function edit(idx){
 editing=idx
 const r=rows[idx]||{}
 $('editor-title').textContent=idx<0?'Add project':'Edit project'
 $('fields').replaceChildren(...editKeys.map(([key,label])=>{
  const field=el('label','',label)
  const input=el('input')
  input.name=key;input.value=r[key]||''
  input.type='text';input.autocomplete='off';input.maxLength=key==='project'?100:1600
  if(key==='project')input.required=true
  if(key==='slug')input.placeholder='From project name'
  if(key==='status')input.placeholder='Draft or Submitted'
  field.append(input);return field
 }))
 $('badEdit').textContent=''
 $('editor').showModal()
}
$('edit').onclick=()=>edit(selected)
$('addrow').onclick=()=>edit(-1)
$('editForm').onsubmit=e=>{
 e.preventDefault()
 const r={...rows[editing],...Object.fromEntries(new FormData(e.target))}
 for(const key in r)r[key]=String(r[key]).trim()
 r.slug=normalize(r.slug||r.project)
 if(!r.slug||!r.project){$('badEdit').textContent='Use a name and a file prefix with letters or digits.';return}
 if(editing<0&&rows.length>=MAX){$('badEdit').textContent='Limit of '+MAX+' projects reached.';return}
 if(editing<0&&mode==='demo'){
   $('editor').close()
   replace(()=>{load([r],[],'New roster');dirty=true;render()})
   return
 }
 selected=editing<0?rows.length:editing
 rows[selected]=r
 dirty=true;filter='all';$('query').value=''
 $('editor').close()
 render()
 $('rows').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
reset()
