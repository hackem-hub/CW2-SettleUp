const button = document.getElementById("addExpense");

button.addEventListener("click", function() {

    console.log("Button clicked");

    let amount = 100;

    let members = 2;

    let splitAmount = amount / members;

    console.log(splitAmount);

});