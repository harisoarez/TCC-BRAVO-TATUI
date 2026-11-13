const aulaModel = require("../models/aulaModel");
const professorModel = require("../models/professorModel");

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

async function resolverIdProfessor(valorProfessor) {
    if (!valorProfessor) return 1;

    const idNumerico = parseInt(valorProfessor, 10);
    if (!isNaN(idNumerico) && idNumerico > 0) {
        return idNumerico;
    }

    try {
        const professores = await professorModel.buscarTodos();
        const encontrado = professores.find(p =>
            p.nome && p.nome.toLowerCase().includes(String(valorProfessor).toLowerCase().trim())
        );
        if (encontrado) return encontrado.idprofessor;
        if (professores.length > 0) return professores[0].idprofessor;
    } catch (e) {
        console.error("Aviso ao buscar professores:", e.message);
    }

    return 1;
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
        const {
            titulo,
            instrumento,
            professor,
            professor_idprofessor,
            aluno,
            aluno_idaluno,
            sala,
            data,
            hora,
            tipo,
            observacoes,
            duracao_minutos,
            repetir,
            recorrencia_frequencia,
            recorrencia_meses
        } = req.body;

        if (!titulo || !instrumento || !sala || !data || !hora) {
            return res.status(400).json({ sucesso: false, mensagem: "Campos obrigatórios não preenchidos." });
        }

        const idProfessor = await resolverIdProfessor(professor_idprofessor || professor);
        let salaNum = parseInt(sala, 10);
        if (isNaN(salaNum)) {
            if (String(sala).toLowerCase().includes("bateria")) salaNum = 5;
            else salaNum = 1;
        }

        const idAlunoFinal = (aluno_idaluno || aluno) ? parseInt(aluno_idaluno || aluno, 10) : null;
        const duracaoFinal = parseInt(duracao_minutos, 10) || 60;
        const deveRepetir = repetir === true || repetir === "true" || repetir === 1 || repetir === "1";

        if (deveRepetir) {
            const freq = (recorrencia_frequencia || "semanal").toLowerCase();
            const meses = Math.min(Math.max(parseInt(recorrencia_meses, 10) || 6, 1), 24);
            const recorrencia_id = `rec_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;

            const datas = gerarDatasRecorrentes(data, hora, freq, meses);
            const listaAulas = datas.map(dataItem => ({
                titulo,
                instrumento,
                professor_idprofessor: idProfessor,
                aluno_idaluno: idAlunoFinal && !isNaN(idAlunoFinal) ? idAlunoFinal : null,
                sala: salaNum,
                data_aula: `${dataItem} ${hora}:00`,
                duracao_minutos: duracaoFinal,
                status: tipo || "normal",
                observacoes: observacoes || "",
                recorrencia_id
            }));

            await aulaModel.inserirMultiplas(listaAulas);

            return res.status(201).json({
                sucesso: true,
                mensagem: `Aula recorrente agendada com sucesso! (${listaAulas.length} aulas geradas para os próximos ${meses} meses).`,
                recorrencia_id,
                totalAulas: listaAulas.length
            });
        }

        // Agendamento de ocorrência única
        const data_aula = `${data} ${hora}:00`;
        const idAula = await aulaModel.inserir({
            titulo,
            instrumento,
            professor_idprofessor: idProfessor,
            aluno_idaluno: idAlunoFinal && !isNaN(idAlunoFinal) ? idAlunoFinal : null,
            sala: salaNum,
            data_aula,
            duracao_minutos: duracaoFinal,
            status: tipo || "normal",
            observacoes: observacoes || "",
            recorrencia_id: null
        });

        return res.status(201).json({ sucesso: true, mensagem: "Aula criada com sucesso!", idAula });
    } catch (error) {
        console.error("Erro ao cadastrar aula:", error);
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao salvar aula no banco de dados." });
    }
}

async function atualizar(req, res) {
    try {
        const { id } = req.params;
        const {
            titulo,
            instrumento,
            professor,
            professor_idprofessor,
            aluno,
            aluno_idaluno,
            sala,
            data,
            hora,
            tipo,
            observacoes
        } = req.body;

        const idProfessor = await resolverIdProfessor(professor_idprofessor || professor);
        const data_aula = `${data} ${hora}:00`;

        let salaNum = parseInt(sala, 10);
        if (isNaN(salaNum)) {
            if (String(sala).toLowerCase().includes("bateria")) salaNum = 5;
            else salaNum = 1;
        }

        const idAlunoFinal = (aluno_idaluno || aluno) ? parseInt(aluno_idaluno || aluno, 10) : null;

        // Atualização estrita por idaula: remarcar aula afeta SOMENTE aquela semana/mês
        const atualizado = await aulaModel.atualizar(id, {
            titulo,
            instrumento,
            professor_idprofessor: idProfessor,
            aluno_idaluno: idAlunoFinal && !isNaN(idAlunoFinal) ? idAlunoFinal : null,
            sala: salaNum,
            data_aula,
            status: tipo || "normal",
            observacoes: observacoes || ""
        });

        if (!atualizado) return res.status(404).json({ sucesso: false, mensagem: "Aula não encontrada." });

        return res.status(200).json({ sucesso: true, mensagem: "Aula remarcada/atualizada com sucesso para esta data!" });
    } catch (error) {
        console.error("Erro ao atualizar aula:", error);
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao atualizar aula." });
    }
}

async function moverStatus(req, res) {
    try {
        const { id } = req.params;
        const { status, escopo } = req.body; // 'cancelada', 'normal', 'reposicao'

        const statusValidos = ["normal", "reposicao", "cancelada", "experimental"];
        if (!statusValidos.includes(status)) {
            return res.status(400).json({ sucesso: false, mensagem: "Status inválido." });
        }

        const escopoFinal = (escopo || "individual").toLowerCase() === "seguintes" ? "seguintes" : "individual";
        const atualizado = await aulaModel.atualizarStatus(id, status, escopoFinal);
        if (!atualizado) return res.status(404).json({ sucesso: false, mensagem: "Aula não encontrada." });

        const msg = escopoFinal === "seguintes"
            ? "Status atualizado para esta aula e repetições dos meses seguintes!"
            : "Status alterado com sucesso!";

        return res.status(200).json({ sucesso: true, mensagem: msg });
    } catch (error) {
        console.error("Erro ao alterar status:", error);
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao mudar status da aula." });
    }
}

async function deletar(req, res) {
    try {
        const { id } = req.params;
        const escopo = (req.query.escopo || req.body?.escopo || "individual").toLowerCase();
        const escopoFinal = escopo === "seguintes" ? "seguintes" : "individual";

        const removido = await aulaModel.excluir(id, escopoFinal);

        if (!removido) return res.status(404).json({ sucesso: false, mensagem: "Aula não encontrada." });

        const msg = escopoFinal === "seguintes"
            ? "Aula e repetições dos meses seguintes excluídas com sucesso!"
            : "Aula excluída definitivamente!";

        return res.status(200).json({ sucesso: true, mensagem: msg });
    } catch (error) {
        console.error("Erro ao excluir aula:", error);
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao excluir aula." });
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
