const buttons = document.querySelectorAll(".sidebar [data-page]");
const pages = document.querySelectorAll(".page");

buttons.forEach(function (button) {
  button.addEventListener("click", function () {
    // Show the section whose id matches the button's data-page value
    pages.forEach(function (page) {
      page.classList.add("d-none");
    });

    document.getElementById(button.dataset.page).classList.remove("d-none");

    // Highlight the selected button
    buttons.forEach(function (item) {
      item.classList.remove("btn-primary");
      item.classList.add("btn-light");
      item.setAttribute("aria-pressed", "false");
    });

    button.classList.remove("btn-light");
    button.classList.add("btn-primary");
    button.setAttribute("aria-pressed", "true");
  });
});