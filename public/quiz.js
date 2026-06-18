const quizBank = {
  Math: [
    ["If x + 7 = 15, x equals", ["6", "7", "8", "9"], 2],
    ["The value of sin 30° is", ["1/2", "1", "0", "√3/2"], 0],
    ["The roots of x² - 5x + 6 are", ["1, 6", "2, 3", "-2, -3", "3, 5"], 1],
    ["The distance between (0,0) and (3,4) is", ["3", "4", "5", "7"], 2],
    ["The median of 2, 4, 6, 8, 10 is", ["4", "5", "6", "8"], 2]
  ],
  Science: [
    ["The SI unit of electric current is", ["Volt", "Ampere", "Ohm", "Watt"], 1],
    ["Photosynthesis releases", ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"], 1],
    ["The pH of a neutral solution is", ["0", "7", "10", "14"], 1],
    ["The focal length of a plane mirror is", ["Zero", "Infinite", "Positive", "Negative"], 1],
    ["Which metal is liquid at room temperature?", ["Iron", "Mercury", "Copper", "Aluminium"], 1]
  ],
  English: [
    ["Choose the correct synonym of 'brave'.", ["Timid", "Courageous", "Careless", "Silent"], 1],
    ["Identify the tense: 'She has finished her work.'", ["Simple past", "Present perfect", "Future", "Past perfect"], 1],
    ["The passive voice of 'They play cricket' is", ["Cricket is played by them", "Cricket was played", "They are played", "Cricket played them"], 0],
    ["Choose the correct article: '__ apple a day...'", ["A", "An", "The", "No article"], 1],
    ["A group of lines in a poem is called a", ["Scene", "Stanza", "Chapter", "Phrase"], 1]
  ],
  "Social Science": [
    ["Who wrote 'Hind Swaraj'?", ["Mahatma Gandhi", "Jawaharlal Nehru", "B. R. Ambedkar", "Subhas Bose"], 0],
    ["Power sharing is important in a democracy because it", ["Reduces conflict", "Ends elections", "Removes rights", "Stops debate"], 0],
    ["The main source of credit in rural India is often", ["Banks", "Moneylenders", "Stock markets", "Exports"], 1],
    ["Which soil is ideal for cotton?", ["Alluvial", "Black", "Laterite", "Desert"], 1],
    ["The Chipko movement was related to", ["Forest conservation", "Mining", "Railways", "Textiles"], 0]
  ],
  Hindi: [
    ["'नर' का स्त्रीलिंग है", ["नारी", "नरिका", "नरनी", "नरता"], 0],
    ["'कमल' शब्द का पर्यायवाची है", ["नीर", "पंकज", "तरु", "मेघ"], 1],
    ["'जो कभी न मरे' के लिए एक शब्द है", ["अमर", "अजय", "अज्ञात", "अनंत"], 0],
    ["'विद्यार्थी' में समास है", ["द्वंद्व", "तत्पुरुष", "बहुव्रीहि", "अव्ययीभाव"], 1],
    ["'सूरदास' किस काल के कवि माने जाते हैं?", ["रीतिकाल", "भक्तिकाल", "आधुनिक काल", "आदिकाल"], 1]
  ]
};

let state = {
  subject: "Math",
  index: 0,
  score: 0,
  answered: false
};

document.addEventListener("DOMContentLoaded", () => {
  const subject = document.querySelector("#quiz-subject");
  if (!subject) return;
  subject.innerHTML = Object.keys(quizBank).map(name => `<option>${name}</option>`).join("");
  subject.addEventListener("change", () => startQuiz(subject.value));
  document.querySelector("#next-question").addEventListener("click", nextQuestion);
  document.querySelector("#save-score").addEventListener("click", saveScore);
  startQuiz(subject.value);
  loadLeaderboard();
});

function startQuiz(subject) {
  state = { subject, index: 0, score: 0, answered: false };
  renderQuestion();
}

function renderQuestion() {
  const questions = quizBank[state.subject];
  const [question, choices] = questions[state.index];
  document.querySelector("#quiz-question").textContent = question;
  document.querySelector("#quiz-position").textContent = `Question ${state.index + 1} of ${questions.length}`;
  document.querySelector("#quiz-score").textContent = `${state.score}/${questions.length}`;
  document.querySelector("#quiz-feedback").textContent = "";
  document.querySelector("#quiz-progress span").style.width = `${(state.index / questions.length) * 100}%`;
  document.querySelector("#next-question").disabled = true;

  const list = document.querySelector("#quiz-choices");
  list.innerHTML = choices.map((choice, index) => `
    <button class="choice" type="button" data-index="${index}">${choice}</button>
  `).join("");
  list.querySelectorAll(".choice").forEach(button => button.addEventListener("click", answer));
}

function answer(event) {
  if (state.answered) return;
  state.answered = true;
  const questions = quizBank[state.subject];
  const correct = questions[state.index][2];
  const selected = Number(event.currentTarget.dataset.index);
  if (selected === correct) state.score += 1;

  document.querySelectorAll(".choice").forEach(button => {
    const index = Number(button.dataset.index);
    button.classList.toggle("correct", index === correct);
    button.classList.toggle("incorrect", index === selected && selected !== correct);
  });

  document.querySelector("#quiz-feedback").textContent = selected === correct ? "Correct answer." : "Not quite. The correct answer is highlighted.";
  document.querySelector("#quiz-score").textContent = `${state.score}/${questions.length}`;
  document.querySelector("#quiz-progress span").style.width = `${((state.index + 1) / questions.length) * 100}%`;
  document.querySelector("#next-question").disabled = false;
}

function nextQuestion() {
  const questions = quizBank[state.subject];
  if (state.index < questions.length - 1) {
    state.index += 1;
    state.answered = false;
    renderQuestion();
    return;
  }
  document.querySelector("#quiz-feedback").textContent = `Quiz complete. Final score: ${state.score}/${questions.length}.`;
  document.querySelector("#save-score").hidden = false;
  document.querySelector("#next-question").disabled = true;
}

async function saveScore() {
  const name = document.querySelector("#student-name").value.trim() || "Student";
  const total = quizBank[state.subject].length;
  await api.post("/api/quiz-results", { name, subject: state.subject, score: state.score, total });
  document.querySelector("#quiz-feedback").textContent = "Score saved to leaderboard.";
  document.querySelector("#save-score").hidden = true;
  loadLeaderboard();
}

async function loadLeaderboard() {
  const board = document.querySelector("#leaderboard");
  if (!board) return;
  const stats = await api.get("/api/stats");
  board.innerHTML = stats.leaderboard.length
    ? stats.leaderboard.map(item => `<li>${item.name} · ${item.subject} · ${item.score}/${item.total}</li>`).join("")
    : "<li>No scores yet. Be the first to finish a quiz.</li>";
}
