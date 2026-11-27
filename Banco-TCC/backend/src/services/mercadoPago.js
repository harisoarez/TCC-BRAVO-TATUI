const { createHmac, timingSafeEqual } = require("node:crypto");

const ID_ORDEM = /^ORD[A-Z0-9]{8,61}$/i;

// A ativação do Pix em produção aguarda a definição do ambiente de implantação pelo cliente.
function configuracao() {
    const token = process.env.MP_ACCESS_TOKEN?.trim();
    const segredo = process.env.MP_WEBHOOK_SECRET?.trim();
    const modo = process.env.MP_PIX_MODO;
    const bancoDeTeste = /(?:_demo|_test_[a-f0-9]+)$/.test(process.env.DB_NAME || "");

    if (!token || !segredo || !["teste", "producao"].includes(modo)) return null;
    if (modo === "teste" ? !bancoDeTeste : bancoDeTeste) return null;
    return { token, segredo, teste: modo === "teste" };
}

async function requisitar(caminho, config, corpo, referencia) {
    const headers = { Authorization: "Bearer " + config.token, Accept: "application/json" };
    if (corpo) {
        headers["Content-Type"] = "application/json";
        headers["X-Idempotency-Key"] = referencia;
    }
    const resposta = await fetch("https://api.mercadopago.com/v1/orders" + caminho, {
        method: corpo ? "POST" : "GET",
        headers,
        body: corpo ? JSON.stringify(corpo) : undefined,
        redirect: "error",
        signal: AbortSignal.timeout(8000),
    });
    if (!resposta.ok) {
        throw Object.assign(new Error("Falha na API do Mercado Pago."), { statusProvedor: resposta.status });
    }
    return resposta.json();
}

function criarOrdem(config, tentativa) {
    const valor = Number(tentativa.valor).toFixed(2);
    const payer = config.teste
        ? { email: "test_payer@example.com", first_name: "APRO" }
        : { email: tentativa.pagador_email };

    return requisitar("", config, {
        type: "online",
        processing_mode: "automatic",
        external_reference: tentativa.referencia,
        total_amount: valor,
        payer,
        transactions: {
            payments: [{
                amount: valor,
                payment_method: { id: "pix", type: "bank_transfer" },
                expiration_time: "PT30M",
            }],
        },
    }, tentativa.referencia);
}

async function encontrarOrdemPorReferencia(config, tentativa) {
    const agora = Date.now();
    const trintaDias = 30 * 86400000;
    const inicio = Math.max(0, Number(tentativa.criado_em_epoch) * 1000 - 60000) || agora - trintaDias + 60000;
    const fim = Math.min(agora, inicio + trintaDias - 1000);
    const filtros = new URLSearchParams({
        begin_date: new Date(inicio).toISOString(),
        end_date: new Date(fim).toISOString(),
        external_reference: tentativa.referencia,
        type: "online",
        page: "1",
        page_size: "20",
    });
    const resposta = await requisitar("?" + filtros, config);
    const ordens = Array.isArray(resposta?.data) && resposta.data.filter(
        ordem => ordem?.external_reference === tentativa.referencia && ID_ORDEM.test(ordem.id)
    );
    if (ordens?.length !== 1) throw new Error("Não foi possível identificar uma única ordem Pix existente.");
    return consultarOrdem(config, ordens[0].id);
}

async function criarOuRecuperarOrdem(config, tentativa) {
    try {
        return await criarOrdem(config, tentativa);
    } catch (erro) {
        if (erro.statusProvedor !== 409 && erro.statusProvedor !== 402) throw erro;
        return encontrarOrdemPorReferencia(config, tentativa);
    }
}

function consultarOrdem(config, id) {
    return requisitar("/" + encodeURIComponent(id), config);
}

function assinaturaValida(segredo, id, requestId, assinatura) {
    if (!ID_ORDEM.test(id) || !/^[\w-]{1,160}$/.test(requestId || "") || !assinatura) return false;
    const campos = new Map(assinatura.split(",").map(parte => parte.trim().split("=")));
    const ts = campos.get("ts");
    const v1 = campos.get("v1");
    if (!/^(?:\d{10}|\d{13})$/.test(ts) || !/^[a-f0-9]{64}$/i.test(v1)) return false;

    const recebidoEm = Number(ts) * (ts.length === 10 ? 1000 : 1);
    if (Math.abs(Date.now() - recebidoEm) > 5 * 60 * 1000) return false;
    const digest = Buffer.from(v1, "hex");
    return [id.toLowerCase(), id].some(dataId => {
        const manifesto = "id:" + dataId + ";request-id:" + requestId + ";ts:" + ts + ";";
        const hash = createHmac("sha256", segredo).update(manifesto).digest();
        return timingSafeEqual(hash, digest);
    });
}

function instrucoesPix(ordem) {
    const pagamento = ordem.transactions?.payments?.[0];
    if (ordem.status !== "action_required" || !["waiting_transfer", "waiting_payment"].includes(ordem.status_detail) ||
        pagamento?.status !== "action_required" || pagamento.payment_method?.id !== "pix") {
        return { codigo: null, imagem: null, link: null };
    }
    const metodo = pagamento.payment_method;
    const qr = metodo.qr_code_base64;
    let link;
    if (typeof metodo?.ticket_url === "string" && URL.canParse(metodo.ticket_url)) {
        const url = new URL(metodo.ticket_url);
        if (url.protocol === "https:" && ["www.mercadopago.com.br", "mercadopago.com.br"].includes(url.hostname)) {
            link = url.href;
        }
    }
    return {
        codigo: typeof metodo?.qr_code === "string" ? metodo.qr_code : null,
        imagem: typeof qr === "string" && qr.length <= 250000 && /^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(qr) ? qr : null,
        link: link || null,
    };
}

module.exports = { configuracao, criarOuRecuperarOrdem, consultarOrdem, assinaturaValida, instrucoesPix, ID_ORDEM };
