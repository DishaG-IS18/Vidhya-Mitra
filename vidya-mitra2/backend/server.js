'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('./db');

const PROD = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || (PROD ? null : 'dev-secret-change-me');
if (!SECRET) { console.error('Set JWT_SECRET in production'); process.exit(1); }
const DATA = process.env.DATA_DIR || __dirname;
const UP = path.join(DATA, 'uploads');
fs.mkdirSync(UP, { recursive: true });
const WWW = path.join(__dirname, '..', 'frontend', 'www');

/* ---------- helpers ---------- */
const mk = (name, username, pw, role, c) =>
  db.prepare('INSERT INTO users(name,username,password_hash,role,class) VALUES(?,?,?,?,?)')
    .run(name, username, bcrypt.hashSync(pw, 10), role, c);
const cls = v => { v = parseInt(v, 10); return v >= 1 && v <= 10 ? v : null; };
const bad = (res, m) => res.status(400).json({ error: m });
const clean = (s, n = 200) => String(s ?? '').trim().slice(0, n);
const pub = u => ({ id: u.id, name: u.name, username: u.username, role: u.role, class: u.class });
const sign = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: '30d' }); // long expiry: villages are often offline
const rm = f => f && fs.unlink(path.join(UP, f), () => {});

/* ---------- first-run seed ---------- */
if (!db.prepare("SELECT 1 FROM users WHERE role='teacher'").get()) {
  if (PROD && !process.env.TEACHER_PASSWORD) { console.error('Set TEACHER_PASSWORD for first run'); process.exit(1); }
  const pw = process.env.TEACHER_PASSWORD || 'Teacher@123';
  mk('Teacher', 'teacher', pw, 'teacher', null);
  console.log('Created first teacher login -> username: teacher', PROD ? '' : `password: ${pw}`);
  if (!PROD) mk('Demo Student', 'student1', 'student123', 'student', 5);
}

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: { directives: {
    ...helmet.contentSecurityPolicy.getDefaultDirectives(),
    'upgrade-insecure-requests': null,
    'media-src': ["'self'", 'blob:'],
  } },
}));
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { error: 'Too many attempts, try later' } });

function auth(req, res, next) {
  try {
    const p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    const u = db.prepare('SELECT id,name,role,class FROM users WHERE id=?').get(p.id);
    if (!u) throw new Error();
    req.user = u; next();
  } catch { res.status(401).json({ error: 'Please login again' }); }
}
const only = role => (req, res, next) => req.user.role === role ? next() : res.status(403).json({ error: 'Not allowed' });
const teacher = [auth, only('teacher')];

const OK_EXT = ['.pdf', '.png', '.jpg', '.jpeg', '.mp4', '.webm', '.mp3', '.txt'];
const upload = multer({
  storage: multer.diskStorage({
    destination: UP,
    filename: (q, f, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(f.originalname).toLowerCase()),
  }),
  limits: { fileSize: (+process.env.MAX_UPLOAD_MB || 100) * 1024 * 1024 },
  fileFilter: (q, f, cb) => OK_EXT.includes(path.extname(f.originalname).toLowerCase())
    ? cb(null, true) : cb(new Error('File type not allowed (pdf, png, jpg, mp4, webm, mp3, txt)')),
});

/* ---------- auth ---------- */
app.post('/api/login', loginLimiter, (req, res) => {
  const { username, password, role } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(clean(username, 40).toLowerCase());
  if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash))
    return res.status(401).json({ error: 'Invalid username or password' });
  if (role && u.role !== role)   // keep teacher and student logins separate
    return res.status(403).json({ error: role === 'teacher' ? 'This is not a teacher account' : 'This is a teacher account. Use "Login as Teacher"' });
  res.json({ token: sign(u), user: pub(u) });
});

// Students create their own account. Teacher accounts are NEVER self-created (admin script only).
app.post('/api/register', loginLimiter, (req, res) => {
  const b = req.body || {};
  const name = clean(b.name, 80), un = clean(b.username, 40).toLowerCase(), pw = String(b.password || ''), c = cls(b.class);
  if (!name || !/^[a-z0-9._-]{3,40}$/.test(un) || pw.length < 6 || !c)
    return bad(res, 'Need name, user ID (3+ letters/digits, no spaces), password (6+ chars) and class 1-10');
  try {
    const id = mk(name, un, pw, 'student', c).lastInsertRowid;
    res.json({ token: sign({ id }), user: pub(db.prepare('SELECT * FROM users WHERE id=?').get(id)) });
  } catch { bad(res, 'This user ID is already taken. Try another.'); }
});
app.get('/api/me', auth, (req, res) => res.json(req.user));

