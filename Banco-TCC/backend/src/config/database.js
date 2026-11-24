require("./ambiente");
const mysql = require("mysql2/promise");

const database = process.env.DB_NAME || "instituto_bravo";
if (!/^[a-zA-Z0-9_]+$/.test(database)) throw new Error("DB_NAME inválido.");
const port = Number(process.env.DB_PORT || 3306);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("DB_PORT inválida.");

const conexao = {
    host: process.env.DB_HOST || "127.0.0.1",
    port,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS ?? "",
    ...(process.env.DB_SOCKET ? { socketPath: process.env.DB_SOCKET } : {})
};
const pool = mysql.createPool({ ...conexao, database, connectionLimit: 10, queueLimit: 50 });

pool.prepararBanco = async function () {
    if (process.env.DB_CREATE === "true") {
        const administrador = await mysql.createConnection(conexao);
        try {
            await administrador.query("CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", [database]);
        } finally {
            await administrador.end();
        }
    }
    await pool.query("SELECT 1");
};

module.exports = pool;
