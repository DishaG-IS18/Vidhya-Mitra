'use strict';
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DATA = process.env.DATA_DIR || __dirname;
fs.mkdirSync(DATA, { recursive: true });
const db = new Database(path.join(DATA, 'school.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student','teacher')),
  class INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS subjects(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  en TEXT NOT NULL, kn TEXT NOT NULL, hi TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS materials(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class INTEGER NOT NULL,
  subject_id INTEGER NOT NULL REFERENCES subjects(id),
  chapter TEXT NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('note','video')),
  lang TEXT NOT NULL,
  body TEXT, file TEXT, url TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS quizzes(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class INTEGER NOT NULL,
  subject_id INTEGER NOT NULL REFERENCES subjects(id),
  chapter TEXT, title TEXT NOT NULL, lang TEXT NOT NULL,
  questions TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS results(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL, total INTEGER NOT NULL,
  taken_at TEXT NOT NULL,
  UNIQUE(user_id, quiz_id, taken_at)
);
CREATE TABLE IF NOT EXISTS attendance(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('P','A')),
  UNIQUE(student_id, date)
);
CREATE INDEX IF NOT EXISTS idx_mat ON materials(class, subject_id);
CREATE INDEX IF NOT EXISTS idx_att ON attendance(student_id, date);
`);

if (!db.prepare('SELECT 1 FROM subjects').get()) {
  const ins = db.prepare('INSERT INTO subjects(en,kn,hi) VALUES(?,?,?)');
  [
    ['Kannada', 'ಕನ್ನಡ', 'कन्नड़'],
    ['English', 'ಇಂಗ್ಲಿಷ್', 'अंग्रेज़ी'],
    ['Hindi', 'ಹಿಂದಿ', 'हिन्दी'],
    ['Mathematics', 'ಗಣಿತ', 'गणित'],
    ['Science / EVS', 'ವಿಜ್ಞಾನ / ಪರಿಸರ ಅಧ್ಯಯನ', 'विज्ञान / पर्यावरण'],
    ['Social Science', 'ಸಮಾಜ ವಿಜ್ಞಾನ', 'सामाजिक विज्ञान'],
  ].forEach(s => ins.run(...s));
}

module.exports = db;
