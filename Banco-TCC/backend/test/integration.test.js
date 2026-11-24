const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const os = require("node:os");
const { randomBytes } = require("node:crypto");
const mysql = require("mysql2/promise");
const iniciarSmtpDeTeste = require("./smtp-de-teste");

const id = randomBytes(5).toString("hex");
const banco = "bravo_test_" + id;
const senha = randomBytes(12).toString("hex");
const cfg = {
    host: process.env.TEST_DB_HOST || "127.0.0.1", port: Number(process.env.TEST_DB_PORT || 3306),
    user: process.env.TEST_DB_USER || "root", password: process.env.TEST_DB_PASS || ""
};
let smtp;
let pool, server, base, storage, owner, admin, aluno, professor, alunoId, professorId, recebimentoId, ids;

async function pedir(url, { method = "GET", cookie, json, body } = {}) {
    const headers = cookie ? { Cookie: cookie } : {};
    if (json) headers["Content-Type"] = "application/json";
    const resp = await fetch(base + url, {
        method, headers, body: json ? JSON.stringify(json) : body, redirect: "manual",
        signal: AbortSignal.timeout(12000)
    });
    const tipo = resp.headers.get("content-type") || "";
    const dados = tipo.includes("application/json") ? await resp.json() : await resp.text();
    return { status: resp.status, dados, cookie: resp.headers.get("set-cookie")?.split(";")[0] };
}

async function entrar(email, password = senha) {
    const resp = await pedir("/api/login", { method: "POST", json: { email, senha: password } });
    assert.equal(resp.status, 200, JSON.stringify(resp.dados));
    assert.ok(resp.cookie);
    return resp.cookie;
}

before(async () => {
    smtp = await iniciarSmtpDeTeste();
    storage = await fs.mkdtemp(path.join(os.tmpdir(), "bravo-test-"));
    Object.assign(process.env, {
        DB_HOST: cfg.host, DB_PORT: String(cfg.port), DB_USER: cfg.user, DB_PASS: cfg.password,
        DB_NAME: banco, DB_CREATE: "true", NODE_ENV: "test",
        JWT_SECRET: randomBytes(32).toString("hex"), SESSION_SECRET: randomBytes(32).toString("hex"),
        RECEIPTS_DIR: storage, MIGRATE_LEGACY_RECEIPTS: "false",
        MP_PIX_MODO: "", MP_ACCESS_TOKEN: "", MP_WEBHOOK_SECRET: "",
        SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.port),
        SMTP_SECURE: "false", SMTP_USER: "", SMTP_PASS: "", SMTP_FROM: "Acesso Bravo <acesso@bravo.test>"
    });
    delete process.env.DB_SOCKET;
    pool = require("../src/config/database");
    ids = await require("../src/utils/seed").popularDemo(senha);
    const app = require("../app");
    server = await new Promise((resolve, reject) => {
        const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
        listener.once("error", reject);
    });
    base = "http://127.0.0.1:" + server.address().port;
    process.env.FRONTEND_URL = base;
    [owner, admin, aluno, professor] = await Promise.all([
        entrar("owner@demo.invalid"), entrar("admin@demo.invalid"),
        entrar("aluno@demo.invalid"), entrar("professor@demo.invalid")
    ]);
    const [[a]] = await pool.query("SELECT idaluno FROM aluno WHERE usuario_login_id = ?", [ids.aluno]);
    const [[p]] = await pool.query("SELECT idprofessor FROM professor WHERE usuario_login_id = ?", [ids.professor]);
    const [[r]] = await pool.query("SELECT idfinanceiroRecebimento FROM financeiro_recebimento WHERE aluno_idaluno = ?", [a.idaluno]);
    ({ idaluno: alunoId } = a);
    ({ idprofessor: professorId } = p);
    ({ idfinanceiroRecebimento: recebimentoId } = r);
});

after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    if (smtp) await smtp.fechar();
    if (pool) await pool.end();
    const db = await mysql.createConnection(cfg);
    try {
        await db.query("DROP DATABASE IF EXISTS ??", [banco]);
    } finally {
        await db.end();
        if (storage) await fs.rm(storage, { recursive: true, force: true });
    }
});

