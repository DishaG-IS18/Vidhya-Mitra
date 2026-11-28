'use strict';
const BASE = window.API_BASE || '';
const LS = localStorage;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { user: JSON.parse(LS.user || 'null'), token: LS.token || '', lang: LS.lang || 'kn', tab: '', cls: 5, subj: null, quizzes: [], cur: null, mode: null, sign: false };
const LANGS = { kn: 'ಕನ್ನಡ', en: 'English', hi: 'हिन्दी' };

/* ---------- translations (UI). Missing keys fall back to English ---------- */
const T = {
  en: { appName: 'Vidya Mitra', login: 'Login', username: 'Username', password: 'Password', logout: 'Logout', learn: 'Learn', quizzes: 'Quizzes', progress: 'Progress', attendance: 'Attendance', students: 'Students', upload: 'Upload', newQuiz: 'New Quiz', reports: 'Reports', class: 'Class', subject: 'Subject', chapter: 'Chapter', title: 'Title', save: 'Save', submit: 'Submit', score: 'Score', present: 'Present', absent: 'Absent', name: 'Name', date: 'Date', noData: 'No data', offline: 'Offline', pending: 'Saved on phone, will sync when online', download: 'Save for offline', open: 'Open', load: 'Show', from: 'From', to: 'To', export: 'Export CSV', addStudent: 'Add student', resetPw: 'Reset password', needOnline: 'Internet needed for this action', noCache: 'Not available offline yet. Open it once with internet.', attempts: 'Quizzes', average: 'Average', type: 'Type', note: 'Note', video: 'Video', language: 'Language', text: 'Text', link: 'Link (optional)', file: 'File (pdf/video/image)', questions: 'Questions', take: 'Start', done: 'Saved', correct: 'Correct answer', newPw: 'New password' },
  kn: { appName: 'ವಿದ್ಯಾ ಮಿತ್ರ', login: 'ಲಾಗಿನ್', username: 'ಬಳಕೆದಾರ ಹೆಸರು', password: 'ಪಾಸ್‌ವರ್ಡ್', logout: 'ಲಾಗೌಟ್', learn: 'ಕಲಿಕೆ', quizzes: 'ರಸಪ್ರಶ್ನೆ', progress: 'ಪ್ರಗತಿ', attendance: 'ಹಾಜರಾತಿ', students: 'ವಿದ್ಯಾರ್ಥಿಗಳು', upload: 'ಅಪ್‌ಲೋಡ್', newQuiz: 'ಹೊಸ ರಸಪ್ರಶ್ನೆ', reports: 'ವರದಿಗಳು', class: 'ತರಗತಿ', subject: 'ವಿಷಯ', chapter: 'ಅಧ್ಯಾಯ', title: 'ಶೀರ್ಷಿಕೆ', save: 'ಉಳಿಸಿ', submit: 'ಸಲ್ಲಿಸಿ', score: 'ಅಂಕ', present: 'ಹಾಜರು', absent: 'ಗೈರು', name: 'ಹೆಸರು', date: 'ದಿನಾಂಕ', noData: 'ಮಾಹಿತಿ ಇಲ್ಲ', offline: 'ಆಫ್‌ಲೈನ್', pending: 'ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ, ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ಕಳುಹಿಸಲಾಗುತ್ತದೆ', download: 'ಆಫ್‌ಲೈನ್‌ಗಾಗಿ ಉಳಿಸಿ', open: 'ತೆರೆಯಿರಿ', load: 'ತೋರಿಸಿ', from: 'ಇಂದ', to: 'ವರೆಗೆ', export: 'CSV ಡೌನ್‌ಲೋಡ್', addStudent: 'ವಿದ್ಯಾರ್ಥಿ ಸೇರಿಸಿ', resetPw: 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಿಸಿ', needOnline: 'ಇದಕ್ಕೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು', noCache: 'ಇನ್ನೂ ಆಫ್‌ಲೈನ್ ಲಭ್ಯವಿಲ್ಲ. ಒಮ್ಮೆ ಇಂಟರ್ನೆಟ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ.', attempts: 'ರಸಪ್ರಶ್ನೆಗಳು', average: 'ಸರಾಸರಿ', note: 'ಟಿಪ್ಪಣಿ', video: 'ವೀಡಿಯೊ', language: 'ಭಾಷೆ', take: 'ಪ್ರಾರಂಭಿಸಿ', done: 'ಉಳಿಸಲಾಗಿದೆ', correct: 'ಸರಿಯಾದ ಉತ್ತರ', newPw: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್' },
  hi: { appName: 'विद्या मित्र', login: 'लॉगिन', username: 'यूज़रनेम', password: 'पासवर्ड', logout: 'लॉगआउट', learn: 'पढ़ाई', quizzes: 'क्विज़', progress: 'प्रगति', attendance: 'उपस्थिति', students: 'विद्यार्थी', upload: 'अपलोड', newQuiz: 'नई क्विज़', reports: 'रिपोर्ट', class: 'कक्षा', subject: 'विषय', chapter: 'अध्याय', title: 'शीर्षक', save: 'सेव करें', submit: 'जमा करें', score: 'अंक', present: 'उपस्थित', absent: 'अनुपस्थित', name: 'नाम', date: 'तारीख', noData: 'कोई जानकारी नहीं', offline: 'ऑफ़लाइन', pending: 'फ़ोन में सेव हुआ, इंटरनेट आने पर भेजा जाएगा', download: 'ऑफ़लाइन के लिए सेव करें', open: 'खोलें', load: 'दिखाएँ', from: 'से', to: 'तक', export: 'CSV डाउनलोड', addStudent: 'विद्यार्थी जोड़ें', resetPw: 'पासवर्ड बदलें', needOnline: 'इसके लिए इंटरनेट चाहिए', noCache: 'अभी ऑफ़लाइन उपलब्ध नहीं। एक बार इंटरनेट पर खोलें।', attempts: 'क्विज़', average: 'औसत', note: 'नोट्स', video: 'वीडियो', language: 'भाषा', take: 'शुरू करें', done: 'सेव हुआ', correct: 'सही उत्तर', newPw: 'नया पासवर्ड' },
};
Object.assign(T.en, { loginTeacher: 'Login as Teacher', loginStudent: 'Login as Student', createAccount: 'Create new account', haveAccount: 'I already have an account', back: '← Back', userId: 'User ID', fullName: 'Full name', createBtn: 'Create account', welcome: 'Welcome! Who are you?', teacher: 'Teacher', student: 'Student', userIdHint: 'Choose a User ID (letters/numbers, no spaces)', pwHint: 'Password (at least 6 characters)' });
Object.assign(T.kn, { loginTeacher: 'ಶಿಕ್ಷಕರಾಗಿ ಲಾಗಿನ್', loginStudent: 'ವಿದ್ಯಾರ್ಥಿಯಾಗಿ ಲಾಗಿನ್', createAccount: 'ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ', haveAccount: 'ನನ್ನ ಬಳಿ ಖಾತೆ ಇದೆ', back: '← ಹಿಂದೆ', userId: 'ಯೂಸರ್ ಐಡಿ', fullName: 'ಪೂರ್ಣ ಹೆಸರು', createBtn: 'ಖಾತೆ ತೆರೆಯಿರಿ', welcome: 'ಸ್ವಾಗತ! ನೀವು ಯಾರು?', teacher: 'ಶಿಕ್ಷಕರು', student: 'ವಿದ್ಯಾರ್ಥಿ', userIdHint: 'ಯೂಸರ್ ಐಡಿ ಆರಿಸಿ (ಅಕ್ಷರ/ಸಂಖ್ಯೆ, ಖಾಲಿ ಜಾಗ ಬೇಡ)', pwHint: 'ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರ)' });
Object.assign(T.hi, { loginTeacher: 'शिक्षक के रूप में लॉगिन', loginStudent: 'विद्यार्थी के रूप में लॉगिन', createAccount: 'नया खाता बनाएँ', haveAccount: 'मेरा खाता पहले से है', back: '← वापस', userId: 'यूज़र आईडी', fullName: 'पूरा नाम', createBtn: 'खाता बनाएँ', welcome: 'स्वागत है! आप कौन हैं?', teacher: 'शिक्षक', student: 'विद्यार्थी', userIdHint: 'यूज़र आईडी चुनें (अक्षर/अंक, बिना स्पेस)', pwHint: 'पासवर्ड (कम से कम 6 अक्षर)' });
const t = k => (T[S.lang] || {})[k] || T.en[k] || k;
const sname = s => s[S.lang] || s.en;
const today = () => new Date().toLocaleDateString('en-CA');
const main = h => { $('#main').innerHTML = h; };
const isT = () => S.user.role === 'teacher';
const curClass = () => isT() ? S.cls : S.user.class;
const clsSel = () => `<select data-a="cls" name="class">${[1,2,3,4,5,6,7,8,9,10].map(i => `<option ${i === S.cls ? 'selected' : ''}>${i}</option>`).join('')}</select>`;
const langSel = (name = 'lang') => `<select name="${name}">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`;
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2800); }

