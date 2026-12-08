(function () {
  const requestsStorageKey = "settleupCoverUpRequests";
  const groupsStorageKey = "settleupGroups";
  const expensesStorageKey = "settleupExpenses";
  const currentUserKey = "settleupCurrentUser";
  const form = document.getElementById("coverUpForm");
  const groupSelect = document.getElementById("coverUpGroup");
  const debtSelect = document.getElementById("coverUpDebt");
  const recipientSelect = document.getElementById("coverUpRecipient");
  const requestsList = document.getElementById("coverUpRequests");
  const installmentsList = document.getElementById("installmentsList");
  const message = document.getElementById("coverUpMessage");
  const badge = document.getElementById("coverUpBadge");
  const repaymentSelect = document.getElementById("coverUpRepayment");
  const dueDateField = document.getElementById("coverUpDueDateField");
  const dueDateInput = document.getElementById("coverUpDueDate");
  const installmentCountField = document.getElementById(
    "coverUpInstallmentCountField"
  );
  const installmentCountInput = document.getElementById(
    "coverUpInstallmentCount"
  );
  const amountInput = document.getElementById("coverUpAmount");

  function getCurrentUser() {
    return localStorage.getItem(currentUserKey) || "";
  }

  function getGroups() {
    return JSON.parse(localStorage.getItem(groupsStorageKey) || "[]");
  }

  function getRequests() {
    return JSON.parse(localStorage.getItem(requestsStorageKey) || "[]");
  }

  function getExpenses() {
    return JSON.parse(localStorage.getItem(expensesStorageKey) || "[]");
  }

  function saveRequests(requests) {
    localStorage.setItem(requestsStorageKey, JSON.stringify(requests));
    window.dispatchEvent(new Event("settleupDataChanged"));
  }

  function getEligibleGroups() {
    const currentUser = getCurrentUser();
    if (!currentUser) return [];

    return getGroups().filter(function (group) {
      return group.name && Array.isArray(group.members) &&
        group.members.includes(currentUser) &&
        group.members.some(function (member) {
          return member !== currentUser;
        });
    });
  }

  function getAvailableDebts(groupName) {
    const currentUser = getCurrentUser();
    const expenses = getExpenses();
    const requests = getRequests();
    const debts = [];

    expenses.forEach(function (expense, expenseIndex) {
      if (expense.groupName !== groupName || expense.settled) return;

      (expense.settlements || []).forEach(function (settlement, settlementIndex) {
        if (settlement.from !== currentUser) return;

        const amountPence = Number(settlement.amountPence) || 0;
        const coveredPence = Number(settlement.coveredPence) || 0;
        const reservedPence = requests.reduce(function (total, request) {
          if (request.status !== "pending") return total;

          const sameExpense = request.sourceExpenseId && expense.id
            ? request.sourceExpenseId === expense.id
            : Number(request.sourceExpenseIndex) === expenseIndex;
          const sameSettlement = request.sourceSettlementId && settlement.id
            ? request.sourceSettlementId === settlement.id
            : Number(request.sourceSettlementIndex) === settlementIndex;

          return sameExpense && sameSettlement
            ? total + (Number(request.amountPence) || 0)
            : total;
        }, 0);
        const remainingPence = amountPence - coveredPence - reservedPence;

        if (remainingPence > 0) {
          debts.push({
            expense: expense,
            expenseIndex: expenseIndex,
            settlement: settlement,
            settlementIndex: settlementIndex,
            remainingPence: remainingPence
          });
        }
      });
    });

    return debts;
  }

  function getRequestSource(request, expenses) {
    expenses = expenses || getExpenses();
    const expense = request.sourceExpenseId
      ? expenses.find(function (item) {
          return item.id === request.sourceExpenseId;
        })
      : expenses[Number(request.sourceExpenseIndex)];
    if (!expense) return null;

    const settlement = request.sourceSettlementId
      ? (expense.settlements || []).find(function (item) {
          return item.id === request.sourceSettlementId;
        })
      : (expense.settlements || [])[Number(request.sourceSettlementIndex)];

    return settlement ? { expense: expense, settlement: settlement } : null;
  }

  function getAvailableSourceAmount(request, expenses) {
    const source = getRequestSource(request, expenses);
    if (!source || source.expense.settled ||
        source.expense.groupName !== request.groupName ||
        source.settlement.from !== request.requester) {
      return null;
    }

    return Math.max(
      0,
      (Number(source.settlement.amountPence) || 0) -
        (Number(source.settlement.coveredPence) || 0)
    );
  }

  function getSelectedDebt() {
    const indices = debtSelect.value.split(":").map(Number);
    if (indices.length !== 2 || indices.some(Number.isNaN)) return null;

    return getAvailableDebts(groupSelect.value).find(function (debt) {
      return debt.expenseIndex === indices[0] &&
        debt.settlementIndex === indices[1];
    }) || null;
  }

  function refreshRecipientOptions() {
    const selectedMember = recipientSelect.value;
    const group = getEligibleGroups().find(function (item) {
      return item.name === groupSelect.value;
    });
    const currentUser = getCurrentUser();
    recipientSelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = group
      ? "Choose a group member"
      : "Choose a group first";
    recipientSelect.appendChild(placeholder);

    if (group) {
      Array.from(new Set(group.members)).filter(function (member) {
        return member && member !== currentUser;
      }).forEach(function (member) {
        const option = document.createElement("option");
        option.value = member;
        option.textContent = member;
        recipientSelect.appendChild(option);
      });
    }

    recipientSelect.disabled = !group;
    if (group && Array.from(recipientSelect.options).some(function (option) {
      return option.value === selectedMember;
    })) {
      recipientSelect.value = selectedMember;
    }
  }

  function refreshDebtOptions() {
    const selectedDebt = debtSelect.value;
    const debts = getAvailableDebts(groupSelect.value);
    debtSelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = groupSelect.value
      ? "No outstanding balances in this group"
      : "Choose a group first";
    debtSelect.appendChild(placeholder);

    debts.forEach(function (debt) {
      const option = document.createElement("option");
      option.value = debt.expenseIndex + ":" + debt.settlementIndex;
      option.textContent = debt.expense.description + " · owes " +
        debt.settlement.to + " · £" +
        (debt.remainingPence / 100).toFixed(2) + " outstanding";
      debtSelect.appendChild(option);
    });

    debtSelect.disabled = debts.length === 0;
    if (debts.some(function (debt) {
      return debt.expenseIndex + ":" + debt.settlementIndex === selectedDebt;
    })) {
      debtSelect.value = selectedDebt;
    }

    const debt = getSelectedDebt();
    amountInput.max = debt ? (debt.remainingPence / 100).toFixed(2) : "";
  }

  function refreshGroupOptions() {
    const selectedGroup = groupSelect.value;
    const groups = getEligibleGroups();
    groupSelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = groups.length
      ? "Choose a group"
      : "No groups with other members";
    groupSelect.appendChild(placeholder);

    groups.forEach(function (group) {
      const option = document.createElement("option");
      option.value = group.name;
      option.textContent = group.name;
      groupSelect.appendChild(option);
    });

    if (groups.some(function (group) {
      return group.name === selectedGroup;
    })) {
      groupSelect.value = selectedGroup;
    }

    refreshRecipientOptions();
    refreshDebtOptions();
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  function formatDueDate(value) {
    const date = new Date(value + "T00:00:00");
    if (Number.isNaN(date.getTime())) return "date not set";
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function getLocalDateValue() {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return today.getFullYear() + "-" + month + "-" + day;
  }

  function getDateAfterMonths(value, months) {
    const start = new Date(value + "T00:00:00");
    const targetMonth = new Date(
      start.getFullYear(),
      start.getMonth() + months,
      1
    );
    const lastDay = new Date(
      targetMonth.getFullYear(),
      targetMonth.getMonth() + 1,
      0
    ).getDate();
    targetMonth.setDate(Math.min(start.getDate(), lastDay));

    const month = String(targetMonth.getMonth() + 1).padStart(2, "0");
    const day = String(targetMonth.getDate()).padStart(2, "0");
    return targetMonth.getFullYear() + "-" + month + "-" + day;
  }

  function createInstallments(amountPence, count, firstDueDate, requestId) {
    const baseAmount = Math.floor(amountPence / count);
    const remainder = amountPence % count;

    return Array.from({ length: count }, function (_, index) {
      return {
        id: requestId + "-" + (index + 1),
        number: index + 1,
        amountPence: baseAmount + (index < remainder ? 1 : 0),
        dueDate: getDateAfterMonths(firstDueDate, index),
        settled: false
      };
    });
  }

  function updateRepaymentFields() {
    const repayable = repaymentSelect.value === "repayable";
    dueDateField.hidden = !repayable;
    installmentCountField.hidden = !repayable;
    dueDateInput.required = repayable;
    dueDateInput.disabled = !repayable;
    installmentCountInput.required = repayable;
    installmentCountInput.disabled = !repayable;
    if (!repayable) dueDateInput.value = "";
  }

  function repaymentSummary(request) {
    if (request.repaymentType === "gift") {
      return "Gift — no repayment expected.";
    }

    if (!request.dueDate) return "Repayment schedule not set.";

    const count = Number(request.installmentCount) || 1;
    return count + (count === 1
      ? " monthly installment, starting "
      : " monthly installments, starting ") +
      formatDueDate(request.dueDate) + ".";
  }

  function getInstallments(request) {
    if (Array.isArray(request.installments)) return request.installments;

    return [{
      id: request.id + "-legacy",
      number: 1,
      amountPence: Number(request.amountPence) || 0,
      dueDate: request.dueDate || "",
      settled: false
    }];
  }

  function installmentDateLabel(installment) {
    if (!installment.dueDate) return "Date not set";

    const today = getLocalDateValue();
    if (installment.dueDate < today) {
      return "Overdue · " + formatDueDate(installment.dueDate);
    }
    if (installment.dueDate === today) return "Due today";
    return "Due " + formatDueDate(installment.dueDate);
  }

  function renderInstallments() {
    const currentUser = getCurrentUser();
    const rows = [];

    getRequests().forEach(function (request) {
      if (request.status !== "accepted" || request.repaymentType === "gift" ||
          (request.requester !== currentUser &&
            request.recipient !== currentUser)) {
        return;
      }

      getInstallments(request).forEach(function (installment, index) {
        rows.push({ request: request, installment: installment, index: index });
      });
    });

    rows.sort(function (first, second) {
      if (first.installment.settled !== second.installment.settled) {
        return first.installment.settled ? 1 : -1;
      }
      return (first.installment.dueDate || "").localeCompare(
        second.installment.dueDate || ""
      );
    });
    installmentsList.replaceChildren();

    if (rows.length === 0) {
      const empty = document.createElement("p");
      empty.className = "list-group-item text-muted";
      empty.textContent = "No accepted repayable cover-ups yet.";
      installmentsList.appendChild(empty);
      return;
    }

    rows.forEach(function (row) {
      const request = row.request;
      const installment = row.installment;
      const item = document.createElement("article");
      item.className =
        "list-group-item d-flex justify-content-between align-items-center gap-3";

      const details = document.createElement("div");
      const heading = document.createElement("h2");
      heading.className = "h6 mb-1";
      heading.textContent = "Installment " + installment.number + " of " +
        getInstallments(request).length + " · £" +
        (installment.amountPence / 100).toFixed(2);

      const description = document.createElement("p");
      description.className = "mb-1";
      description.textContent = request.requester === currentUser
        ? "You owe " + request.recipient + " · " + request.groupName
        : request.requester + " owes you · " + request.groupName;

      const source = getRequestSource(request);
      const sourceDescription = document.createElement("small");
      sourceDescription.className = "d-block text-muted";
      sourceDescription.textContent = source
        ? "Covers the debt to " + source.settlement.to + " for " +
          source.expense.description + "."
        : "Older repayment record with no linked expense.";

      const dueDate = document.createElement("small");
      dueDate.className = installment.settled
        ? "text-success"
        : installment.dueDate < getLocalDateValue()
          ? "text-danger"
          : "text-muted";
      dueDate.textContent = installment.settled
        ? "Settled" + (installment.settledAt
          ? " on " + formatDate(installment.settledAt)
          : "")
        : installmentDateLabel(installment);

      details.append(heading, description, sourceDescription, dueDate);

      const action = document.createElement("button");
      action.type = "button";
      action.className = installment.settled
        ? "btn btn-outline-secondary btn-sm"
        : "btn btn-outline-success btn-sm";
      action.textContent = installment.settled
        ? "Done"
        : request.recipient === currentUser
          ? "Confirm payment"
          : "Awaiting confirmation";
      action.disabled = installment.settled ||
        request.recipient !== currentUser;
      action.dataset.requestId = request.id;
      action.dataset.installmentIndex = String(row.index);

      item.append(details, action);
      installmentsList.appendChild(item);
    });
  }

  function renderRequests() {
    const currentUser = getCurrentUser();
    const requests = getRequests().filter(function (request) {
      return request.recipient === currentUser;
    }).sort(function (first, second) {
      return new Date(second.createdAt) - new Date(first.createdAt);
    });
    const pendingCount = requests.filter(function (request) {
      return request.status === "pending";
    }).length;

    badge.textContent = pendingCount > 99 ? "99+" : String(pendingCount);
    badge.hidden = pendingCount === 0;
    requestsList.replaceChildren();

    if (requests.length === 0) {
      const empty = document.createElement("p");
      empty.className = "list-group-item text-muted";
      empty.textContent = "No one has asked you for a cover-up.";
      requestsList.appendChild(empty);
      return;
    }

    requests.forEach(function (request) {
      const item = document.createElement("article");
      item.className = "list-group-item";

      const heading = document.createElement("h3");
      heading.className = "h6 mb-1";
      heading.textContent = request.requester + " asked you to cover £" +
        (request.amountPence / 100).toFixed(2) + " in " + request.groupName;

      const details = document.createElement("p");
      details.className = "mb-2";
      details.textContent = request.note || "No explanation provided.";

      const source = getRequestSource(request);
      const coveredDebt = document.createElement("p");
      coveredDebt.className = "small mb-2";
      coveredDebt.textContent = source
        ? "Covers " + request.requester + "'s debt to " +
          source.settlement.to + " for " + source.expense.description + "."
        : "This request is not linked to an outstanding expense.";

      const meta = document.createElement("small");
      meta.className = "d-block text-muted mb-2";
      meta.textContent = formatDate(request.createdAt);

      const repayment = document.createElement("p");
      repayment.className = "small mb-2";
      repayment.textContent = repaymentSummary(request);

      item.append(heading, details, coveredDebt, meta, repayment);

      if (request.status === "pending") {
        const actions = document.createElement("div");
        actions.className = "d-flex gap-2";
        const availableSourceAmount = getAvailableSourceAmount(request);

        ["accepted", "declined"].forEach(function (status) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = status === "accepted"
            ? "btn btn-primary btn-sm"
            : "btn btn-outline-secondary btn-sm";
          button.dataset.requestId = request.id;
          button.dataset.status = status;
          button.textContent = status === "accepted"
            ? "I can cover this"
            : "Decline";
          button.disabled = status === "accepted" &&
            (availableSourceAmount === null ||
              availableSourceAmount < Number(request.amountPence));
          actions.appendChild(button);
        });

        if (availableSourceAmount === null ||
            availableSourceAmount < Number(request.amountPence)) {
          const warning = document.createElement("p");
          warning.className = "small text-danger mt-2 mb-0";
          warning.textContent =
            "The linked balance is no longer available for this request.";
          item.appendChild(warning);
        }

        item.appendChild(actions);
      } else {
        const status = document.createElement("span");
        status.className = request.status === "accepted"
          ? "badge text-bg-success"
          : "badge text-bg-secondary";
        status.textContent = request.status === "accepted"
          ? "You agreed to cover this"
          : "Declined";
        item.appendChild(status);
      }

      requestsList.appendChild(item);
    });
  }

  repaymentSelect.addEventListener("change", updateRepaymentFields);
  dueDateInput.min = getLocalDateValue();
  updateRepaymentFields();

  groupSelect.addEventListener("change", function () {
    refreshRecipientOptions();
    refreshDebtOptions();
  });
  debtSelect.addEventListener("change", refreshDebtOptions);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    message.className = "small mb-3 text-danger";
    message.textContent = "";

    const currentUser = getCurrentUser();
    const group = getEligibleGroups().find(function (item) {
      return item.name === groupSelect.value;
    });
    const recipient = recipientSelect.value;
    const amountPence = Math.round(Number(amountInput.value) * 100);
    const debt = getSelectedDebt();
    const repaymentType = repaymentSelect.value;
    const dueDate = dueDateInput.value;
    const installmentCount = Number(installmentCountInput.value);

    if (!currentUser || !group || !group.members.includes(recipient) ||
        recipient === currentUser || !debt ||
        !Number.isSafeInteger(amountPence) || amountPence < 1 ||
        amountPence > debt.remainingPence ||
        !["repayable", "gift"].includes(repaymentType) ||
        (repaymentType === "repayable" &&
          (!dueDate || dueDate < dueDateInput.min ||
            !Number.isInteger(installmentCount) ||
            installmentCount < 1 || installmentCount > 24 ||
            installmentCount > amountPence))) {
      message.textContent =
        "Choose an outstanding balance, enter an amount within its remaining value, and provide a valid repayment schedule.";
      return;
    }

    const expenses = getExpenses();
    const sourceExpense = expenses[debt.expenseIndex];
    const sourceSettlement =
      sourceExpense.settlements[debt.settlementIndex];
    sourceExpense.id = sourceExpense.id ||
      Date.now().toString() + "-" + Math.random().toString(36).slice(2);
    sourceSettlement.id = sourceSettlement.id ||
      Date.now().toString() + "-" + Math.random().toString(36).slice(2);
    localStorage.setItem(expensesStorageKey, JSON.stringify(expenses));

    const requestId =
      Date.now().toString() + "-" + Math.random().toString(36).slice(2);
    const installments = repaymentType === "repayable"
      ? createInstallments(
          amountPence,
          installmentCount,
          dueDate,
          requestId
        )
      : [];
    const requests = getRequests();
    requests.unshift({
      id: requestId,
      groupName: group.name,
      requester: currentUser,
      recipient: recipient,
      amountPence: amountPence,
      repaymentType: repaymentType,
      dueDate: repaymentType === "repayable" ? dueDate : null,
      installmentCount: repaymentType === "repayable"
        ? installmentCount
        : 0,
      installments: installments,
      sourceExpenseId: sourceExpense.id,
      sourceSettlementId: sourceSettlement.id,
      sourceExpenseIndex: debt.expenseIndex,
      sourceSettlementIndex: debt.settlementIndex,
      note: document.getElementById("coverUpNote").value.trim(),
      status: "pending",
      createdAt: new Date().toISOString()
    });
    saveRequests(requests);

    message.className = "small mb-3 text-success";
    message.textContent = "Request sent to " + recipient + " to cover £" +
      (amountPence / 100).toFixed(2) + " of your existing balance.";
    amountInput.value = "";
    document.getElementById("coverUpNote").value = "";
    dueDateInput.value = "";
  });

  requestsList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-request-id]");
    if (!button) return;

    const requests = getRequests();
    const request = requests.find(function (item) {
      return item.id === button.dataset.requestId;
    });

    if (!request || request.recipient !== getCurrentUser() ||
        request.status !== "pending") {
      return;
    }

    if (button.dataset.status === "accepted") {
      const expenses = getExpenses();
      const source = getRequestSource(request, expenses);
      const availableSourceAmount = getAvailableSourceAmount(request, expenses);
      if (!source || availableSourceAmount === null ||
          availableSourceAmount < Number(request.amountPence)) {
        return;
      }

      source.settlement.coveredPence =
        (Number(source.settlement.coveredPence) || 0) +
        Number(request.amountPence);
      localStorage.setItem(expensesStorageKey, JSON.stringify(expenses));
      request.acceptedAt = new Date().toISOString();
    }

    request.status = button.dataset.status;
    saveRequests(requests);

    if (request.status === "accepted") {
      const requestAmount = "£" + (request.amountPence / 100).toFixed(2);
      const successMessage = request.repaymentType === "gift"
        ? "Your cover-up request to " + request.recipient + " for " +
          requestAmount + " was successful; it was accepted as a gift."
        : "Your cover-up request to " + request.recipient + " for " +
          requestAmount + " was successful. Repayments are listed in Installments.";

      window.dispatchEvent(new CustomEvent("settleupNotification", {
        detail: {
          message: successMessage,
          recipient: request.requester
        }
      }));
    }
  });

  installmentsList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-installment-index]");
    if (!button) return;

    const requests = getRequests();
    const request = requests.find(function (item) {
      return item.id === button.dataset.requestId;
    });
    const currentUser = getCurrentUser();

    if (!request || request.recipient !== currentUser ||
        request.status !== "accepted" || request.repaymentType === "gift") {
      return;
    }

    if (!Array.isArray(request.installments)) {
      request.installments = getInstallments(request);
    }
    const installment = request.installments[
      Number(button.dataset.installmentIndex)
    ];
    if (!installment || installment.settled) return;

    installment.settled = true;
    installment.settledAt = new Date().toISOString();
    installment.settledBy = currentUser;
    saveRequests(requests);
  });

  window.addEventListener("settleupDataChanged", function () {
    refreshGroupOptions();
    renderRequests();
    renderInstallments();
  });

  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === requestsStorageKey ||
        event.key === groupsStorageKey || event.key === currentUserKey ||
        event.key === expensesStorageKey) {
      refreshGroupOptions();
      renderRequests();
      renderInstallments();
    }
  });

  refreshGroupOptions();
  renderRequests();
  renderInstallments();
})();
