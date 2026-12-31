const counterEl = document.getElementById("counter");
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function getZonedParts(date, tz) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  return map;
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function updateCounter() {
  const now = new Date();
  const { year, month, day, hour } = getZonedParts(now, timeZone);

  const totalHours = isLeapYear(year) ? 8784 : 8760;
  const yearStartUtc = Date.UTC(year, 0, 1, 0, 0, 0);
  const currentHourUtc = Date.UTC(year, month - 1, day, hour, 0, 0);
  const elapsedHours = Math.max(
    0,
    Math.min(totalHours, Math.floor((currentHourUtc - yearStartUtc) / 3600000))
  );
  const remainingHours = totalHours - elapsedHours;

  counterEl.textContent = `There are ${remainingHours}/${totalHours} hours left.`;
}

updateCounter();
setInterval(updateCounter, 1000);
