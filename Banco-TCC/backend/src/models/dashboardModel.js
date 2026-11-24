const pool = require("../config/database");
const { dataBravo, mesBravo } = require("../utils/datasBravo");

const COMPETENCIA = "(mes_referencia = ? OR ((mes_referencia IS NULL OR mes_referencia = '') AND data_vencimento >= ? AND data_vencimento < ?))";
const PIX_CONFIRMADO_EM_REVISAO = "EXISTS (SELECT 1 FROM financeiro_pix pix WHERE pix.recebimento_id = r.idfinanceiroRecebimento " +
    "AND pix.confirmado_em IS NOT NULL AND pix.estado = 'revisao')";
const ORDEM_COMPETENCIA = " ORDER BY status_parcela = 'em_analise' DESC, data_vencimento DESC, idfinanceiroRecebimento DESC";

function parametrosCompetencia({ referencia, inicio, fim }) {
    return [referencia, inicio, fim];
}



function statusDaParcela(parcela) {
    if (parcela.status_parcela === "pendente" && parcela.data_vencimento) {
        const data = parcela.data_vencimento;
        const vencimento = typeof data === "string" ? data.slice(0, 10) :
            [data.getFullYear(), String(data.getMonth() + 1).padStart(2, "0"), String(data.getDate()).padStart(2, "0")].join("-");
        if (vencimento < dataBravo()) return "atrasado";
    }
    return parcela.status_parcela;
}

async function contarAlunos() {
    const [linhas] = await pool.query(`SELECT COUNT(*) AS total FROM aluno`);
    return linhas[0].total;
}

async function contarProfessores() {
    const [linhas] = await pool.query(`SELECT COUNT(*) AS total FROM professor`);
    return linhas[0].total;
}

// Aniversariantes do mês atual (Outubro / Mês corrente)
async function aniversariantesDoMes() {
    const [linhas] = await pool.query(
        `SELECT u.nome, u.email, u.telefone, u.foto_url, a.curso, a.data_nascimento,
                DAY(a.data_nascimento) AS dia_aniversario
           FROM aluno a
           JOIN usuario_login u ON u.id_usuario = a.usuario_login_id
          WHERE MONTH(a.data_nascimento) = MONTH(CURDATE())
          ORDER BY DAY(a.data_nascimento) ASC`
    );
    return linhas;
}

// Cursos e valores de mensalidade configurados pelo Owner
async function listarCursos() {
    const [linhas] = await pool.query(
        `SELECT idcurso, nome, valor_mensalidade, ativo FROM curso_mensalidade ORDER BY nome ASC`
    );
    return linhas;
}

function nomesCursos(cursos) {
    return [...new Set(String(cursos || "Piano").split(",").map(nome => nome.trim().toLowerCase()).filter(Boolean))];
}

async function tabelaPrecos(db = pool) {
    const [cursos] = await db.query("SELECT nome, valor_mensalidade FROM curso_mensalidade");
    return new Map(cursos.map(curso => [curso.nome.trim().toLowerCase(), Number(curso.valor_mensalidade)]));
}

function calcularMensalidade(cursos, desconto, precos) {
    const nomes = nomesCursos(cursos);
    const baseEmCentavos = nomes.reduce((total, nome) => total + Math.round((precos.get(nome) ?? 180) * 100), 0);
    const percentual = Math.max(0, Math.min(100, Number(desconto) || 0));
    return { base: baseEmCentavos / 100, percentual, valor: Math.round(baseEmCentavos * (1 - percentual / 100)) / 100 };
}

async function recalcularMensalidades(db, aluno, precos) {
    const { valor } = calcularMensalidade(aluno.curso, aluno.desconto_porcentagem, precos ?? await tabelaPrecos(db));
    await db.query("UPDATE financeiro_recebimento SET valor = ? WHERE aluno_idaluno = ? AND status_parcela = 'pendente' AND pix_aberto IS NULL",
        [valor, aluno.idaluno]);
}

async function recalcularPorAluno(db, idaluno) {
    const [alunos] = await db.query("SELECT idaluno, curso, desconto_porcentagem FROM aluno WHERE idaluno = ?", [idaluno]);
    if (alunos[0]) await recalcularMensalidades(db, alunos[0]);
}

