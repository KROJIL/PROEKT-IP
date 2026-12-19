function delivery(sum, area) {
  if (sum >= 1500 || area === 2 || !sum) return 0;
  return area === 1 ? 270 : 250;
}
function hours(day, hour) {
  if (hour < 2 && (day === 0 || day === 6)) return 'Открыто до 02:00';
  if (hour < 12) return 'Откроемся в 12:00';
  return 'Открыто до ' + (day === 5 || day === 6 ? '02:00' : '00:00');
}
const normalize = s => s.toLowerCase().replaceAll('ё','е').trim();
function matches(dish, group, query) {
  return (group === 'Всё' || dish.group === group)
    && normalize(dish.name + ' ' + dish.description).includes(normalize(query));
}
function parseAmount(value) {
  const clean = value.trim();
  return /^\d{1,6}$/.test(clean) && Number(clean) > 0 ? Number(clean) : null;
}
if (typeof module !== 'undefined') module.exports = {delivery, hours, matches, parseAmount};
