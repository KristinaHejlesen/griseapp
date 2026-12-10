// henter http så vi kan modtage forespørgelser fra browseren via http kald. http er også et indbygget modul i node.js og derfor kan vi hente det på denne måde.
const http = require("http");
// henter fs modulet der er indbygget i node.js som står for filesystem
const fs = require("fs");

// funktion der henter stalde og stier fra stalde.json og tæller hvor mange grise der er i hver sti.
// callback er en funktion vi kalder når vi er færdige. Den får enten en fejl, eller listen med stalde.
function hentStaldeMedPladser(callback) {
    // læser stalde.json
    fs.readFile("./stalde.json", (fejl1, staldeData) => {
        // hvis filen ikke kan læses, så sender vi fejlen videre og stopper her med return
        if (fejl1) {
            callback(fejl1);
            return;
        }
        // læser gris.json, så vi kan se hvor mange grise der er i hver sti
        fs.readFile("./gris.json", (fejl2, grisData) => {
            if (fejl2) {
                callback(fejl2);
                return;
            }
            // JSON.parse laver teksten fra filerne om til JavaScript arrays vi kan arbejde med
            const stalde = JSON.parse(staldeData);
            const gris = JSON.parse(grisData);

            // første løkke går igennem hver stald
            for (const stald of stalde) {
                // anden løkke går igennem hver sti i den stald
                for (const sti of stald.stier) {
                    // filter finder alle grise hvor stiId matcher, og length tæller dem
                    sti.optaget = gris.filter(g => g.stiOpretGris === sti.id).length;
                    // ledige pladser er kapaciteten minus de optagede pladser
                    sti.ledige = sti.kapacitet - sti.optaget;
                }
            }
            // null betyder "ingen fejl", og stalde er listen med de udregnede pladser
            callback(null, stalde);
        });
    });
}

