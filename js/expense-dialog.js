const expenseForm = document.getElementById("createExpenseForm");
const groupSelect = document.getElementById("expenseGroup");
const payerRows = document.getElementById("payerRows");
const expensesList = document.getElementById("expensesList");
const message = document.getElementById("expenseMessage");
const expenseStorageKey = "settleupExpenses";

function getGroups() {
  return JSON.parse(localStorage.getItem("settleupGroups") || "[]");
}

function getExpenses() {
  return JSON.parse(localStorage.getItem(expenseStorageKey) || "[]");
}

function getSelectedGroup() {
  return getGroups().find(function (group) {
    return group.name === groupSelect.value;
  });
}

function addPayerRow() {
  const group = getSelectedGroup();

  if (!group || !group.members || group.members.length === 0) {
    message.textContent = "Choose a group that has members first.";
    return;
  }

  message.textContent = "";

  const row = document.createElement("div");
  row.className = "row g-2 mb-2 payer-row";

  const memberColumn = document.createElement("div");
  memberColumn.className = "col";

  const memberSelect = document.createElement("select");
  memberSelect.className = "form-select";
  memberSelect.required = true;

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose who paid";
  memberSelect.appendChild(placeholder);

  group.members.forEach(function (member) {
    const option = document.createElement("option");
    option.value = member;
    option.textContent = member;
    memberSelect.appendChild(option);
  });

  memberColumn.appendChild(memberSelect);

  const amountColumn = document.createElement("div");
  amountColumn.className = "col";

  const amountInput = document.createElement("input");
  amountInput.type = "number";
  amountInput.className = "form-control";
  amountInput.min = "0.01";
  amountInput.step = "0.01";
  amountInput.placeholder = "Amount paid (£)";
  amountInput.required = true;

  amountColumn.appendChild(amountInput);
  row.append(memberColumn, amountColumn);
  payerRows.appendChild(row);
}

function renderExpenses() {
  expensesList.replaceChildren();

  getExpenses().forEach(function (expense, index) {
    const item = document.createElement("div");
    item.className = "list-group-item";

    const heading = document.createElement("h3");
    heading.className = "h6 mb-1";
    heading.textContent =
      expense.description + " — " + expense.groupName +
      " (£" + (expense.totalPence / 100).toFixed(2) + ")";

    const paid = document.createElement("p");
    paid.className = "mb-1 text-muted";
    paid.textContent = "Paid by: " + expense.paidBy
      .map(function (payment) {
        return payment.member + " £" +
          (payment.amountPence / 100).toFixed(2);
      })
      .join(", ");

    const result = document.createElement("p");
    result.className = "mb-2";
    result.textContent = expense.settlements.length
      ? expense.settlements.map(function (settlement) {
          return settlement.from + " owes " + settlement.to + " £" +
            (settlement.amountPence / 100).toFixed(2);
        }).join("; ")
      : "Everyone has paid their equal share.";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn btn-outline-danger btn-sm";
    deleteButton.textContent = "Settled";

    deleteButton.addEventListener("click", function () {
      const expenses = getExpenses();
      expenses.splice(index, 1);
      localStorage.setItem(expenseStorageKey, JSON.stringify(expenses));

      renderExpenses();
      window.dispatchEvent(new Event("settleupDataChanged"));
    });

    item.append(heading, paid, result, deleteButton);
    expensesList.appendChild(item);
  });
}


groupSelect.addEventListener("change", function () {
  payerRows.replaceChildren();
  message.textContent = "";
  addPayerRow();
});

document.getElementById("addPayerRow").addEventListener("click", addPayerRow);

expenseForm.addEventListener("submit", function (event) {
  event.preventDefault();
  message.textContent = "";

  const group = getSelectedGroup();
  const members = group && group.members ? group.members : [];
  const totalPence = Math.round(
    Number(document.getElementById("expenseAmount").value) * 100
  );

  if (!group || members.length === 0) {
    message.textContent = "Choose a group with members.";
    return;
  }

  const paidBy = Array.from(
    payerRows.querySelectorAll(".payer-row")
  ).map(function (row) {
    return {
      member: row.querySelector("select").value,
      amountPence: Math.round(
        Number(row.querySelector("input").value) * 100
      )
    };
  });

  const amountPaid = paidBy.reduce(function (sum, payment) {
    return sum + payment.amountPence;
  }, 0);

  if (amountPaid !== totalPence) {
    message.textContent =
      "The payer amounts must add up to the total expense.";
    return;
  }

  // Divide into whole pennies so the shares add up exactly to the total.
  const baseShare = Math.floor(totalPence / members.length);
  const extraPennies = totalPence % members.length;

  const balances = new Map();

  members.forEach(function (member, index) {
    const share = baseShare + (index < extraPennies ? 1 : 0);
    balances.set(member, -share);
  });

  paidBy.forEach(function (payment) {
    balances.set(
      payment.member,
      balances.get(payment.member) + payment.amountPence
    );
  });

  const debtors = [];
  const creditors = [];

  balances.forEach(function (balance, member) {
    if (balance < 0) debtors.push({ member, amount: -balance });
    if (balance > 0) creditors.push({ member, amount: balance });
  });

  const settlements = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const amount = Math.min(
      debtors[debtorIndex].amount,
      creditors[creditorIndex].amount
    );

    settlements.push({
      from: debtors[debtorIndex].member,
      to: creditors[creditorIndex].member,
      amountPence: amount
    });

    debtors[debtorIndex].amount -= amount;
    creditors[creditorIndex].amount -= amount;

    if (debtors[debtorIndex].amount === 0) debtorIndex++;
    if (creditors[creditorIndex].amount === 0) creditorIndex++;
  }

  const expenses = getExpenses();
  expenses.push({
    description: document.getElementById("expenseName").value.trim(),
    groupName: group.name,
    totalPence: totalPence,
    paidBy: paidBy,
    settlements: settlements,
    createdAt: new Date().toISOString()
  });

  localStorage.setItem(expenseStorageKey, JSON.stringify(expenses));
  renderExpenses();
  window.dispatchEvent(new CustomEvent("settleupNotification", {
    detail: {
      message: 'Expense added: "' +
        document.getElementById("expenseName").value.trim() +
        '" in "' + group.name + '"'
    }
  }));
  window.dispatchEvent(new Event("settleupDataChanged"));

  expenseForm.reset();
  payerRows.replaceChildren();

  bootstrap.Modal
    .getOrCreateInstance(document.getElementById("expenseModal"))
    .hide();
});

renderExpenses();