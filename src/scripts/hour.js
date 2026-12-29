// The appointment: one minute, twice a day, by the clock in Lima. Everyone who
// comes sees the same second of it. Peru keeps UTC-5 all year, so 10:30 and
// 22:30 there are 3.5 hours into each half of the day in UTC.
const HALF = 43200000,
  OPENS = 12600000,
  LASTS = 60000;
// While developing, any page ending in #10:30 begins its minute when it loads.
const rehearsal =
  import.meta.env.DEV && location.hash === "#10:30"
    ? Date.now() - OPENS
    : undefined;
const since = () => (Date.now() - (rehearsal ?? 0) - OPENS + HALF) % HALF;

/** Seconds into the minute, or -1 the rest of the day. */
export const seconds = () => {
  const ms = since();
  return ms < LASTS ? ms / 1000 : -1;
};

/** The time in Lima during the minute, to the second. */
export const reading = () => {
  const s = Math.max(0, Math.floor(seconds())),
    morning = new Date().getUTCHours() === 15;
  return `${morning || rehearsal ? 10 : 22}:30:${String(s).padStart(2, "0")}`;
};

const guests = [];
let on = false,
  timer;
function look() {
  clearTimeout(timer);
  const ms = since(),
    now = ms < LASTS;
  if (now !== on) {
    on = now;
    for (const [begin, end] of guests) (on ? begin : end)();
  }
  // A laptop that slept wakes up late, so it never waits longer than this.
  timer = setTimeout(look, Math.min(20000, (on ? LASTS : HALF) - ms + 20));
}
document.addEventListener("visibilitychange", look);

/** Calls `begin` when the minute starts, or now if it already did. */
export function onHour(begin, end) {
  guests.push([begin, end]);
  if (on) begin();
  else look();
}
