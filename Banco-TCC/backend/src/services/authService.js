const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const usuarioModel = require("../models/usuarioModel");
const { enviarEmailRecuperacaoSenha } = require("./emailService");

const { jwtSecret } = require("../config/ambiente");
const { randomBytes, createHash } = require("node:crypto");
const pool = require("../config/database");

async function login(email, senha) {
    if (!email || !senha) {
        const erro = new Error("Email e senha são obrigatórios.");
        erro.status = 400;
        throw erro;
    }

    const usuario = await usuarioModel.buscarPorEmail(email.trim().toLowerCase());

    if (!usuario || !usuario.ativo) {
        const erro = new Error("Email ou senha incorretos.");
        erro.status = 401;
        throw erro;
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) {
        const erro = new Error("Email ou senha incorretos.");
        erro.status = 401;
        throw erro;
    }

    await usuarioModel.atualizarUltimoAcesso(usuario.id_usuario);

    const payload = {
        acao: "sessao",
        versao_sessao: usuario.versao_sessao,
        id_usuario: usuario.id_usuario,
        email: usuario.email,
        nome: usuario.nome,
        tipo_usuario: usuario.tipo_usuario,
        primeiro_acesso: Boolean(usuario.primeiro_acesso),
    };

    const token = jwt.sign(payload, jwtSecret, { expiresIn: "8h" });

    const { senha: _, ...dadosUsuario } = usuario;

    return {
        token,
        usuario: {
            ...dadosUsuario,
            primeiroAcesso: Boolean(usuario.primeiro_acesso),
        },
    };
}

async function trocarSenhaPrimeiroAcesso(idUsuario, novaSenha) {
    const usuario = await usuarioModel.buscarPorId(idUsuario);

    if (!usuario) {
        const erro = new Error("Usuário não encontrado no sistema.");
        erro.status = 404;
        throw erro;
    }

    if (!usuario.primeiro_acesso) {
        const erro = new Error("Este usuário já concluiu o primeiro acesso.");
        erro.status = 400;
        throw erro;
    }

    const hashNovaSenha = await bcrypt.hash(novaSenha, 10);
    if (!await usuarioModel.atualizarSenha(idUsuario, hashNovaSenha)) {
        throw Object.assign(new Error("O primeiro acesso já foi concluído."), { status: 409 });
    }

    return true;
}

async function logout(idUsuario) {
    await pool.query("UPDATE usuario_login SET versao_sessao = versao_sessao + 1 WHERE id_usuario = ?", [idUsuario]);
}

async function solicitarRecuperacaoSenha(email) {
    const usuario = await usuarioModel.buscarPorEmail(email.trim().toLowerCase());
    if (!usuario?.ativo) return;

    const token = randomBytes(32).toString("hex");
    const producao = process.env.NODE_ENV === "production";
    const base = process.env.FRONTEND_URL || (!producao && "http://localhost:" + (process.env.PORT || 3000));
    let link;
    try {
        link = new URL("/recuperar-senha", base || undefined);
        const local = ["localhost", "127.0.0.1", "[::1]"].includes(link.hostname);
        if (producao ? link.protocol !== "https:" || local : !["http:", "https:"].includes(link.protocol)) {
            throw new Error();
        }
    } catch {
        throw Object.assign(new Error("Configure FRONTEND_URL com a URL do portal."), { code: "FRONTEND_URL" });
    }
    link.hash = token;
    const hash = hashToken(token);
    await pool.query(
        "INSERT INTO recuperacao_senha (usuario_id, token_hash, expira_em) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR)) " +
        "ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), expira_em = VALUES(expira_em)",
        [usuario.id_usuario, hash]
    );
    try {
        await enviarEmailRecuperacaoSenha(usuario.email, usuario.nome, link.toString());
    } catch (erro) {
        await pool.query("DELETE FROM recuperacao_senha WHERE usuario_id = ? AND token_hash = ?", [usuario.id_usuario, hash]);
        throw erro;
    }
}

function hashToken(token) {
    return createHash("sha256").update(token).digest("hex");
}

async function redefinirSenha(token, senha) {
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return false;
    const novaSenha = await bcrypt.hash(senha, 12);
    const [resultado] = await pool.query(
        "UPDATE usuario_login u JOIN recuperacao_senha r ON r.usuario_id = u.id_usuario " +
        "SET u.senha = ?, u.primeiro_acesso = 0, u.versao_sessao = u.versao_sessao + 1, r.expira_em = NOW() " +
        "WHERE r.token_hash = ? AND r.expira_em > NOW() AND u.ativo = 1",
        [novaSenha, hashToken(token)]
    );
    return resultado.affectedRows > 0;
}

module.exports = {
    login,
    trocarSenhaPrimeiroAcesso,
    logout,
    solicitarRecuperacaoSenha,
    redefinirSenha,
};