'use strict';

/* ===== Config ===== */
const MODES = {
  focus: { label: '집중',     minutes: 25 },
  short: { label: '짧은 휴식', minutes: 5  },
  long:  { label: '긴 휴식',  minutes: 15 },
};
const SESSIONS_BEFORE_LONG = 4;
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // ≈ 553

/* ===== State ===== */
let mode         = 'focus';
let totalSeconds = MODES.focus.minutes * 60;
let remaining    = totalSeconds;
let running      = false;
let intervalId   = null;
let sessionCount = 1;

/* ===== DOM refs ===== */
const minutesEl    = document.getElementById('minutes');
const secondsEl    = document.getElementById('seconds');
const colonEl      = document.getElementById('colon');
const ringFill     = document.getElementById('ring-fill');
const btnStart     = document.getElementById('btn-start');
const btnReset     = document.getElementById('btn-reset');
const btnSkip      = document.getElementById('btn-skip');
const iconPlay     = document.getElementById('icon-play');
const iconPause    = document.getElementById('icon-pause');
const sessionLabel = document.getElementById('session-count');
const modeBtns     = document.querySelectorAll('.mode-btn');

/* ===== Helpers ===== */
function pad(n) { return String(n).padStart(2, '0'); }

function updateDisplay() {
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  minutesEl.textContent = pad(m);
  secondsEl.textContent = pad(s);
  document.title = `${pad(m)}:${pad(s)} — Pomodoro`;

  // Progress ring: offset shrinks from full to 0 as time elapses
  const progress  = remaining / totalSeconds;        // 1 → 0
  const offset    = RING_CIRCUMFERENCE * (1 - progress);
  ringFill.style.strokeDashoffset = offset;
  ringFill.style.strokeDasharray  = RING_CIRCUMFERENCE;
}

function setRunning(state) {
  running = state;
  iconPlay.style.display  = running ? 'none'  : '';
  iconPause.style.display = running ? ''      : 'none';
  colonEl.style.animationPlayState = running ? 'running' : 'paused';
}

function switchMode(newMode) {
  mode         = newMode;
  totalSeconds = MODES[newMode].minutes * 60;
  remaining    = totalSeconds;

  // Update active tab
  modeBtns.forEach(btn => {
    const isActive = btn.dataset.mode === newMode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive);
  });

  // Swap body colour class
  document.body.className = newMode === 'focus' ? '' : `mode-${newMode}`;

  stopTimer();
  updateDisplay();
}

function stopTimer() {
  clearInterval(intervalId);
  intervalId = null;
  setRunning(false);
}

function tick() {
  if (remaining <= 0) {
    stopTimer();
    onSessionComplete();
    return;
  }
  remaining--;
  updateDisplay();
}

function onSessionComplete() {
  // Advance session
  if (mode === 'focus') {
    if (sessionCount >= SESSIONS_BEFORE_LONG) {
      sessionCount = 1;
      switchMode('long');
    } else {
      sessionCount++;
      switchMode('short');
    }
  } else {
    sessionLabel.textContent = sessionCount;
    switchMode('focus');
  }
  sessionLabel.textContent = sessionCount;

  // Browser notification (if permitted)
  if (Notification.permission === 'granted') {
    new Notification('Pomodoro Timer', {
      body: `${MODES[mode].label} 세션 시작!`,
      icon: 'https://raw.githubusercontent.com/mathieudutour/pomodoro/master/assets/icon.png',
    });
  }
}

/* ===== Event Listeners ===== */
btnStart.addEventListener('click', () => {
  if (running) {
    stopTimer();
  } else {
    if (remaining === 0) remaining = totalSeconds; // restart if finished
    intervalId = setInterval(tick, 1000);
    setRunning(true);
  }
});

btnReset.addEventListener('click', () => {
  stopTimer();
  remaining = totalSeconds;
  updateDisplay();
});

btnSkip.addEventListener('click', () => {
  stopTimer();
  onSessionComplete();
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

/* ===== Keyboard shortcuts ===== */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'BUTTON') return;
  if (e.code === 'Space') { e.preventDefault(); btnStart.click(); }
  if (e.code === 'KeyR')  { btnReset.click(); }
  if (e.code === 'KeyS')  { btnSkip.click(); }
});

/* ===== Notification permission ===== */
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

/* ===== Init ===== */
updateDisplay();
