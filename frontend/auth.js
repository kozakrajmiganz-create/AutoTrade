const API = "http://localhost:3000";
const $ = (id) => document.getElementById(id);

function showMessage(text) {
    $("auth-message").textContent = text;
}

function showLoggedIn(user) {
    $("login-form").hidden = true;
    $("auth-status").hidden = false;
    $("auth-status-text").textContent = `Bejelentkezve: ${user.nev} (${user.szerepkor})`;
    showMessage("");
}

function showLoggedOut() {
    $("auth-status").hidden = true;
    $("login-form").hidden = false;
    showMessage("");
}

async function api(path, options = {}) {
    const token = localStorage.getItem("token");
    let res;
    try {
        res = await fetch(API + path, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        });
    } catch {
        throw new Error("A szerver nem érhető el.");
    }
    let data = {};
    try {
        data = await res.json();
    } catch { }
    if (!res.ok) throw new Error(data.message || "Ismeretlen hiba.");
    return data;
}

$("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const { token, user } = await api("/api/login", {
            method: "POST",
            body: JSON.stringify({
                email: $("login-email").value,
                jelszo: $("login-jelszo").value,
            }),
        });
        localStorage.setItem("token", token);
        $("login-jelszo").value = "";
        showLoggedIn(user);
    } catch (err) {
        showMessage(err.message);
    }
});

$("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("token");
    showLoggedOut();
});

(async function init() {
    if (!localStorage.getItem("token")) return showLoggedOut();
    try {
        showLoggedIn(await api("/api/me"));
    } catch {
        localStorage.removeItem("token");
        showLoggedOut();
    }
})();