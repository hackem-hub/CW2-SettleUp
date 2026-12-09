const profileKey = "settleupCurrentUser";
const profileModal = document.getElementById("profileModal");
const profileName = document.getElementById("profileName");
const currentUserName = document.getElementById("currentUserName");

function showProfileModal() {
  bootstrap.Modal.getOrCreateInstance(profileModal).show();
}

const savedName = localStorage.getItem(profileKey);

if (savedName) {
  currentUserName.textContent = savedName;
} else {
  showProfileModal();
}

document.getElementById("profileForm").addEventListener("submit", function (event) {
  event.preventDefault();

  const name = profileName.value.trim();
  if (!name) return;

  localStorage.setItem(profileKey, name);
  currentUserName.textContent = name;
  window.dispatchEvent(new Event("settleupDataChanged"));
  bootstrap.Modal.getOrCreateInstance(profileModal).hide();
});

document.getElementById("changeProfileButton").addEventListener("click", function () {
  profileName.value = localStorage.getItem(profileKey) || "";
  showProfileModal();
});