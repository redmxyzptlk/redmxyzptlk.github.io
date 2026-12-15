// Saying the name backwards tips the page over. Saying it again puts it right.
const name = document.getElementById('name') , hint = document.getElementById('hint') ;
const right = name.textContent, first = hint.textContent;
name.addEventListener('click', () => {
  const flipped = document.body.classList.toggle('flipped');
  name.append(...[...name.children].reverse());
  name.setAttribute('aria-label', flipped ? `${name.textContent}. Put it back` : `${right}. Say it backwards`);
  hint.textContent = flipped ? "Now look what you've done." : first;
});
