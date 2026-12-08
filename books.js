'use strict';
const search = document.getElementById('book-search');
const books = Array.from(document.querySelectorAll('.book'));
function filterBooks() {
  const terms = search.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const book of books) {
    const text = book.textContent.toLowerCase();
    book.hidden = !terms.every(term => text.includes(term));
    if (!book.hidden) count++;
  }
  document.getElementById('book-count').textContent = count === 0 ? 'No matching books' : count + (count === 1 ? ' book' : ' books');
}
search.addEventListener('input', filterBooks);
filterBooks();
