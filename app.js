/* The app: routes, case player, calculators, review, plan. Content is in cases.js, math in math.js. */
const el = id => document.getElementById(id), app = el('app'), KEY = 'money-rounds-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEPS = ['Chart note', 'First call', 'Workup', 'Numbers', 'What flips it', 'Complication', 'Orders', 'Recall'];
const PAGES = [['home', 'Cases'], ['calculators', 'Calculators'], ['loan', 'Primary Care Loan'], ['review', 'Review'], ['plan', 'My plan'], ['numbers', 'My numbers'], ['figures', 'Figures']];
const GAPS = [2, 14, 42], CORE = ['7-1', '5-1', '4-3', '7-2'];
const ME = [['rev', '1099 revenue per year', 300000, $], ['costs', 'Business costs per year', 15000, $], ['sal', 'S corp salary', 180000, $], ['state', 'State income tax', 5, P], ['hours', 'Hours a week, charting and admin included', 50, N], ['weeks', 'Weeks worked a year', 46, N], ['cash', 'Cash', 60000, $], ['ret', 'Retirement accounts', 0, $], ['pcl', 'Primary Care Loan balance', 100000, $], ['pclyrs', 'Years left on the Primary Care Loan', 10, Y], ['served', 'Primary care years served, residency included', 4, Y], ['other', 'Direct and other student loans', 150000, $], ['orate', 'Average rate on those other loans', 7.5, P], ['live', 'Monthly bills, loans included', 9000, $], ['save', 'Saved plus loan principal, each month', 3000, $], ['price', 'Home price you have in mind', 700000, $]];
const PLAN = ['My net worth, savings rate and the date I repeat this', 'My set-aside rate, salary and four tax dates', 'Cover I have, cover I lack and who I will call', 'My order for spare money, and what would change it', 'My price range, shortest stay and missing documents', 'How I pick a level, who bills for me and when I audit', 'My two offers on one basis, and what would flip them', 'My account order and my rule for new pitches', 'The one-page plan: job, loans, home, in order'];

