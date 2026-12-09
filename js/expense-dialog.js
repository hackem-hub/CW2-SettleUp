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

function getRemainingSettlementPence(settlement) {
  return Math.max(
    0,
    (Number(settlement.amountPence) || 0) -
      (Number(settlement.coveredPence) || 0)
  );
}

function formatExpenseMoney(amountPence) {
  return "£" + (Number(amountPence) / 100).toFixed(2);
}

function formatExpenseDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB");
}

function getExpenseStatus(expense) {
  const settlements = Array.isArray(expense.settlements)
    ? expense.settlements
    : [];
  const outstandingSettlements = settlements.filter(function (settlement) {
    return getRemainingSettlementPence(settlement) > 0;
  });

  if (expense.settled) return "Settled";
  if (outstandingSettlements.length) return "Outstanding";
  if (settlements.length) return "Covered by cover-up";
  return "No balance due";
}

function refreshExpenseExportGroups() {
  const selector = document.getElementById("expenseExportGroup");
  if (!selector) return;

  const selectedGroup = selector.value;
  const groupNames = new Set(
    getExpenses().map(function (expense) {
      return expense.groupName;
    }).filter(Boolean)
  );
  getGroups().forEach(function (group) {
    if (group.name) groupNames.add(group.name);
  });

  selector.replaceChildren(new Option("All expenses", ""));
  const sortedGroupNames = Array.from(groupNames).sort(function (first, second) {
    return first.localeCompare(second);
  });
  sortedGroupNames.forEach(function (name) {
    selector.add(new Option(name, name));
  });

  if (groupNames.has(selectedGroup)) selector.value = selectedGroup;
}

function getExpenseExportFilename(scope) {
  const groupPart = scope
    ? "-" + scope.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    : "";
  return "settleup-expenses" + groupPart + "-" +
    new Date().toISOString().slice(0, 10) + ".pdf";
}