/* ---------- API with offline cache + write queue ---------- */
const QUEUEABLE = ['/api/results', '/api/attendance'];
const getQ = () => JSON.parse(LS.q || '[]');
function badge() {
  const b = $('#badge'); if (!b) return;
  const n = getQ().length;
  b.textContent = (navigator.onLine ? '' : '⚠ ' + t('offline') + ' ') + (n ? '⏳' + n : '');
}
async function api(path, method = 'GET', body) {
  const opt = { method, headers: {} };
  if (S.token) opt.headers.Authorization = 'Bearer ' + S.token;
  if (body instanceof FormData) opt.body = body;
  else if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  try {
    const r = await fetch(BASE + path, opt);
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && S.token) { logout(); throw new Error(d.error || 'Login again'); }
    if (!r.ok) throw new Error(d.error || 'Error ' + r.status);
    if (method === 'GET') { try { LS['c:' + path] = JSON.stringify(d); } catch {} }
    return d;
  } catch (e) {
    if (!(e instanceof TypeError)) throw e;           // real server error
    if (method === 'GET') {                           // network down -> use cache
      const c = LS['c:' + path]; if (c) return JSON.parse(c);
      throw new Error(t('noCache'));
    }
    if (QUEUEABLE.some(p => path.startsWith(p))) {    // queue and sync later
      const q = getQ(); q.push({ path, body, token: S.token }); LS.q = JSON.stringify(q); badge();
      return { queued: true };
    }
    throw new Error(t('needOnline'));
  }
}
async function flush() {
  const q = getQ(); if (!q.length || !navigator.onLine) return;
  const keep = [];
  for (const i of q) {
    try {
      const r = await fetch(BASE + i.path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + i.token }, body: JSON.stringify(i.body) });
      if (r.status >= 500 || r.status === 401) keep.push(i);
    } catch { keep.push(i); }
  }
  LS.q = JSON.stringify(keep); badge();
}