// opretter serveren
const server = http.createServer((req, res) => {
    // laver adressen om til et URL-objekt, så vi kan skille stien (pathname) fra det der står efter ?
    // fx bliver /hentSti?id=gyltestald-1 til pathname /hentSti og id gyltestald-1
    const url = new URL(req.url, "http://localhost:3000");

    // vælger her at anvende switch da jeg synes det gør koden mere overskuelig at læse end en masse if og if else.
    switch (url.pathname) {
        case "/":
            // før hentede vi fs modulet, her bruger vi det til at hente index.html og med .readFile læser serveren filen.
            fs.readFile("./index.html", (error, data) => {
                // hvis der sker en fejl
                if (error) {
                    // .writHead er en metode der sender en respons header til browseren den kan indeholde en stayus kode , en besked og headers. Kilde: https://www.geeksforgeeks.org/node-js/node-js-response-writehead-method/
                    // .writeHead bruges her til at fortælle browseren hvilken status kode der skal sendes, her er det 500 som fortæller at der er serveren der har lavet en fejl. 
                    res.writeHead(500);
                    // her sendes beskeden og kaldet afsluttes.
                    res.end("der er sket en fejl ved hentning af forsiden");
                } else {
                    // her fortæller vi at indholdet af file er text/html
                    res.writeHead(200,
                        { "Content-Type": "text/html" });
                    // indholdet af filen bliver her sendt til browseren og kaldet afsluttes.
                    res.end(data);
                }
            });
            break;
        case "/opretgris":
            fs.readFile("./opretgris.html", (error, data) => {
                // hvis der sker en fejl
                if (error) {
                    // .writHead er en metode der sender en respons header til browseren den kan indeholde en status kode , en besked og headers. Kilde: https://www.geeksforgeeks.org/node-js/node-js-response-writehead-method/
                    // .writeHead bruges her til at fortælle browseren hvilken status kode der skal sendes, her er det 500 som fortæller at der er serveren der har lavet en fejl. 
                    res.writeHead(500);
                    // her sendes beskeden og kaldet afsluttes.
                    res.end("der er sket en fejl ved hentning af forsiden");
                } else {
                    // her fortæller vi at indholdet af file er text/html
                    res.writeHead(200,
                        { "Content-Type": "text/html" });
                    // indholdet af filen bliver her sendt til browseren og kaldet afsluttes.
                    res.end(data);
                }
            });
            break;
        // sender sti-siden til browseren
        case "/sti":
            fs.readFile("./stier.html", (error, data) => {
                if (error) {
                    res.writeHead(500);
                    res.end("der er sket en fejl ved hentning af sti-siden");
                } else {
                    res.writeHead(200,
                        { "Content-Type": "text/html" });
                    res.end(data);
                }
            });
            break;
        // læser css filen
        case "/assets/CSS/style.css":
            fs.readFile("./assets/CSS/style.css", (error, data) => {
                if (error) {
                    res.writeHead(500);
                    res.end("der er sket en fejl ved indlæsning af css fil");
                } else {
                    res.writeHead(200,
                        { "Content-Type": "text/css" });
                    res.end(data);
                }
            });
            break;
        case "/assets/JS/app.js":
            // læser app.js filen og sender det til browseren.
            fs.readFile("./assets/JS/app.js", (error, data) => {
                if (error) {
                    res.writeHead(500);
                    res.end("der er sket en fejl ved indlæsning af javascript fil");
                } else {
                    res.writeHead(200,
                        { "Content-Type": "text/javascript" });
                    res.end(data);
                }
            });
            break;
        case "/assets/JS/main.js":
            // læser main.js filen og sender det til browseren.
            fs.readFile("./assets/JS/main.js", (error, data) => {
                if (error) {
                    res.writeHead(500);
                    res.end("der er sket en fejl ved indlæsning af javascript fil");
                } else {
                    res.writeHead(200,
                        { "Content-Type": "text/javascript" });
                    res.end(data);
                }
            });
            break;
        // henter bruger data fra profil.json og sender det til browseren.
        case "/hentBrugerData":
            if (req.method === "GET") {

                fs.readFile("./profil.json", (error, data) => {
                    if (error) {
                        res.writeHead(500);
                        res.end("brugerdata kan ikke hentes");
                    } else {
                        res.writeHead(200, {
                            "content-type": "application/json"
                        });
                        // data sendes til browseren og kaldet afsluttes.
                        res.end(data);

                    }
                });
            } else {
                // Fortæller browser at der kun må anvendes GET til at hente brugerdata
                res.writeHead(405);
                res.end("kun GET metode er tilladt");
            }
            break;


        case "/gembrugerdata":
            if (req.method === "POST") {
                // tom variabel som vi kan gemme data her brugernavn som browseren sender.
                let body = "";
                // anvender .on til at lytte efter stykker/chunks data som browseren sender.
                req.on("data", chunk => {
                    // her lægges det modtagne data/brugernavn i vores variabel body.
                    body += chunk;
                });
                // anvender .on til at lytte efter hændelsen "end" som fortæller at browseren har sendt alt data. Når det sker, så kan vi gemme data i profil.json
                req.on("end", () => {
                    // gemme det hentede data i et JavaScript objekt ved at bruge JSON.parse.
                    const brugerdata = JSON.parse(body);
                    // læser filen 
                    fs.readFile("./profil.json", (error, data) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("brugerdata kan ikke hentes");
                            return;
                        }
                        // gemmer det hentede data/brugernavn i Javascript format
                        let bruger = JSON.parse(data);
                        // skubber objektet brugerdata, med array metoden .push ind i arrayet.
                        bruger.push(brugerdata);
                        // nu skal vi have serveren til at skrive indholdet ind/gemme det i vores profil.json. her kan vi anvende det indbyggede writefile.
                        fs.writeFile(
                            // fortæller hvilken fil vi ønsker at skrive det til
                            "profil.json",
                            // nu skal vores javaScript array omdannes til json og det kan vi anvende JSON.stringify til, så det kan skrives ind i vores .json fil. Metoden tager imod tre argumenter, data som er vores bruger, filtering som vi sætter til null, og 2 betyder mellemrum med to tegn, det gør det nemmere for os at læse data i vores JSON fil.
                            JSON.stringify(bruger, null, 2), (error) => {
                                if (error) {
                                    res.writeHead(500);
                                    res.end("der er desværre sket en fejl, brugerdata er ikke gemt")
                                    return;
                                }
                                res.writeHead(200);
                                res.end("brugerdata blev gemt");
                            }
                        );
                    });
                });
            }
            break;

        // sender stalde og stier med ledige pladser til browseren
        case "/hentStalde":
            // vi tillader kun GET, da browseren her kun skal hente data
            if (req.method === "GET") {
                // bruger hjælpefunktionen, og får enten en error eller listen med stalde tilbage
                hentStaldeMedPladser((error, stalde) => {
                    if (error) {
                        res.writeHead(500);
                        res.end("stalde kan ikke hentes");
                        return;
                    }
                    // fortæller browseren at indholdet er json
                    res.writeHead(200, { "Content-Type": "application/json" });
                    // JSON.stringify laver JavaScript arrayet om til tekst, så det kan sendes
                    res.end(JSON.stringify(stalde));
                });
            } else {
                // fortæller browseren at kun GET er tilladt
                res.writeHead(405);
                res.end("kun GET metode er tilladt");
            }
            break;

        // sender en bestemt sti og de grise der står i den, fx /hentSti?id=gyltestald-1
        case "/hentSti":
            if (req.method === "GET") {
                // læser id'et efter ? i adressen
                const stiId = url.searchParams.get("id");

                hentStaldeMedPladser((error, stalde) => {
                    if (error) {
                        res.writeHead(500);
                        res.end("stalde kan ikke hentes");
                        return;
                    }

                    // finder både stien og den stald den hører til
                    let fundetStald = null;
                    let fundetSti = null;
                    for (const stald of stalde) {
                        for (const sti of stald.stier) {
                            if (sti.id === stiId) {
                                fundetStald = stald;
                                fundetSti = sti;
                            }
                        }
                    }

                    // 404 = ikke fundet
                    if (!fundetSti) {
                        res.writeHead(404);
                        res.end("stien findes ikke");
                        return;
                    }

                    fs.readFile("./gris.json", (error, data) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("gris data kan ikke hentes");
                            return;
                        }
                        // beholder kun de grise der står i den valgte sti
                        const grise = JSON.parse(data).filter(g => g.stiOpretGris === stiId);

                        res.writeHead(200, { "Content-Type": "application/json" });
                        res.end(JSON.stringify({
                            stald: fundetStald.navn,
                            navn: fundetSti.navn,
                            kapacitet: fundetSti.kapacitet,
                            optaget: fundetSti.optaget,
                            ledige: fundetSti.ledige,
                            grise: grise
                        }));
                    });
                });
            } else {
                res.writeHead(405);
                res.end("kun GET metode er tilladt");
            }
            break;

        case "/gemGris":
            if (req.method === "POST") {
                // tom variabel som vi lægger de data i, som browseren sender
                let body = "";
                // lytter efter stykker/chunks af data og lægger dem sammen i body
                req.on("data", chunk => {
                    body += chunk;
                });
                // når alt data er modtaget, kan vi arbejde videre med det
                req.on("end", () => {
                    // laver teksten om til et JavaScript objekt
                    const grisdata = JSON.parse(body);

                    // henter stalde med udregnede pladser, så vi kan tjekke om stien har plads
                    hentStaldeMedPladser((error, stalde) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("stalde kan ikke hentes");
                            return;
                        }

                        // finder den sti som grisen skal placeres i
                        // vi starter med null, og hvis vi finder en sti med samme id, så gemmer vi den her
                        let valgtSti = null;
                        for (const stald of stalde) {
                            for (const sti of stald.stier) {
                                if (sti.id === grisdata.stiOpretGris) {
                                    valgtSti = sti;
                                }
                            }
                        }

                        // 400 = forkert forespørgsel, 409 = konflikt (stien er fuld)
                        // hvis valgtSti stadig er null, så findes stien ikke i stalde.json
                        if (!valgtSti) {
                            res.writeHead(400);
                            res.end("stien findes ikke");
                            return;
                        }
                        // hvis der ikke er flere ledige pladser, så afviser vi grisen
                        // det er serveren der har det sidste ord, så reglen ikke kan omgås fra browseren
                        if (valgtSti.ledige <= 0) {
                            res.writeHead(409);
                            res.end("stien er fuld");
                            return;
                        }

                        // stien findes og har plads, så nu gemmer vi grisen på samme måde som før
                        fs.readFile("./gris.json", (error, data) => {
                            if (error) {
                                res.writeHead(500);
                                res.end("gris data kan ikke hentes");
                                return;
                            }
                            // laver filens tekst om til et array
                            let gris = JSON.parse(data);
                            // tilføjer den nye gris bagerst i arrayet
                            gris.push(grisdata);
                            // skriver hele arrayet tilbage til gris.json, med 2 mellemrum så det er læsbart
                            fs.writeFile("gris.json", JSON.stringify(gris, null, 2), (error) => {
                                if (error) {
                                    res.writeHead(500);
                                    res.end("der er desværre sket en fejl, grisen er ikke gemt");
                                    return;
                                }
                                res.writeHead(200);
                                res.end("grise data blev gemt");
                            });
                        });
                    });
                });
            }
            break;


        // hvis alle case's fejler, så er default at serveren skal udsende en fejl 404 at siden ikke er fundet.
        default:
            res.writeHead(404);
            res.end("siden blev ikke fundet");
    }
});

// starter server på port 3000
// Obs note til os selv - for at starte serveren skal man skrive i terminalen: node server.js
server.listen(3000, () => {
    // har sat linket ind til serveren så er det nemmere at åbne
    console.log("jubii serveren kører på porten 3000, find den her http://localhost:3000");
});