test("portal, autenticação, páginas administrativas e API do painel", async () => {
    for (const rota of ["/", "/site/index.html", "/site/cardapio.html", "/site/orquestra.html", "/site/instrumentos.html", "/recuperar-senha", "/api"]) {
        const { status } = await pedir(rota);
        assert.ok([200, 302].includes(status), rota + ": " + status);
    }
    assert.ok([302, 401].includes((await pedir("/site/calendario.html")).status));
    assert.equal((await pedir("/site/calendario.html", { cookie: aluno })).status, 200);
    assert.equal((await pedir("/paginas/dashboard", { cookie: owner })).status, 200);
    assert.equal((await pedir("/api/dashboard", { cookie: owner })).status, 200);
    assert.equal((await pedir("/paginas/usuarios", { cookie: admin })).status, 200);
    assert.equal((await pedir("/api/alunos/" + alunoId, { cookie: aluno })).status, 200);
    assert.equal((await pedir("/api/financeiro/recebimentos/meus", { cookie: aluno })).status, 200);
    assert.equal((await pedir("/api/professores/" + professorId, { cookie: professor })).status, 200);
});

test("agenda bloqueia concorrência e sobreposição, mantém contiguidade e edita duração", async () => {
    const aula = { titulo: "Piano", instrumento: "Piano", sala: 1, professor_idprofessor: professorId,
        aluno_idaluno: alunoId, data: "2031-11-21", hora: "10:00", duracao_minutos: 60 };
    const salvar = dados => pedir("/api/aulas", { method: "POST", cookie: admin, json: dados });
    const concorrentes = await Promise.all([salvar(aula), salvar(aula)]);
    assert.deepEqual(concorrentes.map(r => r.status).sort(), [201, 409], JSON.stringify(concorrentes));
    const idAula = concorrentes.find(r => r.status === 201).dados.idAula;
    assert.equal((await salvar({ ...aula, hora: "10:30", sala: 2 })).status, 409);
    assert.equal((await salvar({ ...aula, hora: "10:15", tipo: "cancelada" })).status, 201);
    assert.equal((await salvar({ ...aula, hora: "11:00" })).status, 201);
    assert.equal((await pedir("/api/aulas/" + idAula, {
        method: "PUT", cookie: owner, json: { ...aula, duracao_minutos: 30 }
    })).status, 200);
    const [[linha]] = await pool.query("SELECT duracao_minutos FROM aula WHERE idaula = ?", [idAula]);
    assert.equal(linha.duracao_minutos, 30);
    const recorrencia = await salvar({ ...aula, hora: "10:00", data: "2031-11-14", repetir: true, recorrencia_meses: 1 });
    assert.equal(recorrencia.status, 409, JSON.stringify(recorrencia.dados));
    const [[serie]] = await pool.query("SELECT COUNT(*) AS total FROM aula WHERE recorrencia_id IS NOT NULL");
    assert.equal(serie.total, 0);
});

