function validarContratoDrive(valor) {
    if (valor == null || valor === "") return null;
    if (typeof valor !== "string" || valor.length > 2048) throw new Error("Informe um link válido do Google Drive.");
    const url = new URL(valor);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !["drive.google.com", "docs.google.com"].includes(url.hostname)) {
        throw new Error("Use um link HTTPS do Google Drive ou Google Docs.");
    }
    return url.href;
}
module.exports = { validarContratoDrive };
