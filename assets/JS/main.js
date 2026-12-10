const stiKnapper = document.querySelectorAll(".action-btn--selectable");

stiKnapper.forEach(function (knap) {
    knap.addEventListener("click", function () {
        const varAktiv = knap.classList.contains("is-active");

        // fjern aktiv fra alle
        stiKnapper.forEach(k => k.classList.remove("is-active"));

        // hvis den ikke var aktiv før, så aktiver den nu
        if (!varAktiv) {
            knap.classList.add("is-active");
        }
    });
});

const modal = document.getElementById("login-modal");

// åbn og luk
document.getElementById("login-knap").addEventListener("click", () => modal.showModal());
document.getElementById("modal-luk").addEventListener("click", () => modal.close());

// luk ved klik på den mørke baggrund
modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
});

// faner: Login / Opret
const faner = document.querySelectorAll(".modal__tab");
const paneler = document.querySelectorAll(".modal__panel");

faner.forEach(function (fane) {
    fane.addEventListener("click", function () {
        faner.forEach(f => f.classList.remove("is-active"));
        paneler.forEach(p => p.hidden = true);

        fane.classList.add("is-active");
        document.getElementById("panel-" + fane.dataset.tab).hidden = false;
    });
});