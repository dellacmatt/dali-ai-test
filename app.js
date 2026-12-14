// Open the invitation envelope and reveal the message inside.
const envelopeButton = document.querySelector("#envelope-button");
const envelopeWrap = document.querySelector("#envelope-wrap");
const invitationMessage = document.querySelector("#invitation-message");
const envelopeHint = document.querySelector("#envelope-hint");

if (envelopeButton && envelopeWrap && invitationMessage && envelopeHint) {
  envelopeButton.addEventListener("click", () => {
    const isOpen = envelopeButton.getAttribute("aria-expanded") === "true";
    const nextState = !isOpen;

    envelopeButton.setAttribute("aria-expanded", String(nextState));
    envelopeWrap.classList.toggle("is-open", nextState);
    invitationMessage.setAttribute("aria-hidden", String(!nextState));
    envelopeHint.textContent = nextState
      ? "Tap to close"
      : "Tap to open";
  });
}

// Count down to the ceremony at 3:30 pm in Tuscany (CEST, UTC+2).
const countdown = document.querySelector("#countdown");

if (countdown) {
  const weddingTime = new Date("2027-09-12T15:30:00+02:00");
  const dayDisplay = countdown.querySelector('[data-count="days"]');
  const hourDisplay = countdown.querySelector('[data-count="hours"]');
  const minuteDisplay = countdown.querySelector('[data-count="minutes"]');
  const secondDisplay = countdown.querySelector('[data-count="seconds"]');
  const countdownUnits = countdown.querySelectorAll(".countdown__unit");

  function updateCountdown() {
    const remaining = weddingTime.getTime() - Date.now();

    if (remaining <= 0) {
      countdown.innerHTML = '<p class="sd-h3">Today is the day. Let’s celebrate!</p>';
      countdown.setAttribute("aria-label", "Today is the wedding day");
      window.clearInterval(countdownTimer);
      return;
    }

    const secondsTotal = Math.floor(remaining / 1000);
    const days = Math.floor(secondsTotal / 86400);
    const hours = Math.floor((secondsTotal % 86400) / 3600);
    const minutes = Math.floor((secondsTotal % 3600) / 60);
    const seconds = secondsTotal % 60;

    if (dayDisplay) dayDisplay.textContent = String(days);
    if (hourDisplay) hourDisplay.textContent = String(hours).padStart(2, "0");
    if (minuteDisplay) minuteDisplay.textContent = String(minutes).padStart(2, "0");
    if (secondDisplay) secondDisplay.textContent = String(seconds).padStart(2, "0");
  }

  updateCountdown();
  const countdownTimer = window.setInterval(updateCountdown, 1000);
}