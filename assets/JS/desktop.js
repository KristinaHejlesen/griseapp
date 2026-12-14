// desktop.js bruges kun på forsiden. Her bygges desktop-udgaven med overblik til venstre og et panel til højre.
// på mobil er det hele skjult af CSS, så der sker ikke noget. Funktionerne lavGrisCard() og hentStalde() kommer fra app.js

// hvilken gris der er valgt i overblikket. null betyder at ingen er valgt, og så vises opret-formularen i panelet
let valgtGrisId = null;

// farven på teksten med ledige pladser, efter forklaringen nederst på siden:
// 6 eller flere ledige er grøn, 4-5 er orange, 3 eller færre er rød
function pladsKlasse(ledige) {
    if (ledige >= 6) return "ledige-gron";
    if (ledige >= 4) return "ledige-orange";
    return "ledige-roed";
}

// henter stalde, stier og grise og bygger overblikket forfra. Bruges også til at opdatere det efter en ændring
async function opdaterDesktop() {
    const oversigt = document.getElementById("desktop-oversigt");
    // stopper hvis vi ikke er på forsiden
    if (!oversigt) return;

    const respons = await fetch("/hentOverblik");
    const stalde = await respons.json();

    oversigt.innerHTML = "";
    // husker hvilke grise der findes, så vi kan se om den valgte gris er væk (slettet)
    const alleGrise = [];

    // en kolonne pr. stald
    for (const stald of stalde) {
        const kolonne = document.createElement("div");
        kolonne.classList.add("desktop-stald");

        const staldNavn = document.createElement("h2");
        staldNavn.classList.add("desktop-stald-navn");
        staldNavn.textContent = stald.navn;
        kolonne.appendChild(staldNavn);

        // en blok pr. sti i stalden
        for (const sti of stald.stier) {
            const stiBlok = document.createElement("div");
            stiBlok.classList.add("desktop-sti");

            const stiNavn = document.createElement("h3");
            stiNavn.classList.add("desktop-sti-navn");
            stiNavn.textContent = sti.navn;

            // teksten med ledige pladser. Samme klasse som på mobil, men med en farve efter hvor mange der er tilbage
            const pladser = document.createElement("small");
            pladser.classList.add("ledige-pladser", pladsKlasse(sti.ledige));
            pladser.textContent = sti.ledige > 0
                ? sti.ledige + "/" + sti.kapacitet + " ledige pladser"
                : "Ingen ledige pladser";

            // grisene i stien som små knapper
            const griseListe = document.createElement("div");
            griseListe.classList.add("desktop-grise");

            for (const gris of sti.grise) {
                alleGrise.push(gris.idNummer);
                const maerke = document.createElement("button");
                maerke.type = "button";
                maerke.classList.add("gris-maerke");
                // data-id bruges til at finde den igen, når en gris vælges
                maerke.dataset.id = gris.idNummer;
                maerke.textContent = gris.idNummer + " " + gris.navnGris;
                maerke.title = gris.idNummer + " " + gris.navnGris;
                if (gris.idNummer === valgtGrisId) maerke.classList.add("is-active");

                maerke.addEventListener("click", function () {
                    // et klik på den valgte gris igen fravælger den, så er opret-formularen tilbage
                    valgtGrisId = (valgtGrisId === gris.idNummer) ? null : gris.idNummer;
                    markerValgt();
                    visPanel(sti.id);
                });
                griseListe.appendChild(maerke);
            }

            stiBlok.append(stiNavn, pladser, griseListe);
            kolonne.appendChild(stiBlok);
        }
        oversigt.appendChild(kolonne);
    }

    // er den valgte gris væk, fx fordi den er registreret død, så er der ikke længere noget valgt
    if (valgtGrisId !== null && !alleGrise.includes(valgtGrisId)) {
        valgtGrisId = null;
    }
    // finder den sti den valgte gris står i, så profilen kan hentes
    const valgtSti = stalde.flatMap(s => s.stier).find(sti => sti.grise.some(g => g.idNummer === valgtGrisId));
    visPanel(valgtSti ? valgtSti.id : null);
}

// giver den valgte gris en border (is-active) og fjerner den fra alle andre
function markerValgt() {
    document.querySelectorAll(".gris-maerke").forEach(function (maerke) {
        maerke.classList.toggle("is-active", maerke.dataset.id === valgtGrisId);
    });
}

// viser enten opret-formularen eller profilen for den valgte gris i panelet til højre
async function visPanel(stiId) {
    const opret = document.getElementById("desktop-opret");
    const profil = document.getElementById("desktop-profil");

    // ingen gris valgt: opret-formularen vises
    if (valgtGrisId === null) {
        profil.hidden = true;
        profil.innerHTML = "";
        opret.hidden = false;
        return;
    }

    // henter stiens oplysninger på ny. De indeholder også hvilke stalde grisen må flyttes til
    const respons = await fetch("/hentSti?id=" + encodeURIComponent(stiId));
    if (!respons.ok) return;
    const sti = await respons.json();
    const gris = sti.grise.find(g => g.idNummer === valgtGrisId);
    // hvis grisen nåede at blive valgt fra eller flyttet imens, så gør vi ikke mere
    if (!gris) return;

    // venter på at vi ved hvem der er logget ind (kommer fra main.js)
    const bruger = await brugerKlar;
    const kanFlytte = bruger !== null;
    const kanSlette = bruger !== null && bruger.brugerrettighed === true;

    profil.innerHTML = "";

    // knap der fravælger grisen og viser opret-formularen igen
    const tilbage = document.createElement("button");
    tilbage.type = "button";
    tilbage.classList.add("panel-tilbage");
    tilbage.textContent = "← Opret gris";
    tilbage.addEventListener("click", function () {
        valgtGrisId = null;
        markerValgt();
        visPanel(null);
    });

    const overskrift = document.createElement("h2");
    overskrift.classList.add("panel-overskrift");
    overskrift.textContent = "Griseprofil";

    // stald og sti, så man kan se hvor grisen står (cardet viser kun id, fødsel og dato)
    const placering = document.createElement("p");
    placering.classList.add("panel-placering");
    placering.textContent = sti.stald + ", " + sti.navn;

    // samme card som på mobil, men altid åbent. Efter en flytning eller sletning bygges overblikket forfra
    const card = lavGrisCard(gris, sti, kanFlytte, kanSlette, profil, opdaterDesktop, true);

    profil.append(tilbage, overskrift, placering, card);
    opret.hidden = true;
    profil.hidden = false;
}

// bygger overblikket første gang. Kun hvis skærmen er bred nok, så mobil ikke henter data den ikke bruger.
// bliver vinduet gjort bredt senere (fx en tablet der drejes), bygges det da
const desktopSkaerm = window.matchMedia("(min-width: 900px)");
let desktopBygget = false;
function startDesktop() {
    if (desktopSkaerm.matches && !desktopBygget) {
        desktopBygget = true;
        opdaterDesktop();
    }
}
desktopSkaerm.addEventListener("change", startDesktop);
startDesktop();