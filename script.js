const tableSelector = document.getElementById("table-selector");
const questionCountInput = document.getElementById("question-count");
const questionCountDisplay = document.getElementById("question-count-display");
const timeLimitInput = document.getElementById("time-limit");
const timeLimitDisplay = document.getElementById("time-limit-display");
const startButton = document.getElementById("start");
const resetButton = document.getElementById("reset");
const factorA = document.getElementById("factor-a");
const factorB = document.getElementById("factor-b");
const answerInput = document.getElementById("answer");
const submitButton = document.getElementById("submit");
const feedback = document.getElementById("feedback");
const scoreEl = document.getElementById("score");
const progressEl = document.getElementById("progress");
const bestStreakEl = document.getElementById("best-streak");
const streakEl = document.getElementById("streak");
const accuracyEl = document.getElementById("accuracy");
const timerEl = document.getElementById("timer");
const timeLeftEl = document.getElementById("time-left");
const modeChip = document.getElementById("mode-chip");
const logEl = document.getElementById("log");
const clearLogButton = document.getElementById("clear-log");
const keypad = document.getElementById("keypad");

const KEYPAD_LAYOUT = ["7", "8", "9", "⌫", "クリア", "4", "5", "6", "±", "00", "1", "2", "3", "★", "→", "0"];

const state = {
  activeTables: new Set([2, 3, 4, 5, 6, 7, 8, 9]),
  totalQuestions: 10,
  current: null,
  asked: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  score: 0,
  timerId: null,
  timeLimit: 0,
  timeLeft: Infinity,
  startedAt: null,
};

function initTableSelector() {
  const fragment = document.createDocumentFragment();
  for (let i = 1; i <= 9; i += 1) {
    const btn = document.createElement("button");
    btn.className = "table-btn";
    btn.textContent = `${i}の段`;
    if (state.activeTables.has(i)) btn.classList.add("active");
    btn.addEventListener("click", () => toggleTable(i, btn));
    fragment.appendChild(btn);
  }
  tableSelector.appendChild(fragment);
}

function toggleTable(num, element) {
  if (state.activeTables.has(num)) {
    state.activeTables.delete(num);
    element.classList.remove("active");
  } else {
    state.activeTables.add(num);
    element.classList.add("active");
  }
}

function updateDisplays() {
  questionCountDisplay.textContent = `${questionCountInput.value}問`;
  const limit = Number(timeLimitInput.value);
  timeLimitDisplay.textContent = limit === 0 ? "タイマーなし" : `${limit}秒`;
  timeLeftEl.textContent = limit === 0 ? "∞" : `${limit} 秒`;
}

function renderKeypad() {
  KEYPAD_LAYOUT.forEach((key) => {
    const btn = document.createElement("button");
    btn.className = "key";
    if (["★", "→"].includes(key)) btn.classList.add("accent");
    btn.textContent = key;
    btn.addEventListener("click", () => handleKeypad(key));
    keypad.appendChild(btn);
  });
}

function handleKeypad(key) {
  const actions = {
    "⌫": () => {
      answerInput.value = answerInput.value.slice(0, -1);
    },
    "クリア": () => {
      answerInput.value = "";
    },
    "±": () => {
      if (!answerInput.value) return;
      if (answerInput.value.startsWith("-")) {
        answerInput.value = answerInput.value.slice(1);
      } else {
        answerInput.value = `-${answerInput.value}`;
      }
    },
    "★": () => {
      answerInput.value = String(state.current?.product ?? "");
    },
    "→": () => {
      submitAnswer();
    },
  };

  if (actions[key]) {
    actions[key]();
  } else {
    answerInput.value += key;
  }
  answerInput.focus();
}

