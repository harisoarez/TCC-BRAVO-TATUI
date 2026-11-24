const session = require("express-session");
const pool = require("./database");

const OITO_HORAS = 8 * 60 * 60 * 1000;

class SessaoMysql extends session.Store {
    constructor() {
        super();
        this.limpeza = setInterval(() => {
            pool.query("DELETE FROM sessao_web WHERE expira_em <= ?", [Date.now()])
                .catch(erro => console.error("Falha ao limpar sessões expiradas:", erro.code));
        }, 15 * 60 * 1000);
        this.limpeza.unref();
    }

    buscarValidade(sessao) {
        const expira = Date.parse(sessao.cookie?.expires);
        return Number.isFinite(expira) ? expira : Date.now() + OITO_HORAS;
    }

    get(id, callback) {
        pool.query("SELECT dados FROM sessao_web WHERE id = ? AND expira_em > ?", [id, Date.now()])
            .then(([[linha]]) => linha ? JSON.parse(linha.dados) : null)
            .then(dados => callback(null, dados), callback);
    }

    set(id, sessao, callback) {
        const prazo = this.buscarValidade(sessao);
        pool.query("INSERT INTO sessao_web (id, dados, expira_em) VALUES (?, ?, ?) " +
            "ON DUPLICATE KEY UPDATE dados = VALUES(dados), expira_em = VALUES(expira_em)",
        [id, JSON.stringify(sessao), prazo]).then(() => callback(), callback);
    }

    touch(id, sessao, callback) {
        pool.query("UPDATE sessao_web SET expira_em = ? WHERE id = ?", [this.buscarValidade(sessao), id])
            .then(() => callback(), callback);
    }

    destroy(id, callback) {
        pool.query("DELETE FROM sessao_web WHERE id = ?", [id]).then(() => callback(), callback);
    }
}

module.exports = { SessaoMysql, OITO_HORAS };
