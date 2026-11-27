const express = require("express");
const router = express.Router();

const usuarioController = require("../controllers/usuarioController");
const authMiddleware = require("../middleware/authMiddleware");
const verificarPrimeiroAcesso = require("../middleware/verificarPrimeiroAcesso");
const verificarAdmin = require("../middleware/verificarAdmin");

router.use(authMiddleware, verificarPrimeiroAcesso);

router.post("/criar-conta", verificarAdmin, usuarioController.criarConta);

router.get("/", verificarAdmin, usuarioController.listarContas);

router.patch("/:id/cargo", verificarAdmin, usuarioController.alterarCargo);

router.put("/:id", verificarAdmin, usuarioController.editarUsuario);
router.patch("/:id", verificarAdmin, usuarioController.editarUsuario);

router.post("/:id/reenviar-acesso", verificarAdmin, usuarioController.reenviarAcesso);
router.delete("/:id", verificarAdmin, usuarioController.deletarConta);

const uploadPerfil = require("../config/multerPerfil");
router.post(
    "/perfil",
    (req, res, next) => {
        uploadPerfil.single("foto")(req, res, function (err) {
            if (err) {
                console.error("Erro no upload da foto de perfil:", err);
                return res.status(400).json({ sucesso: false, mensagem: err.message || "Erro no processamento da imagem." });
            }
            next();
        });
    },
    usuarioController.atualizarPerfil
);

module.exports = router;
