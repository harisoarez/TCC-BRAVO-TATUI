const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");

const loginController = require("../controllers/loginController");
const { autenticar } = require("../middleware/authMiddleware");

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: {
        sucesso: false,
        mensagem: "Muitas tentativas de login consecutivas. Por favor, aguarde alguns minutos e tente novamente.",
    },
    standardHeaders: true,
    legacyHeaders: false,
});

const recuperacaoLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: {
        sucesso: false,
        mensagem: "Limite de solicitações de recuperação de senha excedido. Tente novamente mais tarde.",
    },
    standardHeaders: true,
    legacyHeaders: false,
});

router.post("/login", loginLimiter, loginController.login);

router.post(
    "/login/primeiro-acesso",
    autenticar({ primeiroAcesso: true }),
    loginController.trocarSenhaPrimeiroAcesso
);

router.post("/logout", autenticar({ opcional: true, primeiroAcesso: true }), loginController.logout);
router.get("/logout", (req, res) => res.redirect("/site/login.html"));
router.get("/sessao", autenticar({ primeiroAcesso: true }), loginController.consultarSessao);
router.post("/login/redefinir-senha", loginLimiter, loginController.redefinirSenha);

router.post("/login/recuperar-senha", recuperacaoLimiter, loginController.solicitarRecuperacaoSenha);

module.exports = router;