const { dataBravo, dataValida } = require("./datasBravo");
const { validarEmail, validarTelefone } = require("./validators");
const responsavelModel = require("../models/responsavelModel");

function menorDeIdade(nascimento) {
    const hoje = dataBravo();
    const anoLimite = Number(hoje.slice(0, 4)) - 18;
    return nascimento > anoLimite + hoje.slice(4);
}

function validarMatricula(nascimento, responsaveis, jaVinculado = false) {
    if (nascimento != null && nascimento !== "" && (!dataValida(nascimento) || nascimento > dataBravo())) {
        return "Informe uma data de nascimento válida.";
    }
    if (responsaveis != null && !Array.isArray(responsaveis)) return "Informe os responsáveis em uma lista.";
    if (nascimento && menorDeIdade(nascimento) && !jaVinculado && !responsaveis?.length) {
        return "Aluno menor de idade: informe ao menos um responsável legal.";
    }
    for (const pessoa of responsaveis || []) {
        if (typeof pessoa?.nome !== "string" || !pessoa.nome.trim() ||
            typeof pessoa.parentesco !== "string" || !pessoa.parentesco.trim() ||
            typeof pessoa.email !== "string" || !validarEmail(pessoa.email.trim()) ||
            typeof pessoa.telefone !== "string" || !validarTelefone(pessoa.telefone)) {
            return "Cada responsável precisa de nome, telefone, e-mail e parentesco válidos.";
        }
    }
    return null;
}

async function vincularResponsaveis(db, idaluno, responsaveis) {
    for (const [indice, pessoa] of (responsaveis || []).entries()) {
        const id = await responsavelModel.criarOuBuscarPorEmailResponsavel(db, {
            nome: pessoa.nome.trim(), telefone: pessoa.telefone, email: pessoa.email.trim().toLowerCase()
        });
        await db.query(
            "INSERT INTO aluno_responsavel (aluno_idaluno, responsavel_legal_idResponsavel, parentesco, responsavel_principal) " +
            "VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE parentesco = VALUES(parentesco)",
            [idaluno, id, pessoa.parentesco.trim(), Number(pessoa.responsavel_principal ?? (indice === 0))]
        );
    }
}

module.exports = { validarMatricula, vincularResponsaveis, menorDeIdade };
