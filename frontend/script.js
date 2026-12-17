const gomb = document.getElementById("gomb");
const p = document.getElementById("p");
const idInput = document.getElementById("id");

gomb.addEventListener("click", async () => {
    console.log("clicke log");

    if (idInput.value !== "user") {
        alert("Hibás azonosító!");
        return;
    }

    const response = await fetch("http://localhost:3000/api/response", {
        method: "GET",
        headers: { "Content-Type": "application/json" }
    });

    const data = await response.json();
    console.log(data);

    p.innerHTML = data
        .map((user) => `ID: ${user.id} Name: ${user.nev}`)
        .join("<br>");
});