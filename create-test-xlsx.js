const XLSX = require('xlsx');

const data = [
  ['brand', 'model', 'type', 'etas', 'power min', 'power max', 'price min', 'price max', 'cop', 'seer', 'scop'],
  ['Bosch', 'Compress 6000 AW', 'PAC air/eau', 168, 8, 14, 11000, 14000, 4.2, 8.0, 4.8],
  ['Viessmann', 'Vitocal 200-S', 'PAC air/eau', 172, 5, 12, 9500, 12500, 4.4, 8.2, 5.0]
];

const ws = XLSX.utils.aoa_to_sheet(data);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
XLSX.writeFile(wb, '/tmp/test-equipment.xlsx');
console.log('Excel file created successfully');
