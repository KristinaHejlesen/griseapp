// main.js bruges på ALLE sider. Her ligger login, opret bruger og profil, så de kun findes ét sted.
// den skal stå FØR app.js i html-filerne, fordi app.js bruger brugerKlar herfra.

// spørger serveren hvem der er logget ind.
// giver { navn, brugerrettighed } hvis nogen er logget ind, ellers null
async function hentBruger() {
    try {
        const respons = await fetch("/minBruger");
        return await respons.json();
    } catch (error) {
        console.log("Fejl:", error);
        return null;
    }
}

// en promise som app.js kan vente på (await brugerKlar), så den kender brugerens rettigheder, før knapperne bygges
const brugerKlar = hentBruger();

// bygger navbaren nederst på siden med ikon og tekst. Så skal den ikke kopieres ind i hver html-fil.
// ikonerne ligger i assets/img som .svg. Hvert ikon findes i en "regular" (hul) og en "solid" (fyldt) udgave.
const IKON_MAPPE = "/assets/img/";
function ikonSti(navn, fyldt) {
    return IKON_MAPPE + navn + (fyldt ? "-solid" : "-regular") + "-full.svg";
}
// skifter et ikon mellem hul og fyldt. Ikonet vises som en maske i CSS, så farven styres af teksten (currentColor)
function saetIkon(punktId, fyldt) {
    const ikon = document.querySelector("#" + punktId + " .nav-ikon");
    ikon.style.setProperty("--ikon", "url(" + ikonSti(ikon.dataset.ikon, fyldt) + ")");
}

function byggNavbar() {
    document.body.insertAdjacentHTML("afterbegin", `
    <div class="navbar">
        <nav>
            <ul>
                <li>
                    <a id="hjem-knap" class="nav-punkt" href="/">
                        <span class="nav-ikon" data-ikon="house"></span>
                        <span class="nav-tekst">Hjem</span>
                    </a>
                </li>
                <li>
                    <a id="opret-gris-knap" class="nav-punkt" href="/opretgris">
                        <span class="nav-ikon" data-ikon="square-plus"></span>
                        <span class="nav-tekst">Tilføj dyr</span>
                    </a>
                </li>
                <li>
                    <button type="button" id="login-knap" class="nav-punkt">
                        <span class="nav-ikon" data-ikon="user"></span>
                        <span class="nav-tekst">Login</span>
                    </button>
                </li>
            </ul>
        </nav>
    </div>
    `);

    // den side man er på får det fyldte ikon. Stisiden (/sti) hører under forsiden
    const side = location.pathname;
    saetIkon("hjem-knap", side === "/" || side === "/sti");
    saetIkon("opret-gris-knap", side === "/opretgris");
    saetIkon("login-knap", false);
}
byggNavbar();

// bygger headeren som kun vises på desktop (CSS skjuler den på mobil). Navbaren nederst skjules så på desktop
function byggHeader() {
    document.body.insertAdjacentHTML("afterbegin", `
    <header class="desktop-header">
        <a href="/" class="header-logo">SOFARM</a>
        <div class="header-bruger">
            <span id="header-tekst"></span>
            <button type="button" id="header-login-knap" class="header-knap" aria-label="Login">
                <span class="nav-ikon" data-ikon="user"></span>
            </button>
        </div>
    </header>
    `);
    saetIkon("header-login-knap", false);
}
byggHeader();

// bygger login-modalen og profil-modalen og sætter dem ind nederst på siden.
// så skal modalerne ikke kopieres ind i hver eneste html-fil
function byggModaler() {
    document.body.insertAdjacentHTML("beforeend", `
    <dialog id="login-modal" class="modal">
        <div class="modal__tabs">
            <button type="button" class="modal__tab is-active" data-tab="login">Login</button>
            <button type="button" class="modal__tab" data-tab="opret">Opret</button>
        </div>

        <button type="button" id="modal-luk" class="modal__close" aria-label="Luk">✕</button>

        <!-- Login -->
        <div class="modal__panel" id="panel-login">
            <form id="loginSubmit">
            <div class="card-label-and-input">
                <label for="loginBrugernavn">Brugernavn</label>
                <input id="loginBrugernavn" type="text" name="navn" required>
            </div>
            
                <p id="login-fejl" class="modal__error" hidden>Du har ikke en bruger</p>
                <button type="submit" class="confirm-btn">Login</button>
            </form>
        </div>

        <!-- Opret -->
        <div class="modal__panel" id="panel-opret" hidden>
            <form id="opretBrugerForm">
            <div class="card-label-and-input">
                    <label for="brugernavn">Brugernavn</label>
                    <input id="brugernavn" type="text" name="navn" required>
            </div>

            <div class="opret-check-box">
                <label for="brugerrettighed">Er du driftleder?</label>
                <input type="checkbox" id="brugerrettighed">
            </div>

                <p id="opret-fejl" class="modal__error" hidden></p>
                <button id="OpretBrugerBtn" type="submit" class="confirm-btn">Opret</button>
            </form>
        </div>
    </dialog>

    <dialog id="profil-modal" class="modal profil-modal">
        <button type="button" id="profil-luk" class="modal__close" aria-label="Luk">✕</button>
        <div class="modal__panel profil-indhold">
            <h2>Profil</h2>
            <p>Du er logget ind som <strong id="profil-navn"></strong></p>
            <p id="profil-rolle"></p>
            <button type="button" id="logud-knap" class="delete-btn">Log ud</button>
        </div>
    </dialog>
    `);
}
byggModaler();

