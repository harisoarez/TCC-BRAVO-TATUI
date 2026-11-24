const net = require("node:net");
const { once } = require("node:events");

async function iniciarSmtpDeTeste() {
    const entregas = [];
    const servidor = net.createServer(socket => {
        socket.setEncoding("utf8");
        socket.setTimeout(10000, () => socket.destroy());
        socket.on("error", () => {});

        let buffer = "";
        let destinatario = "";
        let remetente = "";
        let mensagem = null;

        function responder(texto) {
            socket.write(texto + "\r\n");
        }

        responder("220 bravo.test SMTP");
        socket.on("data", dados => {
            buffer += dados;
            let fim;
            while ((fim = buffer.indexOf("\r\n")) !== -1) {
                const linha = buffer.slice(0, fim);
                buffer = buffer.slice(fim + 2);

                if (mensagem !== null) {
                    if (linha === ".") {
                        entregas.push({ destinatario, remetente, conteudo: mensagem.join("\r\n") });
                        mensagem = null;
                        responder("250 Mensagem recebida");
                    } else {
                        mensagem.push(linha.startsWith("..") ? linha.slice(1) : linha);
                    }
                } else if (/^(EHLO|HELO) /i.test(linha)) {
                    responder("250 bravo.test");
                } else if (/^MAIL FROM:/i.test(linha)) {
                    remetente = linha.match(/<([^>]+)>/)?.[1] || "";
                    responder("250 OK");
                } else if (/^RCPT TO:/i.test(linha)) {
                    destinatario = linha.match(/<([^>]+)>/)?.[1] || "";
                    responder("250 OK");
                } else if (linha === "DATA") {
                    mensagem = [];
                    responder("354 Envie a mensagem");
                } else if (linha === "QUIT") {
                    socket.end("221 Bye\r\n");
                } else {
                    responder("502 Comando indisponível");
                }
            }
        });
    });
    servidor.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    return {
        port: servidor.address().port,
        entregas,
        fechar: () => new Promise(resolve => servidor.close(resolve))
    };
}

module.exports = iniciarSmtpDeTeste;
