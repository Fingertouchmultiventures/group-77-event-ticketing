export function mergeSort(list, compare) {
  if (list.length <= 1) return [...list];
  const middle = Math.floor(list.length / 2);
  return merge(mergeSort(list.slice(0, middle), compare), mergeSort(list.slice(middle), compare), compare);
}

function merge(left, right, compare) {
  const output = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (compare(left[i], right[j]) <= 0) output.push(left[i++]);
    else output.push(right[j++]);
  }
  while (i < left.length) output.push(left[i++]);
  while (j < right.length) output.push(right[j++]);
  return output;
}

export function sortByDateSoonest(events) {
  return mergeSort(events, (a, b) => new Date(a.starts_at) - new Date(b.starts_at));
}

export function sortByLowestPrice(events) {
  return mergeSort(events, (a, b) => a.from_price - b.from_price);
}

export function sortByMostLeft(events) {
  return mergeSort(events, (a, b) => b.seats_left - a.seats_left);
}

export function searchEvents(events, query) {
  const text = query.trim().toLowerCase();
  if (!text) return [...events];
  return events.filter((event) => `${event.title} ${event.venue} ${event.city}`.toLowerCase().includes(text));
}
