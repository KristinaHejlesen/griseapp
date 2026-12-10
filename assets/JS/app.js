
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
if(gemBrugerBtn){
gemBrugerBtn.addEventListener("click", gemBrugerdata);
}
// login funktion der skal hente input feltet, kontakte serveren og bede om brugernavn, tjekke om input feltet er det samme som et brugernavn i profil.json, sende brugeren til forsiden og lukke modalen.
const loginform = document.getElementById("loginSubmit");
// tilføjer en eventlisnter til til form og lytter efter submit, (det er sat på knappen i html at den har typen "submit")
if(loginform){
loginform.addEventListener("submit", login);
}
async function login(event) {
    event.preventDefault();
    // gemmer input fra form ved at bruge . elements hente den med id navn og så værdien, som her er vores brugernavn
    const navn = loginform.elements.navn.value;
    // henter data fra url /hentBrugerData som giver serveren besked om at læse profil.json
    const hentBruger = await fetch("/hentBrugerData");
    const brugere = await hentBruger.json();
    // anvender .find() til at lede efter et brugernavn der matcher det indtastede navn. Klide: https://www.geeksforgeeks.org/javascript/javascript-array-find-method/
    // så vi sprøger om dette find en bruger med et probety navn der matcher det navn der skrevet ind indput feltet. 
    if (brugere.find(function (bruger) {
        return bruger.navn === navn;
    })) {
        // næste step her skal modalen lukke
        console.log("du er logget ind");
    } else {
        // her skal modalen skrive en fejlbesked til brugeren
        console.log("du har ikke en bruger");
    }
}
// vi skal nok også i denne måske tjekke om brugeren er driftleder?
if (brugere.find(function (bruger) { return bruger.navn === navn; })) {
    document.getElementById("login-modal").close();
    console.log("du er logget ind");
} else {
    document.getElementById("login-fejl").hidden = false;
}
// OBS! vi skal nok også i denne måske tjekke om brugeren er driftleder?

// 
// opret en gris og gem den i gris.json
const grisForm = document.getElementById("submitGrisData");
if(grisForm){
grisForm.addEventListener("submit", gemEnGris);
}
// async funktion så vi kan anvende await
async function gemEnGris(event) {
    event.preventDefault();
    // henter alle værdier fra vores form i opretgris.html
    const navnGris = document.getElementById("navnGris").value;
    const idNummer = document.getElementById("idNummer").value;
    const født =document.getElementById("født").value;
    const startdato = document.getElementById("startdato").value;
    const slutdato = document.getElementById("slutdato").value;
    const stiOpretGris =document.getElementById("stiOpretGris").value;
try {
    const respons = await fetch("/gemGris", {
          // fortæller her hilken metode der anvendes
            method: "POST",
            headers: {
                "content-Type": "application/json"
            },
            // gemmer oplysninger fra input felterne og sender det til serveren
            body: JSON.stringify({
                navnGris: navnGris,
                idNummer: idNummer,
                født: født,
                startdato: startdato,
                slutdato: slutdato,
                stiOpretGris: stiOpretGris

            })
        });
   // hvis responsen ikke er ok, så kastes en fejl som fanges i catch.
        if(!respons.ok) {
            throw new Error("bruger blev ikke gemt");
        }
        // det hentede data gemmes i data variabelen og vi fortæller at respons er i text format.
        const data = await respons.text();
        console.log(data);
     } 
    //  udskriver fejlen i konsolen
     catch (error){
        console.log("Fejl:", error);
     }
    
}

