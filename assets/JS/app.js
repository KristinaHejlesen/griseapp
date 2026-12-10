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

// bygger dropdowns med stalde og stier ind i et element.
// liste: elementet dropdowns skal bygges ind i
// stalde: listen med stalde fra serveren
// vedStiKlik: en funktion der bestemmer hvad der sker, når man klikker på en sti
// deaktiverFulde: true på opret-siden (fulde stier kan ikke vælges), false på oversigten
function byggStaldeListe(liste, stalde, vedStiKlik, deaktiverFulde) {
    // tømmer listen, så alt bygges forfra
    liste.innerHTML = "";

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
            // fulde stier er kun disabled, hvis deaktiverFulde er true. Så får de den grå disabled-stil fra css
            stiKnap.disabled = deaktiverFulde && sti.ledige <= 0;

            // det der sker ved klik bestemmes af funktionen vi fik med ind udefra
            stiKnap.addEventListener("click", function () {
                vedStiKlik(sti, stiKnap);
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

// opret-siden: klik på en sti vælger den til grisen
async function hentStalde() {
    // finder det tomme element i opretgris.html som listen skal bygges ind i
    const liste = document.getElementById("stald-liste");
    // stopper hvis vi ikke er på siden med formularen
    if (!liste) return;

    // beder serveren om stalde og laver svaret om til et JavaScript array
    const respons = await fetch("/hentStalde");
    const stalde = await respons.json();

    // nulstiller valget, hver gang listen bygges forfra
    valgtStiId = null;

    byggStaldeListe(liste, stalde, function (sti, knap) {
        // fjerner is-active fra alle sti-knapper, så kun én er valgt ad gangen
        liste.querySelectorAll(".sti-knap").forEach(k => k.classList.remove("is-active"));
        // giver den knap der blev klikket på is-active, så den får en border
        knap.classList.add("is-active");
        // gemmer id'et, så formularen kan sende det med til serveren
        valgtStiId = sti.id;
    }, true);
}
// bygger listen når siden indlæses
hentStalde();

// forsiden: klik på en sti sender brugeren videre til siden med grisene i stien
async function hentStaldeOversigt() {
    const liste = document.getElementById("stald-oversigt");
    // stopper hvis vi ikke er på forsiden
    if (!liste) return;

    const respons = await fetch("/hentStalde");
    const stalde = await respons.json();

    byggStaldeListe(liste, stalde, function (sti) {
        // sender stiens id med i adressen, så den næste side ved hvilken sti der skal vises
        window.location.href = "/sti?id=" + sti.id;
    }, false);
}
hentStaldeOversigt();

// formaterer en dato fra "2026-12-11" til "11/12/2026"
function formaterDato(dato) {
    // hvis datoen mangler (feltet er ikke required), så vises en tankestreg
    if (!dato) return "–";
    return dato.split("-").reverse().join("/");
}

// sti-siden: henter grisene i den valgte sti og laver et card til hver
async function hentSti() {
    const titel = document.getElementById("sti-titel");
    // stopper hvis vi ikke er på sti-siden
    if (!titel) return;

    // læser id'et fra adressen, fx /sti?id=gyltestald-1
    const stiId = new URLSearchParams(window.location.search).get("id");

    const respons = await fetch("/hentSti?id=" + encodeURIComponent(stiId));
    if (!respons.ok) {
        titel.textContent = "Stien blev ikke fundet";
        return;
    }
    const sti = await respons.json();

    // udfylder den blå overskrift
    titel.textContent = sti.stald + ", " + sti.navn;
    document.getElementById("sti-pladser").textContent = sti.ledige + " ud af " + sti.kapacitet + " ledige";

    const liste = document.getElementById("gris-liste");
    liste.innerHTML = "";

    // hvis stien er tom, så får brugeren en besked
    if (sti.grise.length === 0) {
        const tom = document.createElement("p");
        tom.textContent = "Der er ingen grise i denne sti endnu";
        liste.appendChild(tom);
    }

    // et card pr. gris
    for (const gris of sti.grise) {
        const card = document.createElement("div");
        card.classList.add("gris-card");

        // overskriften på cardet er id-nummer og navn
        const navn = document.createElement("h2");
        navn.textContent = gris.idNummer + " " + gris.navnGris;

        // hjælpefunktion der laver en række med en tekst til venstre og en værdi til højre
        function lavRaekke(tekst, vaerdi) {
            const raekke = document.createElement("div");
            raekke.classList.add("gris-raekke");
            const venstre = document.createElement("span");
            venstre.textContent = tekst;
            const hoejre = document.createElement("span");
            hoejre.textContent = vaerdi;
            raekke.append(venstre, hoejre);
            return raekke;
        }

        // "I sti siden" bruger startdato fra opholdsperioden
        card.append(
            navn,
            lavRaekke("Fødsel", formaterDato(gris.født)),
            lavRaekke("I sti siden", formaterDato(gris.startdato))
        );
        liste.appendChild(card);
    }
}
// bygger siden når den indlæses
hentSti();