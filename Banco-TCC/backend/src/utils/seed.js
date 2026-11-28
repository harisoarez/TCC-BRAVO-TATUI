const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const preparar = require("../config/databaseAutoInit");
const { mesBravo } = require("./datasBravo");

const emails = {
    owner: "owner@demo.invalid", admin: "admin@demo.invalid",
    professor: "professor@demo.invalid", aluno: "aluno@demo.invalid"
};

async function popularDemo(senha, { senhasLocais } = {}) {
    if (process.env.NODE_ENV === "production" || !/(?:_demo|_test_[a-f0-9]+)$/.test(process.env.DB_NAME || "")) {
        throw new Error("Use uma base de demonstração separada, com nome terminado em _demo.");
    }
    const tipos = senhasLocais ? ["owner", "aluno"] : Object.keys(emails);
    const senhaPorTipo = tipo => senhasLocais ? senhasLocais[tipo] : senha;
    if (tipos.some(tipo => {
        const valor = senhaPorTipo(tipo);
        return !valor || valor.length < 12 || Buffer.byteLength(valor) > 72;
    })) {
        throw new Error("As senhas de demonstração devem ter pelo menos 12 caracteres e até 72 bytes.");
    }
    await preparar();
    const hashCompartilhado = senhasLocais ? null : await bcrypt.hash(senha, 10);
    const db = await pool.getConnection();
    try {
        await db.beginTransaction();
        const ids = {};
        for (const tipo of tipos) {
            const hash = hashCompartilhado ?? await bcrypt.hash(senhaPorTipo(tipo), 10);
            const [resultado] = await db.query(
                "INSERT INTO usuario_login (email, nome, senha, tipo_usuario, primeiro_acesso) VALUES (?, ?, ?, ?, 0) " +
                "ON DUPLICATE KEY UPDATE id_usuario = LAST_INSERT_ID(id_usuario)",
                [emails[tipo], tipo === "owner" ? "Proprietário Demo" : tipo + " Demo", hash, tipo]
            );
            ids[tipo] = resultado.insertId;
            if (senhasLocais) {
                const [[conta]] = await db.query(
                    "SELECT senha, tipo_usuario FROM usuario_login WHERE id_usuario = ? FOR UPDATE", [ids[tipo]]
                );
                if (conta.tipo_usuario !== tipo) throw new Error("Perfil inesperado na conta " + emails[tipo]);
                if (!await bcrypt.compare(senhaPorTipo(tipo), conta.senha)) {
                    await db.query(
                        "UPDATE usuario_login SET senha = ?, versao_sessao = versao_sessao + 1 WHERE id_usuario = ?",
                        [hash, ids[tipo]]
                    );
                }
            }
        }
        await db.query("INSERT IGNORE INTO curso_mensalidade (nome, valor_mensalidade) VALUES ('Piano', 200), ('Violino', 150)");
        if (!senhasLocais) {
            await db.query("INSERT IGNORE INTO professor (usuario_login_id) VALUES (?)", [ids.professor]);
        }
        await db.query("INSERT IGNORE INTO aluno (usuario_login_id, data_nascimento, curso) VALUES (?, '2000-02-01', 'Piano, Violino')", [ids.aluno]);
        const [alunos] = await db.query("SELECT idaluno FROM aluno WHERE usuario_login_id = ?", [ids.aluno]);
        const mes = mesBravo();
        const [cobrancas] = await db.query("SELECT 1 FROM financeiro_recebimento WHERE aluno_idaluno = ? AND mes_referencia = ?",
            [alunos[0].idaluno, mes.referencia]);
        if (!cobrancas.length) {
            await db.query("INSERT INTO financeiro_recebimento (aluno_idaluno, valor, data_vencimento, mes_referencia, status_parcela) VALUES (?, 350, ?, ?, 'pendente')",
                [alunos[0].idaluno, mes.inicio.slice(0, 8) + "15", mes.referencia]);
        }
        await db.commit();
        return ids;
    } catch (erro) {
        await db.rollback();
        throw erro;
    } finally {
        db.release();
    }
}

if (require.main === module) {
    popularDemo(process.env.BRAVO_DEMO_PASSWORD).then(() => {
        console.log("Contas demo:", Object.values(emails).join(", "));
    }).catch(erro => {
        console.error(erro.message);
        process.exitCode = 1;
    }).finally(() => pool.end());
}

module.exports = { popularDemo, emails };
