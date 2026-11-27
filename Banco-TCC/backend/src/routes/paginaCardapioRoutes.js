const express = require("express");
const router = express.Router();

const paginaCardapioController = require("../controllers/paginaCardapioController");
const verificarSessao = require("../middleware/verificarSessao");
const uploadCardapio = require("../config/multerCardapio");

router.use(verificarSessao);

function tratarUpload(req, res, next) {
    uploadCardapio.single("imagem")(req, res, function (err) {
        if (err) {
            console.error("Erro no upload da foto do cardápio:", err);
            return res.redirect("/paginas/cardapio?erro=" + encodeURIComponent(err.message || "Erro no envio da imagem."));
        }
        next();
    });
}

const { ehAdmin } = require("../utils/admin");

function exigirAdmin(req, res, next) {
    const usuario = req.session?.usuario || res.locals?.usuario || req.user;
    if (!usuario || !ehAdmin(usuario)) {
        const { gerarHtmlAcessoRestrito } = require("../utils/renderAcessoRestrito");
        return res.status(403).send(
            gerarHtmlAcessoRestrito({
                tipo: "permissao_insuficiente",
                usuario,
                titulo: "Acesso Restrito",
                subtitulo: "Permissão de Administração Requerida",
                mensagem: "Apenas administradores e o Owner podem gerenciar o cardápio.",
                urlLogin: "/site/login.html",
                urlInicio: "/site/cardapio.html",
            })
        );
    }
    next();
}

router.get("/", paginaCardapioController.paginaCardapio);

router.post("/criar", exigirAdmin, tratarUpload, paginaCardapioController.criarItem);
router.post("/editar/:id", exigirAdmin, tratarUpload, paginaCardapioController.atualizarItem);
router.post("/status/:id", exigirAdmin, paginaCardapioController.alternarStatus);
router.post("/excluir/:id", exigirAdmin, paginaCardapioController.excluirItem);

module.exports = router;
