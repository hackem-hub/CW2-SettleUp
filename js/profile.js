const profileKey = "settleupCurrentUser";
const profileModal = document.getElementById("profileModal");
const profileName = document.getElementById("profileName");
const currentUserName = document.getElementById("currentUserName");
const welcomeModalElement = document.getElementById("welcomeModal");
const welcomeUserName = document.getElementById("welcomeUserName");
let shouldShowWelcome = false;

function showProfileModal() {
  bootstrap.Modal.getOrCreateInstance(profileModal).show();
}

profileModal.addEventListener("hidden.bs.modal", function () {
  if (!shouldShowWelcome) return;

  shouldShowWelcome = false;
  welcomeUserName.textContent = localStorage.getItem(profileKey) || "";
  bootstrap.Modal.getOrCreateInstance(welcomeModalElement).show();
});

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
  shouldShowWelcome = true;
  document.activeElement.blur();
  bootstrap.Modal.getOrCreateInstance(profileModal).hide();
});

document.getElementById("changeProfileButton").addEventListener("click", function () {
  profileName.value = localStorage.getItem(profileKey) || "";
  showProfileModal();
});