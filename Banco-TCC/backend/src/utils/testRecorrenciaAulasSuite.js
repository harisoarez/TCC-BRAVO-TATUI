const assert = require("assert");
const http = require("http");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");
const app = require("../../app");

const PORT = 3006;
let server;

function getToken(usuario) {
    const segredo = process.env.JWT_SECRET || "instituto-bravo-segredo-jwt-2026";
    return jwt.sign(usuario, segredo, { expiresIn: "2h" });
}

function requisicao(metodo, rota, corpo = null, token = null) {
    return new Promise((resolve, reject) => {
        const headers = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const req = http.request(
            {
                hostname: "localhost",
                port: PORT,
                path: rota,
                method: metodo,
                headers,
            },
            (res) => {
                let dados = "";
                res.on("data", (chunk) => (dados += chunk));
                res.on("end", () => {
                    try {
                        resolve({ status: res.statusCode, body: JSON.parse(dados) });
                    } catch (e) {
                        resolve({ status: res.statusCode, body: dados });
                    }
                });
            }
        );
        req.on("error", reject);
        if (corpo) req.write(JSON.stringify(corpo));
        req.end();
    });
}

async function rodarTestes() {
    console.log("Iniciando bateria de testes de Recorrência e Remarcação de Aulas...\n");

    server = app.listen(PORT);
    await new Promise((r) => setTimeout(r, 600));

    const adminUser = { id_usuario: 2, nome: "Admin Teste", tipo_usuario: "admin", email: "admin@bravo.com" };
    const adminToken = getToken(adminUser);

    try {
        // --- TESTE 1: Agendar aula avulsa (sem repetição) e aula experimental ---
        console.log("--- TESTE 1: Agendar aula avulsa e aula experimental ---");
        const resAvulsa = await requisicao("POST", "/api/aulas", {
            titulo: "Aula Avulsa Violino",
            instrumento: "Violino",
            professor_idprofessor: 1,
            sala: 1,
            data: "2026-11-20",
            hora: "10:00",
            tipo: "normal",
            observacoes: "Teste avulsa",
            repetir: false
        }, adminToken);

        assert.strictEqual(resAvulsa.status, 201, "Deveria criar aula avulsa com status 201");
        assert(resAvulsa.body.idAula, "Deveria retornar idAula");
        const idAvulsa = resAvulsa.body.idAula;

        // Aula Experimental
        const resExp = await requisicao("POST", "/api/aulas", {
            titulo: "Primeira Aula Teste Flauta",
            instrumento: "Flauta",
            professor_idprofessor: 1,
            sala: 3,
            data: "2026-11-22",
            hora: "11:00",
            tipo: "experimental",
            observacoes: "Aula experimental do aluno interessado",
            repetir: false
        }, adminToken);

        assert.strictEqual(resExp.status, 201, "Deveria criar aula experimental");
        const idExp = resExp.body.idAula;

        const [linhasExp] = await pool.query("SELECT * FROM aula WHERE idaula = ?", [idExp]);
        assert.strictEqual(linhasExp[0].status, "experimental", "Status deve ser gravado como experimental");
        console.log("✓ Aula experimental criada com status 'experimental' com sucesso!");

        // --- TESTE 2: Agendar aula semanal com repetição por 6 meses ---
        console.log("\n--- TESTE 2: Agendar aula semanal com repetição por 6 meses ---");
        const resRecorrente = await requisicao("POST", "/api/aulas", {
            titulo: "Aula Recorrente Semanal Piano",
            instrumento: "Piano",
            professor_idprofessor: 1,
            sala: 2,
            data: "2026-11-13",
            hora: "14:00",
            tipo: "normal",
            observacoes: "Módulo semestral",
            repetir: true,
            recorrencia_frequencia: "semanal",
            recorrencia_meses: 6
        }, adminToken);

        assert.strictEqual(resRecorrente.status, 201);
        assert(resRecorrente.body.recorrencia_id, "Deveria retornar recorrencia_id");
        const recId = resRecorrente.body.recorrencia_id;

        const [linhasRec] = await pool.query(
            "SELECT idaula, DATE_FORMAT(data_aula, '%Y-%m-%d') as data, DATE_FORMAT(data_aula, '%H:%i') as hora, recorrencia_id FROM aula WHERE recorrencia_id = ? ORDER BY data_aula ASC",
            [recId]
        );

        assert(linhasRec.length >= 25, `Deveria ter gerado pelo menos 25 semanas, gerou ${linhasRec.length}`);
        assert.strictEqual(linhasRec[0].data, "2026-11-13");
        assert.strictEqual(linhasRec[1].data, "2026-11-20");
        assert.strictEqual(linhasRec[2].data, "2026-11-27");
        assert.strictEqual(linhasRec[3].data, "2026-12-04", "Deveria estar no mês seguinte (dezembro)");
        console.log(`✓ Aula recorrente gerou ${linhasRec.length} ocorrências abrangendo novembro e os meses seguintes!`);

        // --- TESTE 3: Remarcar aula pontual (somente aquela semana/mês) ---
        console.log("\n--- TESTE 3: Remarcar aula pontual (afeta estritamente apenas a semana selecionada) ---");
        const segundaAula = linhasRec[1]; // 2026-11-20 14:00
        const idParaRemarcar = segundaAula.idaula;

        const resRemarcar = await requisicao("PUT", `/api/aulas/${idParaRemarcar}`, {
            titulo: "Aula Recorrente Piano (Remarcada)",
            instrumento: "Piano",
            professor_idprofessor: 1,
            sala: 3,
            data: "2026-11-21", // Mudou de 20 para 21
            hora: "16:30",      // Mudou de 14:00 para 16:30
            tipo: "reposicao",
            observacoes: "Remarcada pontualmente para sábado"
        }, adminToken);

        assert.strictEqual(resRemarcar.status, 200);

        // Verifica a aula remarcada
        const [aulaRemarcada] = await pool.query(
            "SELECT idaula, DATE_FORMAT(data_aula, '%Y-%m-%d') as data, DATE_FORMAT(data_aula, '%H:%i') as hora, sala, status FROM aula WHERE idaula = ?",
            [idParaRemarcar]
        );
        assert.strictEqual(aulaRemarcada[0].data, "2026-11-21");
        assert.strictEqual(aulaRemarcada[0].hora, "16:30");
        assert.strictEqual(aulaRemarcada[0].sala, 3);
        assert.strictEqual(aulaRemarcada[0].status, "reposicao");

        // Verifica que as demais semanas permaneceram INALTERADAS
        const primeiraAula = linhasRec[0];
        const terceiraAula = linhasRec[2];

        const [checaPrimeira] = await pool.query(
            "SELECT DATE_FORMAT(data_aula, '%Y-%m-%d') as data, DATE_FORMAT(data_aula, '%H:%i') as hora, sala FROM aula WHERE idaula = ?",
            [primeiraAula.idaula]
        );
        assert.strictEqual(checaPrimeira[0].data, "2026-11-13");
        assert.strictEqual(checaPrimeira[0].hora, "14:00");
        assert.strictEqual(checaPrimeira[0].sala, 2);

        const [checaTerceira] = await pool.query(
            "SELECT DATE_FORMAT(data_aula, '%Y-%m-%d') as data, DATE_FORMAT(data_aula, '%H:%i') as hora, sala FROM aula WHERE idaula = ?",
            [terceiraAula.idaula]
        );
        assert.strictEqual(checaTerceira[0].data, "2026-11-27");
        assert.strictEqual(checaTerceira[0].hora, "14:00");
        assert.strictEqual(checaTerceira[0].sala, 2);
        console.log("✓ Remarcação pontual alterou com sucesso SOMENTE a aula da semana escolhida, mantendo todas as outras intactas!");

        // --- TESTE 4: Exclusão com escopo 'individual' ---
        console.log("\n--- TESTE 4: Exclusão de apenas uma aula específica (escopo individual) ---");
        const resDelIndividual = await requisicao("DELETE", `/api/aulas/${idParaRemarcar}?escopo=individual`, null, adminToken);
        assert.strictEqual(resDelIndividual.status, 200);

        const [checaExcluida] = await pool.query("SELECT * FROM aula WHERE idaula = ?", [idParaRemarcar]);
        assert.strictEqual(checaExcluida.length, 0, "A aula remarcada deve ter sido excluída");

        const [linhasRestantes] = await pool.query("SELECT COUNT(*) as total FROM aula WHERE recorrencia_id = ?", [recId]);
        assert.strictEqual(linhasRestantes[0].total, linhasRec.length - 1, "Todas as demais aulas da série devem permanecer vivas");
        console.log("✓ Exclusão pontual removeu apenas a aula selecionada!");

        // --- TESTE 5: Exclusão com escopo 'seguintes' (apaga esta e todas dos meses seguintes) ---
        console.log("\n--- TESTE 5: Exclusão da aula e de todas as repetições dos meses seguintes (escopo seguintes) ---");
        // Vamos pegar a aula de dezembro (linhasRec[3])
        const aulaDezembro = linhasRec[3];
        const resDelSeguintes = await requisicao("DELETE", `/api/aulas/${aulaDezembro.idaula}?escopo=seguintes`, null, adminToken);
        assert.strictEqual(resDelSeguintes.status, 200);

        // Verifica que a aula de dezembro e as posteriores foram apagadas
        const [aulasAposDez] = await pool.query(
            "SELECT idaula, DATE_FORMAT(data_aula, '%Y-%m-%d') as data FROM aula WHERE recorrencia_id = ? AND data_aula >= '2026-12-04'",
            [recId]
        );
        assert.strictEqual(aulasAposDez.length, 0, "Todas as aulas de dezembro em diante devem ter sido apagadas");

        // Verifica que a aula anterior (novembro, linhasRec[0]) ainda existe no histórico
        const [aulasAnteriores] = await pool.query(
            "SELECT idaula, DATE_FORMAT(data_aula, '%Y-%m-%d') as data FROM aula WHERE recorrencia_id = ? AND data_aula < '2026-12-04'",
            [recId]
        );
        assert(aulasAnteriores.length >= 1, "Aulas anteriores a dezembro devem continuar no banco");
        console.log("✓ Exclusão da série apagou com sucesso a aula e todas as repetições dos meses seguintes, preservando o histórico!");

        // Limpeza final de teste
        await pool.query("DELETE FROM aula WHERE idaula = ?", [idAvulsa]);
        await pool.query("DELETE FROM aula WHERE idaula = ?", [idExp]);
        await pool.query("DELETE FROM aula WHERE recorrencia_id = ?", [recId]);

        console.log("\n=======================================================");
        console.log("TODOS OS TESTES DE RECORRÊNCIA E REMARCAÇÃO PASSARAM COM 100% DE SUCESSO!");
        console.log("=======================================================");
    } finally {
        if (server) server.close();
        await pool.end();
        process.exit(0);
    }
}

rodarTestes().catch(err => {
    console.error("ERRO NO TESTE:", err);
    if (server) server.close();
    process.exit(1);
});
