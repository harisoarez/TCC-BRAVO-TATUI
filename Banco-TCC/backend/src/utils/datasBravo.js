const fuso = "America/Sao_Paulo";

function dataBravo(data = new Date()) {
    const valores = new Intl.DateTimeFormat("pt-BR", {
        timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(data);
    const { year, month, day } = Object.fromEntries(valores.map(item => [item.type, item.value]));
    return year + "-" + month + "-" + day;
}

function mesBravo(deslocamento = 0) {
    const [ano, mes] = dataBravo().split("-").map(Number);
    const data = new Date(Date.UTC(ano, mes - 1 + deslocamento, 1));
    const inicio = data.toISOString().slice(0, 10);
    const rotulo = data.toLocaleDateString("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });
    data.setUTCMonth(data.getUTCMonth() + 1);
    return { inicio, fim: data.toISOString().slice(0, 10), referencia: inicio.slice(5, 7) + "/" + inicio.slice(0, 4), rotulo };
}

function dataValida(valor) {
    if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
    const data = new Date(valor + "T00:00:00Z");
    return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

module.exports = { dataBravo, mesBravo, dataValida };