const loginModal = document.getElementById("login-modal");
const profilModal = document.getElementById("profil-modal");

// luk med krydset
document.getElementById("modal-luk").addEventListener("click", () => loginModal.close());
document.getElementById("profil-luk").addEventListener("click", () => profilModal.close());

// luk ved klik på den mørke baggrund
loginModal.addEventListener("click", (event) => {
    if (event.target === loginModal) loginModal.close();
});
profilModal.addEventListener("click", (event) => {
    if (event.target === profilModal) profilModal.close();
});

// faner: Login / Opret
const faner = loginModal.querySelectorAll(".modal__tab");
const paneler = loginModal.querySelectorAll(".modal__panel");

faner.forEach(function (fane) {
    fane.addEventListener("click", function () {
        faner.forEach(f => f.classList.remove("is-active"));
        paneler.forEach(p => p.hidden = true);

        fane.classList.add("is-active");
        document.getElementById("panel-" + fane.dataset.tab).hidden = false;
    });
});

// sender brugernavnet til serveren. Serveren sætter en cookie hvis brugeren findes. Giver true hvis det lykkedes
async function loginMedNavn(navn) {
    const respons = await fetch("/login", {
        method: "POST",
        headers: {
            "content-Type": "application/json"
        },
        body: JSON.stringify({ navn: navn })
    });
    return respons.ok;
}

// login
const loginForm = document.getElementById("loginSubmit");
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const navn = loginForm.elements.navn.value.trim();

    if (await loginMedNavn(navn)) {
        // siden bygges forfra, så knapperne passer til brugerens rettigheder
        location.reload();
    } else {
        document.getElementById("login-fejl").hidden = false;
    }
});

// opret bruger. Når brugeren er oprettet, bliver vedkommende logget ind med det samme
const opretForm = document.getElementById("opretBrugerForm");
opretForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const navn = opretForm.elements.navn.value.trim();
    const opretFejl = document.getElementById("opret-fejl");
    opretFejl.hidden = true;

    try {
        const respons = await fetch("/gembrugerdata", {
            method: "POST",
            headers: {
                "content-Type": "application/json"
            },
            body: JSON.stringify({
                navn: navn,
                brugerrettighed: document.getElementById("brugerrettighed").checked
            })
        });
        // hvis serveren siger nej (fx at navnet er optaget), så viser vi serverens besked
        if (!respons.ok) {
            throw new Error(await respons.text());
        }
        await loginMedNavn(navn);
        location.reload();
    } catch (error) {
        console.log("Fejl:", error);
        opretFejl.textContent = error.message;
        opretFejl.hidden = false;
    }
});

// log ud
document.getElementById("logud-knap").addEventListener("click", async function () {
    await fetch("/logout", { method: "POST" });
    location.reload();
});

// brugerikonet (både i navbaren på mobil og i headeren på desktop) er fyldt, mens en modal er åben
function saetBrugerIkon(fyldt) {
    saetIkon("login-knap", fyldt);
    saetIkon("header-login-knap", fyldt);
}

// tilpasser navbaren og headeren til om man er logget ind
async function opsaetNavbar() {
    const bruger = await brugerKlar;
    const loginKnap = document.getElementById("login-knap");
    const headerKnap = document.getElementById("header-login-knap");
    const opretGrisKnap = document.getElementById("opret-gris-knap");
    const loginTekst = loginKnap.querySelector(".nav-tekst");
    const headerTekst = document.getElementById("header-tekst");

    // ikonet er hult igen, når modalen lukkes
    loginModal.addEventListener("close", () => saetBrugerIkon(false));
    profilModal.addEventListener("close", () => saetBrugerIkon(false));

    // hvad der sker når man klikker på bruger-knappen (den samme funktion bruges af navbaren og headeren)
    let vedKlik;

    if (bruger) {
        // logget ind: knappen hedder Profil og åbner profil-modalen
        loginTekst.textContent = "Profil";
        headerTekst.innerHTML = "Du er logget ind som <strong>" + (bruger.brugerrettighed ? "DRIFTSLEDER" : "BRUGER") + "</strong>";
        headerKnap.setAttribute("aria-label", "Profil");
        vedKlik = function () {
            document.getElementById("profil-navn").textContent = bruger.navn;
            document.getElementById("profil-rolle").textContent = bruger.brugerrettighed
                ? "Driftleder: kan flytte og registrere grise døde"
                : "Bruger: kan flytte grise";
            profilModal.showModal();
            saetBrugerIkon(true);
        };
    } else {
        // ikke logget ind: knappen åbner login-modalen
        headerTekst.textContent = "Login";
        vedKlik = function () {
            loginModal.showModal();
            saetBrugerIkon(true);
        };

        // og Tilføj dyr er grå og ikke klikbar. Uden href er a-tagget ikke et link mere
        opretGrisKnap.classList.add("er-inaktiv-nav");
        opretGrisKnap.setAttribute("aria-disabled", "true");
        opretGrisKnap.title = "Log ind for at oprette en gris";
        opretGrisKnap.removeAttribute("href");
    }
    loginKnap.addEventListener("click", vedKlik);
    headerKnap.addEventListener("click", vedKlik);
    // teksten i headeren er også en knap, når man ikke er logget ind
    if (!bruger) headerTekst.addEventListener("click", vedKlik);
}
opsaetNavbar();