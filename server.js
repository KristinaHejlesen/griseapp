// henter http så vi kan modtage forespørgelser fra browseren via http kald. http er også et indbygget modul i node.js og derfor kan vi hente det på denne måde.
const http = require("http");
// henter fs modulet der er indbygget i node.js som står for filesystem
const fs = require("fs");

// opretter serveren
const server = http.createServer((req, res) => {
    // vælger her at anvende switch da jeg synes det gør koden mere overskuelig at læse end en masse if og if else.
    switch (req.url) {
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
                if(error){
                    // .writHead er en metode der sender en respons header til browseren den kan indeholde en status kode , en besked og headers. Kilde: https://www.geeksforgeeks.org/node-js/node-js-response-writehead-method/
                    // .writeHead bruges her til at fortælle browseren hvilken status kode der skal sendes, her er det 500 som fortæller at der er serveren der har lavet en fejl. 
                    res.writeHead(500);
                    // her sendes beskeden og kaldet afsluttes.
                    res.end("der er sket en fejl ved hentning af forsiden");
                } else {
                    // her fortæller vi at indholdet af file er text/html
                res.writeHead(200, 
                    {"Content-Type": "text/html"});
                    // indholdet af filen bliver her sendt til browseren og kaldet afsluttes.
                res.end(data);
            }
        });
    break;
    // læser css filen
    case "/assets/CSS/style.css":
        fs.readFile("./assets/CSS/style.css", (error, data) => {
                 if(error){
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

        case "/gemGris":
             if(req.method === "POST"){
                // tom variabel som vi kan gemme data her brugernavn som browseren sender.
                let body ="";
                // anvender .on til at lytte efter stykker/chunks data som browseren sender.
                req.on("data", chunk => {
                    // her lægges det modtagne data/brugernavn i vores variabel body.
                    body += chunk;
                });
                // anvender .on til at lytte efter hændelsen "end" som fortæller at browseren har sendt alt data. Når det sker, så kan vi gemme data i profil.json
                req.on("end", () =>{
                    // gemme det hentede data i et JavaScript objekt ved at bruge JSON.parse.
                    const grisdata =JSON.parse(body);
                    // læser filen 
                    fs.readFile("./gris.json", (error,data) =>{
                    if(error){
                        res.writeHead(500);
                        res.end("gris data kan ikke hentes");
                    return;
                    }
                    // gemmer det hentede data/brugernavn i Javascript format
                    let gris = JSON.parse(data);
                    // skubber objektet brugerdata, med array metoden .push ind i arrayet.
                    gris.push(grisdata);
                    // nu skal vi have serveren til at skrive indholdet ind/gemme det i vores gris.json. her kan vi anvende det indbyggede writefile.
                    fs.writeFile(
                        // fortæller hvilken fil vi ønsker at skrive det til
                        "gris.json",
                        // nu skal vores javaScript array omdannes til json og det kan vi anvende JSON.stringify til, så det kan skrives ind i vores .json fil. Metoden tager imod tre argumenter, data som er vores bruger, filtering som vi sætter til null, og 2 betyder mellemrum med to tegn, det gør det nemmere for os at læse data i vores JSON fil.
                        JSON.stringify(gris, null, 2), (error) => {
                        if (error) {
                            res.writeHead(500); 
                            res.end("der er desværre sket en fejl, brugerdata er ikke gemt")
                            return;
                        }
                        res.writeHead(200);
                        res.end("grise data blev gemt");
                        }
                );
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