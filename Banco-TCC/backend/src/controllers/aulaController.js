const aulaModel = require("../models/aulaModel");
const { randomUUID } = require("node:crypto");

function gerarDatasRecorrentes(dataInicioStr, horaStr, frequencia, qtdMeses) {
    const [ano, mes, dia] = dataInicioStr.split("-").map(Number);
    const dataInicial = new Date(ano, mes - 1, dia);
    const mesesNum = Math.min(Math.max(parseInt(qtdMeses, 10) || 6, 1), 24);
    const dataLimite = new Date(ano, mes - 1 + mesesNum, dia, 23, 59, 59);
    const datas = [];

    if (frequencia === "semanal") {
        let atual = new Date(dataInicial);
        while (atual <= dataLimite) {
            const a = atual.getFullYear();
            const m = String(atual.getMonth() + 1).padStart(2, "0");
            const d = String(atual.getDate()).padStart(2, "0");
            datas.push(`${a}-${m}-${d}`);
            atual.setDate(atual.getDate() + 7);
        }
    } else if (frequencia === "mensal") {
        for (let i = 0; i <= mesesNum; i++) {
            const temp = new Date(ano, (mes - 1) + i, 1);
            const ult = new Date(temp.getFullYear(), temp.getMonth() + 1, 0).getDate();
            temp.setDate(Math.min(dia, ult));
            const a = temp.getFullYear();
            const m = String(temp.getMonth() + 1).padStart(2, "0");
            const d = String(temp.getDate()).padStart(2, "0");
            datas.push(`${a}-${m}-${d}`);
        }
    } else {
        datas.push(dataInicioStr);
    }
    return datas;
}

const STATUS_VALIDOS = ["normal", "reposicao", "cancelada", "experimental"];

function erroValidacao(mensagem) {
    return Object.assign(new Error(mensagem), { status: 400 });
}

function idValido(valor) {
    return /^[1-9]\d*$/.test(String(valor ?? "")) && Number.isSafeInteger(Number(valor));
}

function validarAula(body, edicao = false) {
    const { titulo, instrumento, data, hora, observacoes, tipo = "normal" } = body;
    const professor = body.professor_idprofessor ?? body.professor;
    const aluno = body.aluno_idaluno ?? body.aluno ?? null;
    const sala = Number(body.sala);
    const duracao = body.duracao_minutos == null ? (edicao ? null : 60) : Number(body.duracao_minutos);
    if (typeof titulo !== "string" || !titulo.trim() || titulo.trim().length > 100 ||
        typeof instrumento !== "string" || !instrumento.trim() || instrumento.trim().length > 45) {
        throw erroValidacao("Informe um título e um instrumento válidos.");
    }
    const dataUtc = /^\d{4}-\d{2}-\d{2}$/.test(data || "") ? new Date(data + "T00:00:00Z") : null;
    if (!dataUtc || !Number.isFinite(dataUtc.getTime()) || dataUtc.toISOString().slice(0, 10) !== data ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora || "")) {
        throw erroValidacao("Informe uma data e um horário válidos.");
    }
    if (!idValido(professor) || (aluno !== null && aluno !== "" && !idValido(aluno)) ||
        ![1, 2, 3, 4, 5].includes(sala)) {
        throw erroValidacao("Selecione uma sala, um professor e, se aplicável, um aluno válidos.");
    }
    if ((duracao !== null && (!Number.isInteger(duracao) || duracao < 1 || duracao > 1440)) ||
        !STATUS_VALIDOS.includes(tipo) || (observacoes != null && typeof observacoes !== "string")) {
        throw erroValidacao("Duração, status ou observações inválidos.");
    }
    return {
        titulo: titulo.trim(), instrumento: instrumento.trim(),
        professor_idprofessor: Number(professor), aluno_idaluno: aluno ? Number(aluno) : null,
        sala, data_aula: data + " " + hora + ":00", duracao_minutos: duracao,
        status: tipo, observacoes: observacoes || null, recorrencia_id: null
    };
}

function responderErro(res, error, mensagem) {
    if (error.status) return res.status(error.status).json({ sucesso: false, mensagem: error.message });
    console.error(mensagem, error);
    return res.status(500).json({ sucesso: false, mensagem });
}

