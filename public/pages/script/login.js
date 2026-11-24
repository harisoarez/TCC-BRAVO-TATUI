

function exibirFeedback(mensagem, tipo = "erro") {
    const feedback = document.getElementById("mensagemFeedback");
    feedback.textContent = mensagem;
    feedback.className = `mensagem-feedback ${tipo}`;
}

function abrirPrimeiroAcesso() {
    document.getElementById("modalPrimeiroAcesso").classList.remove("oculto");
    document.getElementById("novaSenha").focus();
}

if (new URLSearchParams(location.search).get("primeiro-acesso") === "1") {
    fetch("/api/sessao")
        .then(resposta => resposta.ok ? resposta.json() : null)
        .then(dados => {
            if (dados?.usuario?.primeiroAcesso) abrirPrimeiroAcesso();
        })
        .catch(() => {});
}

document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;
    const btn = document.getElementById("btnSubmitLogin");

    btn.disabled = true;
    btn.textContent = "Entrando...";

    try {
        const resposta = await fetch(`/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, senha }),
        });

        const dados = await resposta.json();

        if (dados.sucesso) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("usuario");
            sessionStorage.clear();

            const usuarioFormatado = {
                ...dados.usuario,
                id: dados.usuario.id_usuario,
                id_usuario: dados.usuario.id_usuario,
                tipo: dados.usuario.tipo_usuario || dados.usuario.tipo,
                tipo_usuario: dados.usuario.tipo_usuario || dados.usuario.tipo,
            };

            localStorage.setItem("usuario", JSON.stringify(usuarioFormatado));

            if (dados.usuario.primeiroAcesso) {
                abrirPrimeiroAcesso();
            } else {
                exibirFeedback("Login realizado com sucesso! Redirecionando...", "sucesso");
                setTimeout(() => {
                    window.location.href = "./calendario.html";
                }, 1000);
            }
        } else {
            exibirFeedback(dados.mensagem || "Credenciais inválidas.");
        }
    } catch (erro) {
        exibirFeedback("Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
    } finally {
        btn.disabled = false;
        btn.textContent = "Entrar";
    }
});

document.getElementById("formPrimeiroAcesso").addEventListener("submit", async (e) => {
    e.preventDefault();

    const novaSenha = document.getElementById("novaSenha").value;
    const confirmarSenha = document.getElementById("confirmarSenha").value;

    if (novaSenha.length < 8 || novaSenha.length > 20) {
        alert("A nova senha deve ter no mínimo 8 e no máximo 20 caracteres.");
        return;
    }

    if (novaSenha !== confirmarSenha) {
        alert("As senhas informadas não coincidem.");
        return;
    }

    try {
        const resp = await fetch(`/api/login/primeiro-acesso`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ novaSenha, confirmarSenha }),
        });

        const dados = await resp.json();

        if (dados.sucesso) {
            alert("Senha alterada com sucesso! Você será redirecionado para o calendário.");
            window.location.href = "./calendario.html";
        } else {
            alert(dados.mensagem || "Erro ao alterar senha.");
        }
    } catch (e) {
        alert("Erro ao comunicar com o servidor.");
    }
});

function abrirRecuperarSenha(e) {
    e.preventDefault();
    document.getElementById("modalRecuperar").classList.remove("oculto");
}

function fecharModalRecuperar() {
    document.getElementById("modalRecuperar").classList.add("oculto");
}

document.getElementById("formRecuperar").addEventListener("submit", async evento => {
    evento.preventDefault();
    const botao = evento.currentTarget.querySelector('button[type="submit"]');
    if (botao.disabled) return;

    const email = document.getElementById("emailRecuperar").value.trim();
    botao.disabled = true;
    try {
        const resposta = await fetch("/api/login/recuperar-senha", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });
        const dados = await resposta.json();
        if (!resposta.ok || !dados.sucesso) {
            alert(dados.mensagem || "Não foi possível solicitar a recuperação.");
            return;
        }
        alert(dados.mensagem || "Se o e-mail estiver cadastrado, você receberá instruções.");
        fecharModalRecuperar();
    } catch {
        alert("Erro ao solicitar recuperação de senha.");
    } finally {
        botao.disabled = false;
    }
});
