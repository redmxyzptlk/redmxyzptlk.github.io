// The guide: a small chat in the corner. Answers are worked out here in the browser. Only a question it has no answer for
// goes to the AI helper (assistant/), and only when the site has one.
                                                                 

                                            
const KEY = 'guide';
const el =                                        (tag   , cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const HELLO        = { say: ["Looking for something to read? Name a hero or an event, or tell me what you're in the mood for."], picks: [], ask: ['Where should I start?', 'Something funny', 'Best of DC', 'Surprise me'] };

const open = el('button', 'guide-open', 'Ask the guide'), panel = el('section', 'guide'), log = el('div', 'guide-log'), form = el('form'), input = el('input'), send = el('button', 'button', 'Ask'), close = el('button', 'guide-close', 'Close'), head = el('header'), note = el('p', 'guide-note', "Questions I can't answer myself go to an AI service. Please don't type anything private.");
let lines         = [], memory         = { shown: [] }, data                                , brain                                                        , busy = false;
try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s) { lines = s.lines; memory = s.memory; } } catch {}
const save = (shown         ) => { try { sessionStorage.setItem(KEY, JSON.stringify({ lines: lines.slice(-40), memory: { ...memory, shown: memory.shown.slice(-60) }, shown })); } catch {} };

function draw(line      ) {
  if (line.you) { log.append(el('p', 'you', line.you)); return; }
  const r = line.guide , box = el('div', 'said');
  for (const s of r.say) box.append(el('p', '', s));
  if (r.picks.length) {
    const ul = el('ul');
    for (const p of r.picks) { const li = el('li'), a = el('a', '', p.title); a.href = p.url; li.append(a); if (p.note) li.append(el('p', '', p.note)); if (p.start) li.append(el('p', 'from', `Start: ${p.start}`)); ul.append(li); }
    box.append(ul);
  }
  if (r.ai) box.append(el('p', 'by-ai', 'Written by an AI. It can be wrong about details.'));
  log.append(box);
}
function chips(ask          ) {
  log.querySelector('.guide-ask')?.remove();
  if (!ask.length) return;
  const row = el('div', 'guide-ask');
  for (const a of ask.slice(0, 4)) { const b = el('button', '', a); b.type = 'button'; b.addEventListener('click', () => { input.focus(); void ask1(a); }); row.append(b); }
  log.append(row);
}
const down = (to                 ) => { log.scrollTop = to instanceof HTMLElement ? to.offsetTop - log.offsetTop - 12 : log.scrollHeight; };

function load() {
  brain ??= import('./guide-brain.js'          );
  data ??= fetch('/guide.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  return Promise.all([brain, data]);
}
/** The last few messages go along, so follow-up questions make sense. */
async function askAi(d           , b                                   )                             {
  const wait = el('p', 'by-ai', 'Thinking\u2026');
  log.append(wait); down();
  try {
    const messages = lines.slice(-5).map((l) => (l.you ? { role: 'user', content: l.you } : { role: 'assistant', content: [...l.guide .say, ...l.guide .picks.map((p) => p.title)].join(' ').slice(0, 400) }));
    const r = await fetch(`${d.ai}/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }), signal: AbortSignal.timeout(20_000), referrerPolicy: 'no-referrer', credentials: 'omit' });
    return r.ok ? b.fromAi(d, await r.json(), memory) : undefined;
  } catch { return undefined; } finally { wait.remove(); }
}
async function ask1(text        ) {
  if (busy || !text.trim()) return;
  busy = true;
  chips([]);
  const you = { you: text.trim().slice(0, 300) };
  lines.push(you); draw(you);
  const mine = log.lastElementChild;
  let r       ;
  try { const [b, d] = await load(); r = b.answer(d, you.you, memory); if (r.unsure && d.ai) r = (await askAi(d, b)) ?? r; } catch { brain = data = undefined; r = { say: ["I couldn't load the reading orders. Check your connection and ask again."], picks: [], ask: [you.you] }; }
  lines.push({ guide: r }); draw({ guide: r }); chips(r.ask); down(mine);
  save(true); busy = false;
}
function show(on         ) {
  panel.hidden = !on; open.hidden = on; open.setAttribute('aria-expanded', String(on)); save(on);
  if (on) { down(lines.length ? [...log.querySelectorAll('.you')].at(-1) : undefined); input.focus(); load().then(([, d]) => { note.hidden = !d.ai; }).catch(() => { brain = data = undefined; }); } else open.focus();
}

open.type = close.type = 'button'; open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'guide');
panel.id = 'guide'; panel.hidden = true; panel.setAttribute('aria-label', 'Ask the guide');
log.setAttribute('role', 'log'); log.tabIndex = 0; log.setAttribute('aria-label', 'Conversation');
input.type = 'text'; input.maxLength = 300; input.autocomplete = 'off'; input.placeholder = 'Where do I start with Batman?'; input.setAttribute('aria-label', 'Your question'); input.enterKeyHint = 'send';
head.append(el('h2', '', 'Ask the guide'), close); form.append(input, send); note.hidden = true; panel.append(head, log, form, note); document.body.append(open, panel);
draw({ guide: HELLO }); for (const l of lines) draw(l);
chips(lines.length ? lines.at(-1) .guide?.ask ?? [] : HELLO.ask);
open.addEventListener('click', () => show(true)); close.addEventListener('click', () => show(false));
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
form.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value; input.value = ''; void ask1(t); });
