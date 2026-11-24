const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs/promises");
const { randomUUID } = require("node:crypto");

const DIRETORIO = path.resolve(process.env.RECEIPTS_DIR || path.join(__dirname, "../../storage/comprovantes"));
for (const raiz of [path.resolve(__dirname, "../public"), path.resolve(__dirname, "../../../../public")]) {
    const relativo = path.relative(raiz, DIRETORIO);
    if (relativo === "" || (!relativo.startsWith(".." + path.sep) && !path.isAbsolute(relativo) && relativo !== "..")) {
        throw new Error("RECEIPTS_DIR deve ficar fora das pastas públicas.");
    }
}
const LEGADO = path.resolve(__dirname, "../public/uploads/comprovantes");
const URL_PREFIXO = "/uploads/comprovantes/";
const NOME_VALIDO = /^comprovante-[a-zA-Z0-9-]+\.(?:pdf|jpe?g|png|webp)$/i;
const receber = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8 } }).single("comprovante");

function identificarFormato(buffer) {
    if (buffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) return "pdf";
    if (buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "jpg";
    if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
    if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
    return null;
}

function uploadComprovante(req, res, next) {
    receber(req, res, async erro => {
        if (erro) return res.status(400).json({ sucesso: false, mensagem: "Envie um comprovante de até 5 MB." });
        if (!req.file) return next();
        const formato = identificarFormato(req.file.buffer);
        if (!formato) return res.status(400).json({ sucesso: false, mensagem: "Envie um comprovante em JPG, PNG, WEBP ou PDF." });
        try {
            await fs.mkdir(DIRETORIO, { recursive: true, mode: 0o700 });
            req.file.filename = "comprovante-" + randomUUID() + "." + formato;
            req.file.path = path.join(DIRETORIO, req.file.filename);
            await fs.writeFile(req.file.path, req.file.buffer, { flag: "wx", mode: 0o600 });
            return next();
        } catch (falha) {
            return next(falha);
        }
    });
}

async function removerUpload(arquivo) {
    if (arquivo?.path) {
        try {
            await fs.unlink(arquivo.path);
        } catch (erro) {
            if (erro.code !== "ENOENT") console.error("Falha ao remover anexo rejeitado:", erro.code);
        }
    }
}

async function migrarComprovantes() {
    await fs.mkdir(DIRETORIO, { recursive: true, mode: 0o700 });
    let arquivos;
    try {
        arquivos = await fs.readdir(LEGADO, { withFileTypes: true });
    } catch (erro) {
        if (erro.code === "ENOENT") return;
        throw erro;
    }
    for (const arquivo of arquivos.filter(item => item.isFile() && NOME_VALIDO.test(item.name))) {
        const origem = path.join(LEGADO, arquivo.name);
        const destino = path.join(DIRETORIO, arquivo.name);
        try {
            await fs.copyFile(origem, destino, require("node:fs").constants.COPYFILE_EXCL);
        } catch (erro) {
            if (erro.code !== "EEXIST") throw erro;
            const [a, b] = await Promise.all([fs.readFile(origem), fs.readFile(destino)]);
            if (!a.equals(b)) throw new Error("Há comprovantes diferentes com o mesmo nome na migração.");
        }
        await fs.unlink(origem);
    }
}

module.exports = { uploadComprovante, removerUpload, migrarComprovantes, DIRETORIO, NOME_VALIDO, URL_PREFIXO };
