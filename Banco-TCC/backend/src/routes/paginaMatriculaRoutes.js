const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const pix = require("../controllers/pixController");

const paginaMatriculaController = require("../controllers/paginaMatriculaController");
const verificarSessao = require("../middleware/verificarSessao");
const { uploadComprovante } = require("../config/multerUpload");

router.use(verificarSessao);

router.get("/", paginaMatriculaController.paginaMatricula);

const limitarConsultasPix = rateLimit({
    windowMs: 60000,
    max: 12,
    keyGenerator: req => String(req.user.id_usuario),
    standardHeaders: true,
    legacyHeaders: false,
    message: { mensagem: "Aguarde um instante antes de consultar o Pix novamente." },
});

router.post("/pix/:id", limitarConsultasPix, pix.gerarPix);
router.post("/pix/:id/consultar", limitarConsultasPix, pix.consultarPix);
router.get("/pix/:referencia/registro", pix.mostrarRegistro);
router.post(
    "/enviar-comprovante",
    uploadComprovante,
    paginaMatriculaController.enviarComprovante
);

module.exports = router;
