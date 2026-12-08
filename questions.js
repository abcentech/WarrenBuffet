'use strict';
const $=id=>document.getElementById(id);
function box(tag, label, cls){const n=document.createElement(tag);if(label!=null)n.textContent=label;if(cls)n.className=cls;return n}
function link(href,label,external=true){const n=box('a',label);n.href=href;if(external){n.target='_blank';n.rel='noopener noreferrer'}return n}
const normalize=(s)=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const ts=(n)=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map((v,i)=>i?String(v).padStart(2,'0'):v).slice(n<3600?1:0).join(':');
const watch=([id,t])=>'https://www.youtube.com/watch?v='+id+'&t='+t+'s';
const speakers={b:'Warren Buffett',m:'Charlie Munger',a:'Greg Abel',j:'Ajit Jain'};
const absence={2020:'Munger did not attend this meeting.',2024:'Munger died before this meeting; no new answer.'};
const noted={
 2002:'The CNBC morning recording starts during formal proceedings; any earlier material is not counted.',
 2004:'The CNBC afternoon recording starts in progress. Earlier material cannot be assumed covered.',
 2020:'Munger was absent. Greg Abel joined Buffett.',
 2024:'First meeting after Munger’s death. Greg Abel and Ajit Jain also took questions.'
};
let db,notes={},shown=24,periods={},activeId='';
const params=new URL(location.href).searchParams;
const storageKey='berkshire-qa-saved-v1';
let saved=new Set();
try{const stored=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(stored))saved=new Set(stored.filter(x=>typeof x==='string'));}catch{}
function sync(){
 const u=new URL(location.href);
 for(const [key,val] of Object.entries({id:activeId,year:$('year').value,q:$('name').value.trim(),topic:$('topic').value,speaker:$('speaker').value,proposals:$('props').checked?'1':''})){
   if(val)u.searchParams.set(key,val);else u.searchParams.delete(key);
 }
 if(!activeId&&u.hash.startsWith('#q-'))u.hash='';
 history.replaceState(null,'',u);
}
const escapeCell=v=>{let s=String(v??''); if(/^[=+\-@\t\r]/.test(s))s="'"+s; return '"'+s.replace(/"/g,'""')+'"';};
function exportResults(){
 const head=['Year','Entry','Subject','Topics','Question recording','Warren Buffett','Charlie Munger','Greg Abel','Ajit Jain','Transcript'];
 const rows=db.entries.filter(matches).map(e=>[e.y,e.id,notes[e.id]?.title||e.title,e.tags.join('; '),watch(e.q),...Object.keys(speakers).map(k=>e.people[k]?watch(e.people[k].at):''),periods[e.y].src+'#'+e.anchor]);
 const blob=new Blob(['\ufeff'+[head,...rows].map(r=>r.map(escapeCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='berkshire-qa-results.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function start(){
 const [dr,nr]=await Promise.all([fetch('./qa-index.json'),fetch('./qa-notes.json')]);
 if(!dr.ok||!nr.ok)throw new Error('Index files unavailable');
 db=await dr.json();notes=await nr.json();periods=Object.fromEntries(db.meetings.map(e=>[e.y,e]));
 $('qtotal').textContent=db.entries.filter(e=>e.k==='Q').length.toLocaleString();
 for(const m of db.meetings){
   const o=box('option',m.y);o.value=m.y;$('year').append(o);
   const yearLink=link('?year='+m.y+'#results-heading',m.y,false);yearLink.setAttribute('aria-label','Browse '+m.y+' ('+m.count+' questions)');$('year-index').append(yearLink);
 }
 for(const t of [...new Set(db.entries.flatMap(e=>e.tags))].sort()){const x=box('option',t);x.value=t;$('topic').append(x)}
 for(const e of db.entries)e.s=normalize([e.title,notes[e.id]?.title??'',...e.tags,...e.keywords,...Object.values(e.people).flatMap(v=>v.terms),...Object.values(notes[e.id]??{})].join(' '));
 const eid=params.get('id');const rec=db.entries.find(x=>x.id===eid);
 if(rec){activeId=rec.id;$('year').value=String(rec.y);if(rec.k==='P')$('props').checked=true}
 else if(params.get('year')&&periods[params.get('year')])$('year').value=params.get('year');
 if(params.get('q'))$('name').value=params.get('q').slice(0,250);
 if([...$('topic').options].some(o=>o.value===params.get('topic')))$('topic').value=params.get('topic');
 if([...$('speaker').options].some(o=>o.value===params.get('speaker')))$('speaker').value=params.get('speaker');
 if(params.get('proposals')==='1')$('props').checked=true;
 $('filter').addEventListener('submit',e=>e.preventDefault());
 for(const k of ['name','year','topic','speaker','props','saved'])$(k).addEventListener(k==='name'?'input':'change',()=>{activeId='';shown=24;sync();render()});
 $('clear').addEventListener('click',()=>{$('filter').reset();$('props').checked=false;$('saved').checked=false;activeId='';shown=24;sync();render();$('name').focus()});
 $('download').addEventListener('click',exportResults);
 for(const b of document.querySelectorAll('.qa-quick button'))b.addEventListener('click',()=>{
   $('topic').value=b.dataset.topic;shown=24;activeId='';sync();render();$('topic').focus({preventScroll:true});$('topic').scrollIntoView({block:'center'});
 });
 $('more').addEventListener('click',()=>{const last=$('rows').lastElementChild;shown+=24;render();const n=last?.id&&$(last.id)?.nextElementSibling;if(n){n.tabIndex=-1;n.focus({preventScroll:true});n.scrollIntoView({block:'start'})}});
 render();
 if(activeId)requestAnimationFrame(()=>{const el=$('q-'+activeId);el?.scrollIntoView({block:'start'});el?.focus({preventScroll:true})});
}
function matches(e){
 if($('saved').checked&&!saved.has(e.id))return false;
 if(e.k!=='Q'&&!$('props').checked)return false;
 if($('year').value&&e.y!==Number($('year').value))return false;
 if($('topic').value&&!e.tags.includes($('topic').value))return false;
 const s=$('speaker').value,real=k=>e.people[k]?.depth==='remarks';
 if(s==='both'&&!(real('b')&&real('m')))return false;
 if(s&&s!=='both'&&!real(s))return false;
 return normalize($('name').value).split(' ').every(w=>e.s.includes(w)||String(e.y).includes(w));
}
function card(e){
 const a=box('article',null,'qa-card');a.id='q-'+e.id;a.tabIndex=-1;
 const meta=box('div',null,'qa-meta');meta.append(box('span',e.y+' · '+(e.k==='Q'?'Question ':'Proposal ')+e.n));for(const t of e.tags)meta.append(box('span',t,'qa-tag'));
 a.append(meta,box('h2',notes[e.id]?.title||e.title));
 const actions=box('div',null,'qa-actions');
 actions.append(link(watch(e.q),(e.k==='Q'?'Watch question':'Watch proposal')+' · '+ts(e.q[1])),link(periods[e.y].src+'#'+e.anchor,'Read source transcript'),link('?id='+e.id+'#q-'+e.id,'Link to this entry',false));
 const bookmark=box('button',saved.has(e.id)?'Saved':'Save question','qa-save');
 bookmark.type='button';bookmark.setAttribute('aria-pressed',String(saved.has(e.id)));
 bookmark.addEventListener('click',()=>{
   if(saved.has(e.id))saved.delete(e.id);else saved.add(e.id);
   try{localStorage.setItem(storageKey,JSON.stringify([...saved]));}catch{}
   $('saved-count').textContent='('+saved.size+')';
   if($('saved').checked&&!saved.has(e.id)){render();$('saved').focus();return}
   bookmark.textContent=saved.has(e.id)?'Saved':'Save question';
   bookmark.setAttribute('aria-pressed',String(saved.has(e.id)));
 });
 actions.append(bookmark);a.append(actions);
 const v=box('div',null,'qa-voices');
 for(const k of Object.keys(speakers)){
   const s=e.people[k],n=notes[e.id]?.[k];
   if(!s&&!n&&!['b','m'].includes(k))continue;
   const d=box('div',null,'qa-voice');d.append(box('strong',speakers[k]));
   if(n)d.append(box('p',n));
   if(s){
     d.append(link(watch(s.at),(s.depth==='brief'?'Watch brief turn':'Watch answer')+' · '+ts(s.at[1])));
     if(!n&&s.terms.length)d.append(box('small','Indexed terms: '+s.terms.join(', ')));
   }else if(!n)d.append(box('small',k==='m'&&absence[e.y]?absence[e.y]:'No separate turn indexed for this exchange.'));
   v.append(d);
 }
 a.append(v);return a
}
function render(){
 const y=Number($('year').value),m=periods[y],div=$('meeting');
 div.replaceChildren();div.hidden=!m;
 if(m){const g=box('div');g.append(link(m.archive,'CNBC meeting'),link(m.src,'Transcript directory'),link('./letters.html#y'+(m.y-1),'Prior fiscal year’s letter',false));if(m.highlight)g.append(link('https://www.youtube.com/watch?v='+m.highlight+'&list='+db.playlist.split('list=')[1],'Your playlist clip'));else g.append(box('span','No clip in supplied playlist'));
 div.append(box('strong',m.y+' · '+m.count+' indexed questions'),g);if(noted[y])div.append(box('span',noted[y]));}
 $('saved-count').textContent='('+saved.size+')';
 const all=db.entries.filter(matches);$('download').disabled=!all.length;
 if(activeId){const i=all.findIndex(e=>e.id===activeId);if(i>0)all.unshift(all.splice(i,1)[0]);}
 $('result').textContent=all.length.toLocaleString()+(all.length===1?' entry':' entries')+(all.length>shown?' · showing '+shown:'');
 const frag=document.createDocumentFragment();for(const e of all.slice(0,shown))frag.append(card(e));
 if(!all.length)frag.append(box('p','No matches. Try a broader term or clear a filter.'));
 $('rows').replaceChildren(frag);$('paging').hidden=all.length<=shown;
}
start().catch(e=>{$('result').textContent='The index could not load. Reload this page or use the source links under Coverage.';console.error(e)});