async function transacao(operacao) {
    const db = await pool.getConnection();
    try {
        await db.beginTransaction();
        await operacao(db);
        await db.commit();
    } catch (erro) {
        await db.rollback();
        throw erro;
    } finally {
        db.release();
    }
}

async function atualizarValorCurso(idcurso, novoValor) {
    const valor = Number(novoValor);
    if (!Number.isFinite(valor) || valor <= 0 || valor > 99999999.99) {
        throw Object.assign(new Error("Valor de mensalidade inválido."), { status: 400 });
    }
    return transacao(async db => {
        const [cursos] = await db.query("SELECT nome FROM curso_mensalidade WHERE idcurso = ? FOR UPDATE", [idcurso]);
        if (!cursos.length) throw Object.assign(new Error("Curso não encontrado."), { status: 404 });
        await db.query("UPDATE curso_mensalidade SET valor_mensalidade = ? WHERE idcurso = ?", [valor, idcurso]);
        const precos = await tabelaPrecos(db);
        const nome = cursos[0].nome.trim().toLowerCase();
        const [alunos] = await db.query("SELECT idaluno, curso, desconto_porcentagem FROM aluno");
        for (const aluno of alunos.filter(aluno => nomesCursos(aluno.curso).includes(nome))) {
            await recalcularMensalidades(db, aluno, precos);
        }
    });
}

// Lista completa de mensalidades dos alunos para o painel
async function listarMensalidadesAlunos() {
    const [linhas] = await pool.query(
        `SELECT 
            r.idfinanceiroRecebimento AS id,
            r.data_vencimento,
            r.data_pagamento,
            r.valor,
            r.status_parcela,
            r.forma_pagamento,
            r.pix_aberto,
            (SELECT pix.referencia FROM financeiro_pix pix
              WHERE pix.recebimento_id = r.idfinanceiroRecebimento AND pix.estado = 'revisao'
              ORDER BY pix.confirmado_em DESC, pix.criado_em DESC, pix.referencia LIMIT 1) AS pix_em_revisao,
            r.comprovante_url,
            r.mes_referencia,
            u.nome AS aluno_nome,
            u.email AS aluno_email,
            u.telefone AS aluno_telefone,
            a.idaluno,
            a.curso,
            a.desconto_porcentagem
        FROM financeiro_recebimento r
        JOIN aluno a ON a.idaluno = r.aluno_idaluno
        JOIN usuario_login u ON u.id_usuario = a.usuario_login_id
        ORDER BY 
            CASE 
                WHEN r.status_parcela = 'em_analise' THEN 1
                WHEN r.status_parcela = 'atrasado' THEN 2
                WHEN r.status_parcela = 'pendente' THEN 3
                WHEN r.status_parcela = 'pago' THEN 4
                ELSE 5
            END,
            r.data_vencimento ASC`
    );

    for (const parcela of linhas) parcela.status_parcela = statusDaParcela(parcela);
    const pendentes = linhas.filter(m => m.status_parcela === "pendente");
    const emAnalise = linhas.filter(m => m.status_parcela === "em_analise");
    const pagos = linhas.filter(m => m.status_parcela === "pago");
    const vencidos = linhas.filter(m => m.status_parcela === "atrasado");

    return {
        todas: linhas,
        pendentes,
        emAnalise,
        pagos,
        vencidos,
        totais: {
            total: linhas.length,
            qtdPendentes: pendentes.length,
            qtdEmAnalise: emAnalise.length,
            qtdPagos: pagos.length,
            qtdVencidos: vencidos.length,
        },
    };
}

// Listagem separada de Usuários: Administradores, Professores e Alunos
async function listarAdministradores() {
    const [linhas] = await pool.query(
        `SELECT id_usuario, nome, email, telefone, cpf, foto_url, descricao, tipo_usuario, data_cadastro
           FROM usuario_login
          WHERE tipo_usuario IN ('owner', 'admin')
          ORDER BY FIELD(tipo_usuario, 'owner', 'admin'), nome ASC`
    );
    return linhas;
}