/* ---------- students (teacher managed) ---------- */
app.post('/api/students', ...teacher, (req, res) => {
  const b = req.body || {};
  const name = clean(b.name, 80), un = clean(b.username, 40).toLowerCase(), pw = String(b.password || ''), c = cls(b.class);
  if (!name || !/^[a-z0-9._-]{3,40}$/.test(un) || pw.length < 6 || !c)
    return bad(res, 'Need name, username (3+ letters/digits), password (6+ chars) and class 1-10');
  try { res.json({ id: mk(name, un, pw, 'student', c).lastInsertRowid }); }
  catch { bad(res, 'Username already exists'); }
});
app.get('/api/students', ...teacher, (req, res) => {
  res.json(db.prepare("SELECT id,name,username,class FROM users WHERE role='student' AND class=? ORDER BY name").all(cls(req.query.class) || 0));
});
app.post('/api/students/:id/password', ...teacher, (req, res) => {
  const pw = String(req.body?.password || '');
  if (pw.length < 6) return bad(res, 'Password must be 6+ characters');
  const r = db.prepare("UPDATE users SET password_hash=? WHERE id=? AND role='student'").run(bcrypt.hashSync(pw, 10), req.params.id);
  res.json({ ok: r.changes > 0 });
});

/* ---------- subjects & materials ---------- */
app.get('/api/subjects', auth, (req, res) => res.json(db.prepare('SELECT * FROM subjects').all()));

