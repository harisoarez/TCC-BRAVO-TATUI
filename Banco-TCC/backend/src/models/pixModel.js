const { randomUUID } = require("node:crypto");
const pool = require("../config/database");
const { ID_ORDEM } = require("../services/mercadoPago");

const REFERENCIA = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const FINAL_SEM_PAGAMENTO = new Set(["canceled", "cancelled", "expired", "failed"]);
const REVERSAO = new Set(["refunded", "charged_back", "partially_refunded", "in_mediation"]);

async function transacao(operacao) {
    const db = await pool.getConnection();
    try {
        await db.beginTransaction();
        const resultado = await operacao(db);
        await db.commit();
        return resultado;
    } catch (erro) {
        await db.rollback();
        throw erro;
    } finally {
        db.release();
    }
}

async function obterTentativaDoAluno(id, idUsuario, criar) {
    return transacao(async db => {
        const [[aluno]] = await db.query(
            "SELECT a.idaluno, u.email FROM aluno a JOIN usuario_login u ON u.id_usuario = a.usuario_login_id " +
            "WHERE u.id_usuario = ? AND u.ativo = 1", [idUsuario]
        );
        const [[mensalidade]] = await db.query(
            "SELECT valor, status_parcela, pix_aberto FROM financeiro_recebimento " +
            "WHERE idfinanceiroRecebimento = ? AND aluno_idaluno = ? FOR UPDATE", [id, aluno?.idaluno ?? null]
        );
        if (!mensalidade) return { estado: "inexistente" };
        if (mensalidade.status_parcela === "pago") return { estado: "pago" };
        if (mensalidade.pix_aberto) {
            const [[tentativa]] = await db.query(
                "SELECT referencia, ordem_id, valor, pagador_email, estado, UNIX_TIMESTAMP(criado_em) AS criado_em_epoch " +
                "FROM financeiro_pix WHERE referencia = ? FOR UPDATE",
                [mensalidade.pix_aberto]
            );
            if (!tentativa) throw new Error("Cobrança Pix sem registro.");
            return tentativa;
        }
        if (!criar) return { estado: "disponivel" };
        if (!["pendente", "atrasado"].includes(mensalidade.status_parcela) || Number(mensalidade.valor) <= 0) {
            return { estado: "indisponivel" };
        }

        const referencia = randomUUID();
        await db.query(
            "INSERT INTO financeiro_pix (referencia, recebimento_id, valor, pagador_email, criado_em) " +
            "VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)",
            [referencia, id, mensalidade.valor, aluno.email]
        );
        await db.query("UPDATE financeiro_recebimento SET pix_aberto = ? WHERE idfinanceiroRecebimento = ?", [referencia, id]);
        return { estado: "criando", referencia, valor: mensalidade.valor, pagador_email: aluno.email, criado_em_epoch: Math.floor(Date.now() / 1000) };
    });
}

function mesmoValor(a, b) {
    const valor = String(a);
    return /^\d{1,8}(?:\.\d{1,2})?$/.test(valor) && Math.round(Number(valor) * 100) === Math.round(Number(b) * 100);
}

function deveLiquidar(ordem, pagamento, tentativa, mensalidade) {
    const moedas = [ordem.currency, ordem.currency_id].filter(moeda => moeda != null);
    return (!ordem.country_code || ordem.country_code === "BRA") &&
        moedas.every(moeda => moeda === "BRL") &&
        (ordem.country_code === "BRA" || moedas.includes("BRL")) &&
        [ordem.total_amount, ordem.total_paid_amount, pagamento?.amount, pagamento?.paid_amount, mensalidade.valor]
            .every(valor => mesmoValor(valor, tentativa.valor)) &&
        pagamento?.status === "processed" && pagamento.status_detail === "accredited" &&
        typeof pagamento.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(pagamento.id) &&
        pagamento.payment_method?.id === "pix" && pagamento.payment_method.type === "bank_transfer" &&
        ["pendente", "atrasado"].includes(mensalidade.status_parcela) &&
        mensalidade.pix_aberto === tentativa.referencia;
}

