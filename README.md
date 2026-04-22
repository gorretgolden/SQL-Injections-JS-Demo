# Nyondo Stock - SQL Injection Demo (JavaScript)
## Refactory Academy | Application Security | Day 2 - JavaScript Track

---

## Requirements

- Node.js 22 or higher
- No npm install needed - uses Node's built-in sqlite module

---

## Quick Start

```bash
node setup.js          # create the database
node 01_explore.js     # explore the data first
node 02_vulnerable.js  # run the attacks - watch [QUERY] each time
node 03_secure.js      # same attacks all fail
node 04_allowlist.js   # dynamic table names
node 05_validation.js  # input validation
```

Or use npm scripts:
```bash
npm run setup
npm run vulnerable
npm run secure
```

---

## File Order

| File | What it does |
|------|-------------|
| `setup.js` | Creates nyondo_stock.db with products and users |
| `01_explore.js` | Basic SELECT queries - learn before attacking |
| `02_vulnerable.js` | 5 injection attacks with full output |
| `03_secure.js` | Same 5 attacks fail against parameterised queries |
| `04_allowlist.js` | Dynamic table names - when ? is not enough |
| `05_validation.js` | Full input validation helpers |

---

## The 5 Attacks in 02_vulnerable.js

| Attack | Payload | What happens |
|--------|---------|--------------|
| 1 | `' OR 1=1--` | Returns ALL products including cost prices |
| 2 | `admin'--` as username | Logs in as admin with any password |
| 3 | `' OR '1'='1` as both fields | Always-true login returns admin |
| 4 | `' UNION SELECT id,username,password,role,0 FROM users--` | Product search returns user passwords |
| 5 | `' UNION SELECT 1,sqlite_version(),'x','x',0--` | Returns database version |

---

## Key Points for Class

- Template literals in SQL are just as dangerous as Python f-strings
- `db.prepare('SELECT ... WHERE name = ?').all(value)` sends structure and value separately
- `?` cannot protect table names - use a Set allowlist instead
- Validation and parameterised queries solve different problems - you need both

---

*Refactory Academy - Application Security Module - Day 2 - JavaScript Track*