/* ---------- auth ---------- */
function logout() {
  Object.keys(LS).filter(k => k.startsWith('c:')).forEach(k => LS.removeItem(k));
  LS.removeItem('token'); LS.removeItem('user'); S.user = null; S.token = ''; S.mode = null; S.sign = false; render();
}
function startSession(d) {
  S.token = d.token; S.user = d.user; LS.token = d.token; LS.user = JSON.stringify(d.user);
  S.tab = ''; S.mode = null; S.sign = false; render(); flush();
}
async function doLogin(f) {
  S.token = '';
  try { startSession(await api('/api/login', 'POST', { username: f.username.value, password: f.password.value, role: S.mode })); }
  catch (e) { $('#err').textContent = e.message; }
}
async function doRegister(f) {
  S.token = '';
  try { startSession(await api('/api/register', 'POST', { name: f.name.value, username: f.username.value, password: f.password.value, class: f.class.value })); }
  catch (e) { $('#err').textContent = e.message; }
}

/* ---------- views ---------- */
const VIEWS = {
  async learn() {
    S.subj = null;
    const subs = await api('/api/subjects');
    main(`${isT() ? `<div class="card"><label>${t('class')} ${clsSel()}</label></div>` : ''}
      <div class="chips">${subs.map(s => `<button data-a="subj" data-v="${s.id}">${esc(sname(s))}</button>`).join('')}</div><div id="list"></div>`);
  },
  async quizzes() { main(`${isT() ? `<div class="card"><label>${t('class')} ${clsSel()}</label></div>` : ''}<div id="qlist"></div>`); await quizList(); },
  async upload() {
    const subs = await api('/api/subjects');
    main(`<form class="card" data-s="upload">
      <label>${t('class')} ${clsSel()}</label>
      <label>${t('subject')} <select name="subject_id">${subs.map(s => `<option value="${s.id}">${esc(sname(s))}</option>`).join('')}</select></label>
      <label>${t('chapter')} <input name="chapter" required placeholder="1 - ..."></label>
      <label>${t('title')} <input name="title" required></label>
      <label>${t('type')} <select name="type"><option value="note">${t('note')}</option><option value="video">${t('video')}</option></select></label>
      <label>${t('language')} ${langSel()}</label>
      <label>${t('text')} <textarea name="body" rows="5"></textarea></label>
      <label>${t('link')} <input name="url" type="url" placeholder="https://"></label>
      <label>${t('file')} <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.mp4,.webm,.mp3,.txt"></label>
      <button>${t('save')}</button></form>`);
  },
  async newQuiz() {
    const subs = await api('/api/subjects');
    main(`<form class="card" data-s="newQuiz">
      <label>${t('class')} ${clsSel()}</label>
      <label>${t('subject')} <select name="subject_id">${subs.map(s => `<option value="${s.id}">${esc(sname(s))}</option>`).join('')}</select></label>
      <label>${t('chapter')} <input name="chapter"></label>
      <label>${t('title')} <input name="title" required></label>
      <label>${t('language')} ${langSel()}</label>
      <label>${t('questions')} <small>Question | option1 | option2 | option3 | option4 | correct option number</small>
        <textarea name="qs" rows="8" required placeholder="2 + 2 = ? | 3 | 4 | 5 | 6 | 2"></textarea></label>
      <button>${t('save')}</button></form>`);
  },
  async attendance() {
    if (!isT()) {
      const d = await api('/api/reports/attendance'); const r = d.rows[0] || { present: 0, total: 0 };
      return main(`<div class="card"><h2>${r.present}/${r.total} <small>${r.total ? Math.round(r.present * 100 / r.total) : 0}%</small></h2></div>
        ${d.days.map(x => `<div class="row"><span>${x.date}</span><span>${x.status === 'P' ? '✅ ' + t('present') : '❌ ' + t('absent')}</span></div>`).join('') || `<p>${t('noData')}</p>`}`);
    }
    main(`<form class="card" data-s="attLoad"><label>${t('class')} ${clsSel()}</label>
      <label>${t('date')} <input type="date" id="ad" value="${today()}"></label><button>${t('load')}</button></form><div id="att"></div>`);
  },
  async progress() {
    const d = await api('/api/reports/progress'); const r = d.rows[0] || { attempts: 0, avg: 0 };
    main(`<div class="card"><h2>${t('average')}: ${r.avg}%</h2><p>${t('attempts')}: ${r.attempts}</p></div>
      ${d.results.map(x => `<div class="row"><span>${esc(x.title)}</span><b>${x.score}/${x.total}</b></div>`).join('') || `<p>${t('noData')}</p>`}`);
  },
  async reports() {
    main(`<form class="card" data-s="rep"><label>${t('class')} ${clsSel()}</label>
      <label>${t('from')} <input type="date" id="rf"></label><label>${t('to')} <input type="date" id="rt"></label>
      <button>${t('load')}</button></form><div id="rep"></div>`);
  },
  async students() {
    main(`<form class="card" data-s="addStu"><label>${t('class')} ${clsSel()}</label>
      <label>${t('name')} <input name="name" required></label>
      <label>${t('username')} <input name="username" required autocapitalize="none"></label>
      <label>${t('password')} <input name="password" required minlength="6"></label>
      <button>${t('addStudent')}</button></form><div id="stl"></div>`);
    await stuList();
  },
};

