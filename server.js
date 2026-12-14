// henter http så vi kan modtage forespørgelser fra browseren via http kald. http er også et indbygget modul i node.js og derfor kan vi hente det på denne måde.
const http = require("http");
// henter fs modulet der er indbygget i node.js som står for filesystem
const fs = require("fs");
// henter crypto modulet som også er indbygget i node.js. Vi bruger det til at lave tilfældige session-noegler
const crypto = require("crypto");

// her husker serveren hvem der er logget ind. Nøglen er en tilfældig tekst som browseren har i sin cookie,
// og værdien er brugerens navn. Når serveren genstarter, bliver alle logget ud
const sessioner = new Map();

// reglerne for hvilke stalde en gris må flyttes til (det naturlige forløb).
// noeglen er stalden grisen står i, og værdien er de stalde den må flyttes til.
// at flytte en gris mellem stier i samme stald er altid tilladt, så det står ikke her.
// vil vi ændre reglerne, så er det her vi gør det.
const tilladteFlyt = {
    gyltestald: ["loebsstald"],
    loebsstald: ["draegtighedsstald"],
    draegtighedsstald: ["farestald"],
    farestald: []
};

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

// finder en sti og den stald den hører til ud fra stiens id.
// giver et objekt med både stald og sti tilbage, eller null hvis stien ikke findes.
function findStiOgStald(stalde, stiId) {
    for (const stald of stalde) {
        for (const sti of stald.stier) {
            if (sti.id === stiId) {
                return { stald: stald, sti: sti };
            }
        }
    }
    return null;
}

// giver dagens dato som tekst i samme format som datofelterne, fx "2026-12-13"
function idagSomTekst() {
    const nu = new Date();
    // getMonth tæller fra 0, så vi lægger 1 til. padStart sætter et 0 foran, så 3 bliver til 03
    const maaned = String(nu.getMonth() + 1).padStart(2, "0");
    const dag = String(nu.getDate()).padStart(2, "0");
    return nu.getFullYear() + "-" + maaned + "-" + dag;
}

// laver cookien fra browseren om til et objekt, fx "session=abc; andet=1" bliver til { session: "abc", andet: "1" }
function laesCookies(req) {
    const cookies = {};
    const tekst = req.headers.cookie || "";
    tekst.split(";").forEach(del => {
        const stykker = del.trim().split("=");
        if (stykker[0]) {
            cookies[stykker[0]] = stykker.slice(1).join("=");
        }
    });
    return cookies;
}

// finder den bruger der er logget ind ud fra cookien. Giver null hvis ingen er logget ind.
// rettigheden slås op i profil.json hver gang, så en ændring i filen virker med det samme
function hentBruger(req, callback) {
    const navn = sessioner.get(laesCookies(req).session);
    if (!navn) {
        callback(null, null);
        return;
    }
    fs.readFile("./profil.json", (error, data) => {
        if (error) {
            callback(error);
            return;
        }
        const bruger = JSON.parse(data).find(b => b.navn === navn) || null;
        callback(null, bruger);
    });
}

// stopper forespørgslen hvis brugeren ikke må det. Ellers kaldes naeste, som er det der skal ske bagefter.
// 401 = ikke logget ind, 403 = logget ind men ikke tilladt
function kraevLogin(req, res, kraevDriftleder, naeste) {
    hentBruger(req, (error, bruger) => {
        if (error) {
            req.resume();
            res.writeHead(500);
            res.end("brugerdata kan ikke hentes");
            return;
        }
        if (!bruger) {
            req.resume();
            res.writeHead(401);
            res.end("du skal være logget ind");
            return;
        }
        if (kraevDriftleder && bruger.brugerrettighed !== true) {
            req.resume();
            res.writeHead(403);
            res.end("kun en driftleder må registrere en gris død");
            return;
        }
        naeste(bruger);
    });
}

// de adresser der kræver login. true betyder at man også skal være driftleder
const beskyttet = {
    "/gemGris": false,
    "/flytGris": false,
    "/sletGris": true
};

// opretter serveren
const server = http.createServer((req, res) => {
    // laver adressen om til et URL-objekt, så vi kan skille stien (pathname) fra det der står efter ?
    // fx bliver /hentSti?id=gyltestald-1 til pathname /hentSti og id gyltestald-1
    const url = new URL(req.url, "http://localhost:3000");

    // beskyttede adresser tjekkes først. Er brugeren ikke logget ind (eller ikke driftleder hvor det kræves), stopper vi her
    if (req.method === "POST" && beskyttet[url.pathname] !== undefined) {
        kraevLogin(req, res, beskyttet[url.pathname], () => haandter(req, res, url));
    } else {
        haandter(req, res, url);
    }
});

