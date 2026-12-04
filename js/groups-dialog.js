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

  groups.push({
    id: Date.now().toString(),
    name: name,
    description: description,
    members: members
  });

  saveGroups(groups);
  window.dispatchEvent(new CustomEvent("settleupNotification", {
    detail: { message: 'Group created: "' + name + '"' }
  }));
  renderGroups();
  groupForm.reset();

  bootstrap.Modal
    .getOrCreateInstance(document.getElementById("groupModal"))
    .hide();
});

// Restore saved groups when the page loads
renderGroups();