test("mensalidades, reajuste de dois cursos, comprovante privado e pagamento único", async () => {
    const { mesBravo } = require("../src/utils/datasBravo");
    const model = require("../src/models/dashboardModel");
    const mes = mesBravo();
    const anterior = mesBravo(-1);
    await pool.query("INSERT INTO financeiro_recebimento (aluno_idaluno, valor, data_vencimento, data_pagamento, mes_referencia, status_parcela) VALUES (?, 99, ?, ?, ?, 'pago')",
        [alunoId, anterior.inicio, anterior.inicio, anterior.referencia]);

    const dados = await model.obterMatriculaAluno(ids.aluno);
    assert.equal(dados.valorBase, 350);
    assert.equal(dados.mensalidadeAtual.mes_referencia, mes.referencia);
    const [[piano]] = await pool.query("SELECT idcurso FROM curso_mensalidade WHERE nome = 'Piano'");
    assert.equal((await pedir("/paginas/dashboard/curso/atualizar", { cookie: admin, method: "POST", json: { idcurso: piano.idcurso, novoValor: 250 } })).status, 403);
    assert.equal((await pedir("/paginas/dashboard/curso/atualizar", { cookie: owner, method: "POST", json: { idcurso: piano.idcurso, novoValor: 250 } })).status, 200);
    assert.equal((await model.obterMatriculaAluno(ids.aluno)).valorBase, 400);
    const [[r]] = await pool.query("SELECT valor FROM financeiro_recebimento WHERE idfinanceiroRecebimento = ?", [recebimentoId]);
    assert.equal(Number(r.valor), 400);
    assert.equal((await pedir("/api/financeiro/recebimentos", { method: "POST", cookie: admin, json: { data_vencimento: mes.inicio, valor: -10, aluno_idaluno: alunoId } })).status, 400);
    const dadosParaEnvio = () => {
        const formulario = new FormData();
        formulario.append("idRecebimento", String(recebimentoId));
        formulario.append("comprovante", new Blob(["%PDF-1.4\n%%EOF\n"], { type: "application/pdf" }), "demo.pdf");
        return formulario;
    };
    const enviar = () => pedir("/paginas/matricula/enviar-comprovante", { method: "POST", cookie: aluno, body: dadosParaEnvio() });
    const anexo = await enviar();
    assert.equal(anexo.status, 200, JSON.stringify(anexo.dados));
    assert.equal((await pedir(anexo.dados.comprovanteUrl, { cookie: aluno })).status, 200);
    assert.equal((await pedir(anexo.dados.comprovanteUrl)).status, 401);
    const aprovar = () => pedir("/paginas/dashboard/confirmar-comprovante", { method: "POST", cookie: admin, json: { idRecebimento: recebimentoId } });
    assert.equal((await aprovar()).status, 200);
    assert.equal((await aprovar()).status, 400);
    assert.equal((await enviar()).status, 403);
    const resumo = await model.obterResumoFinanceiroOwner();
    assert.equal(resumo.totalRecebidoMesAnterior, 99);
    assert.equal(resumo.totalRecebidoMesAtual, 400);
    assert.ok((await pedir("/paginas/matricula", { cookie: aluno })).dados.includes("Mensalidade liquidada"));
});

test("cadastro de menor, edição parcial e desativação preservam vínculos", async () => {
    const dados = { nome: "Aluno de teste", email: "menor@demo.invalid", senha, data_nascimento: "2013-01-01", telefone: "15912345678" };
    const criar = json => pedir("/api/usuarios/criar-conta", { method: "POST", cookie: admin, json });
    assert.equal((await criar(dados)).status, 400);
    const criacao = await criar({ ...dados, responsaveis: [{ nome: "Pessoa responsável", telefone: "15988887777",
        email: "familia@demo.invalid", parentesco: "Mãe" }] });
    assert.equal(criacao.status, 201, JSON.stringify(criacao.dados));
    const id = criacao.dados.usuario.id_usuario;
    assert.equal((await pedir("/api/usuarios/" + id, { method: "PATCH", cookie: admin, json: { nome: "Novo nome" } })).status, 200);
    const [[anterior]] = await pool.query("SELECT telefone FROM usuario_login WHERE id_usuario = ?", [id]);
    assert.equal(anterior.telefone, dados.telefone);
    assert.equal((await pedir("/api/usuarios/" + id, { method: "DELETE", cookie: admin })).status, 200);
    const [[vinculo]] = await pool.query("SELECT u.ativo FROM usuario_login u JOIN aluno a ON a.usuario_login_id = u.id_usuario " +
        "JOIN aluno_responsavel r ON r.aluno_idaluno = a.idaluno WHERE u.id_usuario = ?", [id]);
    assert.equal(vinculo.ativo, 0);
    const link = "https://drive.google.com/file/d/demo/view";
    const envio = await pedir("/api/usuarios/" + ids.aluno, { method: "PATCH", cookie: owner, json: { contrato_url: link } });
    assert.equal(envio.status, 200, JSON.stringify(envio.dados));
    assert.ok((await pedir("/paginas/matricula", { cookie: aluno })).dados.includes(link));
    const outroLink = await pedir("/api/usuarios/" + ids.aluno, { method: "PATCH", cookie: owner, json: { contrato_url: "https://example.invalid/doc" } });
    assert.equal(outroLink.status, 400);

});