async function listarProfessores() {
    const [linhas] = await pool.query(
        `SELECT p.idprofessor, u.id_usuario, u.nome, u.email, u.telefone, u.foto_url, u.descricao,
                u.tipo_instrumento, u.data_cadastro
           FROM professor p
           JOIN usuario_login u ON u.id_usuario = p.usuario_login_id
          ORDER BY u.nome ASC`
    );
    return linhas;
}

async function listarAlunosCompletos() {
    const [alunos] = await pool.query(
        `SELECT 
            a.idaluno,
            u.id_usuario,
            u.nome,
            u.email,
            u.telefone,
            u.cpf,
            u.foto_url,
            u.descricao,
            u.data_cadastro,
            a.data_nascimento,
            a.contrato_url,
            a.curso,
            a.desconto_porcentagem
        FROM aluno a
        JOIN usuario_login u ON u.id_usuario = a.usuario_login_id
        ORDER BY u.nome ASC`
    );

    const precos = await tabelaPrecos();
    const [recebimentos] = await pool.query(
        "SELECT r.*, " + PIX_CONFIRMADO_EM_REVISAO + " AS pix_em_revisao FROM financeiro_recebimento r WHERE " + COMPETENCIA + ORDEM_COMPETENCIA,
        parametrosCompetencia(mesBravo())
    );

    const mapReceb = {};
    for (const r of recebimentos) {
        if (!mapReceb[r.aluno_idaluno]) {
            mapReceb[r.aluno_idaluno] = r;
        }
    }

    return alunos.map(al => {
        const r = mapReceb[al.idaluno];
        const { base, valor: valorCalculado } = calcularMensalidade(al.curso, al.desconto_porcentagem, precos);

        return {
            ...al,
            valor_base: base,
            id_recebimento_atual: r?.idfinanceiroRecebimento || null,
            status_mes_atual: r ? statusDaParcela(r) : 'sem_cobranca',
            pix_em_revisao: Boolean(r?.pix_em_revisao),
            comprovante_url: r?.comprovante_url || null,
            valor_cobrado: r?.valor != null ? r.valor : valorCalculado,
            data_vencimento: r?.data_vencimento || null,
            data_pagamento: r?.data_pagamento || null,
        };
    }).sort((a, b) => {
        if (a.status_mes_atual === 'em_analise' && b.status_mes_atual !== 'em_analise') return -1;
        if (b.status_mes_atual === 'em_analise' && a.status_mes_atual !== 'em_analise') return 1;
        return a.nome.localeCompare(b.nome);
    });
}

async function atribuirDescontoAluno(idaluno, porcentagem) {
    const desconto = Number(porcentagem);
    if (porcentagem == null || porcentagem === "" || !Number.isFinite(desconto) || desconto < 0 || desconto > 100) {
        throw Object.assign(new Error("Porcentagem de desconto deve ser entre 0% e 100%."), { status: 400 });
    }
    return transacao(async db => {
        const [alunos] = await db.query("SELECT idaluno FROM aluno WHERE idaluno = ? FOR UPDATE", [idaluno]);
        if (!alunos.length) throw Object.assign(new Error("Aluno não encontrado."), { status: 404 });
        await db.query("UPDATE aluno SET desconto_porcentagem = ? WHERE idaluno = ?", [desconto, idaluno]);
        await recalcularPorAluno(db, idaluno);
    });
}

async function atualizarCursoAluno(idaluno, novoCurso) {
    if (!novoCurso) throw Object.assign(new Error("O nome do curso é obrigatório."), { status: 400 });
    return transacao(async db => {
        const [alunos] = await db.query("SELECT idaluno FROM aluno WHERE idaluno = ? FOR UPDATE", [idaluno]);
        if (!alunos.length) throw Object.assign(new Error("Aluno não encontrado."), { status: 404 });
        await db.query("UPDATE aluno SET curso = ? WHERE idaluno = ?", [novoCurso, idaluno]);
        await db.query("UPDATE usuario_login u JOIN aluno a ON a.usuario_login_id = u.id_usuario " +
            "SET u.tipo_instrumento = ? WHERE a.idaluno = ?", [novoCurso, idaluno]);
        await recalcularPorAluno(db, idaluno);
    });
}

