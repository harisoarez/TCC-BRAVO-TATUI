const nodemailer = require("nodemailer");

function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

let transporte;

function erroConfiguracao(mensagem) {
    return Object.assign(new Error(mensagem), { code: "SMTP_CONFIG" });
}

function obterTransporte() {
    if (transporte) return transporte;

    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS;
    const from = (process.env.SMTP_FROM || user)?.trim();
    const modo = process.env.SMTP_SECURE;
    const port = Number(process.env.SMTP_PORT || (modo === "true" ? 465 : 587));
    const secure = modo ? modo === "true" : port === 465;
    const loopback = ["localhost", "127.0.0.1", "::1"].includes(host?.toLowerCase());
    const testeLocal = loopback && process.env.NODE_ENV !== "production";

    if (!host || !from || /[\r\n]/.test(from)) {
        throw erroConfiguracao("Configure SMTP_HOST e um remetente em SMTP_FROM ou SMTP_USER.");
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535 ||
        (modo && !["true", "false"].includes(modo))) {
        throw erroConfiguracao("Confira SMTP_PORT e SMTP_SECURE.");
    }
    if (Boolean(user) !== Boolean(pass) || (!testeLocal && !user)) {
        throw erroConfiguracao("Configure SMTP_USER e SMTP_PASS juntos.");
    }

    transporte = nodemailer.createTransport({
        host,
        port,
        secure,
        requireTLS: !secure && !testeLocal,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        ...(user ? { auth: { user, pass } } : {})
    }, { from });
    return transporte;
}

function verificarConexaoEmail() {
    return obterTransporte().verify();
}

async function enviarMensagem(destinatario, assunto, conteudo) {
    const resultado = await obterTransporte().sendMail({ to: destinatario, subject: assunto, ...conteudo });
    if (!resultado.accepted?.length) {
        throw Object.assign(new Error("O servidor SMTP recusou o destinatário."), { code: "SMTP_RECUSADO" });
    }
}

async function enviarEmailCadastrado(emailAluno, nomeAluno, senha) {
    const nomeLimpo = escapeHtml(nomeAluno);
    const emailLimpo = escapeHtml(emailAluno);
    const senhaLimpa = escapeHtml(senha);

    await enviarMensagem(emailAluno, "Acesso ao Instituto Bravo", {
        html: `
            <h2>Bem-vindo ao Instituto Bravo, ${nomeLimpo}!</h2>
            <p>Parabéns! Você agora é um aluno(a) do Instituto Bravo!</p>

            <p>Siga as instruções abaixo para fazer login:</p>

            <p>
                <strong>Email:</strong> ${emailLimpo}
                <br>
                <strong>Senha Temporária:</strong> ${senhaLimpa}
            </p>

            <p>Após o primeiro login, você será solicitado a alterar sua senha.</p>
        `
    });
}

async function enviarEmailRecuperacaoSenha(emailAluno, nomeAluno, link) {
    const nomeLimpo = escapeHtml(nomeAluno);
    const linkLimpo = escapeHtml(link);

    await enviarMensagem(emailAluno, "Recuperação de Senha - Instituto Bravo", {
        text: "Olá " + nomeAluno + ". Redefina sua senha: " + link + "\nO link vale por uma hora e só funciona uma vez.",
        html: `
            <h2>Recuperação de Senha - Instituto Bravo</h2>
            <p>Olá ${nomeLimpo},</p>
            <p>Recebemos uma solicitação para redefinir sua senha.</p>
            <p>O link expira em uma hora e só funciona uma vez.</p>
            <p><a href="${linkLimpo}">${escapeHtml(link)}</a></p>
            <p>Se você não solicitou a redefinição de senha, por favor ignore este e-mail.</p>
        `
    });
}

async function enviarEmailCadastroProfessor(emailProfessor, nomeProfessor, senha) {
    const nomeLimpo = escapeHtml(nomeProfessor);
    const emailLimpo = escapeHtml(emailProfessor);
    const senhaLimpa = escapeHtml(senha);

    await enviarMensagem(emailProfessor, "Acesso ao Instituto Bravo", {
        html: `
            <h2>Bem-vindo ao Instituto Bravo, ${nomeLimpo}!</h2>
            <p>Você agora faz parte do corpo docente do Instituto Bravo!</p>

            <p>Siga as instruções abaixo para fazer login:</p>

            <p>
                <strong>Email:</strong> ${emailLimpo}
                <br>
                <strong>Senha Temporária:</strong> ${senhaLimpa}
            </p>

            <p>Após o primeiro login, você será solicitado a alterar sua senha.</p>
        `
    });
}

module.exports = {
    verificarConexaoEmail,
    enviarEmailCadastrado,
    enviarEmailCadastroProfessor,
    enviarEmailRecuperacaoSenha
};