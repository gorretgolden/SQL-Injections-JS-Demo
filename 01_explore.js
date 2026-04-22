/**
 * 01_explore.js - Get familiar with the database first
 * Run: node 01_explore.js
 */
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('nyondo_stock.db');

console.log('='.repeat(60));
console.log('  EXPLORING NYONDO STOCK DATABASE');
console.log('='.repeat(60));

console.log('\n--- Query A: All products ---');
db.prepare('SELECT * FROM products').all().forEach(r => {
  console.log(`  [${r.id}] ${r.name.padEnd(20)}  cost=${String(r.cost_price.toLocaleString()).padStart(8)}  sell=${String(r.sell_price.toLocaleString()).padStart(8)}  stock=${r.stock}`);
});

console.log('\n--- Query B: Name and sell price only ---');
db.prepare('SELECT id, name, sell_price FROM products').all().forEach(r => {
  console.log(`  [${r.id}] ${r.name.padEnd(20)}  UGX ${r.sell_price.toLocaleString()}`);
});

console.log('\n--- Query C: Product with id = 2 ---');
const one = db.prepare('SELECT * FROM products WHERE id = 2').get();
console.log(`  Name:       ${one.name}`);
console.log(`  Cost price: UGX ${one.cost_price.toLocaleString()}`);
console.log(`  Sell price: UGX ${one.sell_price.toLocaleString()}`);
console.log(`  Stock:      ${one.stock} units`);

console.log("\n--- Query D: Products with 'pipe' in the name ---");
db.prepare("SELECT * FROM products WHERE name LIKE '%pipe%'").all()
  .forEach(r => console.log(`  [${r.id}] ${r.name}`));

console.log('\n--- Query E: Products sorted by sell price (highest first) ---');
db.prepare('SELECT name, sell_price FROM products ORDER BY sell_price DESC').all()
  .forEach(r => console.log(`  ${r.name.padEnd(20)}  UGX ${r.sell_price.toLocaleString()}`));

console.log('\n--- Query F: All users ---');
db.prepare('SELECT id, username, role FROM users').all()
  .forEach(r => console.log(`  [${r.id}] ${r.username.padEnd(10)}  role=${r.role}`));

console.log();
console.log('NOTICE: You can see all users and all products.');
console.log('Notice also that passwords are stored as plain text in the users table.');
console.log('We will fix that on Day 4. For now, note the security problem.');
console.log();
console.log("Next: run 'node 02_vulnerable.js' to see injection happen.");
db.close();
