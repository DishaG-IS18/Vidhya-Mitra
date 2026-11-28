'use strict';
// Usage: npm run add-teacher -- "Name" username password
const bcrypt = require('bcryptjs');
const db = require('./db');
const [name, username, password] = process.argv.slice(2);
if (!name || !username || !password || password.length < 6) {
  console.log('Usage: npm run add-teacher -- "Full Name" username password(6+ chars)');
  process.exit(1);
}
try {
  db.prepare("INSERT INTO users(name,username,password_hash,role) VALUES(?,?,?,'teacher')")
    .run(name, username.toLowerCase(), bcrypt.hashSync(password, 10));
  console.log('Teacher created:', username);
} catch { console.log('Username already exists'); process.exit(1); }
