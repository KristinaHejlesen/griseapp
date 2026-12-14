// formaterer en dato fra "2026-12-11" til "11/12/2026"
function formaterDato(dato) {
    // hvis datoen mangler (feltet er ikke required), så vises en tankestreg
    if (!dato) return "–";
    return dato.split("-").reverse().join("/");
}

module.exports = {
    formaterDato
};
