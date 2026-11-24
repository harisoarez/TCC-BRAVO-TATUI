const pool = require("../config/database");

async function buscarTodas(filtro = {}) {
    const whereClauses = [];
    const params = [];

    // Se o filtro for para restringir ao aluno logado:
    if (filtro.usuario_login_id) {
        whereClauses.push("(al.usuario_login_id = ? OR a.aluno_idaluno IN (SELECT idaluno FROM aluno WHERE usuario_login_id = ?))");
        params.push(filtro.usuario_login_id, filtro.usuario_login_id);
    } else if (filtro.aluno_idaluno) {
        whereClauses.push("(a.aluno_idaluno = ?)");
        params.push(filtro.aluno_idaluno);
    }

    // Se o filtro for por sala específica:
    if (filtro.sala !== undefined && filtro.sala !== null && filtro.sala !== "todas" && filtro.sala !== "") {
        whereClauses.push("(a.sala = ?)");
        params.push(filtro.sala);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const sql = `
        SELECT 
            a.idaula AS id,
            a.titulo,
            a.instrumento,
            a.professor_idprofessor,
            a.aluno_idaluno,
            al.usuario_login_id AS aluno_usuario_id,
            COALESCE(u.nome, 'Professor Geral') AS professor,
            COALESCE(ualuno.nome, 'Não vinculado') AS aluno_nome,
            DATE_FORMAT(a.data_aula, '%Y-%m-%d') AS data,
            DATE_FORMAT(a.data_aula, '%H:%i') AS hora,
            a.duracao_minutos AS duracao,
            a.sala,
            a.status AS tipo,
            a.observacoes,
            a.recorrencia_id
        FROM aula a
        LEFT JOIN professor p ON a.professor_idprofessor = p.idprofessor
        LEFT JOIN usuario_login u ON p.usuario_login_id = u.id_usuario
        LEFT JOIN aluno al ON a.aluno_idaluno = al.idaluno
        LEFT JOIN usuario_login ualuno ON al.usuario_login_id = ualuno.id_usuario
        ${whereSql}
        ORDER BY a.data_aula ASC
    `;
    const [linhas] = await pool.query(sql, params);
    return linhas;
}

async function buscarPorId(id, db = pool) {
    const sql = `
        SELECT 
            idaula AS id,
            titulo,
            instrumento,
            professor_idprofessor,
            aluno_idaluno,
            sala,
            DATE_FORMAT(data_aula, '%Y-%m-%d') AS data,
            DATE_FORMAT(data_aula, '%H:%i') AS hora,
            CAST(data_aula AS CHAR) AS data_aula,
            duracao_minutos AS duracao,
            status AS tipo,
            observacoes,
            recorrencia_id
        FROM aula
        WHERE idaula = ?
    `;
    const [linhas] = await db.query(sql, [id]);
    return linhas[0] || null;
}


async function transacionarAgenda(operacao) {
    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();
        // Uma linha serializa as gravações da agenda entre instâncias do servidor.
        await conexao.query("SELECT id FROM agenda_bloqueio WHERE id = 1 FOR UPDATE");
        const resultado = await operacao(conexao);
        await conexao.commit();
        return resultado;
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

function erroAgenda(status, mensagem) {
    return Object.assign(new Error(mensagem), { status });
}

function horarioAula(aula) {
    return Date.parse(aula.data_aula.replace(" ", "T") + "Z");
}

async function validarDisponibilidade(conexao, aulas) {
    const ativas = aulas.filter(aula => aula.status !== "cancelada");
    for (const [indice, aula] of ativas.entries()) {
        const [linhas] = await conexao.query(
            "SELECT idaula FROM aula WHERE COALESCE(status, 'normal') <> 'cancelada' AND idaula <> ? " +
            "AND (sala = ? OR professor_idprofessor = ? OR aluno_idaluno = ?) " +
            "AND data_aula < DATE_ADD(?, INTERVAL ? MINUTE) " +
            "AND DATE_ADD(data_aula, INTERVAL COALESCE(duracao_minutos, 60) MINUTE) > ? LIMIT 1",
            [aula.id || 0, aula.sala, aula.professor_idprofessor, aula.aluno_idaluno,
                aula.data_aula, aula.duracao_minutos, aula.data_aula]
        );
        const inicio = horarioAula(aula);
        const sobreposicao = ativas.slice(0, indice).some(outra => {
            const outroInicio = horarioAula(outra);
            const mesmoRecurso = outra.sala === aula.sala ||
                outra.professor_idprofessor === aula.professor_idprofessor ||
                (aula.aluno_idaluno && outra.aluno_idaluno === aula.aluno_idaluno);
            return mesmoRecurso && outroInicio < inicio + aula.duracao_minutos * 60000 &&
                inicio < outroInicio + outra.duracao_minutos * 60000;
        });
        if (linhas.length || sobreposicao) {
            throw erroAgenda(409, "Sala, professor ou aluno já tem aula no horário de " + aula.data_aula.slice(0, 16) + ".");
        }
    }
}

async function validarVinculos(conexao, aula) {
    const [professores] = await conexao.query("SELECT idprofessor FROM professor WHERE idprofessor = ?", [aula.professor_idprofessor]);
    if (!professores.length) throw erroAgenda(400, "Selecione um professor cadastrado.");
    if (aula.aluno_idaluno !== null) {
        const [alunos] = await conexao.query("SELECT idaluno FROM aluno WHERE idaluno = ?", [aula.aluno_idaluno]);
        if (!alunos.length) throw erroAgenda(400, "Selecione um aluno cadastrado.");
    }
}

function dadosInsert(aula) {
    return [aula.titulo, aula.instrumento, aula.professor_idprofessor, aula.aluno_idaluno,
        aula.sala, aula.data_aula, aula.duracao_minutos, aula.status, aula.observacoes, aula.recorrencia_id];
}

const COLUNAS_AULA = "(titulo, instrumento, professor_idprofessor, aluno_idaluno, sala, data_aula, duracao_minutos, status, observacoes, recorrencia_id)";

async function inserir(aula) {
    return transacionarAgenda(async conexao => {
        await validarVinculos(conexao, aula);
        await validarDisponibilidade(conexao, [aula]);
        const [resultado] = await conexao.query(
            "INSERT INTO aula " + COLUNAS_AULA + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", dadosInsert(aula)
        );
        return resultado.insertId;
    });
}

async function inserirMultiplas(aulas) {
    return transacionarAgenda(async conexao => {
        await validarVinculos(conexao, aulas[0]);
        await validarDisponibilidade(conexao, aulas);
        const [resultado] = await conexao.query("INSERT INTO aula " + COLUNAS_AULA + " VALUES ?", [aulas.map(dadosInsert)]);
        return resultado;
    });
}

async function atualizar(id, dados) {
    return transacionarAgenda(async conexao => {
        const anterior = await buscarPorId(id, conexao);
        if (!anterior) return false;
        const aula = { ...dados, id, duracao_minutos: dados.duracao_minutos ?? anterior.duracao ?? 60 };
        await validarVinculos(conexao, aula);
        await validarDisponibilidade(conexao, [aula]);
        await conexao.query(
            "UPDATE aula SET titulo = ?, instrumento = ?, professor_idprofessor = ?, aluno_idaluno = ?, " +
            "sala = ?, data_aula = ?, duracao_minutos = ?, status = ?, observacoes = ? WHERE idaula = ?",
            [...dadosInsert(aula).slice(0, 9), id]
        );
        return true;
    });
}

async function selecionarEscopo(conexao, id, escopo) {
    const aula = await buscarPorId(id, conexao);
    if (!aula) return [];
    if (escopo !== "seguintes" || !aula.recorrencia_id) return [aula];
    const [linhas] = await conexao.query(
        "SELECT idaula AS id, sala, professor_idprofessor, aluno_idaluno, " +
        "CAST(data_aula AS CHAR) AS data_aula, duracao_minutos AS duracao, status AS tipo " +
        "FROM aula WHERE recorrencia_id = ? AND data_aula >= ? ORDER BY data_aula",
        [aula.recorrencia_id, aula.data_aula]
    );
    return linhas;
}

async function atualizarStatus(id, status, escopo = "individual") {
    return transacionarAgenda(async conexao => {
        const aulas = await selecionarEscopo(conexao, id, escopo);
        if (!aulas.length) return false;
        if (status !== "cancelada") {
            await validarDisponibilidade(conexao, aulas.filter(aula => aula.tipo === "cancelada")
                .map(aula => ({ ...aula, status, duracao_minutos: aula.duracao ?? 60 })));
        }
        await conexao.query("UPDATE aula SET status = ? WHERE idaula IN (?)", [status, aulas.map(aula => aula.id)]);
        return true;
    });
}

async function excluir(id, escopo = "individual") {
    return transacionarAgenda(async conexao => {
        const aulas = await selecionarEscopo(conexao, id, escopo);
        if (!aulas.length) return false;
        await conexao.query("DELETE FROM aula WHERE idaula IN (?)", [aulas.map(aula => aula.id)]);
        return true;
    });
}

module.exports = {
    buscarTodas,
    buscarPorId,
    inserir,
    inserirMultiplas,
    atualizar,
    atualizarStatus,
    excluir
};