app.get('/api/materials', auth, (req, res) => {
  const c = req.user.role === 'student' ? req.user.class : cls(req.query.class);
  res.json(db.prepare('SELECT id,class,subject_id,chapter,title,type,lang,body,file,url,created_at FROM materials WHERE class=? AND subject_id=? ORDER BY chapter,id')
    .all(c, parseInt(req.query.subject) || 0));
});
app.post('/api/materials', ...teacher, upload.single('file'), (req, res) => {
  const b = req.body || {}, f = req.file && req.file.filename;
  const c = cls(b.class), sid = parseInt(b.subject_id), title = clean(b.title, 150), chapter = clean(b.chapter, 100);
  const type = b.type === 'video' ? 'video' : 'note', lang = ['kn', 'en', 'hi'].includes(b.lang) ? b.lang : 'en';
  const url = clean(b.url, 500), body = clean(b.body, 20000);
  const fail = m => { rm(f); return bad(res, m); };
  if (!c || !title || !chapter || !db.prepare('SELECT 1 FROM subjects WHERE id=?').get(sid)) return fail('Class, subject, chapter and title are required');
  if (url && !/^https?:\/\//i.test(url)) return fail('Link must start with http:// or https://');
  if (!body && !url && !f) return fail('Add some text, a link or a file');
  const r = db.prepare('INSERT INTO materials(class,subject_id,chapter,title,type,lang,body,file,url,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(c, sid, chapter, title, type, lang, body || null, f || null, url || null, req.user.id);
  res.json({ id: r.lastInsertRowid });
});
app.delete('/api/materials/:id', ...teacher, (req, res) => {
  const m = db.prepare('SELECT file FROM materials WHERE id=?').get(req.params.id);
  if (m) { rm(m.file); db.prepare('DELETE FROM materials WHERE id=?').run(req.params.id); }
  res.json({ ok: true });
});

/* ---------- quizzes ---------- */
// Note: students receive answers so quizzes can be graded offline (practice use).
// The server re-grades every submission, so reports can't be faked.
app.get('/api/quizzes', auth, (req, res) => {
  const c = req.user.role === 'student' ? req.user.class : cls(req.query.class);
  const rows = db.prepare('SELECT q.*,s.en,s.kn,s.hi FROM quizzes q JOIN subjects s ON s.id=q.subject_id WHERE q.class=? ORDER BY q.id DESC').all(c || 0);
  res.json(rows.map(r => ({ ...r, questions: JSON.parse(r.questions) })));
});
app.post('/api/quizzes', ...teacher, (req, res) => {
  const b = req.body || {}, c = cls(b.class), sid = parseInt(b.subject_id), title = clean(b.title, 150);
  const qs = (Array.isArray(b.questions) ? b.questions : []).map(x => ({
    q: clean(x.q, 500),
    options: (Array.isArray(x.options) ? x.options : []).map(o => clean(o, 200)).filter(Boolean),
    answer: parseInt(x.answer),
  }));
  if (!c || !title || !db.prepare('SELECT 1 FROM subjects WHERE id=?').get(sid)) return bad(res, 'Class, subject and title are required');
  if (!qs.length || qs.length > 50 || qs.some(x => !x.q || x.options.length < 2 || x.options.length > 6 || !(x.answer >= 0 && x.answer < x.options.length)))
    return bad(res, 'Each question needs 2-6 options and a valid correct answer number');
  const r = db.prepare('INSERT INTO quizzes(class,subject_id,chapter,title,lang,questions,created_by) VALUES(?,?,?,?,?,?,?)')
    .run(c, sid, clean(b.chapter, 100), title, ['kn', 'en', 'hi'].includes(b.lang) ? b.lang : 'en', JSON.stringify(qs), req.user.id);
  res.json({ id: r.lastInsertRowid });
});
app.delete('/api/quizzes/:id', ...teacher, (req, res) => {
  db.prepare('DELETE FROM quizzes WHERE id=?').run(req.params.id); res.json({ ok: true });
});
app.post('/api/results', auth, only('student'), (req, res) => {
  const q = db.prepare('SELECT * FROM quizzes WHERE id=? AND class=?').get(req.body?.quiz_id, req.user.class);
  if (!q) return bad(res, 'Quiz not found');
  const qs = JSON.parse(q.questions), a = Array.isArray(req.body.answers) ? req.body.answers : [];
  const score = qs.filter((x, i) => a[i] === x.answer).length;
  let at = new Date(req.body.taken_at);
  if (isNaN(at) || at > Date.now() + 864e5) at = new Date();
  db.prepare('INSERT OR IGNORE INTO results(user_id,quiz_id,score,total,taken_at) VALUES(?,?,?,?,?)')
    .run(req.user.id, q.id, score, qs.length, at.toISOString());
  res.json({ score, total: qs.length });
});

/* ---------- attendance ---------- */
app.post('/api/attendance', ...teacher, (req, res) => {
  const { date, records } = req.body || {}, c = cls(req.body?.class);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !c || !Array.isArray(records)) return bad(res, 'Invalid date, class or records');
  const ok = new Set(db.prepare("SELECT id FROM users WHERE role='student' AND class=?").all(c).map(r => r.id));
  const up = db.prepare('INSERT INTO attendance(student_id,date,status) VALUES(?,?,?) ON CONFLICT(student_id,date) DO UPDATE SET status=excluded.status');
  db.transaction(() => records.forEach(r => ok.has(r.student_id) && up.run(r.student_id, date, r.status === 'P' ? 'P' : 'A')))();
  res.json({ ok: true });
});

/* ---------- reports ---------- */
app.get('/api/reports/attendance', auth, (req, res) => {
  const from = req.query.from || '0000-01-01', to = req.query.to || '9999-12-31';
  const base = `SELECT u.id,u.name,COALESCE(SUM(a.status='P'),0) present,COUNT(a.id) total
    FROM users u LEFT JOIN attendance a ON a.student_id=u.id AND a.date BETWEEN ? AND ?
    WHERE u.role='student' AND `;
  if (req.user.role === 'student') {
    res.json({
      rows: db.prepare(base + 'u.id=? GROUP BY u.id').all(from, to, req.user.id),
      days: db.prepare('SELECT date,status FROM attendance WHERE student_id=? ORDER BY date DESC LIMIT 60').all(req.user.id),
    });
  } else {
    res.json({ rows: db.prepare(base + 'u.class=? GROUP BY u.id ORDER BY u.name').all(from, to, cls(req.query.class) || 0) });
  }
});
app.get('/api/reports/progress', auth, (req, res) => {
  const base = `SELECT u.id,u.name,COUNT(r.id) attempts,COALESCE(ROUND(AVG(r.score*100.0/r.total),1),0) avg
    FROM users u LEFT JOIN results r ON r.user_id=u.id WHERE u.role='student' AND `;
  if (req.user.role === 'student') {
    res.json({
      rows: db.prepare(base + 'u.id=? GROUP BY u.id').all(req.user.id),
      results: db.prepare('SELECT q.title,r.score,r.total,r.taken_at FROM results r JOIN quizzes q ON q.id=r.quiz_id WHERE r.user_id=? ORDER BY r.taken_at DESC LIMIT 50').all(req.user.id),
    });
  } else {
    res.json({ rows: db.prepare(base + 'u.class=? GROUP BY u.id ORDER BY u.name').all(cls(req.query.class) || 0) });
  }
});

/* ---------- static ---------- */
app.use('/uploads', express.static(UP, { index: false, maxAge: '7d' }));
app.use(express.static(WWW));
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(WWW, 'index.html')));

app.use((err, req, res, next) => {
  const known = err instanceof multer.MulterError || /not allowed/.test(err.message);
  if (!known) console.error(err);
  res.status(known ? 400 : 500).json({ error: known ? err.message : 'Server error' });
});

app.listen(PORT, () => console.log(`Vidya Mitra running on http://localhost:${PORT}`));
