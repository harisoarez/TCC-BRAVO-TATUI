const { copyFileSync, constants, existsSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const raiz = __dirname;
const backend = path.join(raiz, "Banco-TCC", "backend");
const destinos = [
    path.join(backend, ".env.local"),
    path.join(raiz, ".env.local"),
    path.join(backend, ".env"),
    path.join(raiz, ".env"),
];

function executar(script) {
    const resultado = spawnSync(process.execPath, [process.env.npm_execpath, "run", script], {
        cwd: raiz,
        stdio: "inherit",
    });
    if (resultado.error) throw resultado.error;
    return resultado.status ?? 1;
}

try {
    if (!destinos.some(arquivo => existsSync(arquivo))) {
        try {
            copyFileSync(path.join(backend, ".env.example"), destinos[1], constants.COPYFILE_EXCL);
            console.log("Configuração local criada para MySQL na porta 3306.");
        } catch (erro) {
            if (erro.code !== "EEXIST") throw erro;
        }
    }
    process.exitCode = executar("install:backend");
    if (process.exitCode === 0) process.exitCode = executar("start");
    if (process.exitCode !== 0) {
        console.error("Confira a mensagem acima. Se for um erro de banco, inicie o MySQL do XAMPP e confira a configuração local.");
    }
} catch (erro) {
    console.error("Falha ao iniciar o projeto:", erro.message);
    process.exitCode = 1;
}