function buildExpenseVoucherElement(scope) {
  const allExpenses = getExpenses();
  const expenses = scope
    ? allExpenses.filter(function (expense) {
        return expense.groupName === scope;
      })
    : allExpenses;
  const totalPence = expenses.reduce(function (total, expense) {
    return total + (Number(expense.totalPence) || 0);
  }, 0);

  const voucher = document.createElement("div");
  voucher.className = "settleup-voucher-export";
  voucher.style.cssText =
    "position:fixed;left:-10000px;top:0;width:900px;padding:36px;" +
    "background:#fff;color:#24352b;font-family:Arial,sans-serif;";

  const brand = document.createElement("header");
  brand.style.cssText =
    "display:flex;justify-content:space-between;align-items:flex-start;" +
    "border-bottom:2px solid #27865c;padding-bottom:18px;";
  brand.innerHTML =
    "<div><h1 style=\"font-size:28px;margin:0;color:#14543d\">SettleUp</h1>" +
    "<p style=\"margin:5px 0 0;color:#718078\">" +
    escapeHtml(scope ? scope + " expense voucher" : "Expense voucher") +
    "</p></div>" +
    "<div style=\"text-align:right\"><span style=\"display:block;font-size:12px;" +
    "text-transform:uppercase;letter-spacing:.08em;color:#718078\">Total expenses</span>" +
    "<strong style=\"font-size:24px;color:#14543d\">" +
    escapeHtml(formatExpenseMoney(totalPence)) + "</strong></div>";
  voucher.appendChild(brand);

  if (expenses.length === 0) {
    const empty = document.createElement("p");
    empty.style.marginTop = "18px";
    empty.textContent = scope
      ? "No expenses found for " + scope + "."
      : "No expenses recorded.";
    voucher.appendChild(empty);
  }

  expenses.forEach(function (expense, index) {
    const paidBy = (Array.isArray(expense.paidBy) ? expense.paidBy : [])
      .map(function (payment) {
        return "<tr>" +
          "<td>" + escapeHtml(payment.member) + "</td>" +
          "<td class=\"amount\">" + escapeHtml(formatExpenseMoney(payment.amountPence)) + "</td>" +
          "</tr>";
      })
      .join("") || "<tr><td colspan=\"2\">No payer details</td></tr>";

    const shares = (Array.isArray(expense.shares) ? expense.shares : [])
      .map(function (share) {
        return "<tr>" +
          "<td>" + escapeHtml(share.member) + "</td>" +
          "<td class=\"amount\">" + escapeHtml(formatExpenseMoney(share.amountPence)) + "</td>" +
          "</tr>";
      })
      .join("") || "<tr><td colspan=\"2\">No share details</td></tr>";

    const settlements = (Array.isArray(expense.settlements)
      ? expense.settlements
      : [])
      .map(function (settlement) {
        const remainingPence = getRemainingSettlementPence(settlement);
        const coveredPence = Number(settlement.coveredPence) || 0;
        let text = settlement.from + " owes " + settlement.to + " " +
          formatExpenseMoney(remainingPence);
        if (coveredPence > 0) {
          text += " (" + formatExpenseMoney(coveredPence) + " covered)";
        }
        return "<li>" + escapeHtml(text) + "</li>";
      })
      .join("") || "<li>Everyone paid their equal share.</li>";

    const section = document.createElement("section");
    section.style.cssText =
      "border:1px solid #dde7e1;border-radius:8px;margin-top:18px;padding:18px;";
    section.innerHTML =
      "<div style=\"display:flex;justify-content:space-between;gap:20px\">" +
        "<div><span style=\"font-size:11px;text-transform:uppercase;color:#388260;font-weight:bold\">" +
        "Expense " + (index + 1) + "</span><h2 style=\"margin:4px 0 0;font-size:18px\">" +
        escapeHtml(expense.description || "Untitled expense") + "</h2></div>" +
        "<strong style=\"font-size:18px;white-space:nowrap\">" +
        escapeHtml(formatExpenseMoney(expense.totalPence)) + "</strong></div>" +
      "<dl style=\"display:grid;grid-template-columns:repeat(3,1fr);gap:12px;" +
        "margin:14px 0;padding:12px 0;border-top:1px solid #edf2ef;" +
        "border-bottom:1px solid #edf2ef\"><div><dt>Group</dt><dd>" +
        escapeHtml(expense.groupName || "-") + "</dd></div>" +
        "<div><dt>Date</dt><dd>" +
        escapeHtml(formatExpenseDate(expense.createdAt) || "-") + "</dd></div>" +
        "<div><dt>Status</dt><dd>" +
        escapeHtml(getExpenseStatus(expense)) + "</dd></div></dl>" +
      "<div style=\"display:grid;grid-template-columns:1fr 1fr;gap:18px\">" +
        "<div><h3 style=\"font-size:13px;margin:0 0 7px\">Paid by</h3>" +
        "<table style=\"width:100%;border-collapse:collapse;font-size:13px\">" +
        paidBy + "</table></div>" +
        "<div><h3 style=\"font-size:13px;margin:0 0 7px\">Equal shares</h3>" +
        "<table style=\"width:100%;border-collapse:collapse;font-size:13px\">" +
        shares + "</table></div></div>" +
      "<div style=\"margin-top:12px\"><h3 style=\"font-size:13px;margin:0 0 7px\">" +
        "Settlement breakdown</h3><ul style=\"margin:6px 0 0;padding-left:18px;" +
        "font-size:13px\">" + settlements + "</ul></div>";
    voucher.appendChild(section);
  });

  const footer = document.createElement("footer");
  footer.style.cssText = "margin-top:18px;color:#718078;font-size:12px;";
  footer.textContent = "Generated " + new Date().toLocaleString("en-GB");
  voucher.appendChild(footer);

  document.body.appendChild(voucher);
  return voucher;
}

async function renderExpenseVoucher(scope) {
  if (!window.html2canvas) {
    window.alert("Image export is unavailable. Check your internet connection.");
    return null;
  }

  const voucher = buildExpenseVoucherElement(scope);
  try {
    return await window.html2canvas(voucher, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      scrollX: 0,
      scrollY: 0
    });
  } finally {
    voucher.remove();
  }
}

async function downloadExpensePdf(scope) {
  const canvas = await renderExpenseVoucher(scope);
  if (!canvas) return;

  if (!window.jspdf || !window.jspdf.jsPDF) {
    window.alert("PDF export is unavailable. Check your internet connection.");
    return;
  }

  const pdf = new window.jspdf.jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const imageWidth = pageWidth - (margin * 2);
  const imageHeight = (canvas.height * imageWidth) / canvas.width;
  let remainingHeight = imageHeight;
  let position = margin;
  const image = canvas.toDataURL("image/jpeg", 0.95);

  pdf.addImage(image, "JPEG", margin, position, imageWidth, imageHeight);
  remainingHeight -= pageHeight - (margin * 2);
  while (remainingHeight > 0) {
    position = margin - (imageHeight - remainingHeight);
    pdf.addPage();
    pdf.addImage(image, "JPEG", margin, position, imageWidth, imageHeight);
    remainingHeight -= pageHeight - (margin * 2);
  }

  pdf.save(getExpenseExportFilename(scope));
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value == null ? "" : String(value);
  return element.innerHTML;
}

function getSelectedGroup() {
  return getGroups().find(function (group) {
    return group.name === groupSelect.value;
  });
}

