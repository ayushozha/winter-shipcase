import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse,repoKey,indexFiles,audit,saveRoster,report,normalize} from './audit.mjs'
const base={project:'Print lab',slug:'print-lab',event:'Makers',eventUrl:'https://example.org/meet',repo:'https://github.com/a/Print',app:'https://demo.example/app',film:'https://demo.example/demo.mp4',status:'Draft'}
const files=indexFiles(['print-lab.jpg','print-lab.md','print-lab-receipt.pdf'].map(name=>({name,size:5})))
const open=r=>audit([{...base,...r}],files)[0]
test('CSV preserves Unicode, quote escapes, multi-line fields, BOM and alias headers',()=>{
 const [r]=parse('\uFEFFProject,Event,Repo,Video\r\n"Sky, ""Light""","Tokyo\nExpo",https://r.example/o/r,https://v.example')
 assert.equal(r.project,'Sky, "Light"')
 assert.equal(r.event,'Tokyo\nExpo')
 assert.equal(r.slug,'sky-light')
 assert.equal(r.repo,'https://r.example/o/r')
 assert.equal(r.film,'https://v.example')
 assert.equal(normalize('絵・Árbol 👋'),'絵-árbol')
})
test('CSV rejects ambiguity and partial reads before replacing data',()=>{
 for(const s of ['hi\nname','project\n"bad','project\n"x"trailing','project,event\nx','project,Project\nA,B','project,event\n,Y','project','project\n'+'a\n'.repeat(2001)])assert.throws(()=>parse(s))
})
test('repository matching collapses GitHub profiles, refs and remote suffixes correctly',()=>{
 assert.equal(repoKey('https://GitHub.com/A/b.git'),repoKey('https://github.com/a/B/tree/main/thing#a'))
 assert.equal(repoKey('https://gitlab.com/team/data/abc/-/tree/main'),'gitlab.com/team/data/abc')
 assert.equal(repoKey('https://github.com/owner'),'')
 assert.notEqual(repoKey('https://gitlab.com/team/a/abc'),repoKey('https://gitlab.com/team/b/abc'))
})
test('packed needs six materials and does not imply submission',()=>{
 assert.equal(open({}).state,'packed')
 assert(!open({}).received)
 assert.equal(open({status:'Submitted'}).state,'recorded')
 assert.equal(open({status:'Submitted',slug:'other'}).received,false)
 assert(open({status:'Confirmed',slug:'other',receipt:'https://event.example/view'}).received)
 assert.equal(open({repo:'invalid'}).state,'incomplete')
})
test('ambiguous, missing, mixed case and empty files',()=>{
 const f=indexFiles([{name:'Print-Lab.MD',size:2},{name:'PRINT-LAB.png',size:0},{name:'a/print-lab.png',size:1},{name:'b/print-lab.png',size:1}])
 const [r]=audit([base],f)
 assert.equal(r.checks.notes.ok,true)
 assert.match(r.checks.image.info,/Multiple/)
 assert.deepEqual(r.missing,['Cover image'])
})
test('shared repositories mark all affected rows, then resolve on edit',()=>{
 const other={...base,project:'Sun',slug:'sun',eventUrl:'https://events.example/b',repo:base.repo+'/tree/preview'}
 assert.deepEqual(audit([base,other],files).map(x=>x.state),['collision','collision'])
 assert.deepEqual(audit([base,{...other,repo:'https://github.com/a/sun'}],files).map(x=>x.state),['packed','incomplete'])
 assert.equal(audit([base,base],files)[0].conflicts.length,3)
})
test('film can be local, non-web paths cannot count as a demo',()=>{
 const fs=indexFiles([{name:'print-lab.webm',size:12}])
 const [r]=audit([{...base,film:'',app:'file:///demo'}],fs)
 assert(r.checks.film.ok)
 assert(!r.checks.app.ok)
})
test('export omits link columns, handles formulas and round-trips the roster',()=>{
 const item=open({project:'=77+13',status:'Accepted'})
 const csv=report([item])
 assert(!csv.includes('https://'))
 assert(csv.includes("'=77+13"))
 const back=parse(saveRoster([base]))[0]
 for(const [k,v] of Object.entries(base))assert.equal(back[k],v)
})
test('2,000 unique folders can be reviewed together',()=>{
 const rows=Array.from({length:2000},(_,i)=>({...base,slug:'p-'+i,eventUrl:base.eventUrl+i,repo:base.repo+i}))
 assert(audit(rows).every(r=>!r.conflicts.length&&r.missing.length===2))
})
