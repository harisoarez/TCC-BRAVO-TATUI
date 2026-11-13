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

async function buscarPorId(id) {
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
            data_aula,
            duracao_minutos AS duracao,
            status AS tipo,
            observacoes,
            recorrencia_id
        FROM aula
        WHERE idaula = ?
    `;
    const [linhas] = await pool.query(sql, [id]);
    return linhas[0] || null;
}

async function inserir(dados) {
    const { titulo, instrumento, professor_idprofessor, aluno_idaluno, sala, data_aula, duracao_minutos, status, observacoes, recorrencia_id } = dados;
    const sql = `
        INSERT INTO aula 
        (titulo, instrumento, professor_idprofessor, aluno_idaluno, sala, data_aula, duracao_minutos, status, observacoes, recorrencia_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [resultado] = await pool.query(sql, [
        titulo,
        instrumento,
        professor_idprofessor,
        aluno_idaluno || null,
        sala,
        data_aula,
        duracao_minutos || 60,
        status || 'normal',
        observacoes || null,
        recorrencia_id || null
    ]);
    return resultado.insertId;
}

async function inserirMultiplas(listaAulas) {
    if (!Array.isArray(listaAulas) || listaAulas.length === 0) return [];
    const sql = `
        INSERT INTO aula 
        (titulo, instrumento, professor_idprofessor, aluno_idaluno, sala, data_aula, duracao_minutos, status, observacoes, recorrencia_id)
        VALUES ?
    `;
    const valores = listaAulas.map(d => [
        d.titulo,
        d.instrumento,
        d.professor_idprofessor,
        d.aluno_idaluno || null,
        d.sala,
        d.data_aula,
        d.duracao_minutos || 60,
        d.status || 'normal',
        d.observacoes || null,
        d.recorrencia_id || null
    ]);
    const [resultado] = await pool.query(sql, [valores]);
    return resultado;
}

async function atualizar(id, dados) {
    const { titulo, instrumento, professor_idprofessor, aluno_idaluno, sala, data_aula, status, observacoes } = dados;
    const sql = `
        UPDATE aula 
        SET titulo = ?, instrumento = ?, professor_idprofessor = ?, aluno_idaluno = ?, sala = ?, data_aula = ?, status = ?, observacoes = ?
        WHERE idaula = ?
    `;
    const [resultado] = await pool.query(sql, [
        titulo,
        instrumento,
        professor_idprofessor,
        aluno_idaluno || null,
        sala,
        data_aula,
        status,
        observacoes,
        id
    ]);
    return resultado.affectedRows > 0;
}

async function atualizarStatus(id, status, escopo = "individual") {
    if (escopo === "seguintes") {
        const aula = await buscarPorId(id);
        if (aula && aula.recorrencia_id) {
            const sql = `UPDATE aula SET status = ? WHERE recorrencia_id = ? AND data_aula >= ?`;
            const [resultado] = await pool.query(sql, [status, aula.recorrencia_id, aula.data_aula]);
            return resultado.affectedRows > 0;
        }
    }
    const sql = `UPDATE aula SET status = ? WHERE idaula = ?`;
    const [resultado] = await pool.query(sql, [status, id]);
    return resultado.affectedRows > 0;
}

async function excluir(id, escopo = "individual") {
    if (escopo === "seguintes") {
        const aula = await buscarPorId(id);
        if (aula && aula.recorrencia_id) {
            const sql = `DELETE FROM aula WHERE recorrencia_id = ? AND data_aula >= ?`;
            const [resultado] = await pool.query(sql, [aula.recorrencia_id, aula.data_aula]);
            return resultado.affectedRows > 0;
        }
    }
    const sql = `DELETE FROM aula WHERE idaula = ?`;
    const [resultado] = await pool.query(sql, [id]);
    return resultado.affectedRows > 0;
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
