'use strict';

const fs = require('fs');
const path = require('path');
const { createInitialSeed } = require('../src/store/seedData');
const { DATASTORE_SCHEMAS } = require('../src/store/catalystBridge');

function toCsv(rows, columns) {
  const esc = (val) => `"${String(val === null || val === undefined ? '' : val).replace(/"/g, '""')}"`;
  const lines = [columns.join(',')];
  for (const row of rows) {
    lines.push(columns.map((c) => esc(typeof row[c] === 'object' ? JSON.stringify(row[c]) : row[c])).join(','));
  }
  return lines.join('\n');
}

const outDir = path.join(__dirname, '..', '..', '..', 'documentation', 'database', 'catalyst-datastore-import');
fs.mkdirSync(outDir, { recursive: true });

const seed = createInitialSeed();
const tableNames = Object.keys(DATASTORE_SCHEMAS);

for (const tableName of tableNames) {
  const schema = DATASTORE_SCHEMAS[tableName];
  const rows = Array.isArray(seed[schema.stateKey]) ? seed[schema.stateKey] : [];
  fs.writeFileSync(path.join(outDir, `${tableName}.csv`), toCsv(rows, schema.columns), 'utf8');
}

console.log(`Exported ${tableNames.length} Catalyst Data Store import CSVs to ${outDir}`);
