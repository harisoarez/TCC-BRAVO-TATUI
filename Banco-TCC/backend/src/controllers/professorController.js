const usuarioController = require("./usuarioController");
const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const usuarioModel = require("../models/usuarioModel");
const professorModel = require("../models/professorModel");
const gerarSenhaTemporaria = require("../utils/gerarSenha");
const { enviarEmailCadastroProfessor } = require("../services/emailService");
const { ehAdmin } = require("../utils/admin");
const { validarCPF, validarCNPJ, validarEmail, validarTelefone } = require("../utils/validators");

async function cadastrar(req, res) {
    const {
        nome,
        email,
        telefone,
        tipo_instrumento,
        autorizacao_imagem,
        foto_url,
        CPF,
        CNPJ,
    } = req.body;

    if (!nome || !email) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Nome e email são obrigatórios.",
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

    if (CNPJ && !validarCNPJ(CNPJ)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "CNPJ informado é inválido.",
        });
    }

    if (telefone && !validarTelefone(telefone)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Telefone informado é inválido.",
        });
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

        await conexao.beginTransaction();

        const entradaEsp = req.body.especialidades || req.body.especialidade || tipo_instrumento;
        let espFinal = "Geral";
        if (Array.isArray(entradaEsp)) {
            espFinal = entradaEsp.filter(Boolean).map(e => String(e).trim()).join(", ");
        } else if (typeof entradaEsp === "string" && entradaEsp.trim() !== "") {
            espFinal = entradaEsp.trim();
        }

        const idUsuario = await usuarioModel.inserir(conexao, {
            senha: senhaHash,
            tipo_usuario: "professor",
            email,
            nome,
            telefone,
            tipo_instrumento: espFinal,
            autorizacao_imagem,
            foto_url,
            primeiro_acesso: 1,
        });

        const idProfessor = await professorModel.cadastrar(conexao, {
            CPF,
            CNPJ,
            usuario_login_id: idUsuario,
        });

        await conexao.commit();

        let emailEnviado = false;
        try {
            await enviarEmailCadastroProfessor(email, nome, senhaTemporaria);
            emailEnviado = true;
        } catch (emailErr) {
            console.error("Falha no e-mail de cadastro:", emailErr.code || "SMTP");
        }

        return res.status(201).json({
            sucesso: true,
            mensagem: emailEnviado ? "Professor cadastrado. Instruções de acesso enviadas."
                : "Professor cadastrado. O e-mail de acesso não foi enviado.",
            emailEnviado,
            idProfessor,
        });
    } catch (error) {
        await conexao.rollback();
        console.error("Erro ao cadastrar professor:", error);

        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao cadastrar professor.",
        });
    } finally {
        conexao.release();
    }
}

function obterUsuarioRequisicao(req) {
    return req.user;
}

function professorDeDemonstracao(professor) {
    return /(?:@|\.)demo\.invalid$/i.test(professor.email || "");
}

async function listar(req, res) {
    try {
        const professores = await professorModel.buscarTodos();
        const usuarioLogado = obterUsuarioRequisicao(req);
        const isAdmin = req.query.publico !== "1" && ehAdmin(usuarioLogado);

        if (isAdmin) {
            return res.status(200).json({
                sucesso: true,
                professores,
            });
        }

        const professoresPublicos = professores.filter(p => !professorDeDemonstracao(p)).map((p) => ({
            idprofessor: p.idprofessor,
            nome: p.nome,
            tipo_instrumento: p.tipo_instrumento,
            foto_url: p.autorizacao_imagem ? p.foto_url : null,
            descricao: p.descricao,
            autorizacao_imagem: p.autorizacao_imagem,
        }));

        return res.status(200).json({
            sucesso: true,
            professores: professoresPublicos,
        });
    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao listar professores.",
        });
    }
}

async function buscarPorId(req, res) {
    try {
        const { id } = req.params;
        const professor = await professorModel.buscarPorId(id);

        if (!professor || ((!professor.ativo || professor.tipo_usuario !== "professor") && !ehAdmin(req.user))) {
            return res.status(404).json({
                sucesso: false,
                mensagem: "Professor não encontrado.",
            });
        }

        const usuarioLogado = obterUsuarioRequisicao(req);
        const isAdmin = ehAdmin(usuarioLogado);
        const ehProprioProfessor = usuarioLogado && professor.id_usuario === usuarioLogado.id_usuario;

        if (isAdmin || ehProprioProfessor) {
            return res.status(200).json({
                sucesso: true,
                professor,
            });
        }

        if (professorDeDemonstracao(professor)) {
            return res.status(404).json({ sucesso: false, mensagem: "Professor não encontrado." });
        }

        return res.status(200).json({
            sucesso: true,
            professor: {
                idprofessor: professor.idprofessor,
                nome: professor.nome,
                tipo_instrumento: professor.tipo_instrumento,
                foto_url: professor.autorizacao_imagem ? professor.foto_url : null,
                descricao: professor.descricao,
            },
        });
    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao buscar professor.",
        });
    }
}

async function atualizar(req, res) {
    const { id } = req.params;
    const conexao = await pool.getConnection();

    try {
        const professorExistente = await professorModel.buscarPorId(id);

        if (!professorExistente) {
            conexao.release();
            return res.status(404).json({
                sucesso: false,
                mensagem: "Professor não encontrado.",
            });
        }

        await conexao.beginTransaction();

        const entradaEsp = req.body.especialidades || req.body.especialidade || req.body.tipo_instrumento;
        let espFinal = undefined;
        if (entradaEsp !== undefined) {
            if (Array.isArray(entradaEsp)) {
                espFinal = entradaEsp.filter(Boolean).map(e => String(e).trim()).join(", ");
            } else if (typeof entradaEsp === "string") {
                espFinal = entradaEsp.trim();
            }
        }

        const dadosUsuario = { ...req.body };
        if (espFinal !== undefined) {
            dadosUsuario.tipo_instrumento = espFinal;
        }

        await usuarioModel.atualizar(conexao, professorExistente.id_usuario, dadosUsuario);
        await professorModel.atualizar(conexao, id, req.body);

        await conexao.commit();

        const professorAtualizado = await professorModel.buscarPorId(id);

        return res.status(200).json({
            sucesso: true,
            mensagem: "Professor atualizado com sucesso!",
            professor: professorAtualizado,
        });
    } catch (error) {
        await conexao.rollback();
        return res.status(500).json({
            sucesso: false,
            mensagem: "Erro ao atualizar professor.",
        });
    } finally {
        conexao.release();
    }
}

async function deletar(req, res) {
    try {
        const professor = await professorModel.buscarPorId(req.params.id);
        if (!professor) return res.status(404).json({ sucesso: false, mensagem: "Professor não encontrado." });
        req.params.id = professor.id_usuario;
        return usuarioController.deletarConta(req, res);
    } catch (erro) {
        return res.status(500).json({ sucesso: false, mensagem: "Erro ao desativar professor." });
    }
}

module.exports = {
    cadastrar,
    listar,
    buscarPorId,
    atualizar,
    deletar,
};
