// The guide's answers: plain matching over the site's own reading orders. No network, no page: guide.ts draws it.
                                                                                                                                                                                                                                              
                                                                                                                                                                                       
                                                                                                                                                           
/** What was said before, so "another one" and "how long is it?" work. */
                                                                                         
export const newMemory = ()         => ({ shown: [] });

export const plain = (s        ) => ` ${s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const has = (q        , phrases          ) => phrases.some((p) => q.includes(plain(p)));
// Titles that are also everyday words count only when they are all that is asked about.
const EVERYDAY = new Set(['question', 'other', 'demon', 'atom', 'legends', 'countdown', 'infinity', 'genesis', 'trinity', 'hunted', 'exiled', 'utopia', 'legacy', 'generations', 'invasion', 'imperial', 'outlawed', 'siege', 'schism', 'contagion', 'steel', 'static', 'rogue', 'storm', 'cable', 'silk', 'impulse', 'dream', 'crisis', 'vision', 'rebirth', 'cap', 'bats', 'lex', 'all in', 'raven', 'spectre', 'penguin', 'doom', 'the thing', 'rocket', 'oracle', 'miles', '52', 'uprising', 'requiem', 'prodigal', 'truth', 'injustice', 'cold war', 'fear state', 'official', 'mutant', 'mutants', 'falcon', 'steel', 'huntress', 'peacemaker', 'defenders', 'runaways', 'exiles', 'guardians', 'kraven', 'the button', 'first light', 'stark', 'banner', 'countdown', 'the infected', 'phoenix', 'blade', 'legends', 'dream']);
const FILLER = new Set('a an and about any are can could did do does for from give good had have her him his how i in into is it its like me my of on something stuff thing things or order orders over please read reading should show some start starting tell that the their them there these this to want was what whats where which who whos why will with would you your event events comic comics character story know explain begin best place happens happened long many issues more marvel dc first next after before'.split(' '));

/** "Secret Wars (1984)" and "Secret Wars" share a name. */
const base = (i      ) => i.title.replace(/ \(\d{4}\)$/, '');
const SIMPLE = new Set('good great best new story stories run runs book books beginner beginners point points starting full every all list recommend recommended suggest path issue number one ones s vs hello hi thanks'.split(' '));

                                                      
export function findItems(d           , q        )         {
  const core = (s        ) => s.trim().split(' ').filter((w) => !FILLER.has(w)).join(' ') || s.trim(), left = core(q);
  const found          = [];
  const look = (name        , item      ) => {
    const p = plain(name), bare = p.replace(/^ the /, ' ');
    for (const n of new Set([p, bare, p.replace(/^ (\w+) (man|men|hulk|lord|woman|gwen|face|chi|force|factor) $/, ' $1$2 ')])) {
      const at = q.indexOf(n);
      if (at < 0) continue;
      const word = n.trim(), everyday = EVERYDAY.has(word) || EVERYDAY.has(bare.trim());
      if (everyday && left !== core(word)) continue;
      if (everyday && word === 'question' && !q.includes(' the question ')) continue;
      found.push({ item, at, size: n.length });
    }
  };
  for (const i of d.items) { look(i.title, i); if (base(i) !== i.title) look(base(i), i); }
  for (const [name, url] of d.names) { const i = d.items.find((x) => x.url === url); if (i) look(name, i); }
  // The longest name wins where two overlap: "Spider-Man 2099" is not "Spider-Man".
  const kept          = [];
  for (const f of found.sort((a, b) => b.size - a.size || base(b.item).length - b.item.title.length - (base(a.item).length - a.item.title.length) || Number(a.item.event) - Number(b.item.event))) if (!kept.some((k) => f.at < k.at + k.size - 1 && k.at < f.at + f.size - 1)) kept.push(f);
  return [...new Set(kept.sort((a, b) => a.at - b.at).map((f) => f.item))];
}

function distance(a        , b        ) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
/** The closest name to a misspelt one, or nothing. */
function closest(d           , q        )                   {
  const words = q.trim().split(' ').filter((w) => !FILLER.has(w)), names                   = d.items.map((i) => [plain(i.title).trim().replace(/^the /, ''), i]);
  for (const [n, u] of d.names) { const i = d.items.find((x) => x.url === u); if (i) names.push([plain(n).trim(), i]); }
  let best                  , least = 3;
  for (let size = 1; size <= 4; size++) for (let k = 0; k + size <= words.length; k++) {
    const said = words.slice(k, k + size).join('');
    if (said.length < 5) continue;
    for (const [n, i] of names) {
      const name = n.replace(/ /g, '');
      if (name.length < 5 || EVERYDAY.has(n) || Math.abs(name.length - said.length) > 2) continue;
      const away = distance(said, name), limit = name.length < 8 ? 1 : 2;
      if (away <= limit && away < least) { least = away; best = i; }
    }
  }
  return best;
}

const bare = (i      ) => i.title.replace(/^The /, '');
const plural = (n        , one        ) => `${n.toLocaleString('en-GB')} ${one}${n === 1 ? '' : 's'}`;
const pick = (i      , note = i.summary) => ({ title: i.title, url: i.url, note: `${i.publisher}${i.year ? `, ${i.year}` : ''}. ${note}`, start: i.start && i.start !== i.title ? `${i.start}${i.why ? `: ${i.why}` : ''}` : '' });
const reply = (say          , picks                 = [], ask           = [])        => ({ say, picks, ask });

function offer(m        , all        , say        , ask          )        {
  const fresh = all.filter((i) => !m.shown.includes(i.url)), now = (fresh.length ? fresh : all).slice(0, 3);
  m.shown.push(...now.map((i) => i.url));
  m.more = all.filter((i) => !now.includes(i)).map((i) => i.url);
  if (now.length === 1) m.topic = now[0].url;
  return reply([say], now.map((i) => pick(i)), [...(m.more.length ? ['Show me others'] : []), ...ask]);
}

/** Orders that share the most moods with this one, its own events aside. */
export function similar(d           , to      )         {
  const rank = (i      ) => i.tags.filter((t) => to.tags.includes(t) && t !== 'best' && t !== 'beginner').length * 2 + Number(i.publisher === to.publisher) + Number(i.event === to.event);
  const near = d.items.filter((i) => i !== to && rank(i) > 2);
  if (to.tags.length && near.length) return near.sort((a, b) => rank(b) - rank(a));
  // No moods on file: what meets it in another order, then its neighbours in time.
  const met = d.items.filter((i) => i !== to && (i.needs.includes(to.title) || to.needs.includes(i.title)));
  const years = to.year ? d.items.filter((i) => i !== to && i.publisher === to.publisher && i.year && Math.abs(i.year - to.year) <= 2 && !met.includes(i)) : [];
  return [...met, ...years];
}

function about(d           , i      , m        )        {
  m.topic = i.url; m.shown.push(i.url); delete m.more;
  const say = i.event ? [`${i.title} (${i.publisher}, ${i.year}). ${i.summary}`] : [`${i.title}: ${i.summary}`];
  if (i.start) {
    const before = i.event && d.items.find((x) => x.title === i.start && x !== i);
    say.push(before ? `Read ${before.title} first, since it leads into this one.` : i.event ? `It begins with ${i.start}.` : i.marked ? `The best place to start is ${i.start}${i.why ? `: ${i.why}` : ''}.` : `Start with ${i.start}.`);
  }
  const twin = d.items.find((x) => x !== i && base(x) === base(i));
  if (twin) say.push(`There is another ${twin.publisher} event with this name, from ${twin.year}.`);
  if (i.steps > 1) say.push(`The full order has ${plural(i.steps, 'step')}${i.all ? `, and there is a second list with all ${plural(i.all, 'issue')}` : ''}.`);
  return reply(say, [{ title: `Open the ${bare(i)} order`, url: i.url, note: '', start: '' }, ...(i.all ? [{ title: `Every ${bare(i)} issue`, url: `${i.url}/complete`, note: '', start: '' }] : []), ...(twin ? [pick(twin)] : [])], [`Something like ${i.title}`, i.event ? `What comes after ${i.title}?` : `Which events is ${i.title} in?`]);
}

/** The events a character's order puts right before (-1) or after (1) this one. */
const beside = (d           , i      , step        ) => [...new Set(d.items.filter((x) => !x.event && x.needs.includes(i.title) && x.publisher === i.publisher).flatMap((x) => x.needs[x.needs.indexOf(i.title) + step] ?? []))]
  .flatMap((t) => d.items.find((x) => x.title === t && x.publisher === i.publisher) ?? []).filter((x) => x.event && x !== i && (step === 1 ? x.year >= i.year : x.year <= i.year));

function after(d           , i      , m        )        {
  const mine = d.items.filter((x) => x !== i && x.publisher === i.publisher && x.event && x.year);
  const lead = mine.filter((x) => x.needs.includes(i.title) && x.year >= i.year).sort((a, b) => a.year - b.year);
  lead.push(...beside(d, i, 1).filter((x) => !lead.includes(x)));
  const later = mine.filter((x) => i.year && x.year > i.year && !lead.includes(x)).sort((a, b) => a.year - b.year);
  if (!i.event) return offer(m, similar(d, i), `If you have finished ${i.title}, these are close in spirit:`, []);
  if (!lead.length && !later.length) return offer(m, similar(d, i), `${i.title} is one of the newest here, so nothing follows it yet. These are close to it:`, []);
  return offer(m, [...lead, ...later], lead.length ? `From ${i.title} you can go straight on to:` : `Next in ${i.publisher}'s timeline after ${i.title}:`, [`Something like ${i.title}`]);
}