async function stuList() {
  const st = await api('/api/students?class=' + S.cls);
  $('#stl').innerHTML = st.map(s => `<div class="row"><span>${esc(s.name)} <small>${esc(s.username)}</small></span><button class="btn" data-a="pw" data-v="${s.id}">${t('resetPw')}</button></div>`).join('') || `<p>${t('noData')}</p>`;
}
async function quizList() {
  const qs = await api('/api/quizzes?class=' + curClass()); S.quizzes = qs;
  $('#qlist').innerHTML = qs.map(q => `<div class="card"><b>${esc(q.title)}</b><small>${esc(sname(q))} · ${LANGS[q.lang]} · ${q.questions.length} Q</small><br>
    ${isT() ? `<button class="danger" data-a="delq" data-v="${q.id}">🗑</button>` : `<button data-a="take" data-v="${q.id}">${t('take')}</button>`}</div>`).join('') || `<p>${t('noData')}</p>`;
}
async function showMaterials() {
  const m = await api(`/api/materials?class=${curClass()}&subject=${S.subj}`);
  const g = {}; m.forEach(x => (g[x.chapter] = g[x.chapter] || []).push(x));
  $('#list').innerHTML = Object.keys(g).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(ch => `<h3>${esc(ch)}</h3>${g[ch].map(mcard).join('')}`).join('') || `<p>${t('noData')}</p>`;
}
function mcard(x) {
  const f = x.file ? BASE + '/uploads/' + x.file : '';
  return `<div class="card"><b>${x.type === 'video' ? '🎬' : '📖'} ${esc(x.title)}</b><small>${LANGS[x.lang] || ''}</small>
    ${x.body ? `<p class="body">${esc(x.body)}</p>` : ''}
    ${x.type === 'video' && f ? `<video controls preload="none" src="${esc(f)}"></video>` : ''}
    ${x.type !== 'video' && f ? `<p><a href="${esc(f)}" target="_blank" rel="noopener">📎 ${t('open')}</a></p>` : ''}
    ${x.url ? `<p><a href="${esc(x.url)}" target="_blank" rel="noopener">🔗 ${t('open')}</a></p>` : ''}
    ${f ? `<button data-a="save" data-v="${esc(f)}">⬇ ${t('download')}</button>` : ''}
    ${isT() ? `<button class="danger" data-a="delm" data-v="${x.id}">🗑</button>` : ''}</div>`;
}
function parseQs(txt) {
  return txt.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const p = l.split('|').map(s => s.trim()); const answer = parseInt(p.pop(), 10) - 1;
    return { q: p[0], options: p.slice(1), answer };
  });
}

