require("../config/ambiente");
const { verificarConexaoEmail } = require("../services/emailService");

async function verificar() {
    try {
        await verificarConexaoEmail();
        console.log("Conexão SMTP validada. A confirmação de entrega é feita com um e-mail de teste.");
    } catch (erro) {
        const mensagens = {
            EAUTH: "O provedor recusou a autenticação SMTP.",
            ESOCKET: "Não foi possível abrir a conexão SMTP. Confira host, porta e TLS.",
            ETIMEDOUT: "O servidor SMTP não respondeu a tempo.",
            ETLS: "O servidor não completou a negociação TLS.",
            EDNS: "Não foi possível encontrar o servidor SMTP."
        };
        console.error(erro.code === "SMTP_CONFIG" ? erro.message :
            mensagens[erro.code] || "Falha na verificação SMTP (" + (erro.code || "erro desconhecido") + ").");
        process.exitCode = 1;
    }
}

verificar();