async function conciliar(ordem, { ordemId, referencia } = {}) {
    if ((ordemId && ordem?.id !== ordemId) || (referencia && ordem?.external_reference !== referencia)) {
        throw new Error("Identificação da ordem Pix divergente.");
    }
    if (!ID_ORDEM.test(ordem?.id) || !REFERENCIA.test(ordem?.external_reference)) return null;

    const [[vinculo]] = await pool.query(
        "SELECT recebimento_id FROM financeiro_pix WHERE referencia = ?", [ordem.external_reference]
    );
    if (!vinculo) return null;

    return transacao(async db => {
        const [[mensalidade]] = await db.query(
            "SELECT valor, status_parcela, pix_aberto FROM financeiro_recebimento " +
            "WHERE idfinanceiroRecebimento = ? FOR UPDATE", [vinculo.recebimento_id]
        );
        const [[tentativa]] = await db.query(
            "SELECT ordem_id, referencia, estado, valor FROM financeiro_pix WHERE referencia = ? FOR UPDATE",
            [ordem.external_reference]
        );
        if (!tentativa || !mensalidade) return null;
        if (tentativa.ordem_id && tentativa.ordem_id !== ordem.id) throw new Error("Ordem Pix divergente.");

        const pagamentos = ordem.transactions?.payments;
        const pagamento = pagamentos?.length === 1 ? pagamentos[0] : null;
        const acreditado = ordem.status === "processed" && ordem.status_detail === "accredited";
        const reversao = [ordem.status, ordem.status_detail, pagamento?.status, pagamento?.status_detail]
            .some(status => REVERSAO.has(status));
        const anterior = tentativa.estado;
        let estado;
        if (reversao) {
            estado = "revisao";
        } else if (anterior === "pago" || anterior === "revisao") {
            return anterior;
        } else if (acreditado) {
            estado = deveLiquidar(ordem, pagamento, tentativa, mensalidade) ? "pago" : "revisao";
        } else if (FINAL_SEM_PAGAMENTO.has(ordem.status)) {
            estado = "encerrado";
        } else {
            estado = anterior === "encerrado" ? anterior : "aguardando";
        }

        const statusProvedor = String(ordem.status || "").slice(0, 40);
        const detalheProvedor = String(ordem.status_detail || "").slice(0, 60);
        await db.query(
            "UPDATE financeiro_pix SET ordem_id = ?, pagamento_id = COALESCE(?, pagamento_id), " +
            "end_to_end_id = COALESCE(?, end_to_end_id), estado = ?, status_provedor = ?, detalhe_provedor = ?, " +
            "confirmado_em = IF(?, COALESCE(confirmado_em, NOW()), confirmado_em) WHERE referencia = ?",
            [ordem.id, typeof pagamento?.id === "string" ? pagamento.id.slice(0, 64) : null,
                pagamento?.payment_method?.e2e_id?.toString().slice(0, 80) || null, estado, statusProvedor,
                detalheProvedor, estado === "pago", tentativa.referencia]
        );

        if (estado === "pago") {
            const registro = "/paginas/matricula/pix/" + tentativa.referencia + "/registro";
            await db.query(
                "UPDATE financeiro_recebimento SET status_parcela = 'pago', forma_pagamento = 'pix', " +
                "data_pagamento = NOW(), comprovante_url = ?, pix_aberto = NULL WHERE idfinanceiroRecebimento = ?",
                [registro, vinculo.recebimento_id]
            );
        } else if (estado === "encerrado" && mensalidade.pix_aberto === tentativa.referencia) {
            await db.query("UPDATE financeiro_recebimento SET pix_aberto = NULL WHERE idfinanceiroRecebimento = ?",
                [vinculo.recebimento_id]);
        }
        if (estado === "revisao" && anterior !== "revisao") {
            console.warn("Cobrança Pix requer conferência:", tentativa.referencia, statusProvedor, detalheProvedor);
        }
        return estado;
    });
}

async function obterRegistro(referencia, idUsuario, admin) {
    const [[registro]] = await pool.query(
        "SELECT p.ordem_id, p.pagamento_id, p.end_to_end_id, p.estado, p.valor, p.confirmado_em, " +
        "r.mes_referencia, r.data_vencimento, u.nome AS aluno_nome " +
        "FROM financeiro_pix p JOIN financeiro_recebimento r ON r.idfinanceiroRecebimento = p.recebimento_id " +
        "JOIN aluno a ON a.idaluno = r.aluno_idaluno JOIN usuario_login u ON u.id_usuario = a.usuario_login_id " +
        "WHERE p.referencia = ? AND (p.confirmado_em IS NOT NULL OR (? AND p.estado = 'revisao')) " +
        "AND (? OR a.usuario_login_id = ?)",
        [referencia, admin, admin, idUsuario]
    );
    return registro;
}

module.exports = { obterTentativaDoAluno, conciliar, obterRegistro, REFERENCIA };