// Atualizar especialidade do professor (Exclusivo Owner)
async function atualizarEspecialidadeProfessor(idprofessor, novaEspecialidade) {
    if (!novaEspecialidade) throw new Error("A especialidade é obrigatória.");

    await pool.query(
        `UPDATE usuario_login u
           JOIN professor p ON p.usuario_login_id = u.id_usuario
            SET u.tipo_instrumento = ?
          WHERE p.idprofessor = ? OR u.id_usuario = ?`,
        [novaEspecialidade, idprofessor, idprofessor]
    );

    return true;
}

// Histórico de mensalidades de um aluno (para Admin e Owner)
async function obterHistoricoAluno(idaluno) {
    const [aluno] = await pool.query(
        `SELECT a.idaluno, u.nome, u.email, a.curso, a.desconto_porcentagem
           FROM aluno a
           JOIN usuario_login u ON u.id_usuario = a.usuario_login_id
          WHERE a.idaluno = ?`,
        [idaluno]
    );

    const [historico] = await pool.query(
        `SELECT 
            idfinanceiroRecebimento,
            data_vencimento,
            data_pagamento,
            valor,
            status_parcela,
            forma_pagamento,
            comprovante_url,
            mes_referencia
        FROM financeiro_recebimento
        WHERE aluno_idaluno = ?
        ORDER BY data_vencimento DESC`,
        [idaluno]
    );

    return {
        aluno: aluno[0] || null,
        mensalidades: historico,
    };
}

// Validar / Confirmar comprovante enviado pelo aluno (Admin e Owner)
async function confirmarPagamentoComprovante(idRecebimento) {
    const [resultado] = await pool.query(
        `UPDATE financeiro_recebimento
            SET status_parcela = 'pago',
                data_pagamento = COALESCE(data_pagamento, NOW())
          WHERE idfinanceiroRecebimento = ? AND status_parcela = 'em_analise' AND comprovante_url IS NOT NULL AND pix_aberto IS NULL`,
        [idRecebimento]
    );
    return resultado.affectedRows > 0;
}

// Dados para a aba / página "Matrícula" do Aluno
async function obterMatriculaAluno(idUsuario) {
    const [aluno] = await pool.query(
        `SELECT a.idaluno, a.curso, a.desconto_porcentagem, a.data_nascimento, a.contrato_url,
                u.nome, u.email, u.telefone, u.cpf, u.foto_url, u.descricao
           FROM aluno a
           JOIN usuario_login u ON u.id_usuario = a.usuario_login_id
          WHERE u.id_usuario = ?`,
        [idUsuario]
    );

    if (aluno.length === 0) return null;

    const al = aluno[0];
    const { base, percentual: desc, valor: valorFinalCalculado } =
        calcularMensalidade(al.curso, al.desconto_porcentagem, await tabelaPrecos());
    const mes = mesBravo();
    const [mensalidadeAtual] = await pool.query(
        "SELECT r.*, " + PIX_CONFIRMADO_EM_REVISAO + " AS pix_em_revisao FROM financeiro_recebimento r " +
        "WHERE aluno_idaluno = ? AND " + COMPETENCIA + ORDEM_COMPETENCIA + " LIMIT 1",
        [al.idaluno, ...parametrosCompetencia(mes)]
    );

    if (mensalidadeAtual[0]) mensalidadeAtual[0].status_parcela = statusDaParcela(mensalidadeAtual[0]);

    // Histórico de parcelas
    const [historico] = await pool.query(
        `SELECT r.idfinanceiroRecebimento, r.data_vencimento, r.data_pagamento, r.valor, r.status_parcela, r.forma_pagamento,
                r.comprovante_url, r.mes_referencia, ${PIX_CONFIRMADO_EM_REVISAO} AS pix_em_revisao
           FROM financeiro_recebimento r
          WHERE aluno_idaluno = ?
          ORDER BY data_vencimento DESC`,
        [al.idaluno]
    );

    return {
        aluno: al,
        valorBase: base,
        desconto: desc,
        valorFinal: valorFinalCalculado,
        mensalidadeAtual: mensalidadeAtual[0] || null,
        mes,
        historico: historico.map(parcela => ({ ...parcela, status_parcela: statusDaParcela(parcela) })),
    };
}

