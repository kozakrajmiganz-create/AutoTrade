import { spawn } from "node:child_process";

const server = spawn("node", ["server.js"], { stdio: "inherit" });

await new Promise((r) => setTimeout(r, 1500));

try {
    const response = await fetch("http://localhost:3000/api/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            nev: "Teszt Elek",
            email: "teszt@autotrade.hu",
            jelszo: "titok123",
            telefon: "06309998877",
            szerepkor: "vasarlo"
        })
    });

    const data = await response.json();
    console.log("Státusz:", response.status);
    console.log("Válasz:", data);
} finally {
    server.kill();
}
