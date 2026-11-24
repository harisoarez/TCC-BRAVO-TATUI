const { removerUpload } = require("../config/multerUpload");
const dashboardModel = require("../models/dashboardModel");
const mercadoPago = require("../services/mercadoPago");

async function paginaMatricula(req, res) {
    const usuario = req.session?.usuario;

    if (!usuario) {
        return res.redirect("/site/login.html");
    }

    const matriculaDados = await dashboardModel.obterMatriculaAluno(usuario.id_usuario);
    const pix = mercadoPago.configuracao();

    res.render("matricula/index", {
        titulo: "Minha Matrícula & Mensalidades",
        usuario,
        matricula: matriculaDados,
        chavePix: process.env.BRAVO_PIX_KEY || "",
        pixDisponivel: Boolean(pix),
        pixTeste: Boolean(pix?.teste),
    });
}

async function enviarComprovante(req, res) {
    let anexado = false;
    try {
        const usuario = req.session?.usuario;
        if (!usuario) {
            return res.status(401).json({ sucesso: false, mensagem: "Usuário não autenticado." });
        }

        const { idRecebimento } = req.body;
        if (!idRecebimento) {
            return res.status(400).json({ sucesso: false, mensagem: "ID do recebimento é obrigatório." });
        }

        if (!req.file) {
            return res.status(400).json({ sucesso: false, mensagem: "Selecione o arquivo do comprovante para enviar." });
        }

        const comprovanteUrl = `/uploads/comprovantes/${req.file.filename}`;
        const sucesso = await dashboardModel.enviarComprovanteAluno(idRecebimento, comprovanteUrl, usuario.id_usuario);

        if (sucesso) {
            anexado = true;
            return res.json({
                sucesso: true,
                mensagem: "Comprovante enviado com sucesso! Nossa equipe administrativa irá validar seu pagamento em breve.",
                comprovanteUrl,
            });
        } else {
            return res.status(403).json({ sucesso: false, mensagem: "Cobrança não encontrada ou você não tem permissão para anexar comprovante nesta mensalidade." });
        }
    } catch (err) {
        console.error("Erro ao enviar comprovante do aluno:", err);
        return res.status(500).json({ sucesso: false, mensagem: "Erro no servidor ao enviar comprovante." });
    } finally {
        if (!anexado) await removerUpload(req.file);
    }
}

module.exports = {
    paginaMatricula,
    enviarComprovante,
};