// Enviar comprovante pelo aluno com validação de propriedade (IDOR fix)
async function enviarComprovanteAluno(idRecebimento, comprovanteUrl, idUsuario) {
    if (!idUsuario) return false;
    const [resultado] = await pool.query(
        "UPDATE financeiro_recebimento r JOIN aluno a ON a.idaluno = r.aluno_idaluno " +
        "SET r.status_parcela = 'em_analise', r.comprovante_url = ? " +
        "WHERE r.idfinanceiroRecebimento = ? AND a.usuario_login_id = ? AND r.pix_aberto IS NULL AND r.status_parcela IN ('pendente', 'atrasado', 'em_analise')",
        [comprovanteUrl, idRecebimento, idUsuario]
    );
    return resultado.affectedRows > 0;
}

// Atualizar foto de perfil e descrição do usuário
async function atualizarPerfil(idUsuario, { fotoUrl, descricao, telefone }) {
    const campos = [];
    const params = [];

    if (fotoUrl) {
        campos.push("foto_url = ?");
        params.push(fotoUrl);
    }
    if (descricao !== undefined) {
        campos.push("descricao = ?");
        params.push(descricao);
    }
    if (telefone) {
        campos.push("telefone = ?");
        params.push(telefone);
    }

    if (campos.length === 0) return true;

    params.push(idUsuario);
    const [resultado] = await pool.query(
        `UPDATE usuario_login SET ${campos.join(", ")} WHERE id_usuario = ?`,
        params
    );

    return resultado.affectedRows > 0;
}

// Métricas e Resumos Financeiros Exclusivos para o Owner
async function obterResumoFinanceiroOwner() {
    const [pagoMesAtual] = await pool.query(
        `SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS qtd
           FROM financeiro_recebimento
          WHERE status_parcela = 'pago'
            AND data_pagamento >= ? AND data_pagamento < ?`,
        [mesBravo().inicio, mesBravo().fim]
    );

    const [pagoMesAnterior] = await pool.query(
        `SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS qtd
           FROM financeiro_recebimento
          WHERE status_parcela = 'pago'
            AND data_pagamento >= ? AND data_pagamento < ?`,
        [mesBravo(-1).inicio, mesBravo(-1).fim]
    );

    const [pendenteMesAtual] = await pool.query(
        `SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS qtd
           FROM financeiro_recebimento
          WHERE status_parcela = 'em_analise' OR (status_parcela = 'pendente' AND data_vencimento >= ?)`, [dataBravo()]
    );

    const [vencidoMesAtual] = await pool.query(
        `SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS qtd
           FROM financeiro_recebimento
          WHERE status_parcela = 'atrasado' OR (status_parcela = 'pendente' AND data_vencimento < ?)`, [dataBravo()]
    );

    const totalAtual = Number(pagoMesAtual[0].total);
    const totalAnterior = Number(pagoMesAnterior[0].total);

    let variacaoPercentual = 0;
    if (totalAnterior > 0) {
        variacaoPercentual = Number((((totalAtual - totalAnterior) / totalAnterior) * 100).toFixed(1));
    } else if (totalAtual > 0) {
        variacaoPercentual = 100;
    }

    return {
        totalRecebidoMesAtual: totalAtual,
        qtdRecebidoMesAtual: pagoMesAtual[0].qtd,
        totalRecebidoMesAnterior: totalAnterior,
        qtdRecebidoMesAnterior: pagoMesAnterior[0].qtd,
        totalPendente: Number(pendenteMesAtual[0].total),
        qtdPendente: pendenteMesAtual[0].qtd,
        totalVencido: Number(vencidoMesAtual[0].total),
        qtdVencido: vencidoMesAtual[0].qtd,
        variacaoPercentual,
    };
}

