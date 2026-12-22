const DAY_STARTS = 6;
const NIGHT_STARTS = 18;
const CHANGE_SECONDS = 60;
const STEPS = 16;

export function nightAmount(date) {
  const hour = date.getHours();
  const night = hour < DAY_STARTS || hour >= NIGHT_STARTS;
  const changing = hour === DAY_STARTS || hour === NIGHT_STARTS;
  const seconds = date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000;
  const step = Math.floor(seconds / CHANGE_SECONDS * STEPS);
  const progress = changing ? Math.min(step / STEPS, 1) : 1;
  return night ? progress : 1 - progress;
}
