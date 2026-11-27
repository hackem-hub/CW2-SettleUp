const groupForm = document.getElementById("createGroupForm");

groupForm.addEventListener("submit", function (event) {
 console.log("button clickd for create group");
  event.preventDefault(); // Keep the page from reloading

  const name = document.getElementById("groupName").value.trim();
  const description = document.getElementById("groupDescription").value.trim();

  const row = document.createElement("div");
  row.className = "list-group-item d-flex justify-content-between align-items-center";

  const details = document.createElement("div");

  const title = document.createElement("h3");
  title.className = "h6 mb-1 group-name";
  title.textContent = name;

  const descriptionText = document.createElement("small");
  descriptionText.className = "text-muted";
  descriptionText.textContent = description || "No description";

  details.append(title, descriptionText);


  const viewButton = document.createElement("button");
  viewButton.type = "button";
  viewButton.className = "btn btn-outline-primary btn-sm";
  viewButton.textContent = "View";

  const deleteButton = document.createElement('button');
  deleteButton.type = "button";
  deleteButton.className = "btn btn-outline-danger btn-sm";
  deleteButton.textContent = "Delete";

  deleteButton.addEventListener("click", function (){
    row.remove();
    // so everytime row is remove it call refreshgroup option to scan for current status
    refreshGroupOptions(); // Refresh the options in the select dropdown

  })

  const actions = document.createElement("div");
  actions.className = "d-flex gap-2";
  actions.append(viewButton,deleteButton);

  row.append(details, actions);
  document.getElementById("groupsList").appendChild(row);
  refreshGroupOptions();
  groupForm.reset();

  const modalElement = document.getElementById("groupModal");
  bootstrap.Modal.getInstance(modalElement).hide();
});


// refresh every time new group is added
function refreshGroupOptions() {
  const groupSelect = document.getElementById("expenseGroup");

  groupSelect.querySelectorAll("option:not([value=''])").forEach(function (option) {
    option.remove();
  });

  document.querySelectorAll("#groupsList .group-name").forEach(function (title) {
    const name = title.textContent.trim();
    const option = document.createElement("option");

    option.value = name;
    option.textContent = name;
    groupSelect.appendChild(option);
  });
}

refreshGroupOptions();