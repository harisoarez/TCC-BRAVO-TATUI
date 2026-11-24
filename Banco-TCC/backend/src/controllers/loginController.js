const authService = require("../services/authService");
const usuarioModel = require("../models/usuarioModel");

async function login(req, res) {
    try {
        const { email, senha } = req.body;

        if (typeof email !== "string" || typeof senha !== "string" || !email.trim() || !senha) {
            return res.status(400).json({
                sucesso: false,
                mensagem: "Informe email e senha para entrar.",
            });
        }

        const resultado = await authService.login(email, senha);

        // Se houver sessão configurada, armazena para rotas SSR
        if (req.session) {
            await new Promise((ok, falha) => req.session.regenerate(erro => erro ? falha(erro) : ok()));
            req.session.usuario = resultado.usuario;
        }
        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            sucesso: true,
            mensagem: "Login realizado com sucesso!",
            token: resultado.token,
            usuario: resultado.usuario,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            sucesso: false,
            mensagem: error.status ? error.message : "Erro ao realizar login.",
        });
    }
}

async function trocarSenhaPrimeiroAcesso(req, res) {
    const { novaSenha, confirmarSenha } = req.body;

    if (typeof novaSenha !== "string" || typeof confirmarSenha !== "string" || !novaSenha || !confirmarSenha) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Informe a nova senha e a confirmação da senha.",
        });
    }

    if (novaSenha.length < 8 || novaSenha.length > 20) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "A nova senha deve ter no mínimo 8 e no máximo 20 caracteres.",
        });
    }

    if (novaSenha !== confirmarSenha) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "As senhas não coincidem.",
        });
    }

    try {
        const idUsuario = req.user.id_usuario;
        await authService.trocarSenhaPrimeiroAcesso(idUsuario, novaSenha);

        if (req.session && req.session.usuario) {
            const usuario = await usuarioModel.buscarPorId(idUsuario);
            req.session.usuario = { ...usuario, primeiroAcesso: false };
        }

        return res.status(200).json({
            sucesso: true,
            mensagem: "Senha atualizada com sucesso!",
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            sucesso: false,
            mensagem: error.message || "Erro ao trocar a senha.",
        });
    }
}

async function logout(req, res) {
    try {
        if (req.session) {
            const idUsuario = req.user?.id_usuario;
            await new Promise((ok, falha) => req.session.destroy(erro => erro ? falha(erro) : ok()));
            if (idUsuario) await authService.logout(idUsuario);
        }
        res.clearCookie("connect.sid", { path: "/" });

        const querJson = req.xhr || req.headers.accept?.includes("application/json") || req.method === "POST";
        if (querJson) {
            return res.status(200).json({
                sucesso: true,
                mensagem: "Logout realizado com sucesso!",
            });
        }

        return res.redirect("/site/login.html");
    } catch (error) {
        return res.status(error.status || 500).json({
            sucesso: false,
            mensagem: error.message || "Erro ao realizar logout.",
        });
    }
}


async function solicitarRecuperacaoSenha(req, res) {
    const email = req.body.email || req.body.emailAluno;

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Informe o email para a recuperação da senha.",
        });
    }

    try {
        await authService.solicitarRecuperacaoSenha(email);
    } catch (error) {
        console.error("Falha na solicitação de recuperação:", error.code || "ERRO");
    }

    return res.status(200).json({
        sucesso: true,
        mensagem: "Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.",
    });
}

function consultarSessao(req, res) {
    res.set("Cache-Control", "no-store");
    return res.json({ sucesso: true, usuario: req.user });
}

async function redefinirSenha(req, res, next) {
    const { token, novaSenha, confirmarSenha } = req.body;
    if (typeof novaSenha !== "string" || novaSenha.length < 8 || Buffer.byteLength(novaSenha) > 72 || novaSenha !== confirmarSenha) {
        return res.status(400).json({ sucesso: false, mensagem: "Use pelo menos 8 caracteres e confirme a mesma senha." });
    }
    try {
        const ok = await authService.redefinirSenha(token, novaSenha);
        if (!ok) return res.status(400).json({ sucesso: false, mensagem: "Link inválido, expirado ou já utilizado." });
        return res.json({ sucesso: true, mensagem: "Senha redefinida. Entre com sua nova senha." });
    } catch (erro) {
        return next(erro);
    }
}

module.exports = {
    consultarSessao,
    redefinirSenha,
    login,
    trocarSenhaPrimeiroAcesso,
    logout,
    solicitarRecuperacaoSenha,
};