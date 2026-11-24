const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const usuarioModel = require("../models/usuarioModel");
const alunoModel = require("../models/alunoModel");
const gerarSenhaTemporaria = require("../utils/gerarSenha");
const { enviarEmailCadastrado } = require("../services/emailService");
const { ehAdmin, ehOwner } = require("../utils/admin");
const { validarCPF, validarEmail, validarTelefone, validarCEP } = require("../utils/validators");

const { validarMatricula, vincularResponsaveis } = require("../utils/matricula");
const { recalcularPorAluno } = require("../models/dashboardModel");
const usuarioController = require("./usuarioController");

async function cadastrar(req, res) {
    const {
        nome,
        email,
        telefone,
        tipo_instrumento,
        curso,
        cursos,
        desconto_porcentagem,
        autorizacao_imagem,
        foto_url,
        CPF,
        endereco_rua,
        endereco_numero,
        endereco_bairro,
        endereco_cidade,
        endereco_cep,
        data_nascimento,
        responsaveis,
    } = req.body;

    if (!nome || !email || !data_nascimento) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Nome, email e data de nascimento são obrigatórios.",
        });
    }

    if (!validarEmail(email)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "E-mail inválido.",
        });
    }

    if (CPF && !validarCPF(CPF)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "CPF informado é inválido.",
        });
    }

    if (telefone && !validarTelefone(telefone)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Telefone informado é inválido.",
        });
    }

    if (endereco_cep && !validarCEP(endereco_cep)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "CEP informado é inválido.",
        });
    }

    const erro = validarMatricula(data_nascimento, responsaveis);
    if (erro) return res.status(400).json({ sucesso: false, mensagem: erro });
    if (desconto_porcentagem != null && !ehOwner(req.user)) {
        return res.status(403).json({ sucesso: false, mensagem: "Apenas o proprietário pode atribuir desconto." });
    }
    if (desconto_porcentagem != null && !(Number(desconto_porcentagem) >= 0 && Number(desconto_porcentagem) <= 100)) {
        return res.status(400).json({ sucesso: false, mensagem: "Desconto inválido." });
    }

    const conexao = await pool.getConnection();

    try {
        const usuarioExistente = await usuarioModel.buscarPorEmail(email);
        if (usuarioExistente) {
            conexao.release();
            return res.status(409).json({
                sucesso: false,
                mensagem: "Já existe um usuário cadastrado com este e-mail.",
            });
        }

        const senhaTemporaria = gerarSenhaTemporaria();
        const senhaHash = await bcrypt.hash(senhaTemporaria, 10);

        if (req.body.data_nascimento || req.body.responsaveis) {
            const [vinculos] = await conexao.query("SELECT 1 FROM aluno_responsavel WHERE aluno_idaluno = ? LIMIT 1", [id]);
            const erro = validarMatricula(req.body.data_nascimento, req.body.responsaveis, vinculos.length > 0);
            if (erro) return res.status(400).json({ sucesso: false, mensagem: erro });
        }
        await conexao.beginTransaction();

        const entradaCursos = cursos || curso || tipo_instrumento;
        let cursosFinal = "Piano";
        if (Array.isArray(entradaCursos)) {
            cursosFinal = entradaCursos.filter(Boolean).map(c => String(c).trim()).join(", ");
        } else if (typeof entradaCursos === "string" && entradaCursos.trim() !== "") {
            cursosFinal = entradaCursos.trim();
        }

        const idUsuario = await usuarioModel.inserir(conexao, {
            senha: senhaHash,
            tipo_usuario: "aluno",
            email,
            nome,
            telefone,
            tipo_instrumento: cursosFinal,
            autorizacao_imagem,
            foto_url,
            primeiro_acesso: 1,
        });

        const idAluno = await alunoModel.cadastrar(conexao, {
            CPF,
            endereco_rua,
            endereco_numero,
            endereco_bairro,
            endereco_cidade,
            endereco_cep,
            data_nascimento,
            usuario_login_id: idUsuario,
            curso: cursosFinal,
            desconto_porcentagem,
        });

        await vincularResponsaveis(conexao, idAluno, responsaveis);

        await conexao.commit();

        let emailEnviado = false;
        try {
            await enviarEmailCadastrado(email, nome, senhaTemporaria);
            emailEnviado = true;
        } catch (emailErr) {
            console.error("Falha no e-mail de cadastro:", emailErr.code || "SMTP");
        }

        return res.status(201).json({
            sucesso: true,
            mensagem: emailEnviado ? "Aluno cadastrado. Instruções de acesso enviadas."
                : "Aluno cadastrado. O e-mail de acesso não foi enviado.",
            emailEnviado,
            idAluno,
            menorDeIdade,
        });
    } catch (error) {
        await conexao.rollback();
        console.error("Erro ao cadastrar aluno:", error);

        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao cadastrar aluno.",
        });
    } finally {
        conexao.release();
    }
}