async function listar(req, res) {
    try {
        const usuario = req.user;
        const tipoUsuario = (usuario?.tipo_usuario || "").toLowerCase();
        
        let filtro = {};

        // Regra de segurança: Se o usuário logado for aluno ou normal, ele vê SOMENTE as suas próprias aulas
        if (tipoUsuario === "aluno" || tipoUsuario === "normal") {
            filtro.usuario_login_id = usuario.id_usuario;
        }

        // Se for staff (owner, admin, professor), permite filtrar por sala
        if (req.query.sala && req.query.sala !== "todas") {
            const salaNum = parseInt(req.query.sala, 10);
            if (!isNaN(salaNum)) {
                filtro.sala = salaNum;
            }
        }

        const aulas = await aulaModel.buscarTodas(filtro);
        return res.status(200).json({ 
            sucesso: true, 
            aulas,
            perfil: tipoUsuario,
            ehAluno: (tipoUsuario === "aluno" || tipoUsuario === "normal"),
            usuario: {
                id: usuario?.id_usuario,
                nome: usuario?.nome,
                tipo: tipoUsuario
            }
        });
    } catch (error) {
        console.error("Erro ao listar aulas:", error);
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao buscar aulas." });
    }
}

async function cadastrar(req, res) {
    try {
        const aula = validarAula(req.body);
        const { repetir, recorrencia_frequencia = "semanal", recorrencia_meses = 6, data, hora } = req.body;
        if ([true, "true", 1, "1"].includes(repetir)) {
            const meses = Number(recorrencia_meses);
            if (!["semanal", "mensal"].includes(recorrencia_frequencia) || !Number.isInteger(meses) || meses < 1 || meses > 24) {
                throw erroValidacao("Informe a frequência e um período de 1 a 24 meses.");
            }
            const recorrencia_id = "rec_" + randomUUID();
            const datas = gerarDatasRecorrentes(data, hora, recorrencia_frequencia, meses);
            await aulaModel.inserirMultiplas(datas.map(dia => ({
                ...aula, data_aula: dia + " " + hora + ":00", recorrencia_id
            })));
            return res.status(201).json({
                sucesso: true, mensagem: "Aula recorrente agendada com sucesso!",
                recorrencia_id, totalAulas: datas.length
            });
        }
        const idAula = await aulaModel.inserir(aula);
        return res.status(201).json({ sucesso: true, mensagem: "Aula criada com sucesso!", idAula });
    } catch (error) {
        return responderErro(res, error, "Erro ao salvar aula no banco de dados.");
    }
}

async function atualizar(req, res) {
    try {
        if (!idValido(req.params.id)) throw erroValidacao("Identificador de aula inválido.");
        const atualizado = await aulaModel.atualizar(Number(req.params.id), validarAula(req.body, true));
        if (!atualizado) return res.status(404).json({ sucesso: false, mensagem: "Aula não encontrada." });
        return res.json({ sucesso: true, mensagem: "Aula atualizada com sucesso!" });
    } catch (error) {
        return responderErro(res, error, "Erro ao atualizar aula.");
    }
}

async function moverStatus(req, res) {
    try {
        const { id } = req.params;
        const { status, escopo } = req.body; // 'cancelada', 'normal', 'reposicao'

        if (!idValido(id) || !STATUS_VALIDOS.includes(status)) {
            return res.status(400).json({ sucesso: false, mensagem: "Status inválido." });
        }

        const escopoFinal = String(escopo || "individual").toLowerCase() === "seguintes" ? "seguintes" : "individual";
        const atualizado = await aulaModel.atualizarStatus(id, status, escopoFinal);
        if (!atualizado) return res.status(404).json({ sucesso: false, mensagem: "Aula não encontrada." });

        const msg = escopoFinal === "seguintes"
            ? "Status atualizado para esta aula e repetições dos meses seguintes!"
            : "Status alterado com sucesso!";

        return res.status(200).json({ sucesso: true, mensagem: msg });
    } catch (error) {
        return responderErro(res, error, "Erro ao mudar status da aula.");
    }
}

async function deletar(req, res) {
    try {
        const { id } = req.params;
        if (!idValido(id)) throw erroValidacao("Identificador de aula inválido.");
        const escopo = String(req.query.escopo || req.body?.escopo || "individual").toLowerCase();
        const escopoFinal = escopo === "seguintes" ? "seguintes" : "individual";

        const removido = await aulaModel.excluir(id, escopoFinal);

        if (!removido) return res.status(404).json({ sucesso: false, mensagem: "Aula não encontrada." });

        const msg = escopoFinal === "seguintes"
            ? "Aula e repetições dos meses seguintes excluídas com sucesso!"
            : "Aula excluída definitivamente!";

        return res.status(200).json({ sucesso: true, mensagem: msg });
    } catch (error) {
        return responderErro(res, error, "Erro ao excluir aula.");
    }
}

module.exports = {
    gerarDatasRecorrentes,
    listar,
    cadastrar,
    atualizar,
    moverStatus,
    deletar
};
