
const form = document.getElementById("expenseForm");
const titleInput = document.getElementById("expenseTitle");
const amountInput = document.getElementById("amount");
const paidByInput = document.getElementById("paidBy");
const participantsInput = document.getElementById("participants");
const splitTypeInput = document.getElementById("splitType");

const customFields = document.getElementById("customShareFields");
const shareInputs = document.getElementById("shareInputs");
const shareTotal = document.getElementById("shareTotal");
const shareStatus = document.getElementById("shareStatus");
const formMessage = document.getElementById("formMessage");

const expenseList = document.getElementById("expenseList");
const balanceList = document.getElementById("balanceList");

let expenses = [];

try {
  const savedExpenses = JSON.parse(localStorage.getItem("splitease-expenses"));
  expenses = Array.isArray(savedExpenses) ? savedExpenses : [];
} catch {
  expenses = [];
}

const money = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(paise / 100);

const toPaise = (amount) => Math.round(Number(amount) * 100);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function saveExpenses() {
  localStorage.setItem("splitease-expenses", JSON.stringify(expenses));
}

function getParticipants() {
  return [...new Set(
    participantsInput.value
      .split(",")
      .map(name => name.trim())
      .filter(Boolean)
  )];
}

function getEnteredShares() {
  const shares = {};

  shareInputs.querySelectorAll("input[data-person]").forEach(input => {
    shares[input.dataset.person] = input.value;
  });

  return shares;
}

function renderShareInputs() {
  const previousShares = getEnteredShares();
  const participants = getParticipants();

  shareInputs.innerHTML = "";

  participants.forEach(person => {
    const row = document.createElement("div");
    row.className = "share-input-row";

    const label = document.createElement("label");
    label.textContent = person;

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "0.01";
    input.placeholder = "₹0.00";
    input.dataset.person = person;
    input.value = previousShares[person] ?? "";

    input.addEventListener("input", updateShareTotal);

    row.append(label, input);
    shareInputs.appendChild(row);
  });

  updateShareTotal();
}

function updateShareTotal() {
  let assigned = 0;
  let allValid = true;

  shareInputs.querySelectorAll("input[data-person]").forEach(input => {
    if (input.value.trim() === "") {
      allValid = false;
      return;
    }

    const value = Number(input.value);

    if (!Number.isFinite(value) || value < 0) {
      allValid = false;
      return;
    }

    assigned += toPaise(value);
  });

  shareTotal.textContent = `Assigned: ${money(assigned)}`;

  const total = toPaise(amountInput.value || 0);

  if (allValid && total > 0 && assigned === total) {
    shareStatus.textContent = "✓ Perfect! Your shares match the total.";
  } else if (total > 0 && assigned > total) {
    shareStatus.textContent = `You're over by ${money(assigned - total)}.`;
  } else if (total > 0 && assigned < total) {
    shareStatus.textContent = `Remaining: ${money(total - assigned)}.`;
  } else {
    shareStatus.textContent = "Enter everyone's share.";
  }
}

function toggleCustomSplit() {
  const isCustom = splitTypeInput.value === "custom";

  customFields.hidden = !isCustom;

  if (isCustom) {
    renderShareInputs();
  }
}

participantsInput.addEventListener("input", () => {
  if (splitTypeInput.value === "custom") {
    renderShareInputs();
  }
});

splitTypeInput.addEventListener("change", toggleCustomSplit);
amountInput.addEventListener("input", updateShareTotal);

