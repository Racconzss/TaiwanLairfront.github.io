/* ==========================================================================
   IT 3203 Quiz Script (quiz.js)
   - Timer starts when the user interacts with Question 1
   - Floating timer fades in on scroll down and fades out near the top
   - When the 10-minute timer stops at 00:00, the screen turns red and
     automatically submits/grades whatever questions are already completed
   - Tracks elapsed time, Pass/Fail, points per question, user answer, and
     correct answer
   ========================================================================== */

const TOTAL_TIME_SECONDS = 10 * 60; // 10 minutes
const PASSING_SCORE = 7; // 7 out of 10 (70%)

let remainingSeconds = TOTAL_TIME_SECONDS;
let elapsedSeconds = 0;
let timerIntervalId = null;
let timerStarted = false;
let quizSubmitted = false;

// Format seconds into MM:SS
function formatDuration(totalSecs) {
    const safeSecs = Math.max(0, Math.floor(totalSecs));
    const mins = Math.floor(safeSecs / 60);
    const secs = safeSecs % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Refresh both the main timer and floating scroll timer displays
function updateTimerDisplay() {
    const formatted = formatDuration(remainingSeconds);
    const timerDisplay = document.getElementById("timer-display");
    const floatingDisplay = document.getElementById("floating-timer-display");
    const timerBar = document.getElementById("quiz-timer-bar");
    const floatingTimer = document.getElementById("floating-timer");
    const isWarning = timerStarted && remainingSeconds <= 60;

    if (timerDisplay) {
        timerDisplay.textContent = formatted;
    }

    if (floatingDisplay) {
        floatingDisplay.textContent = formatted;
    }

    if (timerBar) {
        timerBar.classList.toggle("timer-warning", isWarning);
    }

    if (floatingTimer) {
        floatingTimer.classList.toggle("timer-warning", isWarning);
    }

    // When timer hits 00:00, turn the screen red and auto-submit completed answers
    if (remainingSeconds <= 0) {
        stopTimer();
        document.body.classList.add("time-expired-alert");
        if (!quizSubmitted) {
            gradeQuiz({ autoSubmitted: true });
        }
    }
}

// Fade floating timer in when scrolled past the main timer bar; fade out near top
function syncFloatingTimerVisibility() {
    const floatingTimer = document.getElementById("floating-timer");
    const timerBar = document.getElementById("quiz-timer-bar");

    if (!floatingTimer) {
        return;
    }

    if (window.scrollY <= 80 || quizSubmitted) {
        floatingTimer.classList.remove("is-visible");
        return;
    }

    if (timerBar) {
        const barRect = timerBar.getBoundingClientRect();
        const passedMainTimer = barRect.bottom < 0;
        floatingTimer.classList.toggle("is-visible", passedMainTimer);
    } else {
        floatingTimer.classList.toggle("is-visible", window.scrollY > 220);
    }
}

// Start the 10-minute countdown once (triggered on Question 1 interaction)
function startTimerOnFirstQuestion() {
    if (timerStarted || quizSubmitted) {
        return;
    }

    timerStarted = true;
    updateTimerDisplay();

    timerIntervalId = setInterval(() => {
        if (quizSubmitted) {
            stopTimer();
            return;
        }
        remainingSeconds -= 1;
        elapsedSeconds += 1;
        updateTimerDisplay();
    }, 1000);
}

// Stop countdown interval
function stopTimer() {
    if (timerIntervalId !== null) {
        clearInterval(timerIntervalId);
        timerIntervalId = null;
    }
}

// Reset timer back to 10:00, remove red screen alert, and wait for Q1 again
function resetTimerState() {
    stopTimer();
    remainingSeconds = TOTAL_TIME_SECONDS;
    elapsedSeconds = 0;
    timerStarted = false;
    quizSubmitted = false;
    document.body.classList.remove("time-expired-alert");
    updateTimerDisplay();
    syncFloatingTimerVisibility();
}

// Clean text before comparing fill-in-the-blank answers
function normalizeText(value) {
    return value.trim().toLowerCase().replace(/\s+/g, " ");
}

// Score a single radio question (1 pt)
function evaluateRadioQuestion(qNumber, promptText, correctLabel) {
    const selected = document.querySelector(`input[name="q${qNumber}"]:checked`);
    const userAnswer = selected ? selected.parentElement.textContent.trim() : "Not answered";
    const isCorrect = Boolean(selected && selected.value === "correct");

    return {
        number: qNumber,
        prompt: promptText,
        userAnswer,
        correctAnswer: correctLabel,
        pointsEarned: isCorrect ? 1 : 0,
        maxPoints: 1,
        isCorrect
    };
}

// Score a fill-in-the-blank question (1 pt)
function evaluateBlankQuestion(inputId, qNumber, promptText, acceptedAnswers, displayAnswer) {
    const inputEl = document.getElementById(inputId);
    const rawValue = inputEl ? inputEl.value : "";
    const normalizedInput = normalizeText(rawValue);
    const isCorrect = normalizedInput.length > 0 && acceptedAnswers.includes(normalizedInput);

    return {
        number: qNumber,
        prompt: promptText,
        userAnswer: rawValue.trim() !== "" ? rawValue.trim() : "Not answered",
        correctAnswer: displayAnswer,
        pointsEarned: isCorrect ? 1 : 0,
        maxPoints: 1,
        isCorrect
    };
}

// Score a multi-select checkbox question (1 pt for exact match)
function evaluateMultiSelectQuestion(checkboxName, qNumber, promptText, displayAnswer) {
    const checkboxes = Array.from(document.querySelectorAll(`input[name="${checkboxName}"]`));
    const checkedBoxes = checkboxes.filter((box) => box.checked);

    const userAnswer =
        checkedBoxes.length > 0
            ? checkedBoxes.map((box) => box.parentElement.textContent.trim()).join(", ")
            : "Not answered";

    const totalCorrectOptions = checkboxes.filter((box) => box.value === "correct").length;
    const checkedCorrectCount = checkedBoxes.filter((box) => box.value === "correct").length;
    const checkedWrongCount = checkedBoxes.filter((box) => box.value !== "correct").length;

    const isCorrect = checkedWrongCount === 0 && checkedCorrectCount === totalCorrectOptions;

    return {
        number: qNumber,
        prompt: promptText,
        userAnswer,
        correctAnswer: displayAnswer,
        pointsEarned: isCorrect ? 1 : 0,
        maxPoints: 1,
        isCorrect
    };
}

// Make sure all 10 questions have an entry before manual submit
function hasUnansweredQuestions() {
    for (let i = 1; i <= 5; i++) {
        if (!document.querySelector(`input[name="q${i}"]:checked`)) {
            return true;
        }
    }

    const q6Val = normalizeText(document.getElementById("q6-input")?.value || "");
    const q7Val = normalizeText(document.getElementById("q7-input")?.value || "");
    if (!q6Val || !q7Val) {
        return true;
    }

    if (document.querySelectorAll('input[name="q8"]:checked').length === 0) {
        return true;
    }

    if (!document.querySelector('input[name="q9"]:checked')) {
        return true;
    }

    if (!document.querySelector('input[name="q10"]:checked')) {
        return true;
    }

    return false;
}

// Escape special characters for safe HTML output
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Grade quiz, show Pass/Fail, elapsed time, and per-question results
function gradeQuiz(options = { autoSubmitted: false }) {
    const autoSubmitted = Boolean(options && options.autoSubmitted);

    if (!autoSubmitted && hasUnansweredQuestions()) {
        alert("Please answer all 10 questions before submitting.");
        return;
    }

    stopTimer();
    quizSubmitted = true;
    syncFloatingTimerVisibility();

    const finalElapsed = Math.min(TOTAL_TIME_SECONDS, elapsedSeconds);
    const formattedElapsed = formatDuration(finalElapsed);

    const results = [
        evaluateRadioQuestion(1, "Requests handled per second", "Throughput"),
        evaluateRadioQuestion(2, "Typical bare-metal daily CPU use", "5% to 15%"),
        evaluateRadioQuestion(3, "Software layer running virtual machines", "Hypervisor"),
        evaluateRadioQuestion(4, "Scales CPU speed and voltage to save power", "Dynamic Voltage/Frequency Scaling (DVFS)"),
        evaluateRadioQuestion(5, "Shares host OS kernel in isolated units", "Containerization"),
        evaluateBlankQuestion(
            "q6-input",
            6,
            "Fill in the blank: Response-time or uptime agreement",
            ["sla", "service level agreement", "service-level agreement"],
            "Service Level Agreement (SLA)"
        ),
        evaluateBlankQuestion(
            "q7-input",
            7,
            "Fill in the blank: Decentralized P2P lookup table",
            ["dht", "distributed hash table"],
            "Distributed Hash Table (DHT)"
        ),
        evaluateMultiSelectQuestion(
            "q8",
            8,
            "Multi-select: Modern server/hosting models",
            "Cloud Virtual Machines (IaaS), Containers & Serverless, Low-Power Commodity Servers"
        ),
        evaluateRadioQuestion(9, "Pins used on Arduino/IoT web nodes", "General Purpose Input/Output (GPIO)"),
        evaluateRadioQuestion(10, "Risk of cutting server power too far", "Breaking SLA speed/response targets")
    ];

    const totalScore = results.reduce((sum, item) => sum + item.pointsEarned, 0);
    const maxTotal = results.length;
    const percentage = Math.round((totalScore / maxTotal) * 100);
    const passed = totalScore >= PASSING_SCORE;

    const resultsBox = document.getElementById("results-box");
    const submitBtn = document.getElementById("submit-quiz-btn");
    if (submitBtn) {
        submitBtn.disabled = true;
    }

    const breakdownHtml = results
        .map((item) => {
            const statusClass = item.isCorrect ? "item-correct" : "item-incorrect";
            const statusLabel = item.isCorrect ? "✓ Correct" : "✕ Incorrect";
            return `
                <li class="breakdown-item ${statusClass}">
                    <div><strong>Q${item.number}:</strong> ${escapeHtml(item.prompt)}</div>
                    <div><strong>Result:</strong> ${statusLabel} (${item.pointsEarned}/${item.maxPoints} pt)</div>
                    <div><strong>Your Answer:</strong> ${escapeHtml(item.userAnswer)}</div>
                    <div><strong>Correct Answer:</strong> ${escapeHtml(item.correctAnswer)}</div>
                </li>
            `;
        })
        .join("");

    const passFailBadge = passed
        ? `<span class="status-badge status-pass"><span class="status-icon">✓</span> PASS</span>`
        : `<span class="status-badge status-fail"><span class="status-icon">✕</span> FAIL</span>`;

    const timeoutNote = autoSubmitted
        ? `<p style="color: #842029;"><strong>Time Expired (00:00):</strong> The timer stopped and submitted your completed answers automatically.</p>`
        : "";

    resultsBox.style.display = "block";
    resultsBox.style.backgroundColor = passed ? "#eef7f2" : "#fdf2f2";
    resultsBox.style.border = passed ? "1px solid #a3cfbb" : "1px solid #f1aeb5";
    resultsBox.innerHTML = `
        <h3>Results ${passFailBadge}</h3>
        ${timeoutNote}
        <p>
            <strong>Score:</strong> ${totalScore}/${maxTotal} (${percentage}%) &bull;
            <strong>Pass Mark:</strong> ${PASSING_SCORE}/${maxTotal} (70%) &bull;
            <strong>Time Used:</strong> ${formattedElapsed} / 10:00
        </p>
        <ul class="breakdown-list">${breakdownHtml}</ul>
    `;

    resultsBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Clear results, remove red screen alert, and reset timer to wait for Question 1
function resetQuiz() {
    const resultsBox = document.getElementById("results-box");
    const submitBtn = document.getElementById("submit-quiz-btn");

    if (resultsBox) {
        resultsBox.style.display = "none";
        resultsBox.innerHTML = "";
    }

    if (submitBtn) {
        submitBtn.disabled = false;
    }

    resetTimerState();
}

document.addEventListener("DOMContentLoaded", () => {
    const submitBtn = document.getElementById("submit-quiz-btn");
    const quizForm = document.getElementById("quiz-form");
    const q1Inputs = document.querySelectorAll('input[name="q1"]');

    // Start the 10-minute timer as soon as the user picks or clicks Question 1
    q1Inputs.forEach((input) => {
        input.addEventListener("change", startTimerOnFirstQuestion);
        input.addEventListener("click", startTimerOnFirstQuestion);
    });

    if (submitBtn) {
        submitBtn.addEventListener("click", () => gradeQuiz({ autoSubmitted: false }));
    }

    if (quizForm) {
        quizForm.addEventListener("reset", resetQuiz);
    }

    window.addEventListener("scroll", syncFloatingTimerVisibility, { passive: true });
    updateTimerDisplay();
    syncFloatingTimerVisibility();
});