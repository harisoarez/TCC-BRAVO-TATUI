const path = require("node:path");
const fs = require("node:fs");
const dotenv = require("dotenv");
const { randomBytes } = require("node:crypto");

const backend = path.resolve(__dirname, "../..");
const raiz = path.resolve(backend, "../..");
for (const arquivo of [path.join(backend, ".env.local"), path.join(raiz, ".env.local"),
    path.join(backend, ".env"), path.join(raiz, ".env")]) {
    if (fs.existsSync(arquivo)) dotenv.config({ path: arquivo });
}

function segredo(nome) {
    const valor = process.env[nome];
    if (valor?.length >= 32 && !valor.startsWith("instituto-bravo-")) return valor;
    if (process.env.NODE_ENV === "production") throw new Error(nome + " precisa de um valor aleatório de pelo menos 32 caracteres.");
    return randomBytes(32).toString("hex");
}

module.exports = {
    jwtSecret: segredo("JWT_SECRET"),
    sessionSecret: segredo("SESSION_SECRET")
};
