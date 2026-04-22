/**
 * 03_secure.js - THE SECURE VERSION
 * Run: node 03_secure.js
 *
 * WHAT THIS FILE DOES:
 *   Rewrites both vulnerable functions using parameterised queries.
 *   Then runs the EXACT SAME five attacks from 02_vulnerable.js.
 *   Every attack returns nothing - the database is protected.
 *
 *   KEY DIFFERENCE:
 *   Vulnerable:  `SELECT ... WHERE name LIKE '%${name}%'`
 *   Secure:       db.prepare('SELECT ... WHERE name LIKE ?').all(`%${name}%`)
 */
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('nyondo_stock.db');

// ── SECURE FUNCTIONS ──────────────────────────────────────────

function searchProductSafe(name) {
  // SECURE: ? placeholder - structure and value sent separately
  const query = 'SELECT id, name, cost_price, sell_price, stock FROM products WHERE name LIKE ?';
  const value = `%${name}%`;
  console.log(`\n  [QUERY STRUCTURE] ${query}`);
  console.log(`  [VALUE SENT]      ${JSON.stringify(value)}`);
  const rows = db.prepare(query).all(value);
  console.log(`  [ROWS RETURNED]   ${rows.length}`);
  rows.forEach(r => {
    console.log(`    -> ${r.name.padEnd(20)}  sell=${r.sell_price.toLocaleString()}`);
  });
  return rows;
}

function loginSafe(username, password) {
  // SECURE: query only by username, compare password in JavaScript
  const query = 'SELECT id, username, password, role FROM users WHERE username = ?';
  console.log(`\n  [QUERY STRUCTURE] ${query}`);
  console.log(`  [VALUE SENT]      ${JSON.stringify(username)}`);
  const row = db.prepare(query).get(username);
  if (!row) {
    console.log('  [LOGIN FAILED] Username not found.');
    return null;
  }
  // Compare password in JS, not in SQL
  if (row.password === password) {
    console.log(`  [LOGIN SUCCESS] Logged in as: ${row.username} | role: ${row.role}`);
    return row;
  }
  console.log('  [LOGIN FAILED] Wrong password.');
  return null;
}

// ── NORMAL USE ────────────────────────────────────────────────

console.log('='.repeat(60));
console.log('  PART 1: NORMAL USE (still works correctly)');
console.log('='.repeat(60));

console.log("\n>> Searching for 'cement':");
searchProductSafe('cement');

console.log('\n>> Logging in as fatuma with correct password:');
loginSafe('fatuma', 'pass456');

console.log('\n>> Logging in with wrong password:');
loginSafe('fatuma', 'wrongpassword');

// ── SAME ATTACKS - now they all fail ─────────────────────────

console.log();
console.log('='.repeat(60));
console.log('  PART 2: THE SAME ATTACKS - NOW THEY FAIL');
console.log('  Watch [ROWS RETURNED] and [LOGIN] for each attack.');
console.log('='.repeat(60));

console.log();
console.log('-'.repeat(60));
console.log("ATTACK 1: ' OR 1=1--  (dump all products)");
searchProductSafe("' OR 1=1--");
console.log("  RESULT: 0 rows. Searched for a product literally named");
console.log("  %' OR 1=1--%  - nothing matches. Attack failed.");

console.log();
console.log('-'.repeat(60));
console.log("ATTACK 2: Login bypass with admin'--");
loginSafe("admin'--", 'anything_at_all');
console.log("  RESULT: Username 'admin'--' does not exist.");
console.log("  The -- never became SQL. It was a string. Attack failed.");

console.log();
console.log('-'.repeat(60));
console.log("ATTACK 3: Always-true login with ' OR '1'='1");
loginSafe("' OR '1'='1", "' OR '1'='1");
console.log("  RESULT: No user named that exists. Attack failed.");
console.log("  The OR clause never reached the database as SQL.");

console.log();
console.log('-'.repeat(60));
console.log("ATTACK 4: UNION attack to steal user data");
searchProductSafe("' UNION SELECT id, username, password, role, 0 FROM users--");
console.log("  RESULT: 0 rows. UNION is just a search string, not SQL.");
console.log("  Searched for a product with that exact name. Finds nothing.");

console.log();
console.log('-'.repeat(60));
console.log("ATTACK 5: Database fingerprinting");
searchProductSafe("' UNION SELECT 1, sqlite_version(), 'x', 'x', 0--");
console.log("  RESULT: 0 rows. sqlite_version() was never executed.");
console.log("  Treated as a literal search string. Attack failed.");

// ── WHY IT WORKS ─────────────────────────────────────────────

console.log();
console.log('='.repeat(60));
console.log('  WHY PARAMETERISED QUERIES WORK');
console.log('='.repeat(60));
console.log();
console.log('  With template literals (VULNERABLE):');
console.log("  JS builds ONE string: SELECT ... WHERE name LIKE '%' OR 1=1--%'");
console.log("  The database gets it and executes the attacker's SQL.");
console.log();
console.log('  With ? placeholders (SECURE):');
console.log('  The database receives TWO separate things:');
console.log("    1. Query structure:  SELECT ... WHERE name LIKE ?");
console.log("    2. Value:            %' OR 1=1--%");
console.log();
console.log("  The structure is compiled first - it is fixed and cannot change.");
console.log("  The value is slotted in as pure data, never interpreted as SQL.");
console.log("  The attacker's SQL syntax is just text. Attack fails completely.");
console.log();
console.log("  Next: run 'node 04_allowlist.js' for dynamic table names.");
db.close();
