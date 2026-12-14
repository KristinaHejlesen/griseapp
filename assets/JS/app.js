console.log("JavaScript virker");
// login, opret bruger og profil ligger i main.js, som er med på alle sider
// brugerKlar kommer også derfra. Den giver brugeren der er logget ind, eller null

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

    // beskeden under listen, den bruges både til "vælg en sti" og til fejl fra serveren
    const stiFejl = document.getElementById("sti-fejl");
    stiFejl.classList.add("modal__error");

    // tjekker om brugeren har valgt en sti. valgtStiId bliver sat når man klikker på en sti-knap
    if (!valgtStiId) {
        // viser fejlbeskeden og stopper funktionen, så grisen ikke bliver gemt
        stiFejl.textContent = "Du skal vælge en sti";
        stiFejl.hidden = false;
        return;
    }
    // skjuler fejlbeskeden igen, hvis der er valgt en sti
    stiFejl.hidden = true;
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

        // 401 betyder at man ikke er logget ind (mere), så siden genindlæses og viser den rigtige tilstand
        if (respons.status === 401) {
            location.reload();
            return;
        }
        // hvis serveren svarer med en fejl (fx 409 når stien er fuld), så kaster vi serverens besked som en fejl
        if (!respons.ok) {
            // serveren sender fx "stien er fuld" eller "id-nummer findes allerede" som tekst
            const fejlbesked = await respons.text();
            throw new Error(fejlbesked);
        }
        const data = await respons.text();
        console.log(data);
        // tømmer formularen, så en ny gris kan oprettes
        grisForm.reset();
        // henter listen igen, så antallet af ledige pladser er opdateret
        hentStalde();
        // på desktop skal overblikket til venstre også opdateres (funktionen ligger i desktop.js)
        if (typeof opdaterDesktop === "function") opdaterDesktop();
    }
    catch (error) {
        console.log("Fejl:", error);
        // viser serverens besked for brugeren, så det ikke kun står i konsollen
        stiFejl.textContent = error.message;
        stiFejl.hidden = false;
    }
}

// husker hvilken sti brugeren har valgt. null betyder at der ikke er valgt noget endnu
let valgtStiId = null;

// bygger dropdowns med stalde og stier ind i et element.
// liste: elementet dropdowns skal bygges ind i
// stalde: listen med stalde fra serveren
// vedStiKlik: en funktion der bestemmer hvad der sker, når man klikker på en sti
// erDeaktiveret: en funktion der får (sti, stald) og svarer true, hvis stien ikke må vælges (så bliver knappen grå)
function byggStaldeListe(liste, stalde, vedStiKlik, erDeaktiveret) {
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
            // erDeaktiveret bestemmer om stien er grå. Så får den den grå disabled-stil fra css
            stiKnap.disabled = erDeaktiveret(sti, stald);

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
    }, function (sti) {
        // ved oprettelse er det kun en fuld sti der ikke kan vælges
        return sti.ledige <= 0;
    });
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
    }, function () {
        // på forsiden kan alle stier åbnes, også de fulde, for der er jo grise at se
        return false;
    });
}
hentStaldeOversigt();

// formaterer en dato fra "2026-12-11" til "11/12/2026"
function formaterDato(dato) {
    // hvis datoen mangler (feltet er ikke required), så vises en tankestreg
    if (!dato) return "–";
    return dato.split("-").reverse().join("/");
}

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

// husker hvilken gris der er ved at blive registreret død, mens advarslen er åben
let grisDerSkalSlettes = null;
// og det sted på cardet hvor en fejlbesked kan vises
let doedFejl = null;
// og hvad der skal ske bagefter (siden bygges forfra. På sti-siden og på desktop er det to forskellige funktioner)
let efterDoed = null;

