const DAY_STARTS = 6;
const NIGHT_STARTS = 18;

export function isNight(date) {
  const hour = date.getHours();
  return hour < DAY_STARTS || hour >= NIGHT_STARTS;
}
