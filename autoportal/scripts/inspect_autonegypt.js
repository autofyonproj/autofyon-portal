const fs = require('fs');
const path = require('path');

const file = path.resolve(__dirname, '../packages/standalone-erp/autonegypt-site/index.html');
const content = fs.readFileSync(file, 'utf8');

const idx = content.indexOf('function getDemoCars(');
console.log('getDemoCars index:', idx);
if (idx !== -1) {
  // Find next function definition
  const nextFuncIdx = content.indexOf('function ', idx + 30);
  console.log('Next function index:', nextFuncIdx);
  console.log(content.slice(nextFuncIdx, nextFuncIdx + 150));
}




