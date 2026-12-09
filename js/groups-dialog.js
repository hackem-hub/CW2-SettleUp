const groupForm = document.getElementById("createGroupForm");
const groupsList = document.getElementById("groupsList");
const storageKey = "settleupGroups";

function loadGroups() {
  return JSON.parse(localStorage.getItem(storageKey) || "[]");
}

function saveGroups(groups) {
  localStorage.setItem(storageKey, JSON.stringify(groups));
  window.dispatchEvent(new Event("settleupDataChanged"));

}

function showGroupDetails(group) {
  const title = document.getElementById("groupDetailsTitle");
  const body = document.getElementById("groupDetailsBody");
  body.replaceChildren();
  title.textContent = group.name + " details";

  const addDetail = function (label, value) {
    const paragraph = document.createElement("p");
    paragraph.className = "mb-2";

    const heading = document.createElement("strong");
    heading.textContent = label + ": ";
    paragraph.append(heading, document.createTextNode(value));
    body.appendChild(paragraph);
  };

  const createdAt = group.createdAt
    ? new Date(group.createdAt)
    : Number(group.id)
      ? new Date(Number(group.id))
      : null;
  addDetail("Description", group.description || "No description");
  addDetail(
    "Created",
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleString("en-GB", {
          dateStyle: "medium",
          timeStyle: "short"
        })
      : "Date not available"
  );
  addDetail(
    "Members",
    Array.isArray(group.members) && group.members.length
      ? group.members.join(", ")
      : "No members added"
  );

  const expenses = JSON.parse(localStorage.getItem("settleupExpenses") || "[]")
    .filter(function (expense) {
      return expense.groupName === group.name;
    });
  const expensesHeading = document.createElement("h3");
  expensesHeading.className = "h6 mt-3";
  expensesHeading.textContent = "Expenses";

  const expensesList = document.createElement("ul");
  expensesList.className = "mb-0";
  if (expenses.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No expenses in this group yet.";
    expensesList.appendChild(empty);
  } else {
    expenses.forEach(function (expense) {
      const item = document.createElement("li");
      item.textContent = expense.description + " — £" +
        (Number(expense.totalPence) / 100).toFixed(2);
      expensesList.appendChild(item);
    });
  }
  body.append(expensesHeading, expensesList);

  bootstrap.Modal
    .getOrCreateInstance(document.getElementById("groupDetailsModal"))
    .show();
}

// refresh every time there is change in group name 

function refreshGroupOptions() {
  const groupSelect = document.getElementById("expenseGroup");

  groupSelect
    .querySelectorAll("option:not([value=''])")
    .forEach(function (option) {
      option.remove();
    });

  loadGroups().forEach(function (group) {
    const option = document.createElement("option");
    option.value = group.name;
    option.textContent = group.name;
    groupSelect.appendChild(option);
  });

}

function createGroupRow(group) {
  const row = document.createElement("div");
  row.className =
    "list-group-item d-flex justify-content-between align-items-center";

  const details = document.createElement("div");

  const title = document.createElement("h3");
  title.className = "h6 mb-1 group-name";
  title.textContent = group.name;

  const descriptionText = document.createElement("small");
  descriptionText.className = "text-muted d-block";
  descriptionText.textContent = group.description || "No description";

  const memberText = document.createElement("small");
  memberText.className = "text-muted d-block";
  memberText.textContent = group.members.length
    ? "Members: " + group.members.join(", ")
    : "No members added";

  details.append(title, descriptionText, memberText);

  const actions = document.createElement("div");
  actions.className = "d-flex gap-2";

  const viewButton = document.createElement("button");
  viewButton.type = "button";
  viewButton.className = "btn btn-outline-primary btn-sm";
  viewButton.textContent = "View";
  viewButton.addEventListener("click", function () {
    showGroupDetails(group);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "btn btn-outline-danger btn-sm";
  deleteButton.textContent = "Delete";

  deleteButton.addEventListener("click", function () {
    const remainingGroups = loadGroups().filter(function (savedGroup) {
      return savedGroup.id !== group.id;
    });

    saveGroups(remainingGroups);
    renderGroups();
  });

  actions.append(viewButton, deleteButton);
  row.append(details, actions);

  return row;
}

function renderGroups() {
  groupsList.replaceChildren();

  loadGroups().forEach(function (group) {
    groupsList.appendChild(createGroupRow(group));
  });

  refreshGroupOptions();
}

groupForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("groupName").value.trim();
  const description = document
    .getElementById("groupDescription")
    .value.trim();

  const members = document
    .getElementById("groupMembers")
    .value.split(",")
    .map(function (member) {
      return member.trim();
    })
    .filter(function (member) {
      return member !== "";
    });

  const groups = loadGroups();
  const createdAt = new Date().toISOString();

  groups.push({
    id: Date.now().toString(),
    name: name,
    description: description,
    members: members,
    createdAt: createdAt
  });

  saveGroups(groups);
  window.dispatchEvent(new CustomEvent("settleupNotification", {
    detail: { message: 'Group created: "' + name + '"' }
  }));
  renderGroups();
  groupForm.reset();

  const groupModal = document.getElementById("groupModal");

  const expenseModal = document.getElementById("expenseModal");
  const expenseGroup = document.getElementById("expenseGroup");
  expenseGroup.value = name;

  bootstrap.Modal.getOrCreateInstance(groupModal).hide();
});

document.getElementById("groupModal").addEventListener("hidden.bs.modal", function () {
  const expenseModalElement = document.getElementById("expenseModal");
  if (expenseModalElement.dataset.returnToExpense === "true") {
    expenseModalElement.dataset.returnToExpense = "false";
    bootstrap.Modal.getOrCreateInstance(expenseModalElement).show();
  }
});

// Restore saved groups when the page loads
renderGroups();