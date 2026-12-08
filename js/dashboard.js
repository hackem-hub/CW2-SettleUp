function updateDashboard() {
  const currentUser = localStorage.getItem("settleupCurrentUser") || "";
  const groups = JSON.parse(localStorage.getItem("settleupGroups") || "[]");
  const expenses = JSON.parse(localStorage.getItem("settleupExpenses") || "[]");
  const coverUpRequests = JSON.parse(
    localStorage.getItem("settleupCoverUpRequests") || "[]"
  );
  const myGroups = groups.filter(function (group) {
    return Array.isArray(group.members) && group.members.includes(currentUser);
  });
  const myGroupNames = new Set(myGroups.map(function (group) {
    return group.name;
  }));
  const groupExpenses = new Map();
  const owedByPerson = new Map();
  const owedToPerson = new Map();
  const groupBalances = new Map();
  let owedPence = 0;
  let owePence = 0;

  expenses.forEach(function (expense) {
    groupExpenses.set(
      expense.groupName,
      (groupExpenses.get(expense.groupName) || 0) + 1
    );

    if (expense.settled) return;

    (expense.settlements || []).forEach(function (settlement) {
      const amountPence = Math.max(
        0,
        (Number(settlement.amountPence) || 0) -
          (Number(settlement.coveredPence) || 0)
      );
      if (amountPence === 0) return;

      if (settlement.to === currentUser) {
        owedPence += amountPence;
        owedByPerson.set(
          settlement.from,
          (owedByPerson.get(settlement.from) || 0) + amountPence
        );
        groupBalances.set(
          expense.groupName,
          (groupBalances.get(expense.groupName) || 0) + amountPence
        );
      }

      if (settlement.from === currentUser) {
        owePence += amountPence;
        owedToPerson.set(
          settlement.to,
          (owedToPerson.get(settlement.to) || 0) + amountPence
        );
        groupBalances.set(
          expense.groupName,
          (groupBalances.get(expense.groupName) || 0) - amountPence
        );
      }
    });
  });

  const money = function (pence) {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP"
    }).format(pence / 100);
  };

  const formatCoverUpDueDate = function (value) {
    const date = new Date(value + "T00:00:00");
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const totalBalance = document.getElementById("totalBalance");
  const netBalance = owedPence - owePence;
  totalBalance.textContent = money(netBalance);
  totalBalance.classList.toggle("text-success", netBalance > 0);
  totalBalance.classList.toggle("text-danger", netBalance < 0);

  const balanceSummary = document.getElementById("balanceSummary");
  balanceSummary.textContent = netBalance > 0
    ? "You are owed " + money(netBalance)
    : netBalance < 0
      ? "You owe " + money(-netBalance)
      : "You're all settled up.";
  balanceSummary.classList.toggle("text-success", netBalance > 0);
  balanceSummary.classList.toggle("text-danger", netBalance < 0);

  const balancesPageTotal = document.getElementById("balancesPageTotal");
  balancesPageTotal.textContent = money(netBalance);
  balancesPageTotal.classList.toggle("text-success", netBalance > 0);
  balancesPageTotal.classList.toggle("text-danger", netBalance < 0);

  const balancesPageSummary = document.getElementById("balancesPageSummary");
  balancesPageSummary.textContent = balanceSummary.textContent;
  balancesPageSummary.classList.toggle("text-success", netBalance > 0);
  balancesPageSummary.classList.toggle("text-danger", netBalance < 0);

  const renderPersonBalances = function (
    containerId,
    balances,
    emptyText,
    amountClass
  ) {
    const container = document.getElementById(containerId);
    container.replaceChildren();

    if (balances.size === 0) {
      const empty = document.createElement("li");
      empty.className = "list-group-item text-muted";
      empty.textContent = emptyText;
      container.appendChild(empty);
      return;
    }

    balances.forEach(function (amountPence, name) {
      const item = document.createElement("li");
      item.className =
        "list-group-item d-flex justify-content-between align-items-center";

      const person = document.createElement("span");
      person.textContent = name;

      const amount = document.createElement("strong");
      amount.className = amountClass;
      amount.textContent = money(amountPence);

      item.append(person, amount);
      container.appendChild(item);
    });
  };

  renderPersonBalances(
    "balancesOwedList",
    owedByPerson,
    "No one owes you.",
    "text-success"
  );
  renderPersonBalances(
    "balancesOweList",
    owedToPerson,
    "You don't owe anyone.",
    "text-danger"
  );
  renderPersonBalances(
    "balancesPageOwedList",
    owedByPerson,
    "No one owes you.",
    "text-success"
  );
  renderPersonBalances(
    "balancesPageOweList",
    owedToPerson,
    "You don't owe anyone.",
    "text-danger"
  );

  const groupsList = document.getElementById("groupsDashboardList");
  groupsList.replaceChildren();

  if (myGroups.length === 0) {
    const empty = document.createElement("p");
    empty.className = "text-muted mb-0";
    empty.textContent = "Create or join a group to see it here.";
    groupsList.appendChild(empty);
  } else {
    myGroups.forEach(function (group) {
      const item = document.createElement("div");
      item.className =
        "list-group-item d-flex justify-content-between align-items-center gap-3";

      const details = document.createElement("div");
      const name = document.createElement("h3");
      name.className = "h6 mb-1";
      name.textContent = group.name;

      const meta = document.createElement("small");
      meta.className = "text-muted";
      const expenseCount = groupExpenses.get(group.name) || 0;
      meta.textContent = group.members.length + " members · " +
        expenseCount + (expenseCount === 1 ? " expense" : " expenses");
      details.append(name, meta);

      const balance = document.createElement("strong");
      const netGroupBalance = groupBalances.get(group.name) || 0;
      balance.className = netGroupBalance > 0
        ? "text-success text-nowrap"
        : netGroupBalance < 0
          ? "text-danger text-nowrap"
          : "text-muted text-nowrap";
      balance.textContent = netGroupBalance > 0
        ? "You are owed " + money(netGroupBalance)
        : netGroupBalance < 0
          ? "You owe " + money(-netGroupBalance)
          : "Settled up";

      item.append(details, balance);
      groupsList.appendChild(item);
    });
  }

  const activityEvents = expenses.filter(function (expense) {
    return myGroupNames.has(expense.groupName);
  }).map(function (expense) {
    return { type: "expense", data: expense, createdAt: expense.createdAt };
  });

  coverUpRequests.filter(function (request) {
    return request.status === "accepted" &&
      (request.requester === currentUser || request.recipient === currentUser);
  }).forEach(function (request) {
    activityEvents.push({
      type: "cover-up",
      data: request,
      createdAt: request.createdAt
    });
  });

  activityEvents.sort(function (first, second) {
    return new Date(second.createdAt) - new Date(first.createdAt);
  });

  const renderActivity = function (containerId, events, limit) {
    const container = document.getElementById(containerId);
    container.replaceChildren();

    if (events.length === 0) {
      const empty = document.createElement("p");
      empty.className = "list-group-item text-muted";
      empty.textContent = "No recent activity yet.";
      container.appendChild(empty);
      return;
    }

    events.slice(0, limit).forEach(function (activity) {
      const item = document.createElement("div");
      item.className =
        "list-group-item d-flex justify-content-between align-items-center gap-3";

      const details = document.createElement("div");
      const description = document.createElement("p");
      description.className = "mb-1";
      const data = activity.data;
      const amountPence = Number(activity.type === "expense"
        ? data.totalPence
        : data.amountPence) || 0;

      if (activity.type === "expense") {
        description.textContent = data.description + " · " + data.groupName;
      } else {
        description.textContent = (data.requester === currentUser
          ? data.recipient + " agreed to cover for you"
          : "You agreed to cover for " + data.requester) +
          " · " + data.groupName;
      }

      const meta = document.createElement("small");
      meta.className = "text-muted";
      const createdAt = activity.createdAt
        ? new Date(activity.createdAt)
        : null;
      meta.textContent = money(amountPence) +
        (createdAt && !Number.isNaN(createdAt.getTime())
          ? " · " + createdAt.toLocaleString("en-GB", {
              dateStyle: "medium",
              timeStyle: "short"
            })
          : "");
      if (activity.type === "expense" && data.settled) {
        meta.textContent += " · Settled";
      }
      if (activity.type === "cover-up") {
        meta.textContent += data.repaymentType === "gift"
          ? " · Gift"
          : data.dueDate
            ? " · Repayment due " +
              (formatCoverUpDueDate(data.dueDate) || "date not set")
            : " · Repayment date not set";
      }

      details.append(description, meta);
      item.appendChild(details);
      container.appendChild(item);
    });
  };

  renderActivity("activityList", activityEvents, 5);
  renderActivity("activityTimelineList", activityEvents, activityEvents.length);
}

updateDashboard();
window.addEventListener("settleupDataChanged", updateDashboard);
window.addEventListener("storage", updateDashboard);
