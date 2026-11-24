const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const mp = require("../src/services/mercadoPago");

const token = "token-de-teste-local";
const segredo = "segredo-ficticio-para-teste-local";
const ordemId = "ORDTESTE202611220001";
const requestId = "notificacao-local-001";
const referencia = "1a449ec3-ac13-452c-a2fb-0ab16cd900a5";
const agora = new Date("2026-11-22T12:00:00Z").getTime();

function assinatura(tempo, id = ordemId.toLowerCase()) {
    const hash = createHmac("sha256", segredo)
        .update("id:" + id + ";request-id:" + requestId + ";ts:" + tempo + ";").digest("hex");
    return "ts=" + tempo + ",v1=" + hash;
}

for (const [nome, ts, id, esperado] of [
    ["milissegundos", agora, undefined, true],
    ["segundos", agora / 1000, undefined, true],
    ["identificador preservado", agora, ordemId, true],
    ["horário antigo", agora - 301000, undefined, false],
    ["horário futuro", agora + 301000, undefined, false],
    ["limite de tolerância", agora - 300000, undefined, true],
]) {
    test("assinatura da notificação Pix em " + nome, t => {
        t.mock.method(Date, "now", () => agora);
        assert.equal(mp.assinaturaValida(segredo, ordemId, requestId, assinatura(ts, id)), esperado);
    });
}

for (const [nome, id, pedido, header] of [
    ["sem cabeçalho", ordemId, requestId, undefined],
    ["sem identificação do pedido", ordemId, undefined, assinatura(agora)],
    ["sem identificação da ordem", undefined, requestId, assinatura(agora)],
    ["sem timestamp", ordemId, requestId, "v1=" + "a".repeat(64)],
    ["sem assinatura", ordemId, requestId, "ts=" + agora],
]) {
    test("validação de configuração de webhook " + nome, t => {
        t.mock.method(Date, "now", () => agora);
        assert.equal(mp.assinaturaValida(segredo, id, pedido, header), false);
    });
}

const qr = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aIioAAAAASUVORK5CYII=";
const link = "https://www.mercadopago.com.br/payments/ordem-teste/ticket";
const codigo = "codigo-pix-ficticio";
const semInstrucoes = { codigo: null, imagem: null, link: null };

function ordemComInstrucoes(metodo = {}, status = "action_required", detalhe = "waiting_transfer",
    statusPagamento = status) {
    return {
        status,
        status_detail: detalhe,
        transactions: { payments: [{
            status: statusPagamento,
            payment_method: { id: "pix", qr_code: codigo, qr_code_base64: qr, ticket_url: link, ...metodo },
        }] },
    };
}

for (const [nome, ordem, valor] of [
    ["transferência aguardando", ordemComInstrucoes(), { codigo, imagem: qr, link }],
    ["pagamento aguardando", ordemComInstrucoes({}, "action_required", "waiting_payment"), { codigo, imagem: qr, link }],
    ["sandbox sem imagem", ordemComInstrucoes({ qr_code_base64: "" }), { codigo, imagem: null, link }],
    ["só Pix Copia e Cola", ordemComInstrucoes({ qr_code_base64: null, ticket_url: null }), { codigo, imagem: null, link: null }],
    ["sem payload", {}, semInstrucoes],
    ["transação processando", ordemComInstrucoes({}, "processing", "in_process"), semInstrucoes],
    ["transação creditada", ordemComInstrucoes({}, "processed", "accredited"), semInstrucoes],
    ["ordem expirada", ordemComInstrucoes({}, "canceled", "expired"), semInstrucoes],
    ["captura pendente", ordemComInstrucoes({}, "action_required", "waiting_capture"), semInstrucoes],
    ["transação ainda processando", ordemComInstrucoes({}, "action_required", "waiting_transfer", "processing"), semInstrucoes],
    ["outro meio de pagamento", ordemComInstrucoes({ id: "boleto" }), semInstrucoes],
    ["imagem ausente ou inválida", ordemComInstrucoes({ qr_code_base64: "sem-imagem" }), { codigo, imagem: null, link }],
    ["link não HTTPS", ordemComInstrucoes({ ticket_url: link.replace("https:", "http:") }), { codigo, imagem: qr, link: null }],
    ["link externo ao provedor", ordemComInstrucoes({ ticket_url: "https://example.test/pix" }), { codigo, imagem: qr, link: null }],
]) {
    test("instruções Pix com " + nome, () => assert.deepEqual(mp.instrucoesPix(ordem), valor));
}

