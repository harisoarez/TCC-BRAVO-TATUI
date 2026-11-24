const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const preparar = require("../config/databaseAutoInit");

async function criarOwner() {
    const { BRAVO_OWNER_EMAIL: email, BRAVO_OWNER_PASSWORD: senha, BRAVO_OWNER_NOME: nome = "Proprietário" } = process.env;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !senha || senha.length < 12 || Buffer.byteLength(senha) > 72) {
        throw new Error("Configure BRAVO_OWNER_EMAIL e BRAVO_OWNER_PASSWORD (12 caracteres a 72 bytes).");
    }
    await preparar();
    const [existentes] = await pool.query("SELECT id_usuario FROM usuario_login WHERE tipo_usuario = 'owner' LIMIT 1");
    if (existentes.length) throw new Error("Já existe uma conta de proprietário.");
    await pool.query(
        "INSERT INTO usuario_login (email, nome, senha, tipo_usuario, primeiro_acesso) VALUES (?, ?, ?, 'owner', 0)",
        [email.trim().toLowerCase(), nome, await bcrypt.hash(senha, 12)]
    );
    console.log("Conta de proprietário criada.");
}
criarOwner().catch(erro => {
    console.error("Falha ao criar proprietário:", erro.message);
    process.exitCode = 1;
}).finally(() => pool.end());