// laver ét gris-card med knapper til at flytte og registrere død.
// gris: grisen cardet er til
// sti: oplysninger om stien grisen står i (fra /hentSti)
// kanFlytte / kanSlette: om brugeren har rettighed til det (ellers er knapperne grå)
// efterAendring: funktionen der kaldes, når en gris er flyttet eller slettet, så siden kan bygges forfra
// altidAaben: true i profil-panelet på desktop, hvor cardet skal stå åbent hele tiden
function lavGrisCard(gris, sti, kanFlytte, kanSlette, liste, efterAendring, altidAaben) {
    const card = document.createElement("div");
    card.classList.add("gris-card");

    // øverste del af cardet med oplysningerne. Et klik her folder cardet ud
    const info = document.createElement("div");
    info.classList.add("gris-info");

    // overskriften på cardet er id-nummer og navn
    const navn = document.createElement("h2");
    navn.textContent = gris.idNummer + " " + gris.navnGris;

    // "I sti siden" er datoen grisen blev flyttet hertil. Er den aldrig flyttet, bruger vi startdato fra opholdsperioden
    info.append(
        navn,
        lavRaekke("Fødsel", formaterDato(gris.født)),
        lavRaekke("I sti siden", formaterDato(gris.iStiSiden || gris.startdato))
    );

    // den del af cardet der først vises, når cardet er foldet ud
    const handlinger = document.createElement("div");
    handlinger.classList.add("gris-handlinger");

    const flytKnap = document.createElement("button");
    flytKnap.type = "button";
    flytKnap.classList.add("action-btn");
    flytKnap.textContent = "Flyt stald →";

    // her bygges dropdownen med stalde og stier, når man trykker på "Flyt stald"
    const flytListe = document.createElement("div");
    flytListe.classList.add("flyt-liste");
    flytListe.hidden = true;

    const doedKnap = document.createElement("button");
    doedKnap.type = "button";
    doedKnap.classList.add("delete-btn");
    doedKnap.textContent = "Registrer død";

    // knapperne er grå, hvis brugeren ikke har rettigheden. Serveren tjekker det også, så det ikke kan omgås
    flytKnap.disabled = !kanFlytte;
    doedKnap.disabled = !kanSlette;

    // lille tekst der fortæller hvorfor en knap er grå
    const rettighedTekst = document.createElement("p");
    rettighedTekst.classList.add("rettighed-tekst");
    if (!kanFlytte) {
        rettighedTekst.textContent = "Log ind for at flytte grise";
    } else if (!kanSlette) {
        rettighedTekst.textContent = "Kun en driftleder kan registrere en gris død";
    } else {
        rettighedTekst.hidden = true;
    }

    // fejlbesked fra serveren, fx hvis stien blev fuld i mellemtiden
    const fejl = document.createElement("p");
    fejl.classList.add("modal__error");
    fejl.hidden = true;

    handlinger.append(flytKnap, flytListe, doedKnap, rettighedTekst, fejl);
    card.append(info, handlinger);

    // klik på oplysningerne folder cardet ud eller ind.
    // i profil-panelet på desktop er cardet altid åbent, så der gør vi det ikke
    if (altidAaben) {
        card.classList.add("is-open");
    } else {
        info.addEventListener("click", function () {
            const varAabent = card.classList.contains("is-open");
            // lukker alle cards, så kun ét er åbent ad gangen
            liste.querySelectorAll(".gris-card").forEach(c => c.classList.remove("is-open"));
            // hvis cardet ikke var åbent før, så åbner vi det nu
            if (!varAabent) {
                card.classList.add("is-open");
            }
        });
    }

    // klik på "Flyt stald" viser eller skjuler listen med stalde og stier
    flytKnap.addEventListener("click", async function () {
        if (!flytListe.hidden) {
            flytListe.hidden = true;
            return;
        }
        fejl.hidden = true;

        // henter stalde og pladser på ny, så tallene er helt friske
        const staldeRespons = await fetch("/hentStalde");
        const stalde = await staldeRespons.json();

        byggStaldeListe(flytListe, stalde, async function (nySti) {
            // sender grisens id-nummer og den nye sti til serveren, som tjekker reglerne
            const flytRespons = await fetch("/flytGris", {
                method: "POST",
                headers: {
                    "content-Type": "application/json"
                },
                body: JSON.stringify({
                    idNummer: gris.idNummer,
                    stiId: nySti.id
                })
            });
            // 401 betyder at man ikke er logget ind (mere), så siden genindlæses
            if (flytRespons.status === 401) {
                location.reload();
                return;
            }
            if (!flytRespons.ok) {
                // viser serverens besked, fx "stien er fuld"
                fejl.textContent = await flytRespons.text();
                fejl.hidden = false;
                return;
            }
            // grisen står nu i en anden sti, så siden bygges forfra
            efterAendring();
        }, function (andenSti, stald) {
            // grå hvis stien er fuld, hvis det er den sti grisen allerede står i,
            // eller hvis grisen ikke må flyttes til den stald (listen kommer fra serveren)
            return andenSti.ledige <= 0
                || andenSti.id === gris.stiOpretGris
                || !sti.tilladteStalde.includes(stald.id);
        });
        flytListe.hidden = false;
    });

    // klik på "Registrer død" åbner advarslen med grisens oplysninger
    doedKnap.addEventListener("click", function () {
        grisDerSkalSlettes = gris;
        doedFejl = fejl;
        efterDoed = efterAendring;
        fejl.hidden = true;
        document.getElementById("doed-gris").textContent = gris.idNummer + " " + gris.navnGris;
        document.getElementById("doed-sti").textContent = sti.navn;
        document.getElementById("doed-stald").textContent = sti.stald;
        document.getElementById("doed-modal").showModal();
    });

    return card;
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

    // venter på at vi ved hvem der er logget ind (kommer fra main.js)
    const bruger = await brugerKlar;
    // alle der er logget ind må flytte. Kun en driftleder må registrere en gris død
    const kanFlytte = bruger !== null;
    const kanSlette = bruger !== null && bruger.brugerrettighed === true;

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
        liste.appendChild(lavGrisCard(gris, sti, kanFlytte, kanSlette, liste, hentSti, false));
    }
}
// bygger siden når den indlæses
hentSti();

