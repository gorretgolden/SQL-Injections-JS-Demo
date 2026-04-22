/**
 * 05_validation.js - INPUT VALIDATION AND SANITISATION
 * Run: node 05_validation.js
 *
 * WHAT THIS FILE DOES:
 *   Parameterised queries protect the DATABASE.
 *   Input validation protects the whole APPLICATION.
 *   Shows validation helpers for Nyondo Stock and tests them
 *   with valid and invalid inputs.
 */
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('nyondo_stock.db');

// ── VALIDATION HELPERS ────────────────────────────────────────

/** Ugandan phone: +256 or 0, then 7x or 3x, then 7 digits */
const isValidPhone = phone =>
  /^(\+256|0)(7[0-9]|3[0-9])\d{7}$/.test(String(phone));

/** Price must be a positive number less than 100 million */
const isValidPrice = price => {
  const p = parseFloat(price);
  return !isNaN(p) && p > 0 && p < 100_000_000;
};

/** Quantity must be a positive integer */
const isValidQuantity = qty => {
  const n = parseInt(qty, 10);
  return Number.isInteger(n) && n > 0;
};

/** Username: 3-20 chars, letters/numbers/underscore only */
const isValidUsername = username =>
  /^[a-zA-Z0-9_]{3,20}$/.test(String(username));

/** Strip characters that could cause issues in HTML or SQL display */
const sanitiseName = name =>
  String(name).trim().replace(/[<>"';]/g, '').slice(0, 100);

// ── TEST VALIDATION HELPERS ───────────────────────────────────

console.log('='.repeat(60));
console.log('  PART 1: TESTING VALIDATION HELPERS');
console.log('='.repeat(60));

// Phone validation
console.log('\n--- Phone number validation ---');
[
  ['+256771234567', true],
  ['0701234567',    true],
  ['+256311234567', true],
  ['0756123',       false],  // too short
  ['256771234567',  false],  // missing + or 0
  ['078abcd1234',   false],  // letters
  ['',              false],  // empty
].forEach(([phone, expected]) => {
  const result = isValidPhone(phone);
  const status = result === expected ? 'PASS' : 'FAIL';
  const mark   = result ? 'VALID  ' : 'INVALID';
  console.log(`  [${status}] ${phone.padEnd(20)}  -> ${mark}`);
});

// Price validation
console.log('\n--- Price validation ---');
[
  [35000,     true],
  [0.5,       true],
  [0,         false],   // zero not allowed
  [-5000,     false],   // negative
  ['abc',     false],   // not a number
  [200000000, false],   // too large
  ['35000',   true],    // string that is a valid number
].forEach(([price, expected]) => {
  const result = isValidPrice(price);
  const status = result === expected ? 'PASS' : 'FAIL';
  const mark   = result ? 'VALID  ' : 'INVALID';
  console.log(`  [${status}] ${String(price).padEnd(15)}  -> ${mark}`);
});

// Username validation
console.log('\n--- Username validation ---');
[
  ['fatuma',        true],
  ['wasswa_01',     true],
  ['ad',            false],  // too short
  ['a'.repeat(21),  false],  // too long
  ['fat uma',       false],  // space
  ["fat;uma",       false],  // semicolon injection
  ["' OR 1=1",      false],  // injection attempt
].forEach(([uname, expected]) => {
  const result = isValidUsername(uname);
  const status = result === expected ? 'PASS' : 'FAIL';
  const mark   = result ? 'VALID  ' : 'INVALID';
  console.log(`  [${status}] ${JSON.stringify(uname).padEnd(25)}  -> ${mark}`);
});

// Sanitisation
console.log('\n--- Name sanitisation ---');
[
  'Cement (bag)',
  'Iron Sheet <3m>',
  "'; DROP TABLE products; --",
  '<script>alert(1)</script>',
  'Paint "White" 5L',
].forEach(name => {
  const clean = sanitiseName(name);
  console.log(`  Input:  ${JSON.stringify(name)}`);
  console.log(`  Output: ${JSON.stringify(clean)}`);
  console.log();
});

// ── FULL VALIDATED PRODUCT REGISTRATION ──────────────────────

console.log('='.repeat(60));
console.log('  PART 2: FULL VALIDATED PRODUCT REGISTRATION');
console.log('='.repeat(60));

function registerProduct(name, costPrice, sellPrice, stock, supplierPhone) {
  const errors = [];

  if (!name || String(name).trim().length < 2)
    errors.push('Product name is required (min 2 characters)');
  if (!isValidPrice(costPrice))
    errors.push(`Invalid cost price: ${JSON.stringify(costPrice)}`);
  if (!isValidPrice(sellPrice))
    errors.push(`Invalid sell price: ${JSON.stringify(sellPrice)}`);
  if (isValidPrice(costPrice) && isValidPrice(sellPrice))
    if (parseFloat(sellPrice) <= parseFloat(costPrice))
      errors.push('Selling price must be greater than cost price');
  if (!isValidQuantity(stock))
    errors.push(`Invalid stock quantity: ${JSON.stringify(stock)}`);
  if (!isValidPhone(supplierPhone))
    errors.push(`Invalid Ugandan phone number: ${JSON.stringify(supplierPhone)}`);

  if (errors.length > 0) return { success: false, errors };

  const cleanName = sanitiseName(name);
  db.prepare(
    'INSERT INTO products (name, cost_price, sell_price, stock) VALUES (?, ?, ?, ?)'
  ).run(cleanName, parseFloat(costPrice), parseFloat(sellPrice), parseInt(stock, 10));

  return { success: true, name: cleanName };
}

[
  { label: 'Valid product',
    args: ['Roofing Nails 2kg', 6000, 9500, 200, '+256771234567'] },
  { label: 'Missing name',
    args: ['', 6000, 9500, 200, '+256771234567'] },
  { label: 'Sell price less than cost',
    args: ['Rope 10m', 5000, 3000, 50, '+256701234567'] },
  { label: 'Invalid phone',
    args: ['Glue 500ml', 3000, 5000, 100, '0756123'] },
  { label: 'Injection attempt in name (stripped by sanitiser)',
    args: ["'; DROP TABLE products;--", 100, 200, 10, '+256772345678'] },
].forEach(tc => {
  console.log(`\n  TEST: ${tc.label}`);
  const result = registerProduct(...tc.args);
  if (result.success) {
    console.log(`    [SUCCESS] Product registered: ${JSON.stringify(result.name)}`);
  } else {
    console.log('    [REJECTED] Errors:');
    result.errors.forEach(e => console.log(`      - ${e}`));
  }
});

// ── SUMMARY ───────────────────────────────────────────────────

console.log();
console.log('='.repeat(60));
console.log('  VALIDATION vs PARAMETERISED QUERIES');
console.log('='.repeat(60));
console.log();
console.log('  Parameterised queries:  protect the DATABASE from injection');
console.log('  Input validation:       protect the APPLICATION from bad data');
console.log();
console.log('  You need BOTH.');
console.log();
console.log('  Order of operations:');
console.log('  1. Validate  (reject wrong type/format)');
console.log('  2. Sanitise  (clean dangerous characters)');
console.log('  3. Parameterised query  (insert/query safely)');

db.close();
