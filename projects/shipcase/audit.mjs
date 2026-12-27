// Local evidence is metadata. No HTTP requests belong in this module.
export const tasks=[
 ['event','Event page'],['repo','Source repository'],['app','Playable demo'],['film','Demo film'],
 ['notes','Entry text'],['image','Cover image'],['receipt','Submission receipt']
]
export const text=(x)=>typeof x==='string'?x.trim():''
export const normalize=s=>text(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'')
export const MAX=2000
function address(v){
  try{
    const u=new URL(text(v))
    if(!['https:','http:'].includes(u.protocol)||u.username||u.password||!u.hostname)return ''
    u.hash=''
    return u.href
  }catch{return ''}
}
export function repoKey(v){
 const href=address(v)
 if(!href)return ''
 const url=new URL(href),path=url.pathname.split('/').filter(Boolean),h=url.hostname.toLowerCase()
 if(path.length<2)return ''
 if(h==='github.com'||h==='www.github.com'||h==='bitbucket.org')path.splice(2)
 if(h==='gitlab.com'&&path.indexOf('-')>0)path.splice(path.indexOf('-'))
 const route=path.join('/').replace(/\.git$/i,'')
 if(!route.includes('/'))return ''
 return h.replace(/^www\./,'')+'/'+(h.includes('github.com')?route.toLowerCase():route)
}
const canon=s=>text(s).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')
const fileKey=x=>String(x||'').split(/[\\/]/).pop().toLowerCase()
const quote=s=>{
 const t=String(s??'')
 const safe=/^\s*[=+@-]/.test(t)?"'"+t:t
 return '"'+safe.replaceAll('"','""')+'"'
}
export function parse(raw){
 if(typeof raw!=='string'||raw.length>4000000)throw Error('Choose a CSV under four million characters.')
 const t=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 const data=[]
 let row=[],val='',inside=false,closing=false
 for(let i=0;i<=t.length;i++){
   const ch=t[i]??'\n'
   if(inside){
     if(ch==='"'){
       if(t[i+1]==='"'){val+='"';i++}
       else{inside=false;closing=true}
     }else val+=ch
   }else if(ch===','||ch==='\n'){
     row.push(val.trim())
     if(row.length>100)throw Error('Use no more than 100 columns.')
     val='';closing=false
     if(ch==='\n'){
       if(row.some(Boolean))data.push(row)
       if(data.length>MAX+1)throw Error('Use no more than '+MAX+' entries per file.')
       row=[]
     }
   }else if(closing&&/\s/.test(ch)){continue}
   else if(closing)throw Error('Check the closing quote on row '+(data.length+1)+'.')
   else if(ch==='"'&&!val){inside=true}
   else val+=ch
 }
 if(inside)throw Error('An entry ends inside a quoted field.')
 if(data.length<2)throw Error('Include column names and at least one project.')
 const headers=data.shift().map(canon)
 if(!headers.includes('project'))throw Error('Add a column named project.')
 if(headers.some(x=>!x)||headers.length!==new Set(headers).size)throw Error('Give each column a unique name.')
 return data.map((row,i)=>{
   if(row.length!==headers.length)throw Error('Row '+(i+2)+' has '+row.length+' fields. Expected '+headers.length+'.')
   const m=Object.fromEntries(headers.map((key,j)=>[key,row[j]]))
   if(!m.project)throw Error('Project name missing on row '+(i+2)+'.')
   return {project:m.project,event:m.event||'',slug:normalize(m.slug||m.project),eventUrl:m.event_url||m.url||'',
     repo:m.standalone||m.repo||'',app:m.app||m.demo||'',film:m.film||m.video||'',notes:m.notes_file||'',
     image:m.cover_file||'',status:m.status||'',receipt:m.submission||m.receipt||'',receiptFile:m.receipt_file||'',
     confirmed:m.confirmed_at||'',deadline:m.deadline||''}
 })
}
export function indexFiles(files){
 const groups=new Map()
 for(const f of files){
   if(!f.name||!f.size)continue
   const key=fileKey(f.name),a=groups.get(key)||[]
   a.push({name:f.name,size:f.size});groups.set(key,a)
 }
 return groups
}
function local(groups,names){
 for(const name of names.filter(Boolean)){
   const files=groups.get(fileKey(name))
   if(files?.length>1)return {ok:false,info:'Multiple files named '+fileKey(name)}
   if(files?.length===1)return {ok:true,info:files[0].name,file:true}
 }
 return null
}
function link(value,hint){
 const href=address(value)
 return href?{ok:true,info:href,href}:{ok:false,info:value?'Check this link':hint}
}
function repeats(rows,key){
 const groups=new Map()
 for(const [i,r] of rows.entries()){
   const k=key(r)
   if(!k)continue
   const a=groups.get(k)||[]
   a.push(i);groups.set(k,a)
 }
 return [...groups.values()].filter(a=>a.length>1)
}
export function audit(rows,groups=new Map()){
 const result=rows.map((r,i)=>{
   const s=r.slug
   const source=link(r.repo,'Add a repository URL')
   if(source.ok&&!repoKey(r.repo))Object.assign(source,{ok:false,info:'Link to a repository, not a profile',href:null})
   const proof=local(groups,[r.receiptFile,s+'-receipt.png',s+'-receipt.jpg',s+'-receipt.pdf'])
   const submitted=/^(submitted|passed|accepted|confirmed)$/i.test(text(r.status))
   const evidence=proof||link(r.receipt,'Add a receipt link or file')
   const checks={
    event:link(r.eventUrl,'Add the event URL'),
    repo:source,app:link(r.app,'Add a live URL'),
    film:local(groups,[s+'.mp4',s+'.webm'])||link(r.film,'Add a video URL or file'),
    notes:local(groups,[r.notes,s+'.md',s+'.txt'])||{ok:false,info:'Find '+s+'.md or .txt'},
    image:local(groups,[r.image,s+'.png',s+'.jpg',s+'.webp',s+'.jpeg'])||{ok:false,info:'Find '+s+'.png, .jpg or .webp'},
    receipt:submitted?evidence:{ok:false,info:evidence.ok?'Receipt present. Check status.':'No submission recorded'}
   }
   return {r,i,checks,conflicts:[],submitted}
 })
 for(const [field,key] of [['repo',r=>repoKey(r.repo)],['event',r=>address(r.eventUrl).replace(/\/$/,'')],['project',r=>r.slug]]){
   for(const list of repeats(rows,key))for(const i of list){
    const other=list.filter(j=>j!==i)
    const key=field==='project'?'notes':field
    const label=field==='project'?'File prefix':field==='repo'?'Repository':'Event URL'
    result[i].conflicts.push(label+' shared with '+rows[other[0]].project+(other.length>1?' and '+(other.length-1)+' more':''))
    result[i].checks[key].duplicate=true
   }
 }
 return result.map(item=>{
  const missing=tasks.filter(([k])=>k!=='receipt'&&!item.checks[k].ok).map(a=>a[1])
  const received=item.checks.receipt.ok
  return {...item,missing,received,state:item.conflicts.length?'collision':missing.length?'incomplete':received?'recorded':'packed'}
 })
}
export const human={collision:'Conflict',incomplete:'Missing items',packed:'Packed',recorded:'Receipt logged'}
export function report(result){
 const list=[['project','event','review','missing_items','conflicts','receipt_reference','status_supplied','evidence_type']]
 for(const item of result)list.push([item.r.project,item.r.event,human[item.state],item.missing.join(' / '),item.conflicts.join(' / '),
    item.received?'present':'absent',item.r.status,item.received?(item.checks.receipt.file?'file':'URL'):''])
 return list.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}
export function saveRoster(rows){
 const headers=['project','event','slug','event_url','standalone','app','film','notes_file','cover_file','status','submission','receipt_file','confirmed_at','deadline']
 return [headers,...rows.map(r=>[r.project,r.event,r.slug,r.eventUrl,r.repo,r.app,r.film,r.notes,r.image,r.status,r.receipt,r.receiptFile,r.confirmed,r.deadline])].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}
