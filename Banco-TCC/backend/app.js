const express = require("express");
const cors = require("cors");
const session = require("express-session");
const path = require("path");
const helmet = require("helmet");
const { sessionSecret } = require("./src/config/ambiente");
const demoLocal = require.main === module && process.env.BRAVO_DEMO_LOCAL === "true";
if (demoLocal) {
    const hostBanco = process.env.DB_HOST || "127.0.0.1";
    if (process.env.NODE_ENV === "production" || !["127.0.0.1", "localhost", "::1"].includes(hostBanco) || process.env.DB_SOCKET) {
        throw new Error("npm run local exige um banco TCP neste computador e um ambiente fora de produção.");
    }
    if (!process.env.DB_NAME?.endsWith("_demo")) process.env.DB_NAME = "instituto_bravo_demo";
    process.env.MIGRATE_LEGACY_RECEIPTS = "false";
}
const pool = require("./src/config/database");
const { SessaoMysql, OITO_HORAS } = require("./src/config/sessaoMysql");
const autoInicializarBanco = require("./src/config/databaseAutoInit");

const app = express();
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

app.use(
    helmet({
        contentSecurityPolicy: false, // Permite scripts do Chart.js e templates EJS inline
        crossOriginEmbedderPolicy: false,
    })
);

if (process.env.CORS_ORIGIN) app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.post("/api/webhooks/mercado-pago", require("./src/controllers/pixController").receberNotificacao);

app.use(
    session({
        secret: sessionSecret,
        store: new SessaoMysql(),
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            maxAge: OITO_HORAS,
            secure: process.env.NODE_ENV === "production",
        },
    })
);

app.use((req, res, next) => {
    res.locals.usuario = req.session?.usuario || null;
    next();
});

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "src/views"));

const { autenticar } = require("./src/middleware/authMiddleware");
const { ehAdmin } = require("./src/utils/admin");
const { DIRETORIO, NOME_VALIDO, URL_PREFIXO } = require("./src/config/multerUpload");

app.get("/uploads/comprovantes/:arquivo", autenticar(), async (req, res, next) => {
    const nome = req.params.arquivo;
    if (!NOME_VALIDO.test(nome)) return res.sendStatus(404);
    try {
        const [anexos] = await pool.query(
            "SELECT a.usuario_login_id FROM financeiro_recebimento r JOIN aluno a ON a.idaluno = r.aluno_idaluno " +
            "WHERE BINARY r.comprovante_url = ?",
            [URL_PREFIXO + nome]
        );
        if (!anexos.length) return res.sendStatus(404);
        if (!ehAdmin(req.user) && !anexos.some(anexo => anexo.usuario_login_id === req.user.id_usuario)) {
            return res.sendStatus(403);
        }
        res.set("Cache-Control", "private, no-store");
        return res.download(path.join(DIRETORIO, nome), nome, erro => { if (erro) next(erro); });
    } catch (erro) {
        return next(erro);
    }
});

const verificarSessao = require("./src/middleware/verificarSessao");

app.get(["/teste-restrito", "/site/acesso-restrito"], (req, res) => {
    const { gerarHtmlAcessoRestrito } = require("./src/utils/renderAcessoRestrito");
    const recurso = req.query.recurso;
    const ehCalendario = recurso === "calendario";
    return res.status(401).send(
        gerarHtmlAcessoRestrito({
            titulo: "Acesso Restrito",
            subtitulo: "Identificação Necessária",
            mensagem: ehCalendario
                ? "O Calendário Acadêmico e a grade de aulas do Instituto Musical Bravo Tatuí são de acesso exclusivo para alunos, professores e administradores cadastrados. Por favor, faça login para continuar."
                : "Para acessar este recurso ou painel administrativo do Instituto Musical Bravo Tatuí, é necessário efetuar login no sistema.",
            urlLogin: "/site/login.html",
            urlInicio: "/site/index.html",
        })
    );
});

app.get(["/calendario", "/site/calendario.html", "/calendario.html", "/html/calendario.html", "/public/pages/html/calendario.html"], verificarSessao, (req, res) => {
    res.sendFile(path.join(__dirname, "../../public/pages/html/calendario.html"));
});

for (const pasta of ["css", "img", "uploads/perfis", "uploads/cardapio", "uploads/instrumentos", "uploads/orquestra"]) {
    app.use("/" + pasta, express.static(path.join(__dirname, "src/public", pasta)));
}

app.get("/vendor/chart.umd.js", (req, res) => {
    res.sendFile(path.join(path.dirname(require.resolve("chart.js")), "chart.umd.js"));
});

const paginasPublicas = path.join(__dirname, "../../public/pages");
for (const pasta of ["css", "script", "images", "documentos", "fonts", "assets"]) {
    app.use("/" + pasta, express.static(path.join(paginasPublicas, pasta)));
    app.use("/site/" + pasta, express.static(path.join(paginasPublicas, pasta)));
}
for (const pagina of ["index", "login", "cardapio", "instrumentos", "instSelecionado", "orquestra", "formacoes", "formacaoSelecionada"]) {
    app.get(["/site/" + pagina + ".html", "/html/" + pagina + ".html", "/" + pagina + ".html"],
        (req, res) => res.sendFile(path.join(paginasPublicas, "html", pagina + ".html")));
}

