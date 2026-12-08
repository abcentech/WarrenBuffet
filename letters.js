'use strict';
const search=document.getElementById('letter-query');
const count=document.getElementById('letter-count');
const rows=[...document.querySelectorAll('.letter-entry')];
const normalize=v=>v.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
function refresh(){
 const terms=normalize(search.value.trim()).split(/\s+/).filter(Boolean);
 let n=0;for(const row of rows){const text=normalize(row.textContent);row.hidden=!terms.every(term=>text.includes(term));if(!row.hidden)n++;}
 for(const section of document.querySelectorAll('#annual,#partnership,#special'))section.hidden=![...section.querySelectorAll('.letter-entry')].some(x=>!x.hidden);
 count.textContent=n+(n===1?' link':' links')+(n===0?'. Try searching by year.':'');
}
search.addEventListener('input',refresh);refresh();
