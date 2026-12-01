/*
  Add Expense feature — plain JavaScript.
  Demo storage is localStorage in this browser only (not a shared database).
*/
const STORAGE_KEY = "splitwiseDemoExpenses";

const modal = document.getElementById("expenseModal");
const openButton = document.getElementById("addExpenseBtn");
const closeButton = document.getElementById("closeExpenseModal");
const form = document.getElementById("expenseForm");
const errorMessage = document.getElementById("expenseError");
const amountInput = document.getElementById("expenseAmount");
const currencyInput = document.getElementById("expenseCurrency");
const splitExplanation = document.getElementById("splitExplanation");

let expenses = loadExpenses();

function loadExpenses() {
  // localStorage stores strings. JSON.parse turns the saved string back into an array.
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveExpenses() {
  // JSON.stringify turns the array into a string so localStorage can store it.
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function openModal() {
  modal.hidden = false;
  document.getElementById("expenseDescription").focus();
}

function closeModal() {
  modal.hidden = true;
  form.reset();
  errorMessage.textContent = "";
  splitExplanation.textContent = "Select people and enter an amount to preview each share.";
}

function getSelectedPeople() {
  // Find all checked participant checkboxes and return their names as an array.
  return [...document.querySelectorAll('input[name="participant"]:checked')]
    .map(checkbox => checkbox.value);
}

function money(amount, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency
  }).format(amount);
}

function calculateEqualShares(total, people) {
  // Calculate in the smallest currency unit (cents/pence) to avoid decimal rounding issues.
  const totalMinorUnits = Math.round(total * 100);
  const eachBase = Math.floor(totalMinorUnits / people.length);
  const remainder = totalMinorUnits % people.length;

  return people.map((person, index) => ({
    name: person,
    share: (eachBase + (index < remainder ? 1 : 0)) / 100
  }));
}

function previewSplit() {
  const amount = Number(amountInput.value);
  const people = getSelectedPeople();

  if (!Number.isFinite(amount) || amount <= 0) {
    errorMessage.textContent = "Enter an amount greater than zero before calculating.";
    return;
  }
  if (people.length === 0) {
    errorMessage.textContent = "Choose at least one person to split the expense.";
    return;
  }

  const shares = calculateEqualShares(amount, people);
  const eachShare = shares.map(item => `${item.name}: ${money(item.share, currencyInput.value)}`).join(" · ");
  splitExplanation.textContent = eachShare;
  errorMessage.textContent = "";
}

function renderExpenses() {
  const activityList = document.getElementById("activityList");
  activityList.innerHTML = "";

  if (expenses.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-activity";
    empty.textContent = "No expenses added in this demo yet. Click “Add Expense” to try it.";
    activityList.appendChild(empty);
    return;
  }

  // Reverse a copy so the newest expense appears first.
  [...expenses].reverse().forEach(expense => {
    const row = document.createElement("div");
    row.className = "activity-row";

    const description = document.createElement("div");
    const title = document.createElement("p");
    title.textContent = `${expense.paidBy} added "${expense.description}"`;
    const details = document.createElement("small");
    details.textContent = `${expense.group} · split between ${expense.shares.length} people`;
    description.append(title, details);

    const value = document.createElement("span");
    value.className = "activity-amount";
    value.textContent = money(expense.amount, expense.currency);

    row.append(description, value);
    activityList.appendChild(row);
  });
}

openButton.addEventListener("click", openModal);
closeButton.addEventListener("click", closeModal);
document.getElementById("calculateSplit").addEventListener("click", previewSplit);

// Clicking the dark area outside the popup closes it.
modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});

// Escape key closes the popup.
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});

form.addEventListener("submit", event => {
  event.preventDefault(); // Keep the browser from refreshing the page.

  const description = document.getElementById("expenseDescription").value.trim();
  const amount = Number(amountInput.value);
  const currency = currencyInput.value;
  const group = document.getElementById("expenseGroup").value;
  const paidBy = document.getElementById("paidBy").value;
  const people = getSelectedPeople();

  // Validate user input before saving.
  if (!description) {
    errorMessage.textContent = "Please enter an expense description.";
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    errorMessage.textContent = "Please enter an amount greater than zero.";
    return;
  }
  if (people.length === 0) {
    errorMessage.textContent = "Choose at least one person to share this expense.";
    return;
  }

  const newExpense = {
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    description: description,
    amount: amount,
    currency: currency,
    group: group,
    paidBy: paidBy,
    shares: calculateEqualShares(amount, people),
    createdAt: new Date().toISOString()
  };

  expenses.push(newExpense);
  saveExpenses();
  renderExpenses();
  closeModal();
});

// Initial page setup: show any expenses saved in this browser already.
renderExpenses();
