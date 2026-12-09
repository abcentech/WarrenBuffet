const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=x=>fs.readFileSync(path.join(root,x),'utf8'),d=JSON.parse(read('qa-index.json'));
assert.deepEqual(d.meetings.map(m=>m.y),Array.from({length:31},(_,i)=>1994+i));
const entries=d.entries.filter(e=>e.k==='Q');
assert.equal(entries.length,1740);
assert.equal(new Set(d.entries.map(e=>e.id)).size,d.entries.length);
for(const e of entries){
 assert.match(e.q[0],/^[\w-]{11}$/);
 assert(Number.isInteger(e.q[1])&&e.q[1]>=0);
 for(const p of Object.values(e.people)){assert.equal(p.at[0],e.q[0]);assert(p.at[1]>=e.q[1]);}
}
assert(!entries.some(e=>[2020,2024].includes(e.y)&&e.people.m));
for(let year=1965;year<=2024;year++)assert(read('letters.html').includes('id="y'+year+'"'));
for(const f of fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()))assert(!/drive\.google\.com|@gmail\.com|library\.json/.test(read(f.name)),f.name);
console.log('31 meeting years, 1,740 questions, 60 letter years, no private references.');

const books = read('books.html');
const titles = [...books.matchAll(/<article id="book-[^"]+" class="book"[^>]*><h2>(.*?)<\/h2>/g)].map(match => match[1]);
assert.equal(titles.length, 55);
assert.equal(new Set(titles).size, titles.length);
for (const card of books.matchAll(/<article id="book-[^"]+" class="book"[^>]*>([\s\S]*?)<\/article>/g)) {
  assert.match(card[1], /Warren Buffett|Charlie Munger/);
  assert.match(card[1], /https:\/\/(?:www\.youtube\.com\/watch\?v=[\w-]{11}&amp;t=\d+s|www\.berkshirehathaway\.com\/letters\/|berkshireletters\.com\/2020\/meeting\/|buffett\.cnbc\.com\/video\/)/);
}
for (const file of ['index.html', 'letters.html']) assert(read(file).includes('href="./books.html"'));
console.log(titles.length + ' sourced books.');


const sectionMatches = [...books.matchAll(/<section class="book-subject" data-subject="(\d)" aria-labelledby="[^"]+"><h2[^>]*>([^<]+)<\/h2>([\s\S]*?)<\/section>/g)];
assert.equal(sectionMatches.length, 6);
function element(fields={}) {
  return Object.assign({value:'',events:{},addEventListener(type,fn){this.events[type]=fn;},setAttribute(key,value){this[key]=value;}},fields);
}
const groups = sectionMatches.map(([,subject,name,body]) => {
  const cards = [...body.matchAll(/class="book" data-speakers="([^"]+)" data-endorsement="([^"]+)">([\s\S]*?)<\/article>/g)].map(m=>element({
    dataset:{speakers:m[1],endorsement:m[2]},textContent:m[3].replace(/<[^>]+>/g,' '),title:m[3].match(/<h2>(.*?)<\/h2>/)[1]
  }));
  return element({dataset:{subject},cards,querySelectorAll:()=>cards,querySelector:()=>({textContent:name})});
});
assert.equal(groups.flatMap(g=>g.cards).length,55);
const buttons=['',...groups.map(g=>g.dataset.subject)].map(subject=>{
  const count=element();
  return element({dataset:{subject},querySelector:()=>count});
});
const inputs=Object.fromEntries(['book-search','book-speaker','book-endorsement','book-count'].map(id=>[id,element()]));
const context=require('node:vm').createContext({document:{getElementById:id=>inputs[id],querySelectorAll:s=>s==='.book-subject'?groups:buttons},location:{hash:''},window:element()});
require('node:vm').runInContext(read('books.js'),context);
const visible=()=>groups.flatMap(g=>g.cards).filter(x=>!x.hidden).map(x=>x.title);
function input(id,value,type='change'){ inputs[id].value=value;inputs[id].events[type](); }
assert.equal(visible().length,55);
buttons[1].events.click();
assert.equal(buttons[1]['aria-pressed'],'true');
assert(visible().includes('The Richest Man in Babylon'));
assert(!visible().includes('Childcraft'));
input('book-speaker','Charlie Munger');
input('book-endorsement','Recommended');
assert(!visible().includes('The Richest Man in Babylon'));
assert(visible().includes('The Warren Buffett Portfolio'));
input('book-endorsement','Praised');
input('book-search','babylon','input');
assert.deepEqual(visible(),['The Richest Man in Babylon']);
assert.equal(inputs['book-count'].textContent,'1 book');
input('book-search','nomatch','input');
assert.equal(inputs['book-count'].textContent,'No matching books');
assert(groups.every(g=>g.hidden));
input('book-endorsement','Recommended');
input('book-search','','input');
buttons[6].events.click();
assert(visible().includes('Childcraft'));
assert(visible().includes('World Book Encyclopedia'));
input('book-speaker','Warren Buffett');
buttons[0].events.click();
assert(!visible().includes('The Warren Buffett Portfolio'));
assert(visible().includes('Childcraft'));
console.log('Six subjects and combined filters passed.');
