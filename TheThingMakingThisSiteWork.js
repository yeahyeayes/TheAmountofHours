const counterEl = document.getElementById("counter");
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;


const SIX_AM_SFX_URL = "./five-nights-at-freddys-6-am.mp3";
const sixAmAudio = new Audio(SIX_AM_SFX_URL);
sixAmAudio.preload = "auto";

const AFTERIMAGE_LAYERS = [
  { offset: 10, alpha: 0.34, blur: 0 },
  { offset: 21, alpha: 0.21, blur: 0.6 },
  { offset: 33, alpha: 0.11, blur: 1.2 },
];

let showCurrentTime = false;
let lastRenderedText = "";
let lastSixAmTriggerKey = "";
let switchTimeoutId = null;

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

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatCurrentTime(parts) {
  const hour24 = parts.hour % 24;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${pad2(parts.minute)}:${pad2(parts.second)} ${period}`;
}

function buildCharSlot(char, index) {
  const slot = document.createElement("span");
  slot.className = char === " " ? "char-slot is-space" : "char-slot";
  slot.style.setProperty("--char-index", String(index));

  const displayChar = char === " " ? "\u00A0" : char;

  const glyph = document.createElement("span");
  glyph.className = "char-glyph";
  glyph.textContent = displayChar;
  slot.appendChild(glyph);

  for (const layer of AFTERIMAGE_LAYERS) {
    const ghost = document.createElement("span");
    ghost.className = "char-afterimage";
    ghost.setAttribute("aria-hidden", "true");
    ghost.textContent = displayChar;
    ghost.style.setProperty("--ghost-offset", `${layer.offset}px`);
    ghost.style.setProperty("--ghost-alpha", String(layer.alpha));
    ghost.style.setProperty("--ghost-blur", `${layer.blur}px`);
    slot.appendChild(ghost);
  }

  return slot;
}

function renderText(text, animateSwap = false) {
  if (text === lastRenderedText && !animateSwap) return;
  lastRenderedText = text;

  const fragment = document.createDocumentFragment();
  [...text].forEach((ch, idx) => {
    fragment.appendChild(buildCharSlot(ch, idx));
  });

  counterEl.replaceChildren(fragment);

  if (animateSwap) {
    counterEl.classList.remove("is-switching");
    void counterEl.offsetWidth;
    counterEl.classList.add("is-switching");
    clearTimeout(switchTimeoutId);
    switchTimeoutId = setTimeout(() => {
      counterEl.classList.remove("is-switching");
    }, 520 + text.length * 14);
  }
}

function checkSixAmTrigger(parts) {
  const dayKey = `${parts.year}-${parts.month}-${parts.day}`;
  if (parts.hour === 6 && parts.minute === 0 && lastSixAmTriggerKey !== dayKey) {
    lastSixAmTriggerKey = dayKey;
    sixAmAudio.currentTime = 0;
    sixAmAudio.play().catch(() => {
    
    });
  }
}

function updateCounter(animateSwap = false) {
  const now = new Date();
  const parts = getZonedParts(now, timeZone);
  const { year, month, day, hour } = parts;

  checkSixAmTrigger(parts);

  if (showCurrentTime) {
    renderText(formatCurrentTime(parts), animateSwap);
    return;
  }

  const totalHours = isLeapYear(year) ? 8784 : 8760;
  const yearStartUtc = Date.UTC(year, 0, 1, 0, 0, 0);
  const currentHourUtc = Date.UTC(year, month - 1, day, hour, 0, 0);
  const elapsedHours = Math.max(
    0,
    Math.min(totalHours, Math.floor((currentHourUtc - yearStartUtc) / 3600000))
  );
  const remainingHours = totalHours - elapsedHours;

  renderText(`There are ${remainingHours}/${totalHours} hours left.`, animateSwap);
}

function toggleMode() {
  showCurrentTime = !showCurrentTime;
  
  if (sixAmAudio.paused && sixAmAudio.currentTime === 0) {
    sixAmAudio.load();
  }
  updateCounter(true);
}

counterEl.addEventListener("click", toggleMode);
counterEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    toggleMode();
  }
});

let lastBobTime = performance.now();
let prevBobYByIndex = [];

function animateBob(now) {
  const dt = Math.min(0.05, (now - lastBobTime) / 1000);
  lastBobTime = now;

  const slots = counterEl.children;
  const t = now * 0.0032;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const bobY = Math.sin(t + i * 0.35) * 6;
    const prevY = prevBobYByIndex[i] ?? bobY;
    const vy = dt > 0 ? (bobY - prevY) / dt : 0;
    prevBobYByIndex[i] = bobY;

  
    const downwardBoost = Math.max(0, Math.min(1.6, 0.75 + vy * 0.035));
    slot.style.setProperty("--bob-y", `${bobY.toFixed(2)}px`);
    slot.style.setProperty("--trail-fade", downwardBoost.toFixed(2));
  }

  requestAnimationFrame(animateBob);
}

window.testSixAmSfx = () => {
  sixAmAudio.currentTime = 0;
  return sixAmAudio.play();
};

updateCounter(false);
setInterval(() => updateCounter(false), 1000);
requestAnimationFrame(animateBob);
