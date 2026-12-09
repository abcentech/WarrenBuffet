'use strict';
{
  const search = document.getElementById('book-search');
  const speaker = document.getElementById('book-speaker');
  const endorsement = document.getElementById('book-endorsement');
  const subjects = Array.from(document.querySelectorAll('.book-subject'));
  const buttons = Array.from(document.querySelectorAll('.subject-buttons button'));
  const groups = subjects.map(section => ({
    section, books: Array.from(section.querySelectorAll('.book'))
  }));
  let selected = '';

  function filterBooks() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let visible = 0, total = 0;
    for (const {section, books} of groups) {
      let matches = 0;
      const subject = section.dataset.subject;
      const topic = section.querySelector('h2').textContent;
      for (const book of books) {
        const text = (book.textContent + ' ' + topic).toLowerCase();
        const match = terms.every(term => text.includes(term))
          && (!speaker.value || book.dataset.speakers.split('|').includes(speaker.value))
          && (!endorsement.value || book.dataset.endorsement === endorsement.value);
        if (match) matches++;
        book.hidden = !match || Boolean(selected && selected !== subject);
      }
      section.hidden = !matches || Boolean(selected && selected !== subject);
      buttons.find(button => button.dataset.subject === subject).querySelector('span').textContent = matches;
      total += matches;
      if (!section.hidden) visible += matches;
    }
    buttons[0].querySelector('span').textContent = total;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.subject === selected));
    document.getElementById('book-count').textContent = visible === 0 ? 'No matching books' : visible + (visible === 1 ? ' book' : ' books');
  }
  for (const button of buttons) button.addEventListener('click', () => {
    selected = button.dataset.subject;
    filterBooks();
  });
  function revealLinkedBook() {
    const id = location.hash.slice(1);
    const target = id.startsWith('book-') && document.getElementById(id);
    if (target && target.hidden) {
      selected = '';
      search.value = speaker.value = endorsement.value = '';
      filterBooks();
      target.scrollIntoView();
    }
  }
  speaker.addEventListener('change', filterBooks);
  endorsement.addEventListener('change', filterBooks);
  search.addEventListener('input', filterBooks);
  window.addEventListener('hashchange', revealLinkedBook);
  filterBooks();
  revealLinkedBook();
}
