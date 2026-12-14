// Little by Little keeps habits on this device, with no account needed.
(() => {
  const STORAGE_KEY = "little-by-little-habits-v1";
  const DAY_MS = 24 * 60 * 60 * 1000;

  const habitList = document.querySelector("#habit-list");
  const addForm = document.querySelector("#add-form");

  // This script can safely run on any page in the app.
  if (!habitList || !addForm) return;

  const today = startOfDay(new Date());
  let selectedDate = new Date(today);
  let monthViewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  let habits = loadHabits();

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function toDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function fromDateKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function shiftDate(date, amount) {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    return startOfDay(next);
  }

  function isFuture(date) {
    return toDateKey(date) > toDateKey(today);
  }

  function loadHabits() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((habit) =>
              habit &&
              typeof habit.id === "string" &&
              typeof habit.name === "string" &&
              Array.isArray(habit.completedDates)
            )
            .map((habit) => ({
              ...habit,
              monthlyGoal: Number.isInteger(habit.monthlyGoal) && habit.monthlyGoal >= 1 && habit.monthlyGoal <= 31
                ? habit.monthlyGoal
                : 12
            }));
        }
      }
    } catch (error) {
      console.warn("Could not load saved habits.", error);
    }

    // A few friendly examples make the first visit feel ready to use.
    const dateKey = (daysAgo) => toDateKey(shiftDate(today, -daysAgo));
    const examples = [
      {
        id: makeId(),
        name: "Take a little walk",
        completedDates: [0, 1, 2, 3, 4, 6].map(dateKey)
      },
      {
        id: makeId(),
        name: "Read a few pages",
        completedDates: [1, 2, 3, 5].map(dateKey)
      },
      {
        id: makeId(),
        name: "Drink a glass of water",
        completedDates: [0, 1, 2, 3, 4, 5, 6].map(dateKey)
      }
    ];

    saveHabits(examples);
    return examples;
  }

  function saveHabits(list = habits) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (error) {
      console.warn("Could not save habits on this device.", error);
    }
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `habit-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function prettyDate(date, options = { weekday: "long", month: "long", day: "numeric" }) {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }

  function render() {
    renderDateHeader();
    renderWeekPicker();
    renderHabits();
    renderProgress();
    renderWeeklySummary();
    renderMonthlySummary();
  }

  function renderDateHeader() {
    const todayLabel = document.querySelector("#today-label");
    const selectedDateLabel = document.querySelector("#selected-date");
    const selectedHint = document.querySelector("#selected-date-hint");
    const previousButton = document.querySelector("#previous-day");
    const nextButton = document.querySelector("#next-day");

    if (todayLabel) todayLabel.textContent = `Today is ${prettyDate(today, { month: "short", day: "numeric" })}`;
    if (selectedDateLabel) selectedDateLabel.textContent = prettyDate(selectedDate);
    if (selectedHint) {
      selectedHint.textContent = toDateKey(selectedDate) === toDateKey(today)
        ? "Make today count"
        : toDateKey(selectedDate) > toDateKey(today)
          ? "That day is still ahead"
          : "Looking back";
    }

    if (previousButton) previousButton.disabled = false;
    if (nextButton) nextButton.disabled = toDateKey(selectedDate) >= toDateKey(today);
  }

  function renderWeekPicker() {
    const weekPicker = document.querySelector("#week-picker");
    if (!weekPicker) return;

    const weekday = (selectedDate.getDay() + 6) % 7;
    const monday = shiftDate(selectedDate, -weekday);
    weekPicker.replaceChildren();

    for (let index = 0; index < 7; index += 1) {
      const date = shiftDate(monday, index);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day-button";
      button.setAttribute("aria-pressed", String(toDateKey(date) === toDateKey(selectedDate)));
      button.setAttribute("aria-label", prettyDate(date));
      button.disabled = isFuture(date);

      const dayName = document.createElement("span");
      dayName.className = "day-button__name";
      dayName.textContent = prettyDate(date, { weekday: "short" });

      const dayNumber = document.createElement("span");
      dayNumber.className = "day-button__number";
      dayNumber.textContent = String(date.getDate());

      button.append(dayName, dayNumber);
      button.addEventListener("click", () => {
        selectedDate = date;
        render();
      });

      weekPicker.append(button);
    }
  }

  function getMonthlyCount(habit) {
    const monthPrefix = `${monthViewDate.getFullYear()}-${String(monthViewDate.getMonth() + 1).padStart(2, "0")}`;
    return habit.completedDates.filter((date) => date.startsWith(`${monthPrefix}-`)).length;
  }

  function getStreak(habit, fromDate = selectedDate) {
    const completed = new Set(habit.completedDates);
    let cursor = new Date(fromDate);
    let streak = 0;

    while (completed.has(toDateKey(cursor))) {
      streak += 1;
      cursor = shiftDate(cursor, -1);
    }

    return streak;
  }

  function renderHabits() {
    habitList.replaceChildren();

    if (habits.length === 0) {
      const emptyState = document.createElement("div");
      emptyState.className = "empty-state";

      const art = document.createElement("div");
      art.className = "empty-state__art";
      art.setAttribute("aria-hidden", "true");
      art.textContent = "✎";

      const title = document.createElement("h3");
      title.textContent = "A fresh page.";

      const message = document.createElement("p");
      message.textContent = "Add one small habit above and give it a go.";

      emptyState.append(art, title, message);
      habitList.append(emptyState);
      return;
    }

    const selectedKey = toDateKey(selectedDate);

    habits.forEach((habit) => {
      const item = document.createElement("article");
      item.className = "habit-item";

      const checkButton = document.createElement("button");
      checkButton.type = "button";
      checkButton.className = "habit-check";
      checkButton.setAttribute("aria-pressed", String(habit.completedDates.includes(selectedKey)));
      checkButton.setAttribute(
        "aria-label",
        `${habit.completedDates.includes(selectedKey) ? "Mark not done" : "Mark done"}: ${habit.name}`
      );
      checkButton.disabled = isFuture(selectedDate);
      checkButton.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m5 12.5 4.4 4.2L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
      checkButton.addEventListener("click", () => toggleHabit(habit.id));

      const details = document.createElement("div");
      details.className = "habit-item__details";

      const name = document.createElement("div");
      name.className = "habit-item__name";
      name.textContent = habit.name;

      const meta = document.createElement("div");
      meta.className = "habit-item__meta";
      meta.textContent = habit.completedDates.includes(selectedKey)
        ? "Done for this day, nice work"
        : "One small step is enough";

      details.append(name, meta);

      const monthlyCount = getMonthlyCount(habit);
      const monthlyProgress = document.createElement("div");
      monthlyProgress.className = "habit-monthly-progress";

      const monthlyLabel = document.createElement("span");
      monthlyLabel.textContent = `This month: ${monthlyCount} of ${habit.monthlyGoal}`;

      const monthlyTrack = document.createElement("span");
      monthlyTrack.className = "habit-monthly-progress__track";
      monthlyTrack.setAttribute("aria-hidden", "true");

      const monthlyFill = document.createElement("span");
      monthlyFill.className = "habit-monthly-progress__fill";
      monthlyFill.style.width = `${Math.min((monthlyCount / habit.monthlyGoal) * 100, 100)}%`;
      monthlyTrack.append(monthlyFill);
      monthlyProgress.append(monthlyLabel, monthlyTrack);
      details.append(monthlyProgress);

      const streak = document.createElement("span");
      streak.className = "streak-chip";
      streak.innerHTML = `<span class="streak-chip__spark" aria-hidden="true">✦</span><span>${getStreak(habit)} day${getStreak(habit) === 1 ? "" : "s"}</span>`;

      const actions = document.createElement("div");
      actions.className = "habit-actions";

      const renameButton = document.createElement("button");
      renameButton.type = "button";
      renameButton.className = "rename-button";
      renameButton.setAttribute("aria-label", `Rename ${habit.name}`);
      renameButton.title = "Rename habit";
      renameButton.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
      renameButton.addEventListener("click", () => renameHabit(habit.id));

      const goalButton = document.createElement("button");
      goalButton.type = "button";
      goalButton.className = "goal-button";
      goalButton.setAttribute("aria-label", `Set monthly goal for ${habit.name}`);
      goalButton.title = "Set monthly goal";
      goalButton.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/>
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.7"/>
          <circle cx="12" cy="12" r="1" fill="currentColor"/>
        </svg>
      `;
      goalButton.addEventListener("click", () => setMonthlyGoal(habit.id));

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "remove-button";
      removeButton.setAttribute("aria-label", `Remove ${habit.name}`);
      removeButton.title = "Remove habit";
      removeButton.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 7h14M10 11v6m4-6v6M7 7l1 13h8l1-13M9 7V4h6v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
      removeButton.addEventListener("click", () => removeHabit(habit.id));

      actions.append(renameButton, goalButton, removeButton);
      item.append(checkButton, details, streak, actions);
      habitList.append(item);
    });
  }

  function renderProgress() {
    const title = document.querySelector("#progress-title");
    const subtitle = document.querySelector("#progress-subtitle");
    const count = document.querySelector("#progress-count");

    const completedCount = habits.filter((habit) =>
      habit.completedDates.includes(toDateKey(selectedDate))
    ).length;

    if (title) {
      title.textContent = habits.length > 0 && completedCount === habits.length
        ? "Look at you, all done!"
        : "Your day, your pace";
    }

    if (subtitle) {
      subtitle.textContent = habits.length === 0
        ? "Your next small step starts here."
        : `${completedCount} of ${habits.length} habits checked off`;
    }

    if (count) {
      count.textContent = `${completedCount}/${habits.length}`;
      count.classList.toggle("is-complete", habits.length > 0 && completedCount === habits.length);
      count.setAttribute("aria-label", `${completedCount} of ${habits.length} habits completed`);
    }
  }

  function renderWeeklySummary() {
    const bars = document.querySelector("#weekly-bars");
    const totalLabel = document.querySelector("#weekly-total");
    const caption = document.querySelector("#weekly-caption");
    if (!bars || !totalLabel || !caption) return;

    const weekday = (selectedDate.getDay() + 6) % 7;
    const monday = shiftDate(selectedDate, -weekday);
    const sunday = shiftDate(monday, 6);
    const lastDay = toDateKey(sunday) > toDateKey(today) ? today : sunday;
    const days = [];

    for (let date = monday; toDateKey(date) <= toDateKey(lastDay); date = shiftDate(date, 1)) {
      days.push(date);
    }

    const totalDone = days.reduce((sum, date) => {
      const dateKey = toDateKey(date);
      return sum + habits.filter((habit) => habit.completedDates.includes(dateKey)).length;
    }, 0);
    const possible = days.length * habits.length;
    const rate = possible ? Math.round((totalDone / possible) * 100) : 0;

    totalLabel.textContent = `${totalDone} check-in${totalDone === 1 ? "" : "s"}`;
    caption.textContent = habits.length === 0
      ? "Add a habit to start your weekly count."
      : `${rate}% of possible check-ins this week`;

    bars.replaceChildren();
    days.forEach((date) => {
      const dateKey = toDateKey(date);
      const done = habits.filter((habit) => habit.completedDates.includes(dateKey)).length;
      const day = document.createElement("div");
      day.className = "weekly-day";
      day.setAttribute("aria-label", `${prettyDate(date)}: ${done} of ${habits.length} habits`);

      const track = document.createElement("div");
      track.className = "weekly-day__track";
      const fill = document.createElement("span");
      fill.className = "weekly-day__fill";
      fill.style.height = `${habits.length ? (done / habits.length) * 100 : 0}%`;
      track.append(fill);

      const count = document.createElement("span");
      count.className = "weekly-day__count";
      count.textContent = `${done}/${habits.length}`;

      const label = document.createElement("span");
      label.className = "weekly-day__label";
      label.textContent = prettyDate(date, { weekday: "short" });

      day.append(track, count, label);
      bars.append(day);
    });
  }

  function renderMonthlySummary() {
    const calendar = document.querySelector("#month-calendar");
    const monthLabel = document.querySelector("#month-label");
    const caption = document.querySelector("#monthly-caption");
    const previousButton = document.querySelector("#previous-month");
    const nextButton = document.querySelector("#next-month");
    if (!calendar || !monthLabel || !caption) return;

    const year = monthViewDate.getFullYear();
    const month = monthViewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7;
    const lastDay = new Date(year, month, daysInMonth);
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
    const visibleDays = isCurrentMonth ? today.getDate() : toDateKey(lastDay) > toDateKey(today) && firstDay > today ? 0 : daysInMonth;
    const totalPossible = visibleDays * habits.length;
    let totalDone = 0;

    monthLabel.textContent = prettyDate(firstDay, { month: "long", year: "numeric" });
    if (previousButton) previousButton.disabled = false;
    if (nextButton) nextButton.disabled = year === today.getFullYear() && month === today.getMonth();

    calendar.replaceChildren();

    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((label) => {
      const weekday = document.createElement("span");
      weekday.className = "month-calendar__weekday";
      weekday.textContent = label;
      calendar.append(weekday);
    });

    for (let blank = 0; blank < offset; blank += 1) {
      const spacer = document.createElement("span");
      spacer.className = "month-calendar__spacer";
      spacer.setAttribute("aria-hidden", "true");
      calendar.append(spacer);
    }

    for (let dayNumber = 1; dayNumber <= daysInMonth; dayNumber += 1) {
      const date = new Date(year, month, dayNumber);
      const dateKey = toDateKey(date);
      const done = habits.filter((habit) => habit.completedDates.includes(dateKey)).length;
      const isFutureDate = isFuture(date);
      totalDone += isFutureDate ? 0 : done;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "month-day";
      button.setAttribute("aria-label", `${prettyDate(date)}: ${done} of ${habits.length} habits completed`);
      button.setAttribute("aria-pressed", String(dateKey === toDateKey(selectedDate)));
      button.disabled = isFutureDate;

      const number = document.createElement("span");
      number.className = "month-day__number";
      number.textContent = String(dayNumber);

      const progress = document.createElement("span");
      progress.className = "month-day__progress";
      progress.setAttribute("aria-hidden", "true");
      if (habits.length > 0 && done === habits.length) {
        progress.classList.add("month-day__progress--complete");
      } else if (done > 0) {
        progress.classList.add("month-day__progress--some");
      }

      button.append(number, progress);
      button.addEventListener("click", () => {
        selectedDate = date;
        monthViewDate = new Date(year, month, 1);
        render();
      });
      calendar.append(button);
    }

    const rate = totalPossible ? Math.round((totalDone / totalPossible) * 100) : 0;
    caption.textContent = habits.length === 0
      ? "Add a habit to start your monthly count."
      : `${totalDone} check-ins so far, ${rate}% of possible check-ins`;
  }

  let celebrationTimer;

  function showCelebration(title, messageText) {
    const celebration = document.querySelector("#goal-celebration");
    const titleElement = celebration?.querySelector("strong");
    const message = document.querySelector("#goal-celebration-message");
    if (!celebration || !titleElement || !message) return;

    titleElement.textContent = title;
    message.textContent = messageText;
    celebration.hidden = false;
    window.clearTimeout(celebrationTimer);
    celebrationTimer = window.setTimeout(() => {
      celebration.hidden = true;
    }, 7000);
  }

  function toggleHabit(habitId) {
    if (isFuture(selectedDate)) return;

    const selectedKey = toDateKey(selectedDate);
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const wasCompleted = habit.completedDates.includes(selectedKey);
    const streakBefore = getStreak(habit, shiftDate(selectedDate, -1));
    const monthPrefix = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}`;
    const countBefore = habit.completedDates.filter((date) => date.startsWith(`${monthPrefix}-`)).length;

    if (wasCompleted) {
      habit.completedDates = habit.completedDates.filter((date) => date !== selectedKey);
    } else {
      habit.completedDates.push(selectedKey);
    }

    const countAfter = habit.completedDates.filter((date) => date.startsWith(`${monthPrefix}-`)).length;
    const reachedGoal = !wasCompleted && countBefore < habit.monthlyGoal && countAfter >= habit.monthlyGoal;
    const streakAfter = !wasCompleted ? getStreak(habit) : 0;
    const streakMilestone = [7, 14, 30, 60, 100].find(
      (milestone) => streakBefore < milestone && streakAfter >= milestone
    );

    saveHabits();
    render();

    if (reachedGoal && streakMilestone) {
      showCelebration("Two little wins!", `${habit.name} reached its monthly goal and a ${streakMilestone}-day streak!`);
    } else if (reachedGoal) {
      showCelebration("Monthly goal reached!", `${habit.name}: ${countAfter} check-ins in ${prettyDate(selectedDate, { month: "long" })}.`);
    } else if (streakMilestone) {
      showCelebration("Streak milestone!", `${habit.name}: ${streakMilestone} days in a row. Keep that lovely rhythm going!`);
    }
  }

  function renameHabit(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const newName = window.prompt("Give this habit a new name:", habit.name);
    if (newName === null) return;

    const trimmedName = newName.trim();
    if (!trimmedName) {
      window.alert("A habit name can’t be empty.");
      return;
    }

    habit.name = trimmedName;
    saveHabits();
    render();
  }

  function setMonthlyGoal(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const answer = window.prompt("How many check-ins would you like this month? Choose 1 to 31.", String(habit.monthlyGoal));
    if (answer === null) return;

    const goal = Number(answer);
    if (!Number.isInteger(goal) || goal < 1 || goal > 31) {
      window.alert("Please choose a whole number from 1 to 31.");
      return;
    }

    habit.monthlyGoal = goal;
    saveHabits();
    render();
  }

  function removeHabit(habitId) {
    habits = habits.filter((habit) => habit.id !== habitId);
    saveHabits();
    render();
  }

  addForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const input = document.querySelector("#habit-name");
    const message = document.querySelector("#form-message");
    if (!input || !message) return;

    const name = input.value.trim();
    if (!name) {
      message.textContent = "Give your habit a name first.";
      input.focus();
      return;
    }

    habits.push({
      id: makeId(),
      name,
      completedDates: [],
      monthlyGoal: 12
    });

    saveHabits();
    input.value = "";
    message.textContent = `${name} is on your list.`;
    render();
    input.focus();
  });

  const previousButton = document.querySelector("#previous-day");
  const nextButton = document.querySelector("#next-day");

  previousButton?.addEventListener("click", () => {
    selectedDate = shiftDate(selectedDate, -1);
    render();
  });

  nextButton?.addEventListener("click", () => {
    const nextDate = shiftDate(selectedDate, 1);
    if (!isFuture(nextDate)) {
      selectedDate = nextDate;
      monthViewDate = new Date(nextDate.getFullYear(), nextDate.getMonth(), 1);
      render();
    }
  });

  document.querySelector("#previous-month")?.addEventListener("click", () => {
    monthViewDate = new Date(monthViewDate.getFullYear(), monthViewDate.getMonth() - 1, 1);
    renderMonthlySummary();
  });

  document.querySelector("#next-month")?.addEventListener("click", () => {
    if (monthViewDate.getFullYear() === today.getFullYear() && monthViewDate.getMonth() === today.getMonth()) return;
    monthViewDate = new Date(monthViewDate.getFullYear(), monthViewDate.getMonth() + 1, 1);
    renderMonthlySummary();
  });

  render();
})();