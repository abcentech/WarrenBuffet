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
assert.equal(titles.length, 50);
assert.equal(new Set(titles).size, titles.length);
for (const card of books.matchAll(/<article id="book-[^"]+" class="book"[^>]*>([\s\S]*?)<\/article>/g)) {
  assert.match(card[1], /Warren Buffett|Charlie Munger/);
  assert.match(card[1], /https:\/\/(?:www\.youtube\.com\/watch\?v=[\w-]{11}&amp;t=\d+s|www\.berkshirehathaway\.com\/letters\/|berkshireletters\.com\/2020\/meeting\/)/);
}
for (const file of ['index.html', 'letters.html']) assert(read(file).includes('href="./books.html"'));
console.log(titles.length + ' sourced books.');

const controls = Object.fromEntries(['book-search','book-speaker','book-endorsement','book-count'].map(id => [id, {value:'',addEventListener(){}}]));
const cards = [...books.matchAll(/class="book" data-speakers="([^"]+)" data-endorsement="([^"]+)">([\s\S]*?)<\/article>/g)].map(m => ({
  dataset:{speakers:m[1],endorsement:m[2]},textContent:m[3].replace(/<[^>]+>/g,' '), title:m[3].match(/<h2>(.*?)<\/h2>/)[1]
}));
const context = require('node:vm').createContext({document:{getElementById:id=>controls[id],querySelectorAll:()=>cards}});
require('node:vm').runInContext(read('books.js'),context);
function visible(keyword,speaker) {
  controls['book-search'].value=keyword;
  controls['book-speaker'].value=speaker;
  context.filterBooks();
  return cards.filter(c=>!c.hidden).map(c=>c.title);
}
assert(!visible('', 'Warren Buffett').includes('The Warren Buffett Portfolio'));
for(const speaker of ['Warren Buffett','Charlie Munger']) assert(visible('',speaker).includes('Childcraft'));
assert(visible('Warren Buffett Portfolio','').includes('The Warren Buffett Portfolio'));
assert(visible('Hagstrom','Charlie Munger').includes('The Warren Buffett Portfolio'));
