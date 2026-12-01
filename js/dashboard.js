function updateDashboard() {
  const currentUser = localStorage.getItem("settleupCurrentUser") || "";
  const groups = JSON.parse(localStorage.getItem("settleupGroups") || "[]");
  const expenses = JSON.parse(localStorage.getItem("settleupExpenses") || "[]");

  let owedPence = 0;
  let owePence = 0;

  expenses.forEach(function (expense) {
    (expense.settlements || []).forEach(function (settlement) {
      if (settlement.to === currentUser) {
        owedPence += Number(settlement.amountPence) || 0;
      }
      if (settlement.from === currentUser) {
        owePence += Number(settlement.amountPence) || 0;
      }
    });
  });

  const myGroups = groups.filter(function (group) {
    return Array.isArray(group.members) &&
      group.members.includes(currentUser);
  });

  const money = function (pence) {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP"
    }).format(pence / 100);
  };

  //document.getElementById("youAreOwedTotal").textContent = money(owedPence);
  //document.getElementById("youOweTotal").textContent = money(owePence);
  document.getElementById("totalBalance").textContent =money(owedPence - owePence);
  document.getElementById("groupsCount").textContent = myGroups.length;
}

updateDashboard();
window.addEventListener("settleupDataChanged", updateDashboard);