function createQuestion() {
  const tables = Array.from(state.activeTables);
  const base = tables.length ? tables : [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const a = base[Math.floor(Math.random() * base.length)];
  const b = Math.floor(Math.random() * 9) + 1;
  const product = a * b;
  state.current = { a, b, product };
  factorA.textContent = a;
  factorB.textContent = b;
  feedback.textContent = `${a}の段ミッション！`;
  feedback.className = "feedback";
  answerInput.value = "";
  answerInput.focus();
  streakEl.textContent = `COMBO x${state.streak}`;
}

function updateStats() {
  progressEl.textContent = `${state.asked} / ${state.totalQuestions} 問`;
  scoreEl.textContent = state.score;
  bestStreakEl.textContent = state.bestStreak;
  const total = state.asked === 0 ? 0 : Math.round((state.correct / state.asked) * 100);
  accuracyEl.textContent = `${total}%`;
}

function logResult({ correct, text }) {
  const entry = document.createElement("div");
  entry.className = `log__entry ${correct ? "good" : "bad"}`;

  const description = document.createElement("p");
  description.className = "log__text";
  description.textContent = text;

  const tag = document.createElement("span");
  tag.className = `log__tag ${correct ? "good" : "bad"}`;
  tag.textContent = correct ? "OK" : "MISS";

  entry.appendChild(description);
  entry.appendChild(tag);
  logEl.prepend(entry);

  while (logEl.children.length > 20) {
    logEl.removeChild(logEl.lastChild);
  }
}

function startMission() {
  state.totalQuestions = Number(questionCountInput.value);
  state.timeLimit = Number(timeLimitInput.value);
  state.asked = 0;
  state.correct = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.score = 0;
  state.timeLeft = state.timeLimit || Infinity;
  state.startedAt = Date.now();

  modeChip.textContent = state.timeLimit ? "タイムアタック" : "ウォームアップ";
  timerEl.textContent = "00:00";
  timeLeftEl.textContent = state.timeLimit ? `${state.timeLimit} 秒` : "∞";
  feedback.textContent = "準備完了！答えを入力しよう。";
  feedback.className = "feedback";
  createQuestion();
  updateStats();
  stopTimer();
  if (state.timeLimit) startTimer();
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  state.timerId = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      timeLeftEl.textContent = "0 秒";
      endMission(true);
      return;
    }
    timeLeftEl.textContent = `${state.timeLeft} 秒`;
    const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
    timerEl.textContent = formatTime(elapsed);
  }, 1000);
}

function endMission(timeOut = false) {
  stopTimer();
  feedback.textContent = timeOut ? "時間切れ！おつかれさま" : "クリア！ナイスファイト";
  feedback.className = `feedback ${timeOut ? "bad" : "good"}`;
  logResult({
    correct: !timeOut,
    text: timeOut
      ? "時間切れになったよ。次は少ない問題数からチャレンジ！"
      : `全${state.totalQuestions}問クリア！スコア ${state.score}`,
  });
}

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function submitAnswer() {
  if (!state.current) return;
  const value = Number(answerInput.value);
  const isCorrect = value === state.current.product;
  state.asked += 1;

  if (isCorrect) {
    state.correct += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.score += 100 + state.streak * 10;
    feedback.textContent = `${state.streak}コンボ！正解！`;
    feedback.className = "feedback good";
    logResult({
      correct: true,
      text: `${state.current.a}×${state.current.b} = ${state.current.product} 正解！ (+${100 +
        state.streak * 10}pt)`,
    });
  } else {
    state.streak = 0;
    state.score = Math.max(0, state.score - 20);
    feedback.textContent = `ざんねん！正解は ${state.current.product}`;
    feedback.className = "feedback bad";
    logResult({
      correct: false,
      text: `${state.current.a}×${state.current.b} → ${value || "?"} / 正解 ${state.current.product}`,
    });
  }

  updateStats();

  if (state.asked >= state.totalQuestions || state.timeLeft <= 0) {
    endMission(state.timeLeft <= 0);
    return;
  }

  createQuestion();
}

function clearLog() {
  logEl.innerHTML = "";
}

function resetSettings() {
  state.activeTables = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
  tableSelector.querySelectorAll(".table-btn").forEach((btn, idx) => {
    const num = idx + 1;
    if (state.activeTables.has(num)) btn.classList.add("active");
    else btn.classList.remove("active");
  });
  questionCountInput.value = 10;
  timeLimitInput.value = 0;
  updateDisplays();
  feedback.textContent = "設定をリセットしたよ。好きな段を選んでね。";
  feedback.className = "feedback";
}

function bindEvents() {
  questionCountInput.addEventListener("input", updateDisplays);
  timeLimitInput.addEventListener("input", updateDisplays);
  startButton.addEventListener("click", startMission);
  submitButton.addEventListener("click", submitAnswer);
  resetButton.addEventListener("click", resetSettings);
  clearLogButton.addEventListener("click", clearLog);
  answerInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitAnswer();
  });
}

function init() {
  initTableSelector();
  renderKeypad();
  updateDisplays();
  createQuestion();
  updateStats();
  bindEvents();
  feedback.textContent = "ミッションを設定してスタート！";
}

init();
