// Reading orders: remembers ticked steps in this browser and points at the next one.
const steps = document.getElementById('steps') , key = `order:${steps.dataset.id}`;
const boxes = [...steps.querySelectorAll                  ('input[data-step]')];
const text = document.getElementById('progress') , bar = document.getElementById('bar')                       , clear = document.getElementById('clear') ;
let done = new Set        ();
try { done = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
for (const b of boxes) b.checked = done.has(b.dataset.step );

function show() {
  const read = boxes.filter((b) => b.checked).length, next = boxes.find((b) => !b.checked);
  for (const b of boxes) b.closest('li') .classList.toggle('next', read > 0 && b === next);
  text.textContent = read === boxes.length ? `All ${read} read. Well done.` : read ? `${read} of ${boxes.length} read` : `${boxes.length} steps`;
  bar.value = read; clear.hidden = !read;
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(boxes.filter((b) => b.checked).map((b) => b.dataset.step))); } catch {}
  show();
}
steps.addEventListener('change', save);
clear.addEventListener('click', () => { if (confirm('Untick everything?')) { for (const b of boxes) b.checked = false; save(); } });
show();
export {};