function refreshExpenseGroupOptions(preferredGroupName) {
  if (!groupSelect) return;

  const selectedGroupName = preferredGroupName || groupSelect.value;
  const placeholder = groupSelect.querySelector("option[value='']");
  const refreshedPlaceholder = placeholder ||
    new Option("Choose a group", "");
  refreshedPlaceholder.disabled = true;
  refreshedPlaceholder.selected = true;
  groupSelect.replaceChildren(refreshedPlaceholder);

  getGroups()
    .slice()
    .sort(function (first, second) {
      return first.name.localeCompare(second.name);
    })
    .forEach(function (group) {
      groupSelect.add(new Option(group.name, group.name));
    });

  if (selectedGroupName &&
      getGroups().some(function (group) {
        return group.name === selectedGroupName;
      })) {
    groupSelect.value = selectedGroupName;
  } else {
    groupSelect.value = "";
  }

  payerRows.replaceChildren();
  message.textContent = "";
  if (groupSelect.value) addPayerRow();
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

    const settlements = Array.isArray(expense.settlements)
      ? expense.settlements
      : [];
    const outstandingSettlements = settlements.filter(function (settlement) {
      return getRemainingSettlementPence(settlement) > 0;
    });

    const result = document.createElement("p");
    result.className = "mb-2";
    result.textContent = settlements.length
      ? settlements.map(function (settlement) {
          const remainingPence = getRemainingSettlementPence(settlement);
          const coveredPence = Number(settlement.coveredPence) || 0;
          const settlementText = expense.settled
            ? settlement.from + " paid " + settlement.to + " £" +
              (settlement.amountPence / 100).toFixed(2)
            : remainingPence > 0
              ? settlement.from + " owes " + settlement.to + " £" +
                (remainingPence / 100).toFixed(2)
              : settlement.from + "'s debt to " + settlement.to +
                " was covered";

          return settlementText + (coveredPence > 0 && remainingPence > 0
            ? " (£" + (coveredPence / 100).toFixed(2) + " covered)"
            : "");
        }).join("; ")
      : "Everyone has paid their equal share.";

    const actions = document.createElement("div");
    actions.className = "d-flex gap-2";

    const viewButton = document.createElement("button");
    viewButton.type = "button";
    viewButton.className = "btn btn-outline-primary btn-sm";
    viewButton.textContent = "View";
    viewButton.addEventListener("click", function () {
      showExpenseDetails(expense);
    });

    const settleButton = document.createElement("button");
    settleButton.type = "button";
    settleButton.className = expense.settled || !outstandingSettlements.length
      ? "btn btn-outline-secondary btn-sm"
      : "btn btn-outline-success btn-sm";
    settleButton.textContent = expense.settled
      ? "Settled"
      : outstandingSettlements.length
        ? "Mark settled"
        : settlements.length
          ? "Covered by cover-up"
          : "No balance due";
    settleButton.disabled = expense.settled || !outstandingSettlements.length;
    settleButton.addEventListener("click", function () {
      const expenses = getExpenses();
      const savedExpense = expense.id
        ? expenses.find(function (item) {
            return item.id === expense.id;
          })
        : expenses[index];

      if (!savedExpense || savedExpense.settled) return;

      savedExpense.settled = true;
      savedExpense.settledAt = new Date().toISOString();
      localStorage.setItem(expenseStorageKey, JSON.stringify(expenses));

      renderExpenses();
      window.dispatchEvent(new Event("settleupDataChanged"));
    });

    let deleteButton = null;
    if (expense.settled) {
      deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn btn-outline-danger btn-sm";
      deleteButton.textContent = "Delete";
      deleteButton.addEventListener("click", function () {
        if (!window.confirm(
          'Delete "' + expense.description + '" permanently?'
        )) {
          return;
        }

        const expenses = getExpenses();
        const savedIndex = expense.id
          ? expenses.findIndex(function (item) {
              return item.id === expense.id;
            })
          : index;
        if (savedIndex < 0 || !expenses[savedIndex]) return;

        expenses.splice(savedIndex, 1);
        localStorage.setItem(expenseStorageKey, JSON.stringify(expenses));
        renderExpenses();
        window.dispatchEvent(new Event("settleupDataChanged"));
      });
    }

    if (expense.settledAt) {
      const settledAt = new Date(expense.settledAt);
      const status = document.createElement("small");
      status.className = "d-block text-success mb-2";
      status.textContent = "Settled" +
        (Number.isNaN(settledAt.getTime())
          ? ""
          : " on " + settledAt.toLocaleDateString("en-GB"));
      item.append(heading, paid, result, status);
    } else {
      item.append(heading, paid, result);
    }

    actions.append(viewButton, settleButton);
    if (deleteButton) actions.appendChild(deleteButton);
    item.appendChild(actions);
    expensesList.appendChild(item);
  });
}

