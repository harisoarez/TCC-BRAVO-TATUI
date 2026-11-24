const mercadoPago = require("../services/mercadoPago");
const pixModel = require("../models/pixModel");
const { ehAdmin } = require("../utils/admin");

async function tratarCobranca(req, res, criar) {
    res.set("Cache-Control", "no-store");
    const config = mercadoPago.configuracao();
    if (!config) return res.status(503).json({ mensagem: "Pix automático indisponível." });
    if (!req.is("application/json")) return res.sendStatus(415);
    if (!/^[1-9]\d{0,9}$/.test(req.params.id)) return res.sendStatus(404);

    try {
        const tentativa = await pixModel.obterTentativaDoAluno(req.params.id, req.user.id_usuario, criar);
        if (tentativa.estado === "inexistente") return res.sendStatus(404);
        if (tentativa.estado === "indisponivel") {
            return res.status(409).json({ mensagem: "Cobrança indisponível para Pix. Consulte a secretaria." });
        }
        if (["pago", "revisao", "disponivel"].includes(tentativa.estado)) {
            return res.json({ estado: tentativa.estado });
        }
        if (!tentativa.ordem_id && !criar) return res.json({ estado: "criando" });

        let ordem = tentativa.ordem_id
            ? await mercadoPago.consultarOrdem(config, tentativa.ordem_id)
            : await mercadoPago.criarOuRecuperarOrdem(config, tentativa);
        if (!tentativa.ordem_id && ordem?.status === "processed" && mercadoPago.ID_ORDEM.test(ordem.id)) {
            const id = ordem.id;
            ordem = await mercadoPago.consultarOrdem(config, id);
            if (ordem?.id !== id) throw new Error("Ordem Pix divergente.");
        }
        const estado = await pixModel.conciliar(ordem, { ordemId: tentativa.ordem_id, referencia: tentativa.referencia });
        if (!estado) throw new Error("Ordem Pix sem vínculo com a mensalidade.");
        const instrucoes = estado === "aguardando" ? mercadoPago.instrucoesPix(ordem) : {};
        return res.json({ estado, ...instrucoes });
    } catch (erro) {
        console.error("Falha na cobrança Pix:", erro.statusProvedor || erro.code || erro.name);
        return res.status(502).json({ mensagem: "Não foi possível atualizar o Pix agora. Tente novamente em instantes." });
    }
}

function gerarPix(req, res) {
    return tratarCobranca(req, res, true);
}

function consultarPix(req, res) {
    return tratarCobranca(req, res, false);
}

async function receberNotificacao(req, res) {
    const config = mercadoPago.configuracao();
    if (!config) return res.sendStatus(503);
    const id = req.query["data.id"];
    if (typeof id !== "string" ||
        !mercadoPago.assinaturaValida(config.segredo, id, req.get("x-request-id"), req.get("x-signature"))) {
        return res.sendStatus(401);
    }

    try {
        const ordem = await mercadoPago.consultarOrdem(config, id);
        await pixModel.conciliar(ordem, { ordemId: id });
        return res.sendStatus(200);
    } catch (erro) {
        if (erro.statusProvedor === 404) return res.sendStatus(200);
        console.error("Falha na confirmação do Pix:", erro.statusProvedor || erro.code || erro.name);
        return res.sendStatus(503);
    }
}

async function mostrarRegistro(req, res, next) {
    res.set("Cache-Control", "private, no-store");
    if (!pixModel.REFERENCIA.test(req.params.referencia)) return res.sendStatus(404);
    try {
        const registro = await pixModel.obterRegistro(req.params.referencia, req.user.id_usuario, ehAdmin(req.user));
        if (!registro) return res.sendStatus(404);
        return res.render("matricula/registroPix", { titulo: "Registro de pagamento Pix", usuario: req.user, registro });
    } catch (erro) {
        return next(erro);
    }
}

module.exports = { gerarPix, consultarPix, receberNotificacao, mostrarRegistro };