test("redefinição de senha chega via SMTP, usa o link uma vez e encerra sessões anteriores", async () => {
    const pedido = await pedir("/api/login/recuperar-senha", { method: "POST", json: { email: "aluno@demo.invalid" } });
    assert.equal(pedido.status, 200);
    assert.equal(smtp.entregas.length, 1);
    const { remetente, destinatario, conteudo } = smtp.entregas[0];
    assert.equal(remetente, "acesso@bravo.test");
    assert.equal(destinatario, "aluno@demo.invalid");
    const url = conteudo.replace(/=\r\n/g, "").match(/http:\/\/127\.0\.0\.1:\d+\/recuperar-senha#[a-f0-9]{64}/)?.[0];
    assert.ok(url, "O e-mail precisa conter o link de recuperação.");
    const link = new URL(url);
    assert.equal(link.origin, base);
    assert.equal(link.pathname, "/recuperar-senha");
    const pagina = await pedir(link.pathname);
    assert.equal(pagina.status, 200);
    assert.ok(pagina.dados.includes("/script/redefinirSenha.js"));
    const token = link.hash.slice(1);
    const novaSenha = senha + "nova";
    const alterar = () => pedir("/api/login/redefinir-senha", { method: "POST", json: { token, novaSenha, confirmarSenha: novaSenha } });
    assert.equal((await alterar()).status, 200);
    assert.equal((await alterar()).status, 400);
    assert.equal((await pedir("/api/sessao", { cookie: aluno })).status, 401);
    aluno = await entrar("aluno@demo.invalid", novaSenha);
    assert.equal((await pedir("/api/sessao", { cookie: aluno })).status, 200);
});

test("Pix dá baixa na mensalidade certa, protege valores e publica um registro privado", async t => {
    const { createHmac } = require("node:crypto");
    const { mesBravo } = require("../src/utils/datasBravo");
    const segredo = randomBytes(32).toString("hex");
    Object.assign(process.env, { MP_PIX_MODO: "teste", MP_ACCESS_TOKEN: "token-ficticio", MP_WEBHOOK_SECRET: segredo });

    const buscar = await pool.query(
        "UPDATE financeiro_recebimento SET mes_referencia = '2001-01', data_vencimento = '2001-01-15' WHERE idfinanceiroRecebimento = ?",
        [recebimentoId]
    );
    assert.equal(buscar[0].affectedRows, 1);
    const criarMensalidade = async (valor, referencia) => {
        const [resultado] = await pool.query(
            "INSERT INTO financeiro_recebimento (aluno_idaluno, valor, mes_referencia, data_vencimento) VALUES (?, ?, ?, '2031-12-15')",
            [alunoId, valor, referencia]
        );
        return resultado.insertId;
    };
    const atual = await criarMensalidade("321.45", mesBravo().referencia);
    const outra = await criarMensalidade("87.00", "2031-12");
    const buscarMensalidade = async id => (await pool.query(
        "SELECT status_parcela, forma_pagamento, data_pagamento, valor, comprovante_url, pix_aberto " +
        "FROM financeiro_recebimento WHERE idfinanceiroRecebimento = ?", [id]
    ))[0][0];

    const fetchOriginal = global.fetch;
    const acessoApi = "https://api.mercadopago.com/v1/orders";
    const ordens = new Map();
    let consultas = 0;
    let perderPrimeiraResposta = true;
    t.mock.method(global, "fetch", async (url, opcoes) => {
        if (!String(url).startsWith(acessoApi)) return fetchOriginal(url, opcoes);
        assert.equal(opcoes.headers.Authorization, "Bearer token-ficticio");
        if (opcoes.method === "GET") {
            consultas++;
            const referencia = new URL(url).searchParams.get("external_reference");
            if (referencia) {
                const ordem = ordens.get(referencia);
                return Response.json({ data: ordem ? [{ id: ordem.id, external_reference: referencia }] : [] });
            }
            const ordem = [...ordens.values()].find(ordem => acessoApi + "/" + ordem.id === url);
            return ordem ? Response.json(ordem) : new Response(null, { status: 404 });
        }

        const requisicao = JSON.parse(opcoes.body);
        const referencia = requisicao.external_reference;
        assert.equal(opcoes.headers["X-Idempotency-Key"], referencia);
        assert.equal(requisicao.payer.first_name, "APRO");
        assert.equal(requisicao.transactions.payments[0].amount, requisicao.total_amount);
        if (ordens.has(referencia)) return new Response(null, { status: 409 });
        {
            ordens.set(referencia, {
                id: "ORDPIXTESTE" + String(ordens.size + 1),
                external_reference: referencia,
                country_code: "BRA",
                total_amount: requisicao.total_amount,
                status: "action_required",
                status_detail: "waiting_transfer",
                transactions: { payments: [{
                    id: "PAYPIXTESTE" + String(ordens.size + 1),
                    amount: requisicao.total_amount,
                    status: "action_required",
                    status_detail: "waiting_transfer",
                    payment_method: {
                        id: "pix", type: "bank_transfer", qr_code: "pix-copia-e-cola-ficticio",
                        qr_code_base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aIioAAAAASUVORK5CYII=",
                        ticket_url: "https://www.mercadopago.com.br/payments/teste/ticket",
                    },
                }] },
            });
        }
        if (perderPrimeiraResposta) {
            perderPrimeiraResposta = false;
            throw new TypeError("Resposta da ordem interrompida");
        }
        return Response.json(ordens.get(referencia));
    });

    async function webhook(ordem, assinada = true) {
        const ts = String(Date.now());
        const requestId = randomBytes(12).toString("hex");
        const manifesto = "id:" + ordem.id.toLowerCase() + ";request-id:" + requestId + ";ts:" + ts + ";";
        const assinatura = createHmac("sha256", segredo).update(manifesto).digest("hex");
        return fetchOriginal(base + "/api/webhooks/mercado-pago?type=order&data.id=" + ordem.id, {
            method: "POST", headers: {
                "Content-Type": "application/json",
                "x-request-id": requestId,
                "x-signature": "ts=" + ts + ",v1=" + (assinada ? assinatura : "0".repeat(64)),
            },
            body: JSON.stringify({ data: { status: "processed", total_paid_amount: "321.45" } }),
        });
    }

    function creditar(ordem, valor = ordem.total_amount) {
        Object.assign(ordem, { status: "processed", status_detail: "accredited", total_paid_amount: valor });
        const pagamento = ordem.transactions.payments[0];
        Object.assign(pagamento, { status: "processed", status_detail: "accredited", paid_amount: valor });
        pagamento.payment_method.e2e_id = "E0000000000000000000000000000000";
    }

    const rota = id => "/paginas/matricula/pix/" + id;
    const gerar = (id, cookie = aluno) => pedir(rota(id), { method: "POST", cookie, json: { valor: "0.01" } });
    const consultar = id => pedir(rota(id) + "/consultar", { method: "POST", cookie: aluno, json: {} });
    const tela = await pedir("/paginas/matricula", { cookie: aluno });
    assert.match(tela.dados, new RegExp('data-mensalidade-pix="' + atual + '"'));
    assert.equal((await gerar(atual, professor)).status, 404);
    assert.equal(ordens.size, 0);

    assert.equal((await gerar(atual)).status, 502);
    assert.equal(ordens.size, 1);
    assert.equal((await consultar(atual)).dados.estado, "criando");
    const respostas = await Promise.all([gerar(atual), gerar(atual)]);
    for (const resposta of respostas) {
        assert.equal(resposta.status, 200);
        assert.equal(resposta.dados.estado, "aguardando");
        assert.equal(resposta.dados.codigo, "pix-copia-e-cola-ficticio");
        assert.match(resposta.dados.imagem, /^iVBOR/);
    }
    assert.equal(ordens.size, 1);
    const ordem = [...ordens.values()][0];
    assert.equal(ordem.total_amount, "321.45");
    assert.equal((await buscarMensalidade(atual)).status_parcela, "pendente");
    assert.equal((await pedir("/api/financeiro/recebimentos/" + atual + "/pagar",
        { method: "PATCH", cookie: admin, json: { forma_pagamento: "pix" } })).status, 404);

    const consultasAntes = consultas;
    assert.equal((await webhook(ordem, false)).status, 401);
    assert.equal(consultas, consultasAntes);
    assert.equal((await webhook(ordem)).status, 200);
    assert.equal((await buscarMensalidade(atual)).status_parcela, "pendente");

    const urlRegistro = rota(ordem.external_reference) + "/registro";
    assert.equal((await pedir(urlRegistro, { cookie: aluno })).status, 404);
    creditar(ordem);
    const notificacoes = await Promise.all([webhook(ordem), webhook(ordem)]);
    assert.deepEqual(notificacoes.map(resposta => resposta.status), [200, 200]);
    const pago = await buscarMensalidade(atual);
    assert.equal(pago.status_parcela, "pago");
    assert.equal(pago.forma_pagamento, "pix");
    assert.equal(pago.comprovante_url, urlRegistro);
    assert.equal(pago.pix_aberto, null);
    assert.equal((await buscarMensalidade(outra)).status_parcela, "pendente");
    assert.equal((await consultar(atual)).dados.estado, "pago");
    assert.equal((await gerar(atual)).dados.estado, "pago");
    assert.equal(ordens.size, 1);
    assert.match((await pedir("/paginas/matricula", { cookie: aluno })).dados, /confirmou seu pagamento automaticamente/);
    assert.ok((await pedir("/paginas/usuarios", { cookie: admin })).dados.includes(urlRegistro));
    assert.ok((await pedir("/paginas/dashboard", { cookie: owner })).dados.includes(urlRegistro));
    for (const cookie of [aluno, admin]) {
        const registro = await pedir(urlRegistro, { cookie });
        assert.equal(registro.status, 200);
        assert.ok(registro.dados.includes(ordem.transactions.payments[0].id));
    }
    assert.equal((await pedir(urlRegistro, { cookie: professor })).status, 404);

    assert.equal((await gerar(outra)).dados.estado, "aguardando");
    const expirada = [...ordens.values()][1];
    expirada.status = "canceled";
    expirada.status_detail = "expired";
    assert.equal((await consultar(outra)).dados.estado, "encerrado");
    assert.equal((await buscarMensalidade(outra)).pix_aberto, null);
    assert.equal((await gerar(outra)).dados.estado, "aguardando");
    const divergente = [...ordens.values()][2];
    creditar(divergente, "1.00");
    assert.equal((await webhook(divergente)).status, 200);
    assert.equal((await consultar(outra)).dados.estado, "revisao");
    assert.equal((await buscarMensalidade(outra)).status_parcela, "pendente");
    const revisao = await pedir(rota(divergente.external_reference) + "/registro", { cookie: admin });
    assert.equal(revisao.status, 200);
    assert.match(revisao.dados, /Em conferência/);

    ordem.status = "refunded";
    ordem.status_detail = "refunded";
    assert.equal((await webhook(ordem)).status, 200);
    assert.match((await pedir(urlRegistro, { cookie: aluno })).dados, /Em conferência/);
    const aposEstorno = await pedir("/paginas/matricula", { cookie: aluno });
    assert.match(aposEstorno.dados, /Pix em conferência/);
    assert.doesNotMatch(aposEstorno.dados, /confirmou seu pagamento automaticamente/);
    assert.match((await pedir("/paginas/dashboard", { cookie: owner })).dados, /Pix em conferência/);
    assert.match((await pedir("/paginas/usuarios", { cookie: admin })).dados, /Pix em conferência/);
    assert.deepEqual((await buscarMensalidade(atual)).data_pagamento, pago.data_pagamento);
});

test("conciliação de Pix exige os dados financeiros completos da transação", async t => {
    const pix = require("../src/models/pixModel");
    const pagamento = () => ({
        id: "PAY000000000000000001", status: "processed", status_detail: "accredited",
        amount: "185.90", paid_amount: "185.90", payment_method: { id: "pix", type: "bank_transfer" },
    });
    const casos = [
        ["total, transação e BRL válidos", {}, {}, "pago"],
        ["country_code BRA sem moeda", { currency: undefined, country_code: "BRA" }, {}, "pago"],
        ["currency_id BRL", { currency: undefined, currency_id: "BRL" }, {}, "pago"],
        ["moeda estrangeira com country_code BRA", { currency: "ARS", country_code: "BRA" }, {}, "revisao"],
        ["moedas conflitantes", { currency_id: "ARS" }, {}, "revisao"],
        ["sem país e sem moeda", { currency: undefined }, {}, "revisao"],
        ["país incompatível", { country_code: "ARG" }, {}, "revisao"],
        ["valor da ordem divergente", { total_amount: "185.91" }, {}, "revisao"],
        ["pagamento inferior", { total_paid_amount: "180.00" }, { paid_amount: "180.00" }, "revisao"],
        ["pagamento superior", { total_paid_amount: "200.00" }, { paid_amount: "200.00" }, "revisao"],
        ["sem total pago", { total_paid_amount: null }, {}, "revisao"],
        ["valor com fração de centavo", {}, { paid_amount: "185.9001" }, "revisao"],
        ["transação em processamento", {}, { status: "processing", status_detail: "in_process" }, "revisao"],
        ["boleto", {}, { payment_method: { id: "boleto", type: "ticket" } }, "revisao"],
        ["sem identificação da transação", {}, { id: undefined }, "revisao"],
        ["mais de uma transação", { transactions: { payments: [pagamento(), pagamento()] } }, {}, "revisao"],
        ["pagamento aguardando", { status: "action_required", status_detail: "waiting_transfer" }, {}, "aguardando"],
        ["ordem em processamento", { status: "processing", status_detail: "in_process" }, {}, "aguardando"],
        ["ordem expirada", { status: "canceled", status_detail: "expired" }, {}, "encerrado"],
        ["ordem recusada", { status: "failed", status_detail: "failed" }, {}, "encerrado"],
        ["reembolso parcial", { status_detail: "partially_refunded" }, {}, "revisao"],
        ["contestação", { status: "charged_back", status_detail: "in_process" }, {}, "revisao"],
    ];

    for (const [indice, [nome, dadosOrdem, dadosPagamento, estado]] of casos.entries()) {
        await t.test(nome, async () => {
            const [nova] = await pool.query(
                "INSERT INTO financeiro_recebimento (aluno_idaluno, valor, data_vencimento) VALUES (?, ?, '2031-12-15')",
                [alunoId, "185.90"]
            );
            const tentativa = await pix.obterTentativaDoAluno(nova.insertId, ids.aluno, true);
            const ordem = {
                id: "ORDTESTEMATRIZ" + String(indice),
                external_reference: tentativa.referencia,
                status: "processed", status_detail: "accredited", currency: "BRL",
                total_amount: "185.90", total_paid_amount: "185.90",
                transactions: { payments: [{ ...pagamento(), ...dadosPagamento }] },
                ...dadosOrdem
            };
            assert.equal(await pix.conciliar(ordem, { referencia: tentativa.referencia }), estado);
            const [[r]] = await pool.query(
                "SELECT status_parcela, comprovante_url, pix_aberto FROM financeiro_recebimento WHERE idfinanceiroRecebimento = ?",
                [nova.insertId]
            );
            assert.equal(r.status_parcela, estado === "pago" ? "pago" : "pendente");
            assert.equal(Boolean(r.comprovante_url), estado === "pago");
            assert.equal(Boolean(r.pix_aberto), !["pago", "encerrado"].includes(estado));
        });
    }
});

test("a atualização do esquema preserva catálogos, mensalidades e transações Pix existentes", async () => {
    await pool.query("INSERT INTO instrumento (nome, categoria) VALUES ('Harpa Clássica', 'Cordas'), ('Instrumento da escola', 'Cordas')");
    const [registros] = await pool.query("SELECT referencia, ordem_id, estado, confirmado_em FROM financeiro_pix ORDER BY referencia");
    assert.ok(registros.length > 0);
    await pool.query("ALTER TABLE financeiro_pix DROP COLUMN criado_em");
    await require("../src/config/databaseAutoInit")();
    const [colunas] = await pool.query("SHOW COLUMNS FROM financeiro_pix LIKE 'criado_em'");
    assert.equal(colunas.length, 1);
    const [preservados] = await pool.query("SELECT referencia, ordem_id, estado, confirmado_em FROM financeiro_pix ORDER BY referencia");
    assert.deepEqual(preservados, registros);
    const [linhas] = await pool.query("SELECT nome FROM instrumento WHERE nome IN ('Harpa Clássica', 'Instrumento da escola')");
    assert.equal(linhas.length, 2);
});