// her bliver adressen behandlet
function haandter(req, res, url) {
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
        case "/assets/JS/desktop.js":
            // læser desktop.js filen og sender det til browseren.
            fs.readFile("./assets/JS/desktop.js", (error, data) => {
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
        // login. Browseren sender { navn }. Findes brugeren i profil.json, får browseren en cookie med en tilfældig noegle
        case "/login":
            if (req.method === "POST") {
                let body = "";
                req.on("data", chunk => {
                    body += chunk;
                });
                req.on("end", () => {
                    let logindata;
                    try {
                        logindata = JSON.parse(body);
                    } catch (fejl) {
                        res.writeHead(400);
                        res.end("ugyldig data");
                        return;
                    }
                    fs.readFile("./profil.json", (error, data) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("brugerdata kan ikke hentes");
                            return;
                        }
                        // .find() leder efter et brugernavn der matcher det indtastede navn
                        const bruger = JSON.parse(data).find(b => b.navn === logindata.navn);
                        if (!bruger) {
                            res.writeHead(401);
                            res.end("du har ikke en bruger");
                            return;
                        }
                        // randomUUID laver en lang tilfældig tekst, som ikke kan gættes
                        const noegle = crypto.randomUUID();
                        sessioner.set(noegle, bruger.navn);
                        res.writeHead(200, {
                            "Content-Type": "application/json",
                            // HttpOnly = javascript i browseren kan ikke læse cookien. Uden Max-Age forsvinder den når browseren lukkes
                            "Set-Cookie": "session=" + noegle + "; HttpOnly; Path=/; SameSite=Strict"
                        });
                        res.end(JSON.stringify({ navn: bruger.navn, brugerrettighed: bruger.brugerrettighed === true }));
                    });
                });
            } else {
                res.writeHead(405);
                res.end("kun POST metode er tilladt");
            }
            break;

        // fortæller browseren hvem der er logget ind. null betyder at ingen er logget ind
        case "/minBruger":
            if (req.method === "GET") {
                hentBruger(req, (error, bruger) => {
                    if (error) {
                        res.writeHead(500);
                        res.end("brugerdata kan ikke hentes");
                        return;
                    }
                    res.writeHead(200, { "Content-Type": "application/json" });
                    res.end(JSON.stringify(bruger ? { navn: bruger.navn, brugerrettighed: bruger.brugerrettighed === true } : null));
                });
            } else {
                res.writeHead(405);
                res.end("kun GET metode er tilladt");
            }
            break;

        // log ud. Serveren glemmer noeglen, og cookien bliver slettet i browseren
        case "/logout":
            if (req.method === "POST") {
                sessioner.delete(laesCookies(req).session);
                // Max-Age=0 fortæller browseren at cookien skal slettes med det samme
                res.writeHead(200, { "Set-Cookie": "session=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0" });
                res.end("du er logget ud");
            } else {
                res.writeHead(405);
                res.end("kun POST metode er tilladt");
            }
            break;

        // opretter en bruger i profil.json. Browseren sender { navn, brugerrettighed }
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
                    // gemme det hentede data i et JavaScript objekt ved at bruge JSON.parse. try/catch sørger for at serveren ikke går ned ved ugyldig data
                    let brugerdata;
                    try {
                        brugerdata = JSON.parse(body);
                    } catch (fejl) {
                        res.writeHead(400);
                        res.end("ugyldig data");
                        return;
                    }
                    // fjerner mellemrum i enderne, og stopper hvis der ikke er skrevet et navn
                    const navn = String(brugerdata.navn || "").trim();
                    if (!navn) {
                        res.writeHead(400);
                        res.end("du skal skrive et brugernavn");
                        return;
                    }
                    // læser filen 
                    fs.readFile("./profil.json", (error, data) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("brugerdata kan ikke hentes");
                            return;
                        }
                        // gemmer det hentede data/brugernavn i Javascript format
                        let bruger = JSON.parse(data);
                        // to brugere må ikke have samme navn, for rettighederne hænger på navnet
                        if (bruger.some(b => b.navn === navn)) {
                            res.writeHead(409);
                            res.end("brugernavnet er allerede i brug");
                            return;
                        }
                        // skubber den nye bruger, med array metoden .push ind i arrayet. brugerrettighed er kun true hvis boksen var sat
                        bruger.push({ navn: navn, brugerrettighed: brugerdata.brugerrettighed === true });
                        // nu skal vi have serveren til at skrive indholdet ind/gemme det i vores profil.json. her kan vi anvende det indbyggede writefile.
                        fs.writeFile(
                            // fortæller hvilken fil vi ønsker at skrive det til
                            "profil.json",
                            // JSON.stringify laver vores JavaScript array om til json, så det kan skrives i filen. null er filtering, og 2 betyder mellemrum med to tegn, det gør det nemmere for os at læse data i vores JSON fil.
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
            } else {
                res.writeHead(405);
                res.end("kun POST metode er tilladt");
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

        // alle stalde med alle stier OG de grise der står i hver sti. Bruges af desktop-overblikket på forsiden
        case "/hentOverblik":
            if (req.method === "GET") {
                hentStaldeMedPladser((error, stalde) => {
                    if (error) {
                        res.writeHead(500);
                        res.end("stalde kan ikke hentes");
                        return;
                    }
                    fs.readFile("./gris.json", (error, data) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("gris data kan ikke hentes");
                            return;
                        }
                        const grise = JSON.parse(data);
                        // lægger en liste med grise ind på hver sti
                        for (const stald of stalde) {
                            for (const sti of stald.stier) {
                                sti.grise = grise.filter(g => g.stiOpretGris === sti.id);
                            }
                        }
                        res.writeHead(200, { "Content-Type": "application/json" });
                        res.end(JSON.stringify(stalde));
                    });
                });
            } else {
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
                    const fundet = findStiOgStald(stalde, stiId);

                    // 404 = ikke fundet
                    if (!fundet) {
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
                            stald: fundet.stald.navn,
                            navn: fundet.sti.navn,
                            kapacitet: fundet.sti.kapacitet,
                            optaget: fundet.sti.optaget,
                            ledige: fundet.sti.ledige,
                            // de stalde en gris fra denne stald må flyttes til (stalden selv er altid med)
                            // browseren bruger listen til at gøre ikke-tilladte stier grå
                            tilladteStalde: [fundet.stald.id].concat(tilladteFlyt[fundet.stald.id] || []),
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
                        const fundet = findStiOgStald(stalde, grisdata.stiOpretGris);

                        // 400 = forkert forespørgsel, 409 = konflikt (stien er fuld)
                        // hvis fundet er null, så findes stien ikke i stalde.json
                        if (!fundet) {
                            res.writeHead(400);
                            res.end("stien findes ikke");
                            return;
                        }
                        // hvis der ikke er flere ledige pladser, så afviser vi grisen
                        // det er serveren der har det sidste ord, så reglen ikke kan omgås fra browseren
                        if (fundet.sti.ledige <= 0) {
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

                            // id-nummeret bruges til at finde grisen når den skal flyttes eller slettes, så det skal være unikt
                            if (gris.some(g => g.idNummer === grisdata.idNummer)) {
                                res.writeHead(409);
                                res.end("id-nummer findes allerede");
                                return;
                            }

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
            } else {
                res.writeHead(405);
                res.end("kun POST metode er tilladt");
            }
            break;

        // flytter en gris til en anden sti. browseren sender { idNummer, stiId }
        case "/flytGris":
            if (req.method === "POST") {
                let body = "";
                req.on("data", chunk => {
                    body += chunk;
                });
                req.on("end", () => {
                    // try/catch fanger det hvis browseren sender noget der ikke er gyldig json, så serveren ikke går ned
                    let flytdata;
                    try {
                        flytdata = JSON.parse(body);
                    } catch (fejl) {
                        res.writeHead(400);
                        res.end("ugyldig data");
                        return;
                    }

                    hentStaldeMedPladser((error, stalde) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("stalde kan ikke hentes");
                            return;
                        }

                        fs.readFile("./gris.json", (error, data) => {
                            if (error) {
                                res.writeHead(500);
                                res.end("gris data kan ikke hentes");
                                return;
                            }
                            const gris = JSON.parse(data);

                            // finder de grise der har det id-nummer, som browseren sendte
                            const fundneGrise = gris.filter(g => g.idNummer === flytdata.idNummer);
                            if (fundneGrise.length === 0) {
                                res.writeHead(404);
                                res.end("grisen findes ikke");
                                return;
                            }
                            // hvis flere grise har samme id-nummer (fx gamle testdata), kan vi ikke vide hvilken der skal flyttes.
                            // så stopper vi i stedet for at flytte den forkerte
                            if (fundneGrise.length > 1) {
                                res.writeHead(409);
                                res.end("flere grise har id-nummer " + flytdata.idNummer + " i gris.json. Ret det først, så hvert id-nummer kun findes én gang");
                                return;
                            }
                            const grisen = fundneGrise[0];

                            // nu = der hvor grisen står nu, ny = der hvor den skal hen
                            const nu = findStiOgStald(stalde, grisen.stiOpretGris);
                            const ny = findStiOgStald(stalde, flytdata.stiId);

                            if (!ny) {
                                res.writeHead(400);
                                res.end("stien findes ikke");
                                return;
                            }
                            if (grisen.stiOpretGris === flytdata.stiId) {
                                res.writeHead(400);
                                res.end("grisen står allerede i den sti");
                                return;
                            }
                            // reglen: en gris må kun flyttes til en stald på listen i tilladteFlyt (eller blive i sin egen stald)
                            // 403 = forbudt
                            if (nu && nu.stald.id !== ny.stald.id && !(tilladteFlyt[nu.stald.id] || []).includes(ny.stald.id)) {
                                res.writeHead(403);
                                res.end("en gris kan ikke flyttes fra " + nu.stald.navn + " til " + ny.stald.navn);
                                return;
                            }
                            // stien skal have plads
                            if (ny.sti.ledige <= 0) {
                                res.writeHead(409);
                                res.end("stien er fuld");
                                return;
                            }

                            // alt er i orden, så grisen får den nye sti og filen gemmes
                            // grisen ligger kun én gang i gris.json, så når stiId ændres, er den automatisk væk fra den gamle sti
                            grisen.stiOpretGris = flytdata.stiId;
                            // "I sti siden" skal vise hvornår grisen kom ind i den nye sti, så vi gemmer dagens dato
                            grisen.iStiSiden = idagSomTekst();
                            fs.writeFile("gris.json", JSON.stringify(gris, null, 2), (error) => {
                                if (error) {
                                    res.writeHead(500);
                                    res.end("der er desværre sket en fejl, grisen er ikke flyttet");
                                    return;
                                }
                                res.writeHead(200);
                                res.end("grisen blev flyttet");
                            });
                        });
                    });
                });
            } else {
                res.writeHead(405);
                res.end("kun POST metode er tilladt");
            }
            break;

        // sletter en gris helt fra gris.json (registrer død). browseren sender { idNummer }
        case "/sletGris":
            if (req.method === "POST") {
                let body = "";
                req.on("data", chunk => {
                    body += chunk;
                });
                req.on("end", () => {
                    let sletdata;
                    try {
                        sletdata = JSON.parse(body);
                    } catch (fejl) {
                        res.writeHead(400);
                        res.end("ugyldig data");
                        return;
                    }

                    fs.readFile("./gris.json", (error, data) => {
                        if (error) {
                            res.writeHead(500);
                            res.end("gris data kan ikke hentes");
                            return;
                        }
                        const gris = JSON.parse(data);

                        // tæller hvor mange grise der har det id-nummer, som browseren sendte
                        const antal = gris.filter(g => g.idNummer === sletdata.idNummer).length;
                        if (antal === 0) {
                            res.writeHead(404);
                            res.end("grisen findes ikke");
                            return;
                        }
                        // hvis flere grise har samme id-nummer, ville vi slette dem alle sammen, så vi stopper her
                        if (antal > 1) {
                            res.writeHead(409);
                            res.end("flere grise har id-nummer " + sletdata.idNummer + " i gris.json. Ret det først, så hvert id-nummer kun findes én gang");
                            return;
                        }

                        // filter beholder alle grise undtagen den der skal slettes
                        const resten = gris.filter(g => g.idNummer !== sletdata.idNummer);

                        fs.writeFile("gris.json", JSON.stringify(resten, null, 2), (error) => {
                            if (error) {
                                res.writeHead(500);
                                res.end("der er desværre sket en fejl, grisen er ikke slettet");
                                return;
                            }
                            res.writeHead(200);
                            res.end("grisen blev slettet");
                        });
                    });
                });
            } else {
                res.writeHead(405);
                res.end("kun POST metode er tilladt");
            }
            break;


        // hvis alle case's fejler, så er default at serveren skal udsende en fejl 404 at siden ikke er fundet.
        default:
            // svg-ikonerne i assets/img. Vi tillader kun filnavne uden skråstreg og som slutter på .svg, så ingen kan hente andre filer
            if (/^\/assets\/img\/[\w.-]+\.svg$/.test(url.pathname)) {
                fs.readFile("." + url.pathname, (error, data) => {
                    if (error) {
                        res.writeHead(404);
                        res.end("ikonet blev ikke fundet");
                    } else {
                        res.writeHead(200, { "Content-Type": "image/svg+xml" });
                        res.end(data);
                    }
                });
                break;
            }
            res.writeHead(404);
            res.end("siden blev ikke fundet");
    }
}

// starter server på port 3000
// Obs note til os selv - for at starte serveren skal man skrive i terminalen: node server.js
server.listen(3000, () => {
    // har sat linket ind til serveren så er det nemmere at åbne
    console.log("jubii serveren kører på porten 3000, find den her http://localhost:3000");
});