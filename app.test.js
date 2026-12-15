// her har vi vores testfil, hvor vi kan teste vores funktioner og kode.

  const formaterDato = require("./funktioner.js");
  const testDatoer =[
    ['2025-02-01','01/02/2025']
  ]
//   kilde: https://jestjs.io/docs/using-matchers
  test.each(testDatoer)("valider format dato", function(dato, forventet) {
    // anvender her toBe så vi sammenligner det resultat der kommer ind med det forventede i funktionen formaterDato. vi sender 2025-02-01 formatet ind og modtager 01/02/2025 er det vi forventer som output. kører jest i termninalen og får feedback på om testen er failed eller passed.
  expect(formaterDato(dato)).toBe(forventet);
});
