(() => {
'use strict';
const finder = document.querySelector('#archive-finder');
const query = finder.querySelector('input');
const results = finder.querySelector('ul');
const status = finder.querySelector('[role=status]');
let catalogue;
async function read(path, format) {
  const response = await fetch(path);
  if (!response.ok) throw Error(path);
  if (format === 'json') return response.json();
  return new DOMParser().parseFromString(await response.text(), 'text/html');
}
async function buildCatalogue() {
  const [meetings, letters, books] = await Promise.all([
    read('./qa-index.json', 'json'), read('./letters.html'), read('./books.html')
  ]);
  return [
    ...Array.from(books.querySelectorAll('.book'), b => ({
      title: b.querySelector('h2').textContent, kind: 'Book', terms: b.textContent, href: './books.html#'+b.id
    })),
    ...Array.from(letters.querySelectorAll('.letter-entry'), l => ({
      title: l.querySelector('h3').textContent, kind: 'Letter', terms: l.textContent, href: './letters.html#'+l.id
    })),
    ...meetings.entries.map(q => ({
      title: q.title, kind: q.k === 'P' ? 'Proposal' : 'Meeting Q&A',
      terms: [q.y, ...q.tags, ...q.keywords].join(' '), href: './?id='+q.id+'#q-'+q.id
    }))
  ];
}
async function search() {
  const value = query.value.trim().toLowerCase();
  results.replaceChildren();
  if (!value) { status.textContent = ''; return; }
  status.textContent = 'Searching…';
  try {
    catalogue ??= buildCatalogue().catch(error => { catalogue = null; throw error; });
    const records = await catalogue;
    if (query.value.trim().toLowerCase() !== value) return;
    const terms = value.split(/\s+/);
    const matches = records.filter(r => terms.every(t => (r.title+' '+r.terms+' '+r.kind).toLowerCase().includes(t)));
    matches.sort((a,b) => Number(b.title.toLowerCase().includes(value))-Number(a.title.toLowerCase().includes(value)));
    results.replaceChildren();
    for (const record of matches.slice(0,20)) {
      const item = document.createElement('li'), link = document.createElement('a');
      link.href = record.href;
      link.textContent = record.kind+' · '+record.title;
      item.append(link); results.append(item);
    }
    status.textContent = matches.length > 20 ? 'Showing 20 of '+matches.length+' matches. Add a word to narrow the list.' : matches.length+' matches';
  } catch { status.textContent = 'Search could not load. Edit your search to retry.'; }
}
query.addEventListener('input', search);
document.querySelector('[data-find]').addEventListener('click', () => { finder.showModal(); query.focus(); });
finder.querySelector('button').addEventListener('click', () => finder.close());
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
    e.preventDefault(); if (!finder.open) finder.showModal(); query.focus();
  }
});

})();