// Dados para os gráficos do painel (comparativo mensal e evolução de usuários)
async function obterDadosGraficosOwner() {
    async function serieMensal({ inicio, fim }) {
        const [linhas] = await pool.query(
            "SELECT LEAST(3, FLOOR((DAY(data_pagamento) - 1) / 7)) AS semana, SUM(valor) AS total " +
            "FROM financeiro_recebimento WHERE status_parcela = 'pago' AND data_pagamento >= ? AND data_pagamento < ? GROUP BY semana",
            [inicio, fim]
        );
        const serie = [0, 0, 0, 0];
        for (const linha of linhas) serie[linha.semana] = Number(linha.total);
        return serie;
    }
    const atual = mesBravo();
    const meses = Array.from({ length: 6 }, (_, indice) => mesBravo(indice - 5));
    const [mesAnterior, mesAtual, [usuariosPorMes]] = await Promise.all([
        serieMensal(mesBravo(-1)), serieMensal(atual),
        pool.query("SELECT DATE_FORMAT(data_cadastro, '%Y-%m') AS mes, COUNT(*) AS total " +
            "FROM usuario_login u JOIN aluno a ON a.usuario_login_id = u.id_usuario " +
            "WHERE u.data_cadastro >= ? AND u.data_cadastro < ? GROUP BY mes",
            [meses[0].inicio, atual.fim])
    ]);
    const cadastros = new Map(usuariosPorMes.map(linha => [linha.mes, Number(linha.total)]));
    return {
        financeiro: { labels: ["Dias 1 a 7", "Dias 8 a 14", "Dias 15 a 21", "Dia 22 em diante"], mesAnterior, mesAtual },
        usuarios: {
            labels: meses.map(mes => mes.referencia),
            valores: meses.map(mes => cadastros.get(mes.inicio.slice(0, 7)) ?? 0)
        }
    };
}

// Registrar pagamento manual de mensalidade com anexo de comprovante
async function registrarPagamento({ idRecebimento, dataPagamento, formaPagamento, comprovanteUrl }) {
    const dataFinal = dataPagamento ? `${dataPagamento} 12:00:00` : new Date();

    const [resultado] = await pool.query(
        `UPDATE financeiro_recebimento
            SET status_parcela = 'pago',
                data_pagamento = ?,
                forma_pagamento = ?,
                comprovante_url = COALESCE(?, comprovante_url)
          WHERE idfinanceiroRecebimento = ? AND status_parcela <> 'pago' AND pix_aberto IS NULL`,
        [dataFinal, formaPagamento || "pix", comprovanteUrl || null, idRecebimento]
    );

    return resultado.affectedRows > 0;
}

async function contarAulasHoje() {
    const [linhas] = await pool.query("SELECT COUNT(*) AS total FROM aula WHERE DATE(data_aula) = ? AND status <> 'cancelada'", [dataBravo()]);
    return Number(linhas[0].total);
}

async function proximasAulas(limite = 5) {
    const [linhas] = await pool.query("SELECT idaula, titulo, instrumento, sala, data_aula FROM aula " +
        "WHERE data_aula >= NOW() AND status <> 'cancelada' ORDER BY data_aula LIMIT ?", [limite]);
    return linhas;
}

async function totalPendentes(tabela) {
    const [linhas] = await pool.query("SELECT COALESCE(SUM(valor), 0) AS total FROM " + tabela + " WHERE status_parcela <> 'pago'");
    return Number(linhas[0].total);
}

module.exports = {
    recalcularPorAluno,
    contarAulasHoje,
    proximasAulas,
    totalRecebimentosPendentes: () => totalPendentes("financeiro_recebimento"),
    totalPagamentosPendentes: () => totalPendentes("financeiro_pagamento"),
    contarAlunos,
    contarProfessores,
    aniversariantesDoMes,
    listarCursos,
    atualizarValorCurso,
    listarMensalidadesAlunos,
    listarAdministradores,
    listarProfessores,
    listarAlunosCompletos,
    atribuirDescontoAluno,
    atualizarCursoAluno,
    atualizarEspecialidadeProfessor,
    obterHistoricoAluno,
    confirmarPagamentoComprovante,
    obterMatriculaAluno,
    enviarComprovanteAluno,
    atualizarPerfil,
    obterResumoFinanceiroOwner,
    obterDadosGraficosOwner,
    registrarPagamento,
};