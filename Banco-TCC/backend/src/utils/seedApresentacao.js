const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const agenda = require("../models/aulaModel");
const { dataBravo, mesBravo } = require("./datasBravo");
const { vincularResponsaveis } = require("./matricula");
const { popularDemo, emails } = require("./seed");

const DOMINIO_DEMO = "@apresentacao.demo.invalid";
const PROFESSORES = [
    ["helena", "Helena Azevedo", "Piano"],
    ["rafael", "Rafael Monteiro", "Violino"],
    ["clara", "Clara Vasconcelos", "Canto"],
    ["miguel", "Miguel Duarte", "Violão"],
    ["leo", "Léo Campos", "Bateria"],
];

const ALUNOS = [
    ["bianca", "Bianca Nogueira", "Piano, Canto", -2, "pago", "2004-03-12"],
    ["davi", "Davi Moreira", "Violino", -2, "pago", "2003-05-09"],
    ["isabela", "Isabela Reis", "Canto", -2, "pago", "2004-04-17"],
    ["lucca", "Lucca Ribeiro", "Violão", -2, "atrasado", "2003-08-14"],
    ["nina", "Nina Batista", "Bateria", -1, "pendente", null],
    ["samuel", "Samuel Freitas", "Piano", -1, "pago", "2002-11-08"],
    ["alice", "Alice Faria", "Violino", 0, "pendente", "2001-10-25"],
    ["enzo", "Enzo Lopes", "Violão", 0, "pago", "2002-06-14"],
];

const PRECOS = { Piano: 200, Violino: 150, Canto: 180, Violão: 170, Bateria: 210 };

function deslocarDia(data, dias) {
    const resultado = new Date(data + "T00:00:00Z");
    resultado.setUTCDate(resultado.getUTCDate() + dias);
    return resultado.toISOString().slice(0, 10);
}

function diaDoMes(mes, dia) {
    return deslocarDia(mes.inicio, dia - 1);
}

async function conta(db, hash, tipo, nome, email, curso, cadastro) {
    const [resultado] = await db.query(
        "INSERT INTO usuario_login (email, nome, senha, tipo_usuario, tipo_instrumento, data_cadastro, primeiro_acesso) " +
        "VALUES (?, ?, ?, ?, ?, ?, 0) ON DUPLICATE KEY UPDATE id_usuario = LAST_INSERT_ID(id_usuario)",
        [email, nome, hash, tipo, curso, cadastro + " 08:00:00"]
    );
    return resultado.insertId;
}

async function matricular(db, usuario, curso, nascimento) {
    const [resultado] = await db.query(
        "INSERT INTO aluno (usuario_login_id, curso, data_nascimento) VALUES (?, ?, ?) " +
        "ON DUPLICATE KEY UPDATE idaluno = LAST_INSERT_ID(idaluno)",
        [usuario, curso, nascimento]
    );
    return resultado.insertId;
}

async function criarMensalidades(db, aluno, curso, desde, situacao, indice, hoje) {
    const valor = curso.split(", ").reduce((total, instrumento) => total + PRECOS[instrumento], 0);
    let inseridas = 0;
    for (let offset = desde; offset <= 0; offset++) {
        const mes = mesBravo(offset);
        const situacaoParcela = offset < 0 ? "pago" : situacao;
        const pago = situacaoParcela === "pago";
        const vencimento = situacaoParcela === "pendente" ? deslocarDia(mes.fim, -1) :
            situacaoParcela === "atrasado" ? mes.inicio : diaDoMes(mes, 25);
        const dataPrevista = diaDoMes(mes, offset === 0 ? 3 + (indice % 5) * 5 : 4 + ((indice + 2) % 5) * 5);
        const dataPagamento = pago ? (dataPrevista > hoje ? hoje : dataPrevista) + " 10:00:00" : null;
        const [resultado] = await db.query(
            "INSERT INTO financeiro_recebimento " +
            "(aluno_idaluno, data_vencimento, valor, mes_referencia, status_parcela, data_pagamento, forma_pagamento) " +
            "SELECT ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS " +
            "(SELECT 1 FROM financeiro_recebimento WHERE aluno_idaluno = ? AND mes_referencia = ?)",
            [aluno, vencimento, valor, mes.referencia, situacaoParcela, dataPagamento, pago ? "pix" : null, aluno, mes.referencia]
        );
        inseridas += resultado.affectedRows;
    }
    return inseridas;
}