function calculateEqualShares(total, participants) {
  const baseShare = Math.floor(total / participants.length);
  const remainder = total % participants.length;

  const shares = {};

  participants.forEach((person, index) => {
    shares[person] = baseShare + (index < remainder ? 1 : 0);
  });

  return shares;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  const total = toPaise(amount);
  const paidBy = paidByInput.value.trim();
  const participants = getParticipants();
  const splitType = splitTypeInput.value;

  if (!title || !paidBy || !participants.length) {
    formMessage.textContent = "Please complete all the fields.";
    return;
  }

  if (!Number.isFinite(amount) || total <= 0) {
    formMessage.textContent = "Please enter a valid expense amount.";
    return;
  }

  if (participants.length < 1) {
    formMessage.textContent = "Add at least one participant.";
    return;
  }

  let shares;

  if (splitType === "equal") {
    shares = calculateEqualShares(total, participants);
  } else {
    shares = {};
    let assigned = 0;
    let valid = true;

    shareInputs.querySelectorAll("input[data-person]").forEach(input => {
      const value = input.value.trim();

      if (value === "" || !Number.isFinite(Number(value)) || Number(value) < 0) {
        valid = false;
        return;
      }

      const paise = toPaise(value);
      shares[input.dataset.person] = paise;
      assigned += paise;
    });

    if (!valid || Object.keys(shares).length !== participants.length) {
      formMessage.textContent = "Please enter a valid share for every person.";
      return;
    }

    if (assigned !== total) {
      formMessage.textContent =
        `Your shares total ${money(assigned)}. They must add up to ${money(total)}.`;
      return;
    }
  }

  const expense = {
    id: Date.now().toString() + Math.random().toString(16).slice(2),
    title,
    amount: total,
    paidBy,
    participants,
    splitType,
    shares,
    date: new Date().toISOString()
  };

  expenses.unshift(expense);
  saveExpenses();
  renderApp();

  form.reset();
  customFields.hidden = true;
  shareInputs.innerHTML = "";
  formMessage.textContent = "✓ Expense added successfully!";
});

function deleteExpense(id) {
  expenses = expenses.filter(expense => expense.id !== id);
  saveExpenses();
  renderApp();
}

expenseList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete]");

  if (button) {
    deleteExpense(button.dataset.delete);
  }
});

function renderExpenses() {
  if (!expenses.length) {
    expenseList.innerHTML =
      '<p class="empty-state">No expenses yet. Add your first one!</p>';
    return;
  }

  expenseList.innerHTML = expenses.map(expense => {
    const date = expense.date
      ? new Date(expense.date).toLocaleDateString("en-IN")
      : "";

    const splitLabel = expense.splitType === "custom"
      ? "Custom split"
      : "Equal split";

    return `
      <div class="expense-item">
        <div class="expense-info">
          <h3>${escapeHTML(expense.title)}</h3>
          <p>Paid by ${escapeHTML(expense.paidBy)} · ${date}</p>
          <p>${escapeHTML(expense.participants.join(", "))} · ${splitLabel}</p>
        </div>
        <div class="expense-right">
          <div class="expense-amount">${money(expense.amount)}</div>
          <button class="delete-button" data-delete="${escapeHTML(expense.id)}">
            Delete
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function calculateBalances() {
  const balances = {};

  expenses.forEach(expense => {
    const total = Number(expense.amount);
    const participants = expense.participants || [];

    if (!Number.isFinite(total)) return;

    balances[expense.paidBy] = (balances[expense.paidBy] || 0) + total;

    participants.forEach(person => {
      let share;

      if (expense.shares && expense.shares[person] !== undefined) {
        share = Number(expense.shares[person]);
      } else {
        share = Math.floor(total / participants.length);
      }

      balances[person] = (balances[person] || 0) - share;
    });
  });

  return balances;
}

function renderBalances() {
  const balances = calculateBalances();

  const people = Object.entries(balances)
    .filter(([, balance]) => balance !== 0)
    .sort((a, b) => b[1] - a[1]);

  if (!people.length) {
    balanceList.innerHTML =
      '<p class="empty-state">Your balances will appear here.</p>';
    return;
  }

  balanceList.innerHTML = people.map(([person, balance]) => {
    const positive = balance > 0;

    return `
      <div class="balance-item">
        <div class="balance-info">
          <h3>${escapeHTML(person)}</h3>
          <p>${positive ? "Is owed" : "Owes"}</p>
        </div>
        <div class="balance-amount ${positive ? "positive" : "negative"}">
          ${money(Math.abs(balance))}
        </div>
      </div>
    `;
  }).join("");
}

function renderStats() {
  const total = expenses.reduce((sum, expense) => {
    return sum + (Number(expense.amount) || 0);
  }, 0);

  const people = new Set();

  expenses.forEach(expense => {
    people.add(expense.paidBy);
    (expense.participants || []).forEach(person => people.add(person));
  });

  document.getElementById("totalSpent").textContent = money(total);
  document.getElementById("expenseCount").textContent = expenses.length;
  document.getElementById("peopleCount").textContent = people.size;
}

function renderApp() {
  renderExpenses();
  renderBalances();
  renderStats();
}

renderApp();
