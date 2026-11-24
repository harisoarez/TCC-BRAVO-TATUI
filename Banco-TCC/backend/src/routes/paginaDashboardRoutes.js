const express = require("express");
const router = express.Router();

const paginaDashboardController = require("../controllers/paginaDashboardController");
const verificarSessao = require("../middleware/verificarSessao");
const { uploadComprovante } = require("../config/multerUpload");

router.use(verificarSessao);

router.get("/", paginaDashboardController.paginaDashboard);

router.post(
    "/registrar-pagamento",
    require("../middleware/verificarAdmin"),
    uploadComprovante,
    paginaDashboardController.registrarPagamento
);

router.post(
    "/curso/atualizar",
    paginaDashboardController.atualizarValorCurso
);

router.post(
    "/confirmar-comprovante",
    paginaDashboardController.confirmarComprovante
);

module.exports = router;