async function preencherCadastros(db, hash, hoje, idUsuarioDemo) {
    for (const [nome, valor] of Object.entries(PRECOS)) {
        await db.query("INSERT IGNORE INTO curso_mensalidade (nome, valor_mensalidade) VALUES (?, ?)", [nome, valor]);
    }

    const professores = {};
    for (const [chave, nome, instrumento] of PROFESSORES) {
        const usuario = await conta(db, hash, "professor", nome, chave + DOMINIO_DEMO, instrumento, mesBravo(-2).inicio);
        const [resultado] = await db.query(
            "INSERT INTO professor (usuario_login_id) VALUES (?) ON DUPLICATE KEY UPDATE idprofessor = LAST_INSERT_ID(idprofessor)",
            [usuario]
        );
        professores[chave] = resultado.insertId;
    }

    const alunos = {};
    const [[alunoDemo]] = await db.query("SELECT idaluno FROM aluno WHERE usuario_login_id = ?", [idUsuarioDemo]);
    alunos.demo = alunoDemo.idaluno;
    const aniversario = new Date(hoje + "T12:00:00Z");
    aniversario.setUTCFullYear(aniversario.getUTCFullYear() - 13);
    const menor = dataBravo(aniversario);
    let mensalidades = 0;
    for (const [indice, [chave, nome, curso, desde, situacao, nascimento]] of ALUNOS.entries()) {
        const dataNova = diaDoMes(mesBravo(desde), 2 + indice % 3);
        const usuario = await conta(db, hash, "aluno", nome, chave + DOMINIO_DEMO, curso, dataNova > hoje ? hoje : dataNova);
        alunos[chave] = await matricular(db, usuario, curso, nascimento || menor);
        if (chave === "nina") {
            await vincularResponsaveis(db, alunos[chave], [{
                nome: "Paula Batista", parentesco: "Mãe", telefone: "15900000000", email: "paula" + DOMINIO_DEMO
            }]);
        }
        mensalidades += await criarMensalidades(db, alunos[chave], curso, desde, situacao, indice, hoje);
    }
    return { professores, alunos, mensalidades };
}

async function preencherAgenda({ professores, alunos }, hoje) {
    const diaSemana = new Date(hoje + "T00:00:00Z").getUTCDay();
    const segunda = deslocarDia(hoje, -((diaSemana + 6) % 7));
    const horarios = [
        [0, "10:00", "Piano: técnica e repertório", "Piano", "helena", "bianca", 1, "normal"],
        [0, "14:00", "Violino: prática individual", "Violino", "rafael", "davi", 2, "normal"],
        [1, "09:00", "Canto: respiração e projeção", "Canto", "clara", "isabela", 3, "normal"],
        [1, "15:00", "Violão: bases rítmicas", "Violão", "miguel", "lucca", 4, "normal"],
        [2, "11:00", "Bateria: coordenação e levadas", "Bateria", "leo", "nina", 5, "normal"],
        [2, "16:00", "Piano: leitura musical", "Piano", "helena", "samuel", 1, "normal"],
        [3, "14:00", "Reposição de canto", "Canto", "clara", "bianca", 3, "reposicao"],
        [3, "17:00", "Violão: prática individual", "Violão", "miguel", "enzo", 4, "cancelada"],
        [4, "09:00", "Aula experimental de violino", "Violino", "rafael", "alice", 2, "experimental"],
        [4, "14:00", "Piano: prática de repertório", "Piano", "helena", "bianca", 1, "normal"],
        [5, "10:00", "Bateria: prática com metrônomo", "Bateria", "leo", "nina", 5, "normal"],
        [5, "10:00", "Violão: acordes e repertório", "Violão", "miguel", "enzo", 4, "normal"],
        [5, "14:00", "Piano: aula de demonstração", "Piano", "helena", "demo", 1, "normal"],
    ];
    const chaveAula = aula => [aula.professor_idprofessor, aula.aluno_idaluno, aula.data, aula.hora].join("|");
    const existentes = new Set((await agenda.buscarTodas()).map(chaveAula));
    const novas = [];
    for (const semana of [0, 7]) {
        for (const [dia, hora, titulo, instrumento, professor, aluno, sala, status] of horarios) {
            const aula = {
                titulo, instrumento, sala, professor_idprofessor: professores[professor], aluno_idaluno: alunos[aluno],
                data: deslocarDia(segunda, dia + semana), hora, duracao_minutos: 60,
                status, observacoes: "Agendamento fictício para demonstração.", recorrencia_id: null
            };
            if (!existentes.has(chaveAula(aula))) {
                novas.push({ ...aula, data_aula: aula.data + " " + hora + ":00" });
            }
        }
    }
    if (novas.length) await agenda.inserirMultiplas(novas);
    return novas.length;
}

async function popularApresentacao(senha) {
    const banco = process.env.DB_NAME;
    if (process.env.NODE_ENV === "production" || !banco?.endsWith("_demo")) {
        throw new Error("Selecione uma base de demonstração com nome terminado em _demo.");
    }
    const contas = await popularDemo(senha);
    const db = await pool.getConnection();
    const bloqueio = "bravo:seed:" + banco;
    try {
        const [[{ obtido }]] = await db.query("SELECT GET_LOCK(?, 15) AS obtido", [bloqueio]);
        if (obtido !== 1) throw new Error("Outra preparação da base de demonstração está em andamento.");
        const hash = await bcrypt.hash(senha, 10);
        const hoje = dataBravo();
        await db.beginTransaction();
        const cadastros = await preencherCadastros(db, hash, hoje, contas.aluno);
        await db.commit();
        const aulas = await preencherAgenda(cadastros, hoje);
        return { aulas, mensalidades: cadastros.mensalidades };
    } catch (erro) {
        await db.rollback();
        throw erro;
    } finally {
        try {
            await db.query("SELECT RELEASE_LOCK(?)", [bloqueio]);
        } finally {
            db.release();
        }
    }
}

if (require.main === module) {
    popularApresentacao(process.env.BRAVO_DEMO_PASSWORD).then(({ aulas, mensalidades }) => {
        console.log("Base de apresentação pronta.", aulas, "aulas e", mensalidades, "mensalidades novas.");
        console.log("Gestão:", emails.owner, "| Aluno:", emails.aluno, "ou bianca" + DOMINIO_DEMO);
    }).catch(erro => {
        console.error(erro.message);
        process.exitCode = 1;
    }).finally(() => pool.end());
}

module.exports = { popularApresentacao };