app.get("/", (req, res) => {
    res.redirect("/site/index.html");
});
app.get("/recuperar-senha", (req, res) => {
    res.set("Cache-Control", "no-store").sendFile(path.join(__dirname, "../../public/pages/html/redefinirSenha.html"));
});
app.get("/login", (req, res) => {
    res.redirect("/site/login.html");
});
app.get("/cardapio", (req, res) => {
    res.redirect("/site/cardapio.html");
});
app.get("/orquestra", (req, res) => {
    res.redirect("/site/orquestra.html");
});
app.get(["/instrumentos", "/aulas"], (req, res) => {
    res.redirect("/site/instrumentos.html");
});
app.get(["/formacoes", "/site/formacoes"], (req, res) => {
    res.redirect("/site/formacoes.html");
});
app.get(["/playlist", "/playlist.pdf", "/site/playlist", "/site/playlist.pdf"], (req, res) => {
    res.sendFile(path.join(__dirname, "../../public/pages/documentos/Playlist_Bravo_Tatui_2026.pdf"));
});
app.get("/logout", (req, res) => {
    res.redirect("/site/login.html");
});

const loginRoutes = require("./src/routes/loginRoutes");
app.use("/api", loginRoutes);

const usuarioRoutes = require("./src/routes/usuarioRoutes");
app.use("/api/usuarios", usuarioRoutes);

const alunosRoutes = require("./src/routes/alunosRoutes");
app.use("/api/alunos", alunosRoutes);

const professoresRoutes = require("./src/routes/professoresRoutes");
app.use("/api/professores", professoresRoutes);

const aulaRoutes = require("./src/routes/aulaRoutes");
app.use("/api/aulas", aulaRoutes);

const financeiroRoutes = require("./src/routes/financeiroRoutes");
app.use("/api/financeiro", financeiroRoutes);

const responsavelRoutes = require("./src/routes/responsavelRoutes");
app.use("/api/responsaveis", responsavelRoutes);

const dashboardRoutes = require("./src/routes/dashboardRoutes");
app.use("/api/dashboard", dashboardRoutes);

const cardapioRoutes = require("./src/routes/cardapioRoutes");
app.use("/api/cardapio", cardapioRoutes);

const instrumentoRoutes = require("./src/routes/instrumentoRoutes");
app.use("/api/instrumentos", instrumentoRoutes);

const orquestraRoutes = require("./src/routes/orquestraRoutes");
app.use("/api/orquestra", orquestraRoutes);

const professorRoutes = require("./src/routes/professorRoutes"); 
app.use("/paginas/professores", professorRoutes);

const paginaAulaRoutes = require("./src/routes/paginaAulaRoutes");
app.use("/paginas/aulas", paginaAulaRoutes);

const paginaDashboardRoutes = require("./src/routes/paginaDashboardRoutes");
app.use("/paginas/dashboard", paginaDashboardRoutes);

const paginaUsuarioRoutes = require("./src/routes/paginaUsuarioRoutes");
app.use("/paginas/usuarios", paginaUsuarioRoutes);

const paginaMatriculaRoutes = require("./src/routes/paginaMatriculaRoutes");
app.use("/paginas/matricula", paginaMatriculaRoutes);

const paginaCardapioRoutes = require("./src/routes/paginaCardapioRoutes");
app.use("/paginas/cardapio", paginaCardapioRoutes);

const paginaInstrumentoRoutes = require("./src/routes/paginaInstrumentoRoutes");
app.use("/paginas/instrumentos", paginaInstrumentoRoutes);

const paginaOrquestraRoutes = require("./src/routes/paginaOrquestraRoutes");
app.use("/paginas/orquestra", paginaOrquestraRoutes);

app.get("/api", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ sucesso: true, mensagem: "API Instituto Bravo conectada." });
    } catch {
        res.status(503).json({ sucesso: false, mensagem: "Banco de dados indisponível." });
    }
});

app.use((req, res) => {
    res.status(404).json({
        sucesso: false,
        mensagem: "Rota não encontrada.",
    });
});

app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    console.error("Erro interno:", erro.code || erro.message);
    const mensagem = process.env.NODE_ENV === "production"
        ? "Erro interno do servidor."
        : (erro.message || "Erro interno do servidor.");
    res.status(erro.status || 500).json({
        sucesso: false,
        mensagem,
    });
});

const PORTA = process.env.PORT || 3000;
if (require.main === module) {
    const preparar = demoLocal
        ? require("./src/utils/seed").popularDemo(undefined, {
            senhasLocais: {
                owner: process.env.BRAVO_DEMO_OWNER_PASSWORD,
                aluno: process.env.BRAVO_DEMO_ALUNO_PASSWORD,
            },
        })
        : autoInicializarBanco();
    preparar.then(() => {
        if (demoLocal) console.log("Contas de demonstração prontas em " + process.env.DB_NAME);
        const aoIniciar = () => console.log("Servidor pronto na porta " + PORTA);
        if (demoLocal) app.listen(PORTA, "127.0.0.1", aoIniciar);
        else app.listen(PORTA, aoIniciar);
    }).catch(erro => {
        console.error("Falha ao preparar o banco:", erro.code || erro.message);
        process.exitCode = 1;
        return pool.end();
    });
}

module.exports = app;