/** An answer from the AI helper, with links only to orders this site has. */
export function fromAi(d           , said         , m        )                    {
  const { say, urls } = (said ?? {})                                     ;
  if (typeof say !== 'string' || !say.trim()) return;
  const picks = (Array.isArray(urls) ? urls : []).flatMap((u) => d.items.find((i) => i.url === u) ?? []).slice(0, 3);
  delete m.more;
  if (picks.length === 1) m.topic = picks[0].url;
  return { ...reply(say.split(/\n+/).filter((l) => l.trim()), picks.map((i) => pick(i)), picks.slice(0, 2).map((i) => `Tell me about ${i.title}`)), ai: true };
}

export function answer(d           , question        , m        )        {
  const q = plain(question), topic = d.items.find((i) => i.url === m.topic);
  const publisher = has(q, ['marvel']) && !has(q, ['dc', 'captain marvel', 'ms marvel']) ? 'Marvel' : has(q, ['dc']) && !has(q, ['marvel']) ? 'DC' : '';
  const ok = (i      ) => !publisher || i.publisher === publisher;
  if (!q.trim() && !question.trim()) return reply(['Type a hero, an event, or what you are in the mood for.'], [], ['Where should I start?', 'Something funny', 'Surprise me']);

  if (/^ (hi|hello|hey|yo|good (morning|evening|afternoon)|salam|hola|bonjour)( there| guide)? $/.test(q)) return reply(["Hello! Tell me a hero you like, or a mood, and I'll find you something to read."], [], ['Where should I start?', 'Something dark', 'Surprise me']);
  if (/^ (thanks|thank you|thx|ty|great|cool|nice|perfect|awesome|ok|okay|bye|goodbye)( so much| a lot| very much| you)? $/.test(q)) return reply(['Enjoy the reading. I am here if you want another one.'], [], ['Surprise me']);
  if (m.more?.length && /^ (show me |give me |any |some |tell me |yes )?(more|others?|another( one)?|something else|next|different ones?|else|anything else|yes)( please)? $/.test(q)) {
    const rest = m.more.flatMap((u) => d.items.find((i) => i.url === u) ?? []);
    return offer(m, rest, 'Here are some more:', []);
  }

  if (/[^\u0000-\u024f\s\p{P}\p{S}\p{N}]/u.test(question)) return { ...reply(['Sorry, I only understand English. The name of a hero in English is enough.'], [], ['Batman', 'Spider-Man', 'Surprise me']), unsure: true };
  const only = /^ (?:only |just |and )?(marvel|dc)(?: please| only)? $/.exec(q);
  if (only && m.last) { const again = m.last; m.shown = []; return answer(d, `${again} ${only[1]}`, m); }
  const named = findItems(d, q), one = named[0];
  const asksCount = /\b(how many|how long|number of)\b/.test(q), asksNext = /\b(after|next|finished|follows|then what|sequel)\b/.test(q), asksLike = /\b(like|similar|same as|close to|fans? of|enjoyed|loved|liked|love)\b/.test(q);

  if ((/\b(surprise|random|whatever|dont know|not sure|idk|bored)\b/.test(q) || / anything $/.test(q)) && !one) {
    const pool = d.tags.filter((t) => t.tag === 'best' || t.tag === 'beginner').flatMap((t) => t.urls).concat(d.items.filter((i) => i.marked).map((i) => i.url));
    const fit = [...new Set(pool)].flatMap((t) => d.items.find((i) => i.url === t && ok(i) && !m.shown.includes(i.url)) ?? []);
    if (fit.length) { const i = fit[Math.floor(Math.random() * fit.length)], r = about(d, i, m); return { ...r, say: [`Try ${i.title}.`, ...r.say], ask: ['Surprise me again', ...r.ask] }; }
  }

  // Site questions come first unless a hero is named too: "where can I read Batman" is still about reading.
  const faq = d.answers.map((a) => ({ a, size: Math.max(0, ...a.asks.filter((p) => q.includes(plain(p))).map((p) => p.length)) })).filter((x) => x.size).sort((x, y) => y.size - x.size)[0];
  if (faq && (!one || faq.size >= 12 && !asksCount)) { const r = reply([faq.a.say]); if (one) r.picks = named.slice(0, 3).map((i) => pick(i)); else if (!/helpline/.test(faq.a.say)) r.ask = ['Where should I start?', 'Surprise me']; return r; }

  if (named.length > 1 && /\b(or|vs|versus|between|better|compare)\b/.test(q)) {
    const two = named.slice(0, 2), [quick] = [...two].sort((a, b) => a.issues - b.issues);
    delete m.topic;
    return reply([`Both are good. ${quick.title} is the quicker read, at about ${plural(quick.issues, 'issue')}. Here is where each one begins:`], two.map((i) => pick(i)), two.map((i) => `Tell me about ${i.title}`));
  }
  const about1 = one ?? (/\b(it|that|this|he|she|they|him|her|his|their|start|begin)\b/.test(q) || asksCount || asksNext || asksLike ? topic : undefined);
  if (about1) {
    if (asksCount) { m.topic = about1.url; return reply([`The ${bare(about1)} order has ${plural(about1.steps, 'step')}, about ${plural(about1.issues, 'issue')} in all.${about1.all ? ` The list of every issue has ${about1.all.toLocaleString('en-GB')}.` : ''}`], [pick(about1)], [`Something like ${about1.title}`]); }
    if (/\b(events?|crossovers?|appears?)\b/.test(q) && !about1.event) {
      const all = d.items.filter((i) => about1.needs.includes(i.title)).concat(d.items.filter((i) => i.event && i.publisher === about1.publisher && !about1.needs.includes(i.title) && plain(`${i.title} ${i.summary}`).includes(plain(about1.title.replace(/^The /, '')))));
      if (all.length) return offer(m, all, `The events that matter most for ${about1.title}:`, [`Tell me about ${about1.title}`]);
      return { ...about(d, about1, m), say: [`No big event is on the ${about1.title} path, so you can read it on its own.`] };
    }
    if (asksNext && !/\bbefore\b/.test(q)) return after(d, about1, m);
    if (/\bbefore\b/.test(q)) {
      const target = named[1] ?? about1, first = [...new Set([...d.items.filter((i) => target.needs.includes(i.title) && i.publisher === target.publisher), ...(target.event ? beside(d, target, -1) : [])])];
      if (named[1]) { m.topic = target.url; return reply([first.includes(about1) ? `Yes, it helps: ${about1.title} leads towards ${target.title}.` : `You don't have to. ${target.title} doesn't depend on ${about1.title} here.`], [pick(about1), pick(target)], [`What should I read before ${target.title}?`]); } return first.length ? offer(m, first, about1.event ? `Before ${about1.title}, these are worth reading:` : `The ${bare(about1)} order also sends you to these:`, [`Tell me about ${about1.title}`]) : { ...about(d, about1, m), say: [`Nothing is required. You can go straight to ${about1.title}.${about1.start ? ` Begin with ${about1.start}.` : ''}`] }; }
    if (asksLike && !/\bwhat is\b/.test(q)) { const near = similar(d, about1).filter(ok); if (near.length) return offer(m, near, `If you like ${about1.title}, try these:`, [`Tell me about ${about1.title}`]); }
    if (one || !has(q, d.tags.flatMap((t) => t.words))) {
      // Words left over mean the question was about more than the order: "how old is Batman".
      const names = plain([about1.title, ...d.names.filter(([, u]) => u === about1.url).map(([n]) => n)].join(' ')), r = about(d, about1, m);
      return q.trim().split(' ').some((w) => !FILLER.has(w) && !SIMPLE.has(w) && !names.includes(` ${w} `) && !names.replace(/ /g, '').includes(w)) ? { ...r, unsure: true } : r;
    }
  }

  // From here on the answer is a list, which "Only DC" can narrow.
  m.last = question.replace(/\b(only|just)?\s*(marvel|dc)\b/gi, ' ').trim() || 'where do i start';
  const sides = publisher ? [] : ['Only Marvel', 'Only DC'];

  const size = /\b(shortest|quickest|longest|biggest)\b/.exec(q)?.[1];
  if (size) {
    const long = size === 'longest' || size === 'biggest', event = !/\b(characters?|hero|heroes)\b/.test(q);
    return offer(m, d.items.filter((i) => i.event === event && ok(i) && i.issues > (long ? 0 : 1)).sort((a, b) => (long ? b.issues - a.issues : a.issues - b.issues)), `The ${long ? 'longest' : 'shortest'} ${event ? 'events' : 'character orders'} here, by number of issues:`, sides);
  }

  // A year or a decade
  const year = /\b(19[3-9]\d|20[0-4]\d)\b/.exec(q), ten = /\b(?:19|20)?([0-9])0s\b/.exec(q), newest = /\b(newest|latest|recent|recently|current|currently|modern|this year|right now)\b/.test(q);
  if (year || ten || newest) {
    const century = ten && (/\b(19|20)\d0s\b/.exec(q)?.[1] ?? (Number(ten[1]) >= 3 ? '19' : '20')), from = year && !ten ? Number(year[1]) : ten ? Number(`${century}${ten[1]}0`) : 0, to = ten ? from + 9 : from;
    const all = d.items.filter((i) => i.year && ok(i)), last = Math.max(...all.map((i) => i.year));
    const fit = newest && !from ? all.filter((i) => i.year >= last - 1).sort((a, b) => b.year - a.year) : all.filter((i) => i.year >= from && i.year <= to);
    const famous = new Set(d.tags.flatMap((t) => t.urls));
    if (fit.length) return offer(m, fit.sort((a, b) => newest && !from ? b.year - a.year : Number(famous.has(b.url)) - Number(famous.has(a.url)) || a.year - b.year), `${newest && !from ? 'The newest' : ten ? `From the ${from}s, ${plural(fit.length, `${publisher ? `${publisher} ` : ''}event`)}` : `In ${from}, ${plural(fit.length, `${publisher ? `${publisher} ` : ''}event`)}`}${newest && !from ? ` ${publisher ? `${publisher} ` : ''}events here` : ''}:`, sides);
    return reply([`I have no ${publisher ? `${publisher} ` : ''}event from ${ten ? `the ${from}s` : from}.`], [], ['Newest events', 'Surprise me']);
  }

  // Moods. "best" and "beginner" only decide when nothing more precise is asked for.
  const no = (w        ) => new RegExp(` (not|no|without|nothing|isnt|less)( too| very| so| a| any)?${plain(w)}`).test(q);
  const hit = d.tags.map((t) => ({ t, words: t.words.filter((w) => q.includes(plain(w))) })).filter((x) => x.words.length);
  const not = hit.filter((x) => x.words.every(no) ).map((x) => x.t.tag).filter((t) => t !== 'alone');
  let want = hit.filter((x) => !not.includes(x.t.tag)).map((x) => x.t);
  const exact = want.filter((t) => t.tag !== 'best' && t.tag !== 'beginner');
  if (exact.length) want = exact; else if (want.some((t) => t.tag === 'beginner')) want = want.filter((t) => t.tag === 'beginner');
  if (!want.length && (not.length || publisher)) want = d.tags.filter((t) => t.tag === (not.length ? 'best' : 'beginner'));
  if (want.length) {
    // "vampires" is narrower than horror, so orders that say so come first.
    const exactly = hit.flatMap((x) => x.words).filter((w) => /^(vampire|zombie|ghost|witch|detective|alien|soldier|gang|police|future)s?$/.test(w)).map((w) => w.replace(/s$/, ''));
    const score = (i      ) => want.reduce((n, t) => n + (t.urls.includes(i.url) ? 100 - t.urls.indexOf(i.url) : 0), 0) + (exactly.some((w) => plain(`${i.title} ${i.summary}`).includes(` ${w}`)) ? (want.some((t) => i.tags.includes(t.tag)) ? 150 : 60) : 0);
    const kind = /\bevents?\b/.test(q) ? (i      ) => i.event : /\b(characters?|hero|heroes)\b/.test(q) ? (i      ) => !i.event : () => true;
    const fit = d.items.filter((i) => score(i) > 0 && ok(i) && kind(i) && !i.tags.some((t) => not.includes(t))).sort((a, b) => score(b) - score(a));
    if (fit.length) {
      const lines                         = { funny: 'For a laugh:', dark: 'Dark, and worth it:', horror: 'To keep you up at night:', space: 'Out among the stars:', street: 'Crime and detective work:', magic: 'Magic, gods and worse:', sad: 'These will hurt a little:', romance: 'With love in the middle of it:', young: 'Young heroes:', women: 'Led by women:', team: 'Teams worth joining:', villain: 'From the other side:', weird: 'As strange as comics get:', epic: 'As big as it gets:', time: 'Other times and other worlds:', alone: 'Short, and complete on their own:', war: 'Plenty of fighting:', smart: 'With something to think about:', beginner: `Easy places to begin${publisher ? ` with ${publisher}` : ''}. Pick whichever sounds like you:`, best: 'If I had to choose:' };
      const both = want.length > 1 ? fit.filter((i) => want.every((t) => t.urls.includes(i.url))) : [];
      return offer(m, both.length > 1 ? both : fit, want.length > 1 ? (both.length ? 'These fit best:' : 'Nothing has all of that at once, but these come close:') : lines[want[0].tag] ?? 'Try these:', sides);
    }
  }

  const guess = closest(d, q);
  if (guess) { const r = asksLike ? undefined : about(d, guess, m); if (r) return { ...r, say: [`I think you mean ${guess.title}.`, ...r.say] }; const near = similar(d, guess); if (near.length) return offer(m, near, `If you like ${guess.title}, try these:`, []); }

  // Last: words from the summaries.
  const words = q.trim().split(' ').filter((w) => w.length > 3 && !FILLER.has(w));
  const fit = d.items.map((i) => ({ i, n: words.filter((w) => plain(`${i.title} ${i.summary}`).includes(` ${w} `)).length })).filter((x) => x.n && ok(x.i)).sort((a, b) => b.n - a.n).map((x) => x.i);
  if (fit.length) return { ...offer(m, fit, 'I am not certain what you mean, but these mention it:', []), unsure: true };
  return { ...reply(["I don't have an answer for that. I know the Marvel and DC reading orders on this site, and how to use them. Try a hero, an event, a year or a mood."], [], ['Where should I start?', 'Something dark', 'Newest events', 'What can you do?']), unsure: true };
}
