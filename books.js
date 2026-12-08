'use strict';
const search = document.getElementById('book-search');
const books = Array.from(document.querySelectorAll('.book'));
const speaker = document.getElementById('book-speaker');
const endorsement = document.getElementById('book-endorsement');
function filterBooks() {
  const terms = search.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const book of books) {
    const text = book.textContent.toLowerCase();
    book.hidden = !terms.every(term => text.includes(term)) || (speaker.value !== '' && !book.dataset.speakers.split('|').includes(speaker.value)) || (endorsement.value !== '' && book.dataset.endorsement !== endorsement.value);
    if (!book.hidden) count++;
  }
  document.getElementById('book-count').textContent = count === 0 ? 'No matching books' : count + (count === 1 ? ' book' : ' books');
}
speaker.addEventListener('change', filterBooks);
endorsement.addEventListener('change', filterBooks);
search.addEventListener('input', filterBooks);
filterBooks();
