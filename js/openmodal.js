// function openModal(){
//     const modalElement = document.getElementById("expenseModal");
//     const expenseModal = new bootstrap.Modal(modalElement);
//     expenseModal.show();
// }

const triggerness = document.getElementById("triggermodal");

triggerness.addEventListener("click", function() {
    const modalElement = document.getElementById("expenseModal");
    const expenseModal = new bootstrap.Modal(modalElement);
    expenseModal.show();
})