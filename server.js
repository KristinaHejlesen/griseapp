// henter http så vi kan modtage forespørgelser fra browseren via http kald. http er også et indbygget modul i node.js og derfor kan vi hente det på denne måde.
const http = require("http");
// henter fs modulet der er indbygget i node.js som står for filesystem
const fs =require("fs");

// opretter serveren
const server = http.createServer((req, res) => {
    // vælger her at anvende switch da jeg synes det gør koden mere overskuelig at læse end en masse if og if else.
    switch(req.url) {
        case "/":
            // før hentede vi fs modulet, her bruger vi det til at hente index.html og med .readFile læser serveren filen.
            fs.readFile("./index.html", (error, data) => {
                // hvis der sker en fejl
                if(error){
                    // .writHead er en metode der sender en respons header til browseren den kan indeholde en stayus kode , en besked og headers. Kilde: https://www.geeksforgeeks.org/node-js/node-js-response-writehead-method/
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
                    {"Content-Type": "text/css"});
                res.end(data);
                }
            });
            break;
    case "/assets/JS/app.js":
        // læser app.js filen og sender det til browseren.
        fs.readFile("./assets/JS/app.js", (error, data) => {
            if(error){
                res.writeHead(500);
                res.end("der er sket en fejl ved indlæsning af javascript fil");
            } else {
                res.writeHead(200, 
                    {"Content-Type": "text/javascript"});
                    res.end(data);
                }
            });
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
    console.log("jubii serveren kører på porten 3000, find den her http://localhost:3000");
});