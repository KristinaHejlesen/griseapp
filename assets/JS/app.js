
console.log("JavaScript virker");
// gem en bruger
async function gemBrugerdata() {
    // henter inputfeltet fra index.html
    const navn = document.getElementById("brugernavn").value;
    //  henter chekboks 
    const checkbox = document.getElementById("brugerrettighed").checked;
    try {
        const respons = await fetch("/gembrugerdata", {
            // fortæller her hilken metode der anvendes
            method: "POST",
            headers: {
                "content-Type": "application/json"
            },
            // gemmer navn og brugerrettighed og sender det til serveren
            body: JSON.stringify({
                navn: navn,
                brugerrettighed: checkbox
            })
        });
        // hvis responsen ikke er ok, så kastes en fejl som fanges i catch.
        if (!respons.ok) {
            throw new Error("bruger blev ikke gemt");
        }
        // det hentede data gemmes i data variabelen og vi fortæller at respons er i text format.
        const data = await respons.text();
        console.log(data);
    }
    //  udskriver fejlen i konsolen
    catch (error) {
        console.log("Fejl:", error);
    }

}
// lytter efter klik på gem bruger knappen
const gemBrugerBtn = document.getElementById("OpretBrugerBtn");
// ved klik på knappen kaldes gemBrugerdata functionen, som gemmer brugerens data i profil.json.
if (gemBrugerBtn) {
    gemBrugerBtn.addEventListener("click", gemBrugerdata);
}
// login funktion der skal hente input feltet, kontakte serveren og bede om brugernavn, tjekke om input feltet er det samme som et brugernavn i profil.json, sende brugeren til forsiden og lukke modalen.
const loginform = document.getElementById("loginSubmit");
// tilføjer en eventlisnter til til form og lytter efter submit, (det er sat på knappen i html at den har typen "submit")
if (loginform) {
    loginform.addEventListener("submit", login);
}
async function login(event) {
    event.preventDefault();
    const navn = loginform.elements.navn.value;
    const hentBruger = await fetch("/hentBrugerData");
    const brugere = await hentBruger.json();

    if (brugere.find(function (bruger) {
        return bruger.navn === navn;
    })) {
        // OBS! vi skal nok også tjekke om brugeren er driftleder?
        document.getElementById("login-modal").close();
        console.log("du er logget ind");
    } else {
        document.getElementById("login-fejl").hidden = false;
    }
}

// 
// opret en gris og gem den i gris.json
const grisForm = document.getElementById("submitGrisData");
if (grisForm) {
    grisForm.addEventListener("submit", gemEnGris);
}
// async funktion så vi kan anvende await
async function gemEnGris(event) {
    event.preventDefault();
    // henter alle værdier fra vores form i opretgris.html
    const navnGris = document.getElementById("navnGris").value;
    const idNummer = document.getElementById("idNummer").value;
    const født = document.getElementById("født").value;
    const startdato = document.getElementById("startdato").value;
    const slutdato = document.getElementById("slutdato").value;

    // tjekker om brugeren har valgt en sti. valgtStiId bliver sat når man klikker på en sti-knap
    if (!valgtStiId) {
        // viser fejlbeskeden og stopper funktionen, så grisen ikke bliver gemt
        document.getElementById("sti-fejl").hidden = false;
        return;
    }
    // skjuler fejlbeskeden igen, hvis der er valgt en sti
    document.getElementById("sti-fejl").hidden = true;
    const stiOpretGris = valgtStiId;

    try {
        const respons = await fetch("/gemGris", {
            method: "POST",
            headers: {
                "content-Type": "application/json"
            },
            body: JSON.stringify({
                navnGris: navnGris,
                idNummer: idNummer,
                født: født,
                startdato: startdato,
                slutdato: slutdato,
                stiOpretGris: stiOpretGris
            })
        });

        // hvis serveren svarer med en fejl (fx 409 når stien er fuld), så kaster vi serverens besked som en fejl
        if (!respons.ok) {
            // serveren sender fx "stien er fuld" som tekst
            const fejlbesked = await respons.text();
            throw new Error(fejlbesked);
        }
        const data = await respons.text();
        console.log(data);
        // henter listen igen så ledige pladser er opdateret
        hentStalde();
    }
    catch (error) {
        console.log("Fejl:", error);
    }
}

// husker hvilken sti brugeren har valgt. null betyder at der ikke er valgt noget endnu
let valgtStiId = null;

// henter stalde og stier fra serveren og bygger listen
async function hentStalde() {
    // finder det tomme element i opretgris.html som listen skal bygges ind i
    const liste = document.getElementById("stald-liste");
    // stopper hvis vi ikke er på siden med formularen
    if (!liste) return;

    // beder serveren om stalde og laver svaret om til et JavaScript array
    const respons = await fetch("/hentStalde");
    const stalde = await respons.json();

    // tømmer listen og nulstiller valget, så alt bygges forfra
    liste.innerHTML = "";
    valgtStiId = null;

    // en løkke pr. stald
    for (const stald of stalde) {
        // en boks som holder både overskriften og stierne
        const staldBox = document.createElement("div");
        staldBox.classList.add("stald");

        // overskriften på dropdownen. type="button" gør at den ikke sender formularen
        const staldKnap = document.createElement("button");
        staldKnap.type = "button";
        staldKnap.classList.add("drop-down-btn", "stald-knap");

        // spans til navn og pil, så vi kan style dem hver for sig
        const staldNavn = document.createElement("span");
        staldNavn.textContent = stald.navn;

        const pil = document.createElement("span");
        pil.textContent = "▼";

        staldKnap.append(staldNavn, pil);

        // boksen med stierne, som er skjult til man klikker på stalden
        const stiListe = document.createElement("div");
        stiListe.classList.add("sti-liste");
        stiListe.hidden = true;

        // klik på stalden viser eller skjuler stierne og vender pilen
        staldKnap.addEventListener("click", function () {
            stiListe.hidden = !stiListe.hidden;
            pil.textContent = stiListe.hidden ? "▼" : "▲";
        });

        // en løkke pr. sti i den stald
        for (const sti of stald.stier) {
            const stiKnap = document.createElement("button");
            stiKnap.type = "button";
            stiKnap.classList.add("action-btn", "action-btn--selectable", "sti-knap");
            stiKnap.textContent = sti.navn + " →";
            // en fuld sti kan ikke vælges, og så får den den grå disabled-stil fra css
            stiKnap.disabled = sti.ledige <= 0;

            stiKnap.addEventListener("click", function () {
                // fjerner is-active fra alle sti-knapper i hele listen, så kun én er valgt ad gangen
                liste.querySelectorAll(".sti-knap").forEach(k => k.classList.remove("is-active"));
                // giver den knap der blev klikket på is-active, så den får en border
                stiKnap.classList.add("is-active");
                // gemmer id'et, så formularen kan sende det med til serveren
                valgtStiId = sti.id;
            });

            // teksten under knappen med antal ledige pladser
            const pladser = document.createElement("small");
            pladser.classList.add("ledige-pladser");
            if (sti.ledige > 0) {
                pladser.textContent = sti.ledige + "/" + sti.kapacitet + " ledige pladser";
            } else {
                // fuld sti får en rød tekst via en ekstra klasse
                pladser.textContent = "Ingen ledige pladser";
                pladser.classList.add("ledige-pladser--fuld");
            }

            stiListe.append(stiKnap, pladser);
        }

        // sætter overskrift og stier ind i boksen, og boksen ind i listen på siden
        staldBox.append(staldKnap, stiListe);
        liste.appendChild(staldBox);
    }
}
// bygger listen når siden indlæses
hentStalde();