// advarslen når en gris registreres død. Findes på sti-siden og på forsiden (desktop)
const doedModal = document.getElementById("doed-modal");
if (doedModal) {
    // annuller lukker advarslen uden at gøre noget
    document.getElementById("doed-annuller").addEventListener("click", function () {
        doedModal.close();
    });

    // luk ved klik på den mørke baggrund
    doedModal.addEventListener("click", function (event) {
        if (event.target === doedModal) doedModal.close();
    });

    // bekræft sender grisens id-nummer til serveren, som sletter grisen fra gris.json
    document.getElementById("doed-bekraeft").addEventListener("click", async function () {
        const respons = await fetch("/sletGris", {
            method: "POST",
            headers: {
                "content-Type": "application/json"
            },
            body: JSON.stringify({
                idNummer: grisDerSkalSlettes.idNummer
            })
        });
        doedModal.close();
        // 401 betyder at man ikke er logget ind (mere), så siden genindlæses
        if (respons.status === 401) {
            location.reload();
            return;
        }
        if (!respons.ok) {
            // fx 403 hvis brugeren ikke er driftleder. Beskeden vises på cardet
            doedFejl.textContent = await respons.text();
            doedFejl.hidden = false;
            return;
        }
        grisDerSkalSlettes = null;
        // bygger siden forfra, så cardet er væk og pladserne er opdateret
        efterDoed();
    });
}

// opret-siden: uden login kan man ikke oprette en gris, så formularen bliver grå og kan ikke bruges
async function tjekOpretAdgang() {
    const formular = document.getElementById("submitGrisData");
    // stopper hvis vi ikke er på opret-siden
    if (!formular) return;

    const bruger = await brugerKlar;
    if (bruger) return;

    const besked = document.createElement("p");
    besked.classList.add("modal__error");
    besked.textContent = "Du skal være logget ind for at oprette en gris";
    formular.before(besked);

    // inert gør at intet i formularen kan klikkes eller skrives i. er-inaktiv gør den grå
    formular.inert = true;
    formular.classList.add("er-inaktiv");
}
tjekOpretAdgang();