for (const [nome, modo, banco, senha, esperado] of [
    ["demonstração", "teste", "instituto_bravo_demo", segredo, true],
    ["suíte local", "teste", "bravo_test_0001", segredo, true],
    ["teste e base oficial", "teste", "instituto_bravo", segredo, false],
    ["produção e demonstração", "producao", "instituto_bravo_demo", segredo, false],
    ["produção e base oficial", "producao", "instituto_bravo", segredo, true],
    ["credencial incompleta", "producao", "instituto_bravo", "", false],
    ["modo desconhecido", "outro", "instituto_bravo", segredo, false],
]) {
    test("configuração Pix para " + nome, () => {
        const valores = { MP_PIX_MODO: modo, DB_NAME: banco, MP_ACCESS_TOKEN: token, MP_WEBHOOK_SECRET: senha };
        const anterior = Object.fromEntries(Object.keys(valores).map(chave => [chave, process.env[chave]]));
        try {
            Object.assign(process.env, valores);
            assert.equal(Boolean(mp.configuracao()), esperado);
        } finally {
            for (const [chave, valor] of Object.entries(anterior)) {
                if (valor === undefined) delete process.env[chave];
                else process.env[chave] = valor;
            }
        }
    });
}

for (const [status, resultados] of [[409, 1], [402, 1], [409, 0], [409, 2], [423, 0], [503, 0]]) {
    test("criação Pix com HTTP " + status + " e " + resultados + " ordem(ns) encontrada(s)", async t => {
        t.mock.method(Date, "now", () => agora);
        const chamadas = [];
        t.mock.method(global, "fetch", async (url, options) => {
            chamadas.push({ url, options });
            const destino = new URL(url);
            assert.equal(destino.hostname, "api.mercadopago.com");
            if (options.method === "POST") return new Response(null, { status });
            if (destino.search) {
                assert.equal(destino.searchParams.get("external_reference"), referencia);
                assert.equal(destino.searchParams.get("begin_date"), "2026-11-22T11:59:00.000Z");
                assert.equal(destino.searchParams.get("end_date"), "2026-11-22T12:00:00.000Z");
                return Response.json({ data: Array.from({ length: resultados }, (_, i) => ({
                    id: i === 0 ? ordemId : ordemId + "2", external_reference: referencia,
                })) });
            }
            assert.equal(destino.pathname, "/v1/orders/" + ordemId);
            return Response.json({ id: ordemId, status: "action_required" });
        });
        const tentativa = { referencia, valor: "321.45", pagador_email: "aluno@demo.invalid", criado_em_epoch: agora / 1000 };
        const operar = () => mp.criarOuRecuperarOrdem({ token, teste: false }, tentativa);
        if (resultados === 1) {
            assert.equal((await operar()).id, ordemId);
            assert.equal(chamadas.length, 3);
        } else if (status === 409) {
            await assert.rejects(operar, /uma única ordem/);
            assert.equal(chamadas.length, 2);
        } else {
            await assert.rejects(operar, { statusProvedor: status });
            assert.equal(chamadas.length, 1);
        }
        const criacao = chamadas[0].options;
        assert.equal(criacao.headers["X-Idempotency-Key"], referencia);
        assert.equal(JSON.parse(criacao.body).total_amount, "321.45");
    });
}
