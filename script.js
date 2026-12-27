// PLAYFUL CHANGING HERO ILLUSTRATIONS
const themes = [
  { emoji: "♥", caption: "GOOD TIMES, TOGETHER", color: "#20C49A", shape: "46% 54% 57% 43% / 48% 43% 57% 52%" },
  { emoji: "⌂", caption: "HOME IS BETTER SHARED", color: "#FFD76A", shape: "25% 75% 35% 65% / 55% 35% 65% 45%" },
  { emoji: "✈", caption: "ADVENTURE AWAITS", color: "#FF765D", shape: "60% 40% 55% 45% / 40% 60% 40% 60%" },
  { emoji: "🧳", caption: "PACK YOUR BAGS", color: "#A58BEA", shape: "42% 58% 62% 38% / 50% 50% 50% 50%" },
  { emoji: "✳", caption: "MAKE EVERY MOMENT COUNT", color: "#FFB95F", shape: "55% 45% 35% 65% / 45% 55% 45% 55%" }
];

let currentTheme = 0;

function changeHeroTheme() {
  const illustration = document.getElementById("mainIllustration");
  const emoji = document.getElementById("changingEmoji");
  const caption = document.getElementById("changingCaption");

  if (!illustration || !emoji || !caption) return;

  currentTheme = (currentTheme + 1) % themes.length;
  const theme = themes[currentTheme];

  emoji.style.opacity = "0";
  emoji.style.transform = "scale(.6) rotate(-20deg)";

  setTimeout(() => {
    illustration.style.background = theme.color;
    illustration.style.borderRadius = theme.shape;
    emoji.textContent = theme.emoji;
    caption.textContent = theme.caption;
    emoji.style.opacity = "1";
    emoji.style.transform = "scale(1) rotate(5deg)";
  }, 250);
}

setInterval(changeHeroTheme, 2600);


// EXPENSE TRACKER
const STORAGE_KEY = "splitease-colourful-expenses";

const form = document.getElementById("expenseForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const paidByInput = document.getElementById("paidBy");
const participantsInput = document.getElementById("participants");
const formMessage = document.getElementById("formMessage");

let expenses = [];

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  expenses = Array.isArray(saved) ? saved : [];
} catch {
  expenses = [];
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getParticipants() {
  const names = participantsInput.value
    .split(",")
    .map(name => name.trim())
    .filter(Boolean);

  const unique = new Map();

  names.forEach(name => {
    const key = name.toLowerCase();
    if (!unique.has(key)) unique.set(key, name);
  });

  return [...unique.values()];
}

function showMessage(message, success = false) {
  formMessage.textContent = message;
  formMessage.style.color = success ? "#168B68" : "#D65E51";
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const paidBy = paidByInput.value.trim();
  const participants = getParticipants();

  if (!description || !paidBy) {
    showMessage("Please fill in all the fields.");
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showMessage("Please enter a valid amount.");
    return;
  }

  if (participants.length === 0) {
    showMessage("Add at least one participant.");
    return;
  }

  const actualPayer = participants.find(
    name => name.toLowerCase() === paidBy.toLowerCase()
  );

  if (!actualPayer) {
    showMessage("Include the person who paid in the participants.");
    return;
  }

  // Split the amount into paise to avoid rounding errors.
  const totalPaise = Math.round(amount * 100);
  const baseShare = Math.floor(totalPaise / participants.length);
  let remainder = totalPaise - baseShare * participants.length;

  const shares = {};

  participants.forEach(person => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    shares[person] = (baseShare + extra) / 100;
  });

  expenses.unshift({
    id: Date.now() + Math.random(),
    description,
    amount: totalPaise / 100,
    paidBy: actualPayer,
    participants,
    shares,
    date: new Date().toISOString()
  });

  saveExpenses();
  renderDashboard();

  form.reset();
  showMessage("Lovely! Your expense has been added. ✨", true);
});

function calculateBalances() {
  const balances = {};

  expenses.forEach(expense => {
    expense.participants.forEach(person => {
      if (!(person in balances)) balances[person] = 0;
    });

    balances[expense.paidBy] += expense.amount;

    Object.entries(expense.shares).forEach(([person, share]) => {
      balances[person] -= share;
    });
  });

  return balances;
}

function renderExpenses() {
  const list = document.getElementById("expenseList");
  const count = document.getElementById("activityCount");

  count.textContent = `${expenses.length} ${expenses.length === 1 ? "entry" : "entries"}`;

  if (expenses.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span>✳</span>
        <h3>Nothing here yet!</h3>
        <p>Add your first expense and it'll show up here.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = expenses.map(expense => {
    const date = new Date(expense.date).toLocaleDateString("en-IN");

    return `
      <div class="expense-item">
        <div class="expense-left">
          <div class="expense-symbol">${safeText(expense.description.charAt(0).toUpperCase())}</div>
          <div>
            <strong>${safeText(expense.description)}</strong>
            <small>Paid by ${safeText(expense.paidBy)} · ${date}</small>
          </div>
        </div>
        <div class="expense-right">
          <strong>${money(expense.amount)}</strong>
          <button class="delete-button" data-delete="${expense.id}">Remove</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderBalances() {
  const list = document.getElementById("balanceList");
  const balances = calculateBalances();

  const people = Object.entries(balances).sort((a, b) =>
    a[0].localeCompare(b[0])
  );

  if (!people.length) {
    list.innerHTML = `<p class="empty-balance">Your balances will appear here.</p>`;
    return;
  }

  list.innerHTML = people.map(([person, balance]) => {
    const value = Math.abs(balance) < 0.005 ? 0 : balance;

    let message = "All settled";
    let className = "";

    if (value > 0) {
      message = `Gets ${money(value)}`;
      className = "positive";
    } else if (value < 0) {
      message = `Owes ${money(Math.abs(value))}`;
      className = "negative";
    }

    return `
      <div class="balance-row">
        <span>${safeText(person)}</span>
        <span class="${className}">${message}</span>
      </div>
    `;
  }).join("");
}

function renderStats() {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const people = new Set();

  expenses.forEach(expense => {
    expense.participants.forEach(person => people.add(person));
  });

  document.getElementById("totalExpenses").textContent = money(total);
  document.getElementById("expenseCount").textContent = expenses.length;
  document.getElementById("peopleCount").textContent = people.size;
}

function renderDashboard() {
  renderStats();
  renderExpenses();
  renderBalances();
}

document.getElementById("expenseList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");

  if (!button) return;

  const id = Number(button.dataset.delete);
  expenses = expenses.filter(expense => expense.id !== id);

  saveExpenses();
  renderDashboard();
  showMessage("Expense removed.", true);
});

renderDashboard();