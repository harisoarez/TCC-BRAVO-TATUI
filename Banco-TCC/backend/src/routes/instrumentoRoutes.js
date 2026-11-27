const express = require("express");
const router = express.Router();

const instrumentoController = require("../controllers/instrumentoController");
const authMiddleware = require("../middleware/authMiddleware");
const uploadInstrumento = require("../config/multerInstrumento");
const { ehAdmin } = require("../utils/admin");

function exigirAdminOuOwner(req, res, next) {
    const usuario = req.user || (req.session && req.session.usuario);
    if (!usuario) {
        return res.status(401).json({
            sucesso: false,
            mensagem: "Acesso não autorizado. Por favor, faça login como Administrador."
        });
    }

    if (!ehAdmin(usuario)) {
        return res.status(403).json({
            sucesso: false,
            mensagem: "Apenas administradores podem modificar os instrumentos."
        });
    }

    next();
}

function tratarUploadImagem(req, res, next) {
    uploadInstrumento.single("imagem")(req, res, function (err) {
        if (err) {
            console.error("Erro no upload de foto do instrumento:", err);
            return res.status(400).json({
                sucesso: false,
                mensagem: err.message || "Erro no processamento da imagem enviada."
            });
        }
        next();
    });
}

router.get("/estatisticas", authMiddleware, exigirAdminOuOwner, instrumentoController.obterEstatisticas);

router.get("/", instrumentoController.listar);
router.get("/categorias", instrumentoController.listarCategorias);

router.get("/item/:id", instrumentoController.obterPorId);
router.get("/:id", instrumentoController.obterPorId);

router.post("/", authMiddleware, exigirAdminOuOwner, tratarUploadImagem, instrumentoController.criar);

router.put("/:id", authMiddleware, exigirAdminOuOwner, tratarUploadImagem, instrumentoController.atualizar);
router.post("/:id", authMiddleware, exigirAdminOuOwner, tratarUploadImagem, instrumentoController.atualizar);

router.patch("/:id/status", authMiddleware, exigirAdminOuOwner, instrumentoController.alternarStatus);

router.delete("/:id", authMiddleware, exigirAdminOuOwner, instrumentoController.excluir);

module.exports = router;
