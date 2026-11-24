const fs = require("node:fs/promises");
const path = require("node:path");
const pool = require("./database");

async function migrarColunas(conexao) {
    const [recebimentos] = await conexao.query("SHOW COLUMNS FROM financeiro_recebimento LIKE 'pix_aberto'");
    if (!recebimentos.length) {
        await conexao.query("ALTER TABLE financeiro_recebimento ADD COLUMN pix_aberto CHAR(36) NULL");
    }

    const [ordensPix] = await conexao.query("SHOW COLUMNS FROM financeiro_pix LIKE 'criado_em'");
    if (!ordensPix.length) {
        await conexao.query("ALTER TABLE financeiro_pix ADD COLUMN criado_em TIMESTAMP NULL DEFAULT NULL");
    }

    const [colunas] = await conexao.query("SHOW COLUMNS FROM aula");
    if (!colunas.some(coluna => coluna.Field === "recorrencia_id")) {
        await conexao.query("ALTER TABLE aula ADD COLUMN recorrencia_id VARCHAR(50) NULL");
    }
    const [indices] = await conexao.query("SHOW INDEX FROM aula");
    if (!indices.some(indice => indice.Key_name === "idx_aula_recorrencia")) {
        await conexao.query("CREATE INDEX idx_aula_recorrencia ON aula(recorrencia_id)");
    }
    if (!colunas.find(coluna => coluna.Field === "status")?.Type.includes("experimental")) {
        await conexao.query("ALTER TABLE aula MODIFY COLUMN status ENUM('normal', 'reposicao', 'cancelada', 'experimental') DEFAULT 'normal'");
    }

    const [usuarios] = await conexao.query("SHOW COLUMNS FROM usuario_login");
    if (!usuarios.some(coluna => coluna.Field === "versao_sessao")) {
        await conexao.query("ALTER TABLE usuario_login ADD COLUMN versao_sessao INT UNSIGNED NOT NULL DEFAULT 0");
    }
    if (!usuarios.some(coluna => coluna.Field === "ativo")) {
        await conexao.query("ALTER TABLE usuario_login ADD COLUMN ativo TINYINT(1) NOT NULL DEFAULT 1");
    }
    const [alunos] = await conexao.query("SHOW COLUMNS FROM aluno");
    if (!alunos.some(coluna => coluna.Field === "contrato_url")) {
        await conexao.query("ALTER TABLE aluno ADD COLUMN contrato_url VARCHAR(2048) NULL");
    }
    if (alunos.find(coluna => coluna.Field === "data_nascimento")?.Null === "NO") {
        await conexao.query("ALTER TABLE aluno MODIFY COLUMN data_nascimento DATE NULL");
    }
}

async function autoInicializarBanco() {
    await pool.prepararBanco();
    const schema = process.env.DB_NAME || "instituto_bravo";
    const { createHash } = require("node:crypto");
    const chave = "bravo:init:" + createHash("sha256").update(schema).digest("hex").slice(0, 48);
    const conexao = await pool.getConnection();
    let bloqueado = false;
    try {
        const [[{ obtido }]] = await conexao.query("SELECT GET_LOCK(?, 30) AS obtido", [chave]);
        bloqueado = Number(obtido) === 1;
        if (!bloqueado) throw new Error("Tempo limite na preparação do banco.");

        const sql = await fs.readFile(path.resolve(__dirname, "../../database/banco.sql"), "utf8");
        const comandos = sql.replace(/--.*$/gm, "").split(";").map(comando => comando.trim());
        for (const comando of comandos.filter(Boolean)) {
            if (!/^(?:use|create\s+database)\b/i.test(comando)) await conexao.query(comando);
        }
        await migrarColunas(conexao);
        if (process.env.MIGRATE_LEGACY_RECEIPTS !== "false") await require("./multerUpload").migrarComprovantes();
        await require("../models/cardapioModel").garantirTabela();
        await require("../models/instrumentoModel").garantirTabela();
        await require("../models/orquestraModel").garantirTabela();
    } finally {
        try {
            if (bloqueado) await conexao.query("SELECT RELEASE_LOCK(?)", [chave]);
        } finally {
            conexao.release();
        }
    }
}

module.exports = autoInicializarBanco;