let S = { cases: {}, calc: {}, comp: {}, me: {}, mode: 'r', rev: {}, ord: {}, plan: {}, q: '' };
let axis = {}, session = null, toastT;
const day = (n = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nice = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
const plus = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n, 12)); };
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function toast(t) { el('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => el('toast').textContent = '', 4500); }
const st = id => S.cases[id] = S.cases[id] || { step: 0, max: 0, ex: {}, rec: [] };
const getCase = id => CASES.find(c => c.id === id);
const isDone = id => !!(S.rev[id]);
const fmt = (x, u = $) => { if (!isFinite(x)) return 'Never'; const a = Math.abs(x), s = x < -.004 ? '−' : ''; if (u === $) return s + '$' + Math.round(a).toLocaleString('en-US'); const n = s + (Math.round(a * 100) / 100).toLocaleString('en-US'); return u === P ? n + '%' : u === Y ? n + (a === 1 ? ' year' : ' years') : u === M ? n + (a === 1 ? ' month' : ' months') : u === B ? (x ? 'Yes' : 'No') : s + (Math.round(a * 10) / 10).toLocaleString('en-US'); };
/* Fixed shuffle so option order varies by case but never moves under the reader. */
function order(n, seed) { let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- math typesetting ---------- */
const plainTex = t => t.replace(/\\begin\{aligned\}|\\end\{aligned\}|\\left|\\right|\\quad|&|\{\}/g, ' ').replace(/\\d?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, '($1) ÷ ($2)').replace(/\\text\{([^{}]*)\}/g, '$1').replace(/\\times/g, '×').replace(/\\approx/g, '≈').replace(/\{,\}/g, ',').replace(/\\\\/g, ' ').replace(/\\([$%])/g, '$1').replace(/\\min/g, 'min').replace(/\\ /g, ' ').replace(/[{}]/g, '');
function texAll() { document.querySelectorAll('[data-tex]').forEach(e => { if (window.katex) try { katex.render(e.dataset.tex, e, { displayMode: true, throwOnError: true }); e.removeAttribute('data-tex'); } catch (x) { } }); }
const texBlock = c => `<div class="tex" tabindex="0" aria-label="Formula">${c.tex.map(t => `<div data-tex="${esc(t)}">${esc(plainTex(t))}</div>`).join('')}</div>`;

/* ---------- calculator component ---------- */
/* scope: 'calc' keeps Dr. Rivera's and her own values; 'comp' is the complication's copy. */
function vals(id, scope) {
  const v = defaults(id);
  if (scope === 'comp') return Object.assign(v, getCase(id).comp.set || {}, S.comp[id] || {});
  if (S.mode === 'm') { CALC[id].in.forEach(i => { if (i[7] && S.me[i[7]] != null) v[i[0]] = S.me[i[7]]; }); return Object.assign(v, (S.calc[id] || {}).m || {}); }
  return Object.assign(v, (S.calc[id] || {}).r || {});
}
function setVal(id, scope, k, x) {
  const i = CALC[id].in.find(a => a[0] === k), [, , , lo, hi, , u] = i;
  x = Math.min(u === $ ? hi * 4 : hi, Math.max(lo, isFinite(x) ? x : lo));
  if (scope === 'comp') (S.comp[id] = S.comp[id] || {})[k] = x;
  else if (S.mode === 'm' && i[7]) S.me[i[7]] = x;
  else { const c = S.calc[id] = S.calc[id] || {}; (c[S.mode] = c[S.mode] || {})[k] = x; }
  save(); return x;
}
function inputHTML(id, scope, i, v) {
  const [k, l, , lo, hi, step, u] = i, n = `${scope}-${id}-${k}`, d = `data-c="${id}" data-s="${scope}" data-k="${k}"`;
  if (u === B) return `<div class="in"><label id="${n}-l">${l}</label><button class="sw" id="${n}" ${d} data-a="toggle" aria-labelledby="${n}-l ${n}" aria-pressed="${!!v[k]}">${v[k] ? 'Yes' : 'No'}</button></div>`;
  const pre = u === $ ? '<span>$</span>' : '', post = u === P ? '<span>%</span>' : u === Y ? '<span>yr</span>' : u === M ? '<span>mo</span>' : '';
  return `<div class="in"><label for="${n}">${l}</label><div class="num">${pre}<input id="${n}" ${d} data-n type="text" inputmode="decimal" autocomplete="off" value="${shown(v[k], u)}">${post}</div><input type="range" id="${n}-r" aria-label="${l}" ${d} data-r min="${lo}" max="${hi}" step="${step}" value="${v[k]}"></div>`;
}
const shown = (x, u) => u === $ ? Math.round(x).toLocaleString('en-US') : String(Math.round(x * 100) / 100);
function calcHTML(id, scope, part = 'all') {
  const c = CALC[id], v = vals(id, scope), a = c.in.filter(i => !i[8]), b = c.in.filter(i => i[8]);
  if (part === 'flip') return `<div data-calc="${id}" data-s="${scope}" class="calc"><div class="stackv"><h3>Tap a fact to test it</h3><div class="flips" data-o="flips"></div><div data-o="one"></div></div><div class="stackv"><div data-o="verdict"></div><svg class="ch" role="img" data-o="chart"></svg></div></div>`;
  if (scope === 'comp') return `<div data-calc="${id}" data-s="comp" class="stackv"><div class="calc"><div><div data-o="verdict"></div><div data-o="bars"></div></div><div data-o="rows"></div></div><details><summary>Try changing the numbers yourself</summary><div class="two" style="gap:0 44px">${c.in.map(i => inputHTML(id, scope, i, v)).join('')}</div></details></div>`;
  const whose = scope === 'calc' ? `<div class="row"><div class="seg" role="group" aria-label="Whose numbers"><button data-a="mode" data-v="r" aria-pressed="${S.mode === 'r'}">Dr. Rivera</button><button data-a="mode" data-v="m" aria-pressed="${S.mode === 'm'}">My numbers</button></div><button class="btn alt" data-a="reset" data-c="${id}">Reset</button></div>${S.mode === 'm' ? `<p class="small mute">${mineNote(c)}</p>` : ''}` : '';
  return `<div data-calc="${id}" data-s="${scope}">${texBlock(c)}<div class="calc"><div class="stackv" style="gap:14px">${whose}<div>${a.map(i => inputHTML(id, scope, i, v)).join('')}${b.length ? `<details><summary>More assumptions</summary>${b.map(i => inputHTML(id, scope, i, v)).join('')}</details>` : ''}</div><div class="mini" data-o="mini"></div></div>
  <div class="stackv"><div data-o="verdict"></div><div data-o="bars"></div><div data-o="rows"></div>${part === 'all' && scope === 'calc' ? `<div class="stackv" style="gap:8px"><h3 data-o="ctitle"></h3><svg class="ch" role="img" data-o="chart"></svg></div>` : ''}${c.run(v).note ? `<p class="small mute">${c.run(v).note}</p>` : ''}</div></div></div>`;
}
function mineNote(c) { const miss = c.in.filter(i => i[7] && S.me[i[7]] == null).length, un = c.in.filter(i => !i[7]).length; return miss ? `${miss} ${miss === 1 ? 'field still shows' : 'fields still show'} Dr. Rivera’s figures. You can change that here or in My numbers.` : un ? 'Your saved figures are filled in. The other fields start from Dr. Rivera’s, so change them to match your case.' : 'Your saved figures are filled in.'; }
function paint(root) {
  const id = root.dataset.calc, scope = root.dataset.s, c = CALC[id], v = vals(id, scope), r = c.run(v), o = k => root.querySelector(`[data-o="${k}"]`), pos = r.d >= 0;
  const close = Math.abs(r.d) < .03 * Math.max(...r.bars.map(b => Math.abs(b[1])), 1);
  o('verdict').innerHTML = `<div class="verdict ${pos ? '' : 'neg'}"><strong>${pos ? c.pos : c.neg}</strong><span>${c.what}: <b>${fmt(r.d)}</b>${close ? '. Close enough to be a tie.' : ''}</span></div>`;
  if (o('mini')) o('mini').innerHTML = `<div class="verdict ${pos ? '' : 'neg'}" aria-hidden="true"><b>${pos ? c.pos : c.neg}</b> <span>${fmt(r.d)}</span></div>`;
  if (o('bars')) { const m = Math.max(...r.bars.map(b => Math.abs(b[1])), 1); o('bars').innerHTML = r.bars.map(b => `<div class="bar"><div><span>${b[0]}</span><b>${fmt(b[1])}</b></div><i style="width:${Math.max(0, b[1]) / m * 100}%"></i></div>`).join(''); }
  if (o('rows')) o('rows').innerHTML = r.rows.map(x => `<div class="kv"><span>${x[0]}</span><b>${fmt(x[1], x[2])}</b></div>`).join('');
  const fl = flips(id, v), num = c.in.filter(i => i[6] !== B); let ax = axis[id]; if (!num.some(i => i[0] === ax)) ax = (fl.find(f => f.u !== B) || { k: num[0][0] }).k; axis[id] = ax;
  if (o('flips')) {
    o('flips').innerHTML = fl.length ? fl.map(f => `<button data-a="axis" data-c="${id}" data-v="${f.k}" ${f.u === B ? 'disabled' : ''} aria-pressed="${f.k === ax}"><span>${f.l}</span><b>${f.u === B ? 'switch to ' + (f.at ? 'yes' : 'no') : 'flips at ' + fmt(f.u === $ && f.at > 1000 ? Math.round(f.at / 100) * 100 : f.at, f.u)}</b></button>`).join('') : '<p class="say">No single fact here reverses the answer within a realistic range. It would take two at once.</p>';
    const key = ax + S.mode; if (o('one').dataset.k !== key) { o('one').dataset.k = key; o('one').innerHTML = inputHTML(id, scope, c.in.find(i => i[0] === ax), v).replaceAll(`${scope}-${id}-${ax}`, `one-${id}-${ax}`); }
  }
  if (o('ctitle')) o('ctitle').textContent = `${c.what}, as one input changes: ${c.in.find(i => i[0] === ax)[1].toLowerCase().replace(/^1099|^s corp/i, m => m.toLowerCase() === 's corp' ? 'S corp' : m)}`;
  if (o('chart')) chart(o('chart'), id, v, ax, fl.find(f => f.k === ax));
}
function chart(svg, id, v, ax, fp) {
  const W = svg.clientWidth || 500, H = 250, c = CALC[id], i = c.in.find(a => a[0] === ax), lo = i[3], hi = Math.max(i[4], v[ax]), L = 8, R = W - 8, T = 26, Bt = H - 34;
  const pts = []; for (let n = 0; n <= 90; n++) { const x = lo + (hi - lo) * n / 90; pts.push([x, c.run({ ...v, [ax]: x }).d]); }
  let y0 = Math.min(0, ...pts.map(p => p[1])), y1 = Math.max(0, ...pts.map(p => p[1])); if (y0 === y1) y1 = 1;
  const X = x => L + (x - lo) / (hi - lo) * (R - L), Yv = y => Bt - (y - y0) / (y1 - y0) * (Bt - T), z = Yv(0), line = pts.map(p => `${X(p[0]).toFixed(1)},${Yv(p[1]).toFixed(1)}`).join(' '), d = c.run(v).d;
  const area = `M${X(lo)},${z} L${line.replaceAll(' ', ' L')} L${X(hi)},${z}Z`, u = 'cp' + id + (svg.closest('[data-s]')?.dataset.s || ''), at = (x, t) => { const h = t.length * 3.9; return Math.min(W - h - 2, Math.max(h + 2, x)); };
  const cx = X(v[ax]), cy = Yv(d), ft = fp ? 'Flips at ' + fmt(fp.u === $ && fp.at > 1000 ? Math.round(fp.at / 100) * 100 : fp.at, i[6]) : '', nt = 'Now ' + fmt(v[ax], i[6]);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('aria-label', `${c.what} against ${i[1]}. Now ${fmt(d)} at ${fmt(v[ax], i[6])}.${fp ? ' Flips at ' + fmt(fp.at, i[6]) + '.' : ' It does not flip in this range.'}`);
  svg.innerHTML = `<defs><clipPath id="${u}a"><rect x="0" y="0" width="${W}" height="${Math.max(0, z)}"/></clipPath><clipPath id="${u}b"><rect x="0" y="${z}" width="${W}" height="${Math.max(0, H - z)}"/></clipPath></defs>
  <path d="${area}" fill="#00a86b" clip-path="url(#${u}a)"/><path d="${area}" fill="#ffb9cb" clip-path="url(#${u}b)"/><line x1="${L}" x2="${R}" y1="${z}" y2="${z}" stroke="var(--ink)" stroke-width="1"/><polyline points="${line}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>
  ${fp ? `<line x1="${X(fp.at)}" x2="${X(fp.at)}" y1="${T - 6}" y2="${Bt}" stroke="var(--ink)" stroke-dasharray="4 4"/><text x="${at(X(fp.at), ft)}" y="14" text-anchor="middle" style="font-weight:700">${ft}</text>` : ''}
  <circle cx="${cx}" cy="${cy}" r="8" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/><text x="${at(cx, nt)}" y="${H - 18}" text-anchor="middle" style="font-weight:700">${nt}</text><text x="${L}" y="${H - 1}">${fmt(lo, i[6])}</text><text x="${R}" y="${H - 1}" text-anchor="end">${fmt(hi, i[6])}</text>`;
}
const paintAll = () => document.querySelectorAll('[data-calc]').forEach(paint);

/* ---------- case player ---------- */
const optHTML = (list, seed, pick, act, open) => `<div class="opts">${order(list.length, seed).map(n => { const o = list[n]; return `<button class="opt ${open ? (n === pick ? 's' + o[1] : o[1] === 2 ? 's2' : 'dim') : ''}" data-a="${act}" data-v="${n}" aria-pressed="${n === pick}" ${open ? 'disabled' : ''}>${o[0]}${open ? `<small>${n === pick ? '<b>Your call.</b> ' + o[2] : o[2].replace(/^(Yes|Right)\. /, '')}</small>` : ''}</button>`; }).join('')}</div>`;
const pclBox = t => t ? `<aside class="pcl"><h3>With her Primary Care Loan</h3><p>${t}</p></aside>` : '';
function exHTML(c, s) {
  const e = c.ex;
  if (e.type === 'order') {
    const seq = s.ex.seq || [], full = seq.length === e.items.length;
    return `<h2>Put it in order</h2><p>${e.intro}</p><ol class="opts">${order(e.items.length, c.id + 'x').map(n => { const at = seq.indexOf(n), ok = at === n; return `<li><button class="opt ${full ? ok ? 's2' : 's0' : ''}" data-a="seq" data-v="${n}" aria-pressed="${at > -1}" ${full ? 'disabled' : ''}>${at > -1 ? `<b>${at + 1}.</b> ` : ''}${e.items[n][0]}${full ? `<small>${ok ? 'Right place.' : `Belongs at step ${n + 1}.`} ${e.items[n][1] === 'Herself' ? 'No call needed.' : 'Call: ' + e.items[n][1] + '.'}</small>` : ''}</button></li>`; }).join('')}</ol>${seq.length ? `<div><button class="btn alt" data-a="seqreset">Start over</button></div>` : ''}<p class="small mute">Answer key drafted for teaching. It still needs a certified coder’s and attorney’s approval.</p>`;
  }
  return `<h2>Your turn</h2><p>${e.intro}</p>${e.items.map((it, n) => { const p = s.ex[n]; return `<div class="paper stackv" style="gap:12px"><p>${it[0]}</p><div class="row">${e.choices.map((ch, m) => `<button class="opt ${p != null ? m === it[1] ? 's2' : m === p ? 's0' : 'dim' : ''}" style="width:auto" data-a="ex" data-n="${n}" data-v="${m}" ${p != null ? 'disabled' : ''}>${ch}</button>`).join('')}</div>${p != null ? `<p><b>${p === it[1] ? 'Agreed.' : `The key says: ${e.choices[it[1]]}.`}</b> ${it[2]}</p>` : ''}</div>`; }).join('')}
  ${e.draft ? `<div class="stackv" style="gap:8px"><h3><label for="draft">${e.draft[0]}</label></h3><textarea id="draft" data-a="draft" placeholder="${esc(e.draft[1])}">${esc(s.draft || '')}</textarea><p class="small">${e.draft[2]}</p></div>` : ''}<p class="small mute">Answer key drafted for teaching. It still needs a certified coder’s approval.</p>`;
}
function stepHTML(c, s) {
  switch (s.step) {
    case 0: return `<div class="two"><p class="lead">${c.sit}</p><div class="paper"><h3>${c.doc[0]}</h3>${c.doc[1].map(r => `<div class="kv"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div></div>`;
    case 1: { const open = !!s.in; return `<h2>${c.q}</h2>${optHTML(c.opts, c.id, s.pick, 'pick', open)}${open ? `<p>You were ${['', 'guessing', 'unsure', 'fairly sure', 'confident', 'certain'][s.conf]} (${s.conf} of 5). ${c.opts[s.pick][1] === 2 ? s.conf < 3 ? 'You know more than you think.' : 'Well judged.' : s.conf > 3 ? 'A confident miss is the most useful kind. It tends to stick.' : 'Good instinct to doubt it.'}</p>` : `<fieldset class="conf"><legend>How sure are you? 1 is a guess, 5 is certain.</legend>${[1, 2, 3, 4, 5].map(n => `<button data-a="conf" data-v="${n}" aria-pressed="${s.conf === n}">${n}</button>`).join('')}</fieldset><div><button class="btn" data-a="commit" ${s.pick == null || !s.conf ? 'disabled' : ''}>Commit to this answer</button></div>`}`; }
    case 2: return `<h2>What this case needs</h2><div class="two">${c.work.map(w => `<div class="concept"><h3>${w[0]}</h3><p>${w[1]}</p></div>`).join('')}</div>${pclBox(c.pcl)}${c.reg.length ? `<details><summary>Figures used here</summary>${c.reg.map(k => `<div class="kv"><span>${REG[k].label}</span><b>${REG[k].show}</b></div>`).join('')}<p class="small" style="padding-top:8px"><a href="#figures">Sources and recheck dates</a></p></details>` : ''}`;
    case 3: return c.ex ? exHTML(c, s) : `<h2>Run the numbers</h2>${calcHTML(c.id, 'calc')}`;
    case 4: return `<h2>What would reverse the answer</h2><p class="lead">${c.flip}</p>${c.ex ? '' : calcHTML(c.id, 'calc', 'flip')}`;
    case 5: { const open = s.pick2 != null, has = CALC[c.id]; let was = ''; if (has) { const v = defaults(c.id), r = has.run(v); was = `<p class="small mute">Before the news: “${r.d >= 0 ? has.pos : has.neg},” ${fmt(r.d)}.</p>`; } return `<h2 style="font-size:clamp(22px,2.6vw,28px);line-height:1.2">${c.comp.t}</h2>${has ? `<div class="stackv" style="gap:6px">${was}${calcHTML(c.id, 'comp')}</div>` : ''}<h3 style="font-size:20px">${c.comp.q}</h3>${optHTML(c.comp.opts, c.id + 'c', s.pick2, 'pick2', open)}`; }
    case 6: return `<h2>Orders</h2><p>Tick what you have done. These collect in My plan.</p><div>${c.ord.map((o, n) => orderHTML(c.id, n, o)).join('')}</div>`;
    default: return `<h2>Recall</h2><p>Three questions, no looking back. They return after 2 days, 2 weeks and 6 weeks.</p>${quizHTML(c, s.rec, 'rec')}${s.rec.filter(x => x != null).length === 3 ? `<div class="say"><p><b>Case finished.</b> ${s.rec.filter(x => x === 0).length} of 3 correct. ${S.rev[c.id]?.due ? 'First review: ' + nice(S.rev[c.id].due) + '.' : ''}</p></div>` : ''}`;
  }
}
const who = w => w === 'Herself' ? 'On your own' : 'Call: ' + w.replace(/\b[Hh]er\b/g, m => m === 'Her' ? 'Your' : 'your');
const orderHTML = (id, n, o) => { const k = `${id}-${n}`; return `<div class="order"><input type="checkbox" id="o-${k}" data-a="ord" data-v="${k}" ${S.ord[k] ? 'checked' : ''}><label for="o-${k}"><b>${o[0]}</b><br>${who(o[1])}<br><span class="mute">Ask: “${o[2]}”</span></label></div>`; };
function quizHTML(c, ans, act) {
  return c.rec.map((q, n) => { const p = ans[n], open = p != null; return `<div class="stackv" style="gap:10px"><h3>${q[0]}</h3><div class="opts">${order(3, c.id + n).map(m => `<button class="opt ${open ? m === 0 ? 's2' : m === p ? 's0' : 'dim' : ''}" data-a="${act}" data-n="${n}" data-v="${m}" ${open ? 'disabled' : ''}>${q[1][m]}</button>`).join('')}</div>${open ? `<p>${q[2]}</p>` : ''}</div>`; }).join('');
}
function caseView(id) {
  const c = getCase(id), s = st(id), i = CASES.indexOf(c), open = n => n <= 1 || s.in, last = s.step === 7, nx = CASES[i + 1];
  return `<div class="wrap case"><div class="steps" role="group" aria-label="Steps in this case">${STEPS.map((t, n) => `<button data-a="step" data-v="${n}" class="${n < s.max ? 'past' : ''}" ${n === s.step ? 'aria-current="step"' : ''} ${open(n) ? '' : 'disabled'}>${c.ex && n === 3 ? 'Exercise' : t}</button>`).join('')}</div>
  <div><p class="crumb">${MODULES[c.m - 1][0]}, about ${c.min} minutes. Draft: still needs review by a ${/^CPA/.test(REVIEWERS[c.by]) ? REVIEWERS[c.by] : REVIEWERS[c.by][0].toLowerCase() + REVIEWERS[c.by].slice(1)}.</p><h1 id="top" tabindex="-1" style="margin:8px 0 26px;font-size:clamp(30px,4.4vw,44px);outline:0">${c.t}</h1><div class="stackv" style="gap:26px">${stepHTML(c, s)}</div>
  <div class="foot">${s.step ? '<button class="btn alt" data-a="go" data-v="-1">Back</button>' : '<a class="btn alt" href="#home">All cases</a>'}${last ? nx ? `<a class="btn" href="#case-${nx.id}">Next case: ${nx.t}</a>` : '<a class="btn" href="#plan">Finish in My plan</a>' : `<button class="btn" data-a="go" data-v="1" ${s.step === 1 && !s.in ? 'disabled' : ''}>${s.step === 0 ? 'Make the first call' : 'Next: ' + (c.ex && s.step === 2 ? 'exercise' : STEPS[s.step + 1].toLowerCase())}</button>`}</div></div></div>`;
}

/* ---------- pages ---------- */
const dueNow = () => CASES.filter(c => S.rev[c.id]?.due && S.rev[c.id].due <= day());
function homeView() {
  const done = CASES.filter(c => isDone(c.id)).length, begun = CASES.find(c => S.cases[c.id]?.max && !isDone(c.id)), next = begun || CASES.find(c => !isDone(c.id)), sv = S.me.served ?? 4, yl = S.me.pclyrs ?? 10, bal = S.me.pcl ?? 100000, left = Math.max(0, Math.min(10 - sv, yl)), due = dueNow().length, mine = S.me.served != null || S.me.pcl != null;
  return `<section class="box"><div class="a"><h1>Physician money rounds</h1><p>23 cases on pay, loans, a home and investing. Commit to an answer, then see what flips it.</p><div class="prog" role="img" aria-label="${done} of 23 cases finished"><i style="width:${done / 23 * 100}%"></i></div><p style="font-size:16px;margin-top:8px">${done} of 23 cases finished${due ? `. <a href="#review">${due} due for review</a>` : ''}</p><div class="row" style="margin-top:26px">${next ? `<a class="btn" href="#case-${next.id}">${begun ? 'Continue' : done ? 'Next' : 'Start'}: ${next.t}</a>` : '<a class="btn" href="#plan">Finish your plan</a>'}<a class="btn alt" href="#numbers">Enter my numbers</a></div></div>
  <div class="b"><div><h3>Primary Care Loan service</h3><div class="row" style="flex-wrap:nowrap;margin-top:14px;align-items:flex-end"><span class="big">${Math.round(left * 10) / 10}</span><b style="line-height:1.2;padding-bottom:6px">${left === 1 ? 'year' : 'years'} of primary care still promised</b></div></div><div class="segs" role="img" aria-label="${sv} of 10 years served">${[...Array(10)].map((_, n) => `<i class="${n + 1 <= sv ? 'on' : n < sv ? 'half' : ''}"></i>`).join('')}</div><p style="margin:0;font-size:16px">${sv} of 10 years served, residency included. ${fmt(bal)} owed at 5%${mine ? '' : ' (Dr. Rivera’s sample figures)'}.</p><div><a class="btn" href="#loan">See the loan’s rules</a></div></div></section>
  <div class="edu"><div class="wrap"><p>Education, not financial, tax, legal or billing advice. The cases are drafts until the named professionals have reviewed them.</p></div></div>
  <div class="wrap" style="padding-block:40px 64px"><h2 style="margin-bottom:22px">Nine modules, in order</h2>${MODULES.map((m, n) => `<section class="mod"><div><h3>${m[0]}</h3><p class="small mute" style="margin-top:4px">Leaves you with: ${m[1][0].toLowerCase() + m[1].slice(1)}</p></div><ul>${CASES.filter(c => c.m === n + 1).map(c => `<li><a href="#case-${c.id}"><b>${c.t}</b>${isDone(c.id) ? '<span class="tag done">Done</span>' : S.cases[c.id]?.max ? '<span class="tag">Started</span>' : c.core ? '<span class="tag">Core</span>' : ''}<span>${c.min} min</span></a></li>`).join('')}</ul></section>`).join('')}</div>`;
}
const calcsView = () => `<div class="wrap page"><div><h1>Calculators</h1><p style="margin-top:12px">Each one shows where its answer flips. The first four are the big decisions.</p></div><div class="tiles">${[...CORE, 'loan', ...CASES.filter(c => CALC[c.id] && !CORE.includes(c.id)).map(c => c.id)].map(id => `<a class="${CORE.includes(id) ? 'core' : ''}" href="${id === 'loan' ? '#loan' : '#calc-' + id}"><h3>${CALC[id].t}</h3><span class="small">${CALC[id].what}</span></a>`).join('')}</div></div>`;
const calcView = id => `<div class="wrap page"><div><p class="crumb"><a href="#calculators">Calculators</a></p><h1 style="margin-top:8px">${CALC[id].t}</h1></div>${calcHTML(id, 'calc', 'bare')}<div><h2 style="margin-bottom:16px">What flips it</h2>${calcHTML(id, 'calc', 'flip')}</div><div><a class="btn" href="#case-${id}">Open the full case</a></div></div>`;
function loanView() {
  return `<div class="wrap page"><div><h1>The Primary Care Loan</h1><p class="lead" style="margin-top:14px">A 5% federal loan with a promise attached: practice primary care for ten years, residency included, or until the loan is repaid. It follows different rules from her other student loans.</p></div>
  <table class="stack"><thead><tr><th>Rule</th><th>Primary Care Loan</th><th>Direct loans</th></tr></thead><tbody>${RULES.map(r => `<tr><td><b>${r[0]}</b></td><td data-l="Primary Care Loan">${r[1]}</td><td data-l="Direct loans">${r[2]}</td></tr>`).join('')}</tbody></table>
  <section class="stackv"><h2>Does this job keep the promise?</h2><p>The work decides, not the pay form. A 1099, a W-2 or an S corp can all qualify.</p><ul class="jobs">${JOBS.map(j => `<li><mark class="${j[1]}">${{ ok: 'Counts', ask: 'Ask first', no: 'Does not count' }[j[1]]}</mark><h3 style="margin:8px 0 4px">${j[0]}</h3><p class="small">${j[2]}</p></li>`).join('')}</ul></section>
  <section class="stackv"><h2>${CALC.loan.t}</h2>${calcHTML('loan', 'calc')}</section>
  <section class="two"><div class="stackv"><h2>Every year</h2><div>${[['Certify in writing that you practice primary care.', 'Medical school loan office', 'What form do you use, and when is it due?'], ['Tell the school before a break of any length.', 'Medical school loan office', 'Can you approve a break in service, and for how long? Payments continue during it.'], ['Check any new job against the note before signing.', 'Medical school loan office', 'Does this role satisfy my obligation? Please reply in writing.']].map((o, n) => orderHTML('loan', n, o)).join('')}</div></div><div class="stackv"><h2>Read your own note first</h2><p>The promissory note controls. These points change with its date:</p><ul class="stackv" style="gap:10px"><li><b>Made on or after March 23, 2010:</b> 2 points above the normal rate after a service default.</li><li><b>Made November 13, 1998 to March 23, 2010:</b> 18%, and primary care until the loan is repaid.</li><li><b>Longer repayment:</b> HRSA’s 2011 guidelines say stretching repayment past ten years extends the service period. Ask the school how that applies to a newer note.</li><li><b>Early payoff:</b> newer notes run “until repaid,” which suggests payoff ends the promise. Get that confirmed in writing.</li></ul></div></section>
  <p class="small mute">Sources: <a href="https://bhw.hrsa.gov/funding/schools-apply-loan-program/primary-care-loans-faq">HRSA Primary Care Loan FAQ</a>, <a href="https://www.hhs.gov/guidance/sites/default/files/hhs-guidance-documents//pcl.pdf">HHS program guidelines, December 2011</a>, <a href="https://phoenixmed.arizona.edu/financial-aid/loans/hrsa/primary-care">University of Arizona</a>. “Ask first” marks work the guidance does not settle.</p></div>`;
}
function reviewView() {
  const due = dueNow(), up = CASES.filter(c => S.rev[c.id]?.due > day()).sort((a, b) => S.rev[a.id].due < S.rev[b.id].due ? -1 : 1);
  if (session) { const c = getCase(session.id), n = session.ans.filter(x => x != null).length; return `<div class="wrap page"><div><p class="crumb">Review ${S.rev[c.id].n + (n === 3 ? 0 : 1)} of 3</p><h1 style="margin-top:8px">${c.t}</h1></div>${quizHTML(c, session.ans, 'rev')}${n === 3 ? `<div class="say"><p><b>${session.ans.filter(x => x === 0).length} of 3.</b> ${S.rev[c.id].due ? 'Next review: ' + nice(S.rev[c.id].due) + '.' : 'That was the last review for this case.'}</p></div><div class="row"><button class="btn" data-a="revend">${due.length ? 'Next case' : 'Finish'}</button><a class="btn alt" href="#case-${c.id}">Reopen the case</a></div>` : ''}</div>`; }
  return `<div class="wrap page"><div><h1>Review</h1><p style="margin-top:12px">Each finished case comes back after 2 days, 2 weeks and 6 weeks. Three questions take about a minute.</p></div>
  ${due.length ? `<div class="stackv"><h2>${due.length} due now</h2><div class="row"><button class="btn" data-a="revgo" data-v="${due[0].id}">Start: ${due[0].t}</button></div></div>` : `<div class="say"><p>${up.length ? `Nothing due today. Next: ${nice(S.rev[up[0].id].due)}.` : 'Nothing scheduled yet. Finish a case and its first review appears here.'}</p></div>`}
  ${up.length ? `<div><h2 style="margin-bottom:12px">Coming up</h2>${up.map(c => `<div class="kv"><span>${c.t}</span><b>${nice(S.rev[c.id].due)}</b></div>`).join('')}</div>` : ''}
  ${up.length || due.length ? '<div class="stackv" style="gap:8px"><div><button class="btn alt" data-a="ics">Save reminders to my calendar</button></div><p class="small mute">This page cannot send notifications. The calendar file adds one event per review.</p></div>' : ''}</div>`;
}
function measures() {
  const mod = MODULES.filter((_, n) => CASES.filter(c => c.m === n + 1).every(c => isDone(c.id))).length, ord = Object.values(S.ord).filter(Boolean).length;
  const logs = Object.values(S.rev).flatMap(r => r.log || []), late = logs.filter(l => l.n >= 3), pc = a => a.length ? Math.round(a.reduce((x, l) => x + l.s, 0) / (a.length * 3) * 100) + '%' : 'Not yet';
  const calls = Object.values(S.cases).filter(s => s.in && s.pick != null); const good = Object.entries(S.cases).filter(([id, s]) => s.in && getCase(id)?.opts[s.pick]?.[1] === 2).length;
  return [[mod + ' of 9', 'modules finished (target 7)'], [ord, 'real actions done (target 10)'], [calls.length ? Math.round(good / calls.length * 100) + '%' : 'Not yet', 'first calls right'], [pc(late), 'correct at six weeks (target 80%)']];
}
function snap() { const g = k => S.me[k] ?? ME.find(m => m[0] === k)[2], er = F.er(g('sal')); const nw = g('cash') + g('ret') - g('pcl') - g('other'); return { nw, sr: g('save') * 12 / g('rev') * 100, hr: (g('rev') - g('costs') - er) / Math.max(1, g('hours') * g('weeks')), own: Object.keys(S.me).length }; }
function planView() {
  const s = snap();
  return `<div class="wrap page"><div><h1>My plan</h1><p style="margin-top:12px">One line per module is enough. Take it to a CPA or fee-only planner before acting on it.</p></div><div class="stats">${measures().map(m => `<div><b>${m[0]}</b>${m[1]}</div>`).join('')}</div>
  <section class="stackv"><h2>Written rules</h2><div class="two">${MODULES.map((m, n) => `<div class="stackv" style="gap:6px"><h3><label for="plan-${n}">${m[1]}</label></h3><p class="small mute">${PLAN[n]}</p><textarea id="plan-${n}" data-a="plan" data-v="${n}">${esc(S.plan[n] || '')}</textarea></div>`).join('')}<div class="stackv" style="gap:10px"><h3><label for="qdate">Next quarterly review date</label></h3><div><input type="date" id="qdate" value="${esc(S.q || '')}"></div><label class="row" style="flex-wrap:nowrap"><input type="checkbox" id="capdone" style="flex:none;width:26px;height:26px;accent-color:#00a86b" ${S.plan.cap ? 'checked' : ''}>A CPA or fee-only planner has reviewed this plan</label></div></div></section>
  <section><h2>Everyone to call</h2><p style="margin:8px 0 14px">${CASES.reduce((a, c) => a + c.ord.length, 0)} actions from the cases, by module.</p>${MODULES.map((m, n) => `<details ${n === 0 ? 'open' : ''}><summary>${m[0]}: ${CASES.filter(c => c.m === n + 1).reduce((a, c) => a + c.ord.filter((_, i) => S.ord[c.id + '-' + i]).length, 0)} done</summary>${CASES.filter(c => c.m === n + 1).map(c => c.ord.map((o, i) => orderHTML(c.id, i, o)).join('')).join('')}</details>`).join('')}</section>
  <section class="stackv"><h2>Take it with you</h2><div class="row"><button class="btn" data-a="dl">Download printable plan</button><button class="btn alt" data-a="copy">Copy as text</button><button class="btn alt" data-a="backup">Download backup</button><label class="btn alt" for="restore">Restore backup</label><input class="hid" type="file" id="restore" accept=".json"><button class="btn alt" data-a="wipe">Erase everything</button></div><p class="small mute">Progress lives only in this browser. Clearing browser data erases it, so keep a backup.</p></section></div>`;
}
const numbersView = () => `<div class="wrap page"><div><h1>My numbers</h1><p style="margin-top:12px">Ranges and round figures are fine. They stay in this browser and fill every calculator when you switch it to “My numbers.” Blank fields use Dr. Rivera’s figures.</p></div><div class="stats" id="snap"></div><div class="two" style="gap:0 44px">${ME.map(m => `<div class="in"><label for="me-${m[0]}">${m[1]}</label><div class="num">${m[3] === $ ? '<span>$</span>' : ''}<input id="me-${m[0]}" data-me="${m[0]}" type="text" inputmode="decimal" autocomplete="off" placeholder="${shown(m[2], m[3])}" value="${S.me[m[0]] == null ? '' : shown(S.me[m[0]], m[3])}">${m[3] === P ? '<span>%</span>' : m[3] === Y ? '<span>yr</span>' : ''}</div></div>`).join('')}</div>${texBlock({ tex: ['\\text{True hourly pay} = \\dfrac{\\text{revenue} - \\text{business costs} - \\text{employer payroll tax}}{\\text{all hours, charting included}}'] })}<div class="row"><a class="btn" href="#calculators">Open the calculators</a><button class="btn alt" data-a="meclear">Clear my numbers</button></div></div>`;
function snapPaint() { const s = snap(); el('snap').innerHTML = [[fmt(s.nw), 'net worth'], [fmt(Math.round(s.sr * 10) / 10, P), 'savings rate'], [fmt(s.hr), 'true hourly pay, before income tax']].map(x => `<div><b>${x[0]}</b>${x[1]}</div>`).join('') + (s.own ? '' : '<p class="small mute">Showing Dr. Rivera until you enter your own.</p>'); }
const figuresView = () => `<div class="wrap page"><div><h1>Figures that expire</h1><p style="margin-top:12px">Lessons and calculators draw their limits from this register. Entries marked “via the PRD” cite trade press or search extracts and need tracing to a primary document before release.</p></div><table class="stack"><thead><tr><th>Figure</th><th>Value</th><th>Recheck</th><th>Source</th></tr></thead><tbody>${Object.values(REG).map(r => `<tr><td>${r.label}</td><td data-l="Value"><b>${r.show}</b></td><td data-l="Recheck">${r.re}</td><td data-l="Source">${r.url ? `<a href="${r.url}">${r.src}</a>` : r.src}</td></tr>`).join('')}</tbody></table>
<section class="stackv"><h2>Who still has to review each part</h2><div>${Object.entries({ cpa: 'S corp, tax, retirement accounts', loan: 'Student loans, Primary Care Loan', home: 'Home loans', code: 'Billing answer keys', law: 'Contracts, concierge, Medicare opt-out', ins: 'Disability and life insurance' }).map(([k, t]) => `<div class="kv"><span>${t}</span><b>${REVIEWERS[k]}: pending</b></div>`).join('')}</div></section>
<section class="stackv"><h2>If life changes</h2><p>Marriage changes tax brackets, loan payments that follow income and who needs insurance. A child changes the reserve, life insurance and the need for a will. Name beneficiaries on every account now, and set up powers of attorney. Reopen Baseline, Protection and Student loans when any of these happens.</p></section></div>`;

/* ---------- routing ---------- */
let route = 'home';
function render(top) {
  route = decodeURIComponent(location.hash.slice(1)) || 'home'; let m; if (route !== 'review') session = null;
  let title = 'Physician money rounds', nav = route;
  if ((m = route.match(/^case-(\d-\d)$/)) && getCase(m[1])) { app.innerHTML = caseView(m[1]); nav = 'home'; }
  else if ((m = route.match(/^calc-(\d-\d)$/)) && CALC[m[1]]) { app.innerHTML = calcView(m[1]); nav = 'calculators'; }
  else { const V = { home: homeView, calculators: calcsView, loan: loanView, review: reviewView, plan: planView, numbers: numbersView, figures: figuresView }; if (!V[route]) route = nav = 'home'; app.innerHTML = V[route](); if (route === 'numbers') snapPaint(); }
  const due = dueNow().length;
  el('nav').innerHTML = PAGES.map(p => `<a href="#${p[0]}" ${p[0] === nav ? 'aria-current="page"' : ''}>${p[1]}${p[0] === 'review' && due ? ` (${due})` : ''}</a>`).join('');
  paintAll(); texAll();
  if (top) { scrollTo(0, 0); const n = el('nav').querySelector('[aria-current]'), s = document.querySelector('.steps [aria-current]'); if (n) el('nav').scrollLeft = n.offsetLeft - 60; if (s) s.parentNode.scrollLeft = s.offsetLeft - 60; if (top === 'focus') document.getElementById('top')?.focus({ preventScroll: true }); }
}
const curId = () => route.replace('case-', '');
function goStep(n) { const s = st(curId()); s.step = Math.max(0, Math.min(7, n)); s.max = Math.max(s.max, s.step); save(); render('focus'); }

/* ---------- files ---------- */
let dl = null; const dlReady = (async () => { try { dl = await window.claude?.use?.('downloads'); } catch (e) { } })();
async function saveFile(filename, data) {
  if (!window.claude?.use) { // plain website, such as GitHub Pages: an ordinary browser download
    const u = URL.createObjectURL(new Blob([data])), l = Object.assign(document.createElement('a'), { href: u, download: filename });
    document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); return toast('Downloaded.');
  }
  if (!dl) await Promise.race([dlReady, new Promise(r => setTimeout(r, 1500))]);
  if (!dl) return toast('Saving files is not available in this view. Use Copy as text instead.');
  try { await dl.save({ filename, data }); toast('Saved.'); } catch (e) { toast(e?.code === 'declined' ? 'Not saved.' : 'This view could not save the file. Use Copy as text instead.'); }
}
function planText() {
  const s = snap(), L = ['MY PLAN', nice(day()), '', `Net worth: ${fmt(s.nw)}`, `Savings rate: ${fmt(s.sr, P)}`, `True hourly pay, before income tax: ${fmt(s.hr)}`]; if (!s.own) L.push('(Dr. Rivera’s sample figures)');
  if (S.q) L.push(`Next quarterly review: ${nice(S.q)}`);
  MODULES.forEach((m, n) => { L.push('', m[1].toUpperCase(), S.plan[n] || '(blank)'); CASES.filter(c => c.m === n + 1).forEach(c => c.ord.forEach((o, i) => L.push(`${S.ord[c.id + '-' + i] ? '[x]' : '[ ]'} ${o[0]} ${who(o[1])}. Ask: ${o[2]}`))); });
  L.push('', 'PRIMARY CARE LOAN', `Balance ${fmt(S.me.pcl ?? 100000)}. Years served: ${S.me.served ?? 4} of 10. Certify with the school every year.`, '', 'Education only. Not financial, tax, legal or billing advice.'); return L.join('\n');
}
function ics() {
  const E = []; Object.entries(S.rev).forEach(([id, r]) => { for (let n = r.n; n < 3; n++) { const d = plus(r.start, GAPS[n]), t = getCase(id).t.replace(/[,;]/g, m => '\\' + m); E.push('BEGIN:VEVENT', `UID:${id}-${n}@money-rounds`, `DTSTAMP:${day().replaceAll('-', '')}T120000Z`, `DTSTART;VALUE=DATE:${d.replaceAll('-', '')}`, `SUMMARY:Review: ${t}`, 'END:VEVENT'); } });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Physician money rounds//EN', ...E, 'END:VCALENDAR'].join('\r\n');
}

/* ---------- events ---------- */
let wipeArm = 0;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || /INPUT|TEXTAREA/.test(b.tagName)) return;
  const a = b.dataset.a, v = b.dataset.v, id = curId(), s = /^case-/.test(route) ? st(id) : null;
  const again = () => { save(); const y = scrollY; render(); scrollTo(0, y); };
  if (a === 'step') goStep(+v); else if (a === 'go') goStep(s.step + +v);
  else if (a === 'pick') { s.pick = +v; again(); } else if (a === 'conf') { s.conf = +v; again(); } else if (a === 'commit') { s.in = 1; s.max = Math.max(s.max, 1); again(); } else if (a === 'pick2') { s.pick2 = +v; again(); }
  else if (a === 'ex') { s.ex[b.dataset.n] = +v; again(); }
  else if (a === 'seq') { const q = s.ex.seq = s.ex.seq || [], i = q.indexOf(+v); i > -1 ? q.splice(i, 1) : q.push(+v); again(); } else if (a === 'seqreset') { s.ex.seq = []; again(); }
  else if (a === 'rec') { s.rec[b.dataset.n] = +v; if (s.rec.filter(x => x != null).length === 3 && !S.rev[id]) S.rev[id] = { n: 0, start: day(), due: day(GAPS[0]), log: [{ n: 0, s: s.rec.filter(x => x === 0).length }] }; again(); }
  else if (a === 'revgo') { session = { id: v, ans: [] }; render(1); }
  else if (a === 'rev') { session.ans[b.dataset.n] = +v; if (session.ans.filter(x => x != null).length === 3) { const r = S.rev[session.id]; r.n++; r.log.push({ n: r.n, s: session.ans.filter(x => x === 0).length }); if (r.n < 3) { const d = plus(r.start, GAPS[r.n]); r.due = d > day() ? d : day(GAPS[r.n] - GAPS[r.n - 1]); } else r.due = null; } again(); }
  else if (a === 'revend') { const d = dueNow()[0]; session = d ? { id: d.id, ans: [] } : null; render(1); }
  else if (a === 'mode') { S.mode = v; again(); } else if (a === 'reset') { const c = b.dataset.c; if (S.calc[c]) delete S.calc[c][S.mode]; if (S.mode === 'm') toast('Reset. Figures saved in My numbers are kept.'); again(); }
  else if (a === 'toggle') { const { c, s: sc, k } = b.dataset; const on = setVal(c, sc, k, vals(c, sc)[k] ? 0 : 1); b.setAttribute('aria-pressed', !!on); b.textContent = on ? 'Yes' : 'No'; paintAll(); }
  else if (a === 'axis') { axis[b.dataset.c] = v; paintAll(); }
  else if (a === 'ics') saveFile('money-rounds-reviews.ics', ics());
  else if (a === 'dl') saveFile('my-plan.html', `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>My plan</title><style>body{font:11pt/1.5 sans-serif;max-width:7in;margin:.6in auto;white-space:pre-wrap}</style><body>${esc(planText())}</body></html>`);
  else if (a === 'backup') saveFile('money-rounds-backup.json', JSON.stringify(S));
  else if (a === 'copy') navigator.clipboard.writeText(planText()).then(() => toast('Copied.'), () => toast('Copying was blocked in this view.'));
  else if (a === 'meclear') { S.me = {}; again(); toast('Cleared.'); }
  else if (a === 'wipe') { if (Date.now() - wipeArm < 5000) { S = { cases: {}, calc: {}, comp: {}, me: {}, mode: 'r', rev: {}, ord: {}, plan: {}, q: '' }; wipeArm = 0; save(); render(1); toast('Erased.'); } else { wipeArm = Date.now(); toast('Tap “Erase everything” again within five seconds to confirm.'); } }
});
const num = t => parseFloat(String(t).replace(/[^\d.\-]/g, ''));
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.k && (d.n != null || d.r != null)) {
    const x = num(t.value); if (!isFinite(x)) return; const nv = setVal(d.c, d.s, d.k, x), u = CALC[d.c].in.find(i => i[0] === d.k)[6];
    document.querySelectorAll(`input[data-c="${d.c}"][data-s="${d.s}"][data-k="${d.k}"]`).forEach(o => { if (o !== t) o.value = o.dataset.r != null ? nv : shown(nv, u); });
    paintAll();
  } else if (d.me) { const x = num(t.value); if (isFinite(x)) S.me[d.me] = Math.max(0, x); else delete S.me[d.me]; if (d.me === 'served' && S.me.served > 10) S.me.served = 10; if (d.me === 'pclyrs' && x < 1) S.me.pclyrs = 1; if (d.me === 'rev' && S.me.rev === 0) delete S.me.rev; save(); snapPaint(); }
  else if (d.a === 'plan') { S.plan[d.v] = t.value; save(); } else if (d.a === 'draft') { st(curId()).draft = t.value; save(); }
  else if (t.id === 'qdate') { S.q = t.value; save(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.a === 'ord') { if (t.checked) S.ord[d.v] = day(); else delete S.ord[d.v]; save(); }
  else if (t.id === 'capdone') { S.plan.cap = t.checked; save(); }
  else if (d.n != null && d.k) t.value = shown(vals(d.c, d.s)[d.k], CALC[d.c].in.find(i => i[0] === d.k)[6]);
  else if (d.me && S.me[d.me] != null) t.value = shown(S.me[d.me], ME.find(m => m[0] === d.me)[3]);
  else if (t.id === 'restore' && t.files[0]) t.files[0].text().then(x => { const o = JSON.parse(x); if (!o || typeof o.cases !== 'object' || typeof o.rev !== 'object') throw 0; adopt(o); save(); render(1); toast('Restored.'); }).catch(() => toast('That file is not a backup from this page.'));
});
/* Take saved state field by field, so an old or edited file cannot break or inject into the page. */
function adopt(o) {
  const nums = x => Object.fromEntries(Object.entries(x || {}).filter(([k, v]) => /^\w+$/.test(k) && typeof v === 'number' && isFinite(v))), dt = x => /^\d{4}-\d\d-\d\d$/.test(x) ? x : null, int = (x, hi) => Number.isInteger(x) && x >= 0 && x <= hi ? x : null;
  const n = { cases: {}, calc: {}, comp: {}, me: nums(o.me), mode: o.mode === 'm' ? 'm' : 'r', rev: {}, ord: {}, plan: {}, q: dt(o.q) || '' };
  CASES.forEach(c => {
    const s = o.cases?.[c.id]; if (s) { const ex = {}; Object.entries(s.ex || {}).forEach(([k, v]) => { if (k === 'seq') ex.seq = Array.isArray(v) ? v.filter(x => int(x, 9) != null) : []; else if (int(v, 5) != null) ex[k] = v; }); const conf = int(s.conf, 5), pick = int(s.pick, 2); n.cases[c.id] = { step: int(s.step, 7) || 0, max: int(s.max, 7) || 0, ex, rec: Array.isArray(s.rec) ? s.rec.slice(0, 3).map(x => int(x, 2)) : [], pick, conf, pick2: int(s.pick2, 2), in: s.in && pick != null && conf ? 1 : 0, draft: String(s.draft || '') }; }
    const r = o.rev?.[c.id]; if (r && dt(r.start)) n.rev[c.id] = { n: int(r.n, 3) || 0, start: r.start, due: dt(r.due), log: (Array.isArray(r.log) ? r.log : []).filter(l => int(l?.n, 3) != null && int(l?.s, 3) != null) };
  });
  Object.keys(CALC).forEach(id => { if (o.calc?.[id]) n.calc[id] = { r: nums(o.calc[id].r), m: nums(o.calc[id].m) }; if (o.comp?.[id]) n.comp[id] = nums(o.comp[id]); });
  Object.entries(o.ord || {}).forEach(([k, v]) => { if (/^[\w-]+$/.test(k) && v) n.ord[k] = 1; });
  Object.entries(o.plan || {}).forEach(([k, v]) => { if (/^\d$/.test(k)) n.plan[k] = String(v); else if (k === 'cap') n.plan.cap = !!v; });
  S = n;
}
let rw = innerWidth; const rs = new ResizeObserver(() => { if (innerWidth !== rw) { rw = innerWidth; paintAll(); } }); rs.observe(document.body);
document.addEventListener('toggle', paintAll, true);
addEventListener('hashchange', () => render(1));
function start(d) {
  let o = d && d.cases ? d : null; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (o) try { adopt(o); } catch (e) { }
  el('asof').textContent = ASOF; render(1);
}
window.claude?.hot?.snapshot(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
