const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dataBravo, dataValida, mesBravo } = require("../src/utils/datasBravo");

test("datas da escola e validação de calendário", () => {
    assert.equal(dataBravo(new Date("2026-12-01T01:00:00Z")), "2026-11-30");
    assert.equal(dataValida("2028-02-29"), true);
    assert.equal(dataValida("2026-02-29"), false);
    assert.equal(mesBravo(-1).fim, mesBravo().inicio);
    assert.equal(mesBravo().fim, mesBravo(1).inicio);
});

test("recorrência mensal preserva o último dia possível do mês", () => {
    const { gerarDatasRecorrentes } = require("../src/controllers/aulaController");
    assert.deepEqual(gerarDatasRecorrentes("2028-01-31", "10:00", "mensal", 2), ["2028-01-31", "2028-02-29", "2028-03-31"]);
});