/* ---------- actions ---------- */
const ACT = {
  mode: b => { S.mode = b.dataset.v; S.sign = false; render(); },
  back: () => { S.mode = null; S.sign = false; render(); },
  sign: () => { S.sign = !S.sign; render(); },
  tab: b => { S.tab = b.dataset.v; render(); },
  lang: s => { S.lang = s.value; LS.lang = S.lang; render(); },
  logout: () => logout(),
  cls: s => {
    S.cls = +s.value;
    if (S.tab === 'learn' && S.subj && $('#list')) return showMaterials();
    if (S.tab === 'quizzes') return quizList();
    if (S.tab === 'students') return stuList();
  },
  subj: b => { S.subj = b.dataset.v; return showMaterials(); },
  async save(b) {
    if (!('caches' in window)) return toast(t('needOnline'));
    b.textContent = '…'; await (await caches.open('files')).add(b.dataset.v); b.textContent = '✅ ' + t('done');
  },
  async delm(b) { if (confirm('Delete?')) { await api('/api/materials/' + b.dataset.v, 'DELETE'); showMaterials(); } },
  async delq(b) { if (confirm('Delete?')) { await api('/api/quizzes/' + b.dataset.v, 'DELETE'); quizList(); } },
  async pw(b) { const p = prompt(t('newPw')); if (p) { await api(`/api/students/${b.dataset.v}/password`, 'POST', { password: p }); toast('✅'); } },
  take(b) {
    const q = S.quizzes.find(x => x.id == b.dataset.v); S.cur = q;
    main(`<h3>${esc(q.title)}</h3><form data-s="quiz">${q.questions.map((qq, i) => `<div class="card"><p>${i + 1}. ${esc(qq.q)}</p>
      ${qq.options.map((o, j) => `<label class="opt"><input type="radio" name="q${i}" value="${j}">${esc(o)}</label>`).join('')}</div>`).join('')}
      <button>${t('submit')}</button></form>`);
  },
  csv(b) {
    const csv = '\ufeff' + b.dataset.csv; const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `class-${S.cls}-report.csv`; a.click();
  },
};
const SUB = {
  login: f => doLogin(f),
  register: f => doRegister(f),
  async upload(f) { await api('/api/materials', 'POST', new FormData(f)); toast('✅'); f.reset(); },
  async newQuiz(f) {
    const questions = parseQs(f.qs.value);
    await api('/api/quizzes', 'POST', { class: f.class.value, subject_id: f.subject_id.value, chapter: f.chapter.value, title: f.title.value, lang: f.lang.value, questions });
    toast('✅'); f.reset();
  },
  async quiz(f) {
    const q = S.cur;
    const answers = q.questions.map((_, i) => { const r = f.querySelector(`input[name=q${i}]:checked`); return r ? +r.value : -1; });
    const score = answers.filter((a, i) => a === q.questions[i].answer).length;
    const res = await api('/api/results', 'POST', { quiz_id: q.id, answers, taken_at: new Date().toISOString() });
    main(`<div class="card"><h2>${t('score')}: ${score}/${q.questions.length}</h2>${res.queued ? `<p>${t('pending')}</p>` : ''}</div>
      ${q.questions.map((qq, i) => `<div class="card"><p>${i + 1}. ${esc(qq.q)}</p><p class="${answers[i] === qq.answer ? 'good' : 'err'}">${answers[i] === qq.answer ? '✅' : '❌ ' + t('correct') + ': ' + esc(qq.options[qq.answer])}</p></div>`).join('')}`);
  },
  async attLoad() {
    const st = await api('/api/students?class=' + S.cls);
    $('#att').innerHTML = st.length ? `<form data-s="attSave">${st.map(s => `<label class="row"><span>${esc(s.name)}</span><input type="checkbox" data-id="${s.id}" checked></label>`).join('')}<button>${t('save')}</button></form>` : `<p>${t('noData')}</p>`;
  },
  async attSave(f) {
    const records = [...f.querySelectorAll('input[type=checkbox]')].map(c => ({ student_id: +c.dataset.id, status: c.checked ? 'P' : 'A' }));
    const r = await api('/api/attendance', 'POST', { date: $('#ad').value, class: S.cls, records });
    toast(r.queued ? t('pending') : '✅');
  },
  async rep() {
    const f = $('#rf').value, to = $('#rt').value;
    const [a, p] = await Promise.all([api(`/api/reports/attendance?class=${S.cls}&from=${f}&to=${to}`), api(`/api/reports/progress?class=${S.cls}`)]);
    const pm = Object.fromEntries(p.rows.map(r => [r.id, r]));
    const rows = a.rows.map(r => [r.name, r.present, r.total, r.total ? Math.round(r.present * 100 / r.total) : 0, (pm[r.id] || {}).attempts || 0, (pm[r.id] || {}).avg || 0]);
    const head = [t('name'), t('present'), t('attendance'), '%', t('attempts'), t('average') + ' %'];
    const csv = [head, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    $('#rep').innerHTML = `<div class="scroll"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>
      <div class="card"><button data-a="csv" data-csv="${esc(csv)}">⬇ ${t('export')}</button></div>`;
  },
  async addStu(f) {
    await api('/api/students', 'POST', { name: f.name.value, username: f.username.value, password: f.password.value, class: S.cls });
    toast('✅'); f.name.value = f.username.value = f.password.value = ''; stuList();
  },
};
const fail = e => toast(e.message || 'Error');
document.addEventListener('click', e => {
  const a = e.target.closest('[data-a]');
  if (a && a.tagName !== 'SELECT' && ACT[a.dataset.a]) Promise.resolve(ACT[a.dataset.a](a, e)).catch(fail);
});
document.addEventListener('change', e => {
  const a = e.target.closest('select[data-a]');
  if (a && ACT[a.dataset.a]) Promise.resolve(ACT[a.dataset.a](a, e)).catch(fail);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (SUB[f.dataset.s]) Promise.resolve(SUB[f.dataset.s](f)).catch(fail);
});

/* ---------- render ---------- */
function render() {
  document.documentElement.lang = S.lang;
  const header = `<header><b>${t('appName')}</b><span id="badge"></span>
    <select data-a="lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === S.lang ? 'selected' : ''}>${v}</option>`).join('')}</select>
    ${S.user ? `<button data-a="logout">${t('logout')}</button>` : ''}</header>`;
  if (!S.user) {
    let body;
    if (!S.mode) {
      body = `<div class="login"><h2>${t('welcome')}</h2>
        <button class="big" data-a="mode" data-v="student">🎒 ${t('loginStudent')}</button>
        <button class="big alt" data-a="mode" data-v="teacher">👩‍🏫 ${t('loginTeacher')}</button></div>`;
    } else if (S.mode === 'student' && S.sign) {
      body = `<div class="login"><button class="link" data-a="back">${t('back')}</button><h2>${t('createAccount')}</h2>
        <form class="card" data-s="register">
        <label>${t('fullName')}<input name="name" required maxlength="80"></label>
        <label>${t('class')} ${clsSel()}</label>
        <label>${t('userIdHint')}<input name="username" autocapitalize="none" pattern="[A-Za-z0-9._-]{3,40}" required></label>
        <label>${t('pwHint')}<input name="password" type="password" minlength="6" autocomplete="new-password" required></label>
        <p id="err" class="err"></p><button>${t('createBtn')}</button></form>
        <button class="link" data-a="sign">${t('haveAccount')}</button></div>`;
    } else {
      body = `<div class="login"><button class="link" data-a="back">${t('back')}</button>
        <h2>${S.mode === 'teacher' ? '👩‍🏫 ' + t('loginTeacher') : '🎒 ' + t('loginStudent')}</h2>
        <form class="card" data-s="login">
        <label>${t('userId')}<input name="username" autocapitalize="none" autocomplete="username" required></label>
        <label>${t('password')}<input name="password" type="password" autocomplete="current-password" required></label>
        <p id="err" class="err"></p><button>${t('login')}</button></form>
        ${S.mode === 'student' ? `<button class="link" data-a="sign">${t('createAccount')}</button>` : ''}</div>`;
    }
    $('#app').innerHTML = header + body;
    return;
  }
  const tabs = isT() ? ['learn', 'quizzes', 'upload', 'newQuiz', 'attendance', 'reports', 'students'] : ['learn', 'quizzes', 'progress', 'attendance'];
  if (!tabs.includes(S.tab)) S.tab = tabs[0];
  $('#app').innerHTML = `${header}<nav>${tabs.map(k => `<button data-a="tab" data-v="${k}" class="${k === S.tab ? 'on' : ''}">${t(k)}</button>`).join('')}</nav><main id="main"></main>`;
  badge();
  VIEWS[S.tab]().catch(e => main(`<p class="err">${esc(e.message)}</p>`));
}

window.addEventListener('online', () => { flush(); badge(); });
window.addEventListener('offline', badge);
setInterval(flush, 60000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
render(); flush();
