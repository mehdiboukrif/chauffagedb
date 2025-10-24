import XLSX from 'xlsx';

const file = process.argv[2];
if (!file) {
  console.error('Usage: tsx scripts/analyze-excel.ts <file>');
  process.exit(1);
}

const workbook = XLSX.readFile(file);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false });

console.log('=== EXCEL FILE ANALYSIS ===\n');
console.log('Sheet name:', sheetName);
console.log('Total rows:', data.length);
console.log('\nHeaders:', data[0]);
console.log('\n=== ALL ROWS ===');
data.forEach((row: any, i: number) => {
  console.log(`\nRow ${i + 1}:`, JSON.stringify(row, null, 2));
});