function showExpenseDetails(expense) {
  const body = document.getElementById("expenseDetailsBody");
  body.replaceChildren();
  const settlements = Array.isArray(expense.settlements)
    ? expense.settlements
    : [];
  const outstandingSettlements = settlements.filter(function (settlement) {
    return getRemainingSettlementPence(settlement) > 0;
  });

  const addDetail = function (label, value) {
    const paragraph = document.createElement("p");
    paragraph.className = "mb-2";

    const heading = document.createElement("strong");
    heading.textContent = label + ": ";
    paragraph.append(heading, document.createTextNode(value));
    body.appendChild(paragraph);
  };

  const formatMoney = function (amountPence) {
    return "£" + (Number(amountPence) / 100).toFixed(2);
  };

  addDetail("Group", expense.groupName);
  addDetail("Total", formatMoney(expense.totalPence));

  const createdAt = expense.createdAt ? new Date(expense.createdAt) : null;
  addDetail(
    "Added",
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleString("en-GB", {
          dateStyle: "medium",
          timeStyle: "short"
        })
      : "Date not available"
  );
  addDetail(
    "Status",
    expense.settled
      ? "Settled"
      : outstandingSettlements.length
        ? "Outstanding"
        : settlements.length
          ? "Covered by cover-up"
          : "No balance due"
  );

  const addList = function (title, entries, emptyText) {
    const sectionTitle = document.createElement("h3");
    sectionTitle.className = "h6 mt-3";
    sectionTitle.textContent = title;

    const list = document.createElement("ul");
    list.className = "mb-3";
    if (entries.length === 0) {
      const empty = document.createElement("li");
      empty.textContent = emptyText;
      list.appendChild(empty);
    } else {
      entries.forEach(function (entry) {
        const row = document.createElement("li");
        row.textContent = entry;
        list.appendChild(row);
      });
    }

    body.append(sectionTitle, list);
  };

  addList(
    "Paid by",
    (Array.isArray(expense.paidBy) ? expense.paidBy : []).map(function (payment) {
      return payment.member + " paid " + formatMoney(payment.amountPence);
    }),
    "No payer details saved."
  );
  addList(
    "Equal shares",
    (Array.isArray(expense.shares) ? expense.shares : []).map(function (share) {
      return share.member + " owes " + formatMoney(share.amountPence);
    }),
    "Per-person shares are not available for this older expense."
  );
  addList(
    "Settlement breakdown",
    settlements.map(function (settlement) {
        const remainingPence = getRemainingSettlementPence(settlement);
        const coveredPence = Number(settlement.coveredPence) || 0;
        return settlement.from + " owes " + settlement.to + " " +
          formatMoney(remainingPence) +
          (coveredPence > 0
            ? " (" + formatMoney(coveredPence) + " covered)"
            : "");
      }),
    "Everyone paid their equal share."
  );

  bootstrap.Modal
    .getOrCreateInstance(document.getElementById("expenseDetailsModal"))
    .show();
}


groupSelect.addEventListener("change", function () {
  payerRows.replaceChildren();
  message.textContent = "";
  addPayerRow();
});

document.getElementById("createGroupFromExpense").addEventListener("click", function () {
  const expenseModalElement = document.getElementById("expenseModal");
  expenseModalElement.dataset.returnToExpense = "true";
  bootstrap.Modal.getOrCreateInstance(expenseModalElement).hide();
  bootstrap.Modal
    .getOrCreateInstance(document.getElementById("groupModal"))
    .show();
});

document.getElementById("expenseModal").addEventListener("shown.bs.modal", function () {
  refreshExpenseGroupOptions();
});

document.getElementById("addPayerRow").addEventListener("click", addPayerRow);
document.getElementById("downloadExpensesButton").addEventListener("click", function () {
  downloadExpensePdf(document.getElementById("expenseExportGroup").value);
});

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
  const shares = members.map(function (member, index) {
    return {
      member: member,
      amountPence: baseShare + (index < extraPennies ? 1 : 0)
    };
  });

  shares.forEach(function (share) {
    balances.set(share.member, -share.amountPence);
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
      id: Date.now().toString() + "-" + Math.random().toString(36).slice(2),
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
    id: Date.now().toString() + "-" + Math.random().toString(36).slice(2),
    description: document.getElementById("expenseName").value.trim(),
    groupName: group.name,
    totalPence: totalPence,
    shares: shares,
    paidBy: paidBy,
    settlements: settlements,
    createdAt: new Date().toISOString()
  });

  localStorage.setItem(expenseStorageKey, JSON.stringify(expenses));
  renderExpenses();
  window.addEventListener("settleupDataChanged", renderExpenses);
  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === expenseStorageKey) renderExpenses();
  });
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
refreshExpenseExportGroups();
window.addEventListener("settleupDataChanged", refreshExpenseExportGroups);
window.addEventListener("storage", function (event) {
  if (!event.key || event.key === expenseStorageKey || event.key === "settleupGroups") {
    refreshExpenseExportGroups();
  }
});