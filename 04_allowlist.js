/**
 * 04_allowlist.js - DYNAMIC TABLE NAMES and ALLOWLISTS
 * Run: node 04_allowlist.js
 *
 * WHAT THIS FILE DOES:
 *   Shows the one case where ? cannot protect you:
 *   table names and column names cannot be parameterised.
 *   Shows the attack and the allowlist fix.
 */
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('nyondo_stock.db');

// ── THE PROBLEM ───────────────────────────────────────────────

console.log('='.repeat(60));
console.log('  THE PROBLEM: table names cannot use ?');
console.log('='.repeat(60));
console.log();
console.log("  You might think this is safe:");
console.log("  db.prepare('SELECT * FROM ? WHERE id = ?').get(tableName, id)");
console.log();
console.log("  But node:sqlite does NOT allow ? for table names.");
console.log("  You would get a syntax error.");
console.log();
console.log("  So developers often use a template literal instead:");
console.log("  db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(id)");
console.log("  This is VULNERABLE - tableName is still injectable.");
console.log();

// ── VULNERABLE VERSION ────────────────────────────────────────

function getReportVulnerable(tableName, userId) {
  // VULNERABLE: tableName goes straight into the query with a template literal
  const query = `SELECT * FROM ${tableName} WHERE id = ?`;
  console.log(`  [QUERY] ${query}`);
  console.log(`  [VALUE] userId=${JSON.stringify(userId)}`);
  try {
    const rows = db.prepare(query).all(userId);
    console.log(`  [ROWS RETURNED] ${rows.length}`);
    rows.forEach(r => console.log(`    -> ${JSON.stringify(r)}`));
    return rows;
  } catch (err) {
    console.log(`  [ERROR] ${err.message}`);
    return [];
  }
}

console.log('  NORMAL USE:');
console.log("  getReportVulnerable('products', 1)");
getReportVulnerable('products', 1);

console.log();
console.log('  ATTACK - inject via the table name:');
console.log("  tableName = 'users UNION SELECT id,username,password,role,0,0 FROM users--'");
getReportVulnerable('users UNION SELECT id,username,password,role,0,0 FROM users--', 1);
console.log('  RESULT: Every username and password is returned.');
console.log('  The ? on userId was useless - the attack was in the table name.');

// ── THE FIX: ALLOWLIST ────────────────────────────────────────

console.log();
console.log('='.repeat(60));
console.log('  THE FIX: allowlist validation for table names');
console.log('='.repeat(60));
console.log();

const ALLOWED_TABLES = new Set(['products', 'orders', 'suppliers']);

function getReportSafe(tableName, userId) {
  // SECURE: check against allowlist before using the table name
  if (!ALLOWED_TABLES.has(tableName)) {
    console.log(`  [BLOCKED] '${tableName}' is not an allowed table.`);
    console.log(`  [ALLOWED] ${JSON.stringify([...ALLOWED_TABLES])}`);
    return [];
  }
  const query = `SELECT * FROM ${tableName} WHERE id = ?`;
  console.log(`  [QUERY] ${query}`);
  console.log(`  [VALUE] userId=${JSON.stringify(userId)}`);
  const rows = db.prepare(query).all(userId);
  console.log(`  [ROWS RETURNED] ${rows.length}`);
  rows.forEach(r => console.log(`    -> ${JSON.stringify(r)}`));
  return rows;
}

console.log('  NORMAL USE (allowed table):');
getReportSafe('products', 1);

console.log();
console.log('  ATTACK 1 (not in allowlist):');
getReportSafe('users', 1);

console.log();
console.log('  ATTACK 2 (injection attempt):');
getReportSafe('users UNION SELECT id,username,password,role,0,0 FROM users--', 1);

console.log();
console.log('  ATTACK 3 (trying admin logs):');
getReportSafe('admin_logs', 1);

// ── SUMMARY ───────────────────────────────────────────────────

console.log();
console.log('='.repeat(60));
console.log('  RULE: ? protects VALUES. Allowlists protect IDENTIFIERS.');
console.log('='.repeat(60));
console.log();
console.log('  Values (strings, numbers, dates):   use ? placeholder');
console.log('  Identifiers (table names, columns): use allowlist + check');
console.log();
console.log('  Two lines that protect every dynamic table name:');
console.log();
console.log("  const ALLOWED = new Set(['products', 'orders', 'suppliers']);");
console.log("  if (!ALLOWED.has(tableName)) throw new Error('Table not permitted');");
console.log();
console.log("  Next: run 'node 05_validation.js' to see input validation.");
db.close();