async function listar(req, res) {
    try {
        const alunos = await alunoModel.buscarTodos();

        return res.status(200).json({
            sucesso: true,
            alunos,
        });
    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao listar alunos.",
        });
    }
}

async function buscarPorId(req, res) {
    try {
        const { id } = req.params;
        const aluno = await alunoModel.buscarPorId(id);

        if (!aluno) {
            return res.status(404).json({
                sucesso: false,
                mensagem: "Aluno não encontrado.",
            });
        }

        const usuarioLogado = req.user || req.session?.usuario;
        const isAdmin = ehAdmin(usuarioLogado);
        if (!isAdmin && aluno.id_usuario !== usuarioLogado?.id_usuario) {
            return res.status(403).json({
                sucesso: false,
                mensagem: "Você não tem permissão para visualizar os dados deste aluno.",
            });
        }

        return res.status(200).json({
            sucesso: true,
            aluno,
        });
    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao buscar aluno.",
        });
    }
}

async function atualizar(req, res) {
    if (req.body.desconto_porcentagem !== undefined && !ehOwner(req.user)) {
        return res.status(403).json({ sucesso: false, mensagem: "Apenas o proprietário pode atribuir desconto." });
    }
    if (req.body.desconto_porcentagem != null && !(Number(req.body.desconto_porcentagem) >= 0 && Number(req.body.desconto_porcentagem) <= 100)) {
        return res.status(400).json({ sucesso: false, mensagem: "Desconto inválido." });
    }
    const { id } = req.params;
    const conexao = await pool.getConnection();

    try {
        const alunoExistente = await alunoModel.buscarPorId(id);

        if (!alunoExistente) {
            return res.status(404).json({
                sucesso: false,
                mensagem: "Aluno não encontrado.",
            });
        }

        await conexao.beginTransaction();

        const entradaCursos = req.body.cursos || req.body.curso || req.body.tipo_instrumento;
        let cursosFinal = undefined;
        if (entradaCursos !== undefined) {
            if (Array.isArray(entradaCursos)) {
                cursosFinal = entradaCursos.filter(Boolean).map(c => String(c).trim()).join(", ");
            } else if (typeof entradaCursos === "string") {
                cursosFinal = entradaCursos.trim();
            }
        }

        const dadosUsuario = { ...req.body };
        const dadosAluno = { ...req.body };
        if (cursosFinal !== undefined) {
            dadosUsuario.tipo_instrumento = cursosFinal;
            dadosAluno.curso = cursosFinal;
        }

        await usuarioModel.atualizar(conexao, alunoExistente.id_usuario, dadosUsuario);
        await alunoModel.atualizar(conexao, id, dadosAluno);

        if (cursosFinal !== undefined || req.body.desconto_porcentagem !== undefined) await recalcularPorAluno(conexao, id);
        await vincularResponsaveis(conexao, id, req.body.responsaveis);

        await conexao.commit();

        const alunoAtualizado = await alunoModel.buscarPorId(id);

        return res.status(200).json({
            sucesso: true,
            mensagem: "Aluno atualizado com sucesso!",
            aluno: alunoAtualizado,
        });
    } catch (error) {
        await conexao.rollback();
        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao atualizar aluno.",
        });
    } finally {
        conexao.release();
    }
}

async function deletar(req, res) {
    try {
        const aluno = await alunoModel.buscarPorId(req.params.id);
        if (!aluno) return res.status(404).json({ sucesso: false, mensagem: "Aluno não encontrado." });
        req.params.id = aluno.id_usuario;
        return usuarioController.deletarConta(req, res);
    } catch (erro) {
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao desativar aluno." });
    }
}

module.exports = {
    cadastrar,
    listar,
    buscarPorId,
    atualizar,
    deletar,
};