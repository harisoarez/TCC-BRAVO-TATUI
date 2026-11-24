const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config/ambiente");
const usuarioModel = require("../models/usuarioModel");

async function identificar(req) {
    let credencial = req.session?.usuario;
    if (req.headers.authorization?.startsWith("Bearer ")) {
        try {
            credencial = jwt.verify(req.headers.authorization.slice(7), jwtSecret, { algorithms: ["HS256"] });
            if (credencial.acao !== "sessao") return null;
        } catch {
            return null;
        }
    }
    if (!credencial?.id_usuario) return null;
    const usuario = await usuarioModel.buscarPorId(credencial.id_usuario);
    if (!usuario?.ativo || Number(credencial.versao_sessao) !== Number(usuario.versao_sessao)) return null;
    return { ...usuario, primeiroAcesso: Boolean(usuario.primeiro_acesso) };
}

function autenticar({ html = false, opcional = false, primeiroAcesso = false } = {}) {
    return async (req, res, next) => {
        try {
            const usuario = await identificar(req);
            if (!usuario) {
                if (opcional) return next();
                if (html && req.method === "GET" && req.accepts("html")) {
                    return res.redirect("/site/acesso-restrito");
                }
                return res.status(401).json({ sucesso: false, mensagem: "Faça login para continuar." });
            }
            if (usuario.primeiro_acesso && !primeiroAcesso) {
                if (opcional) return next();
                if (html && req.method === "GET" && req.accepts("html")) return res.redirect("/site/login.html?primeiro-acesso=1");
                return res.status(403).json({ sucesso: false, mensagem: "Conclua o primeiro acesso.", primeiroAcesso: true });
            }
            req.user = usuario;
            res.locals.usuario = usuario;
            if (req.session && (html || req.session.usuario)) req.session.usuario = usuario;
            return next();
        } catch (erro) {
            return next(erro);
        }
    };
}

module.exports = autenticar();
module.exports.autenticar = autenticar;
