const size = 100000;
const array = [];
const map = new Map();
for (let i = 0; i < size; i++) {
  const ref = `G77-${i}`;
  const item = { ref, qty: 2 };
  array.push(item);
  map.set(ref, item);
}
const target = `G77-${size - 1}`;
const arrayStart = performance.now();
const foundArray = array.find((item) => item.ref === target);
const arrayTime = performance.now() - arrayStart;
const mapStart = performance.now();
const foundMap = map.get(target);
const mapTime = performance.now() - mapStart;
console.log(`Array.find: ${arrayTime.toFixed(3)} ms, found: ${!!foundArray}`);
console.log(`Map.get: ${mapTime.toFixed(3)} ms, found: ${!!foundMap}`);
