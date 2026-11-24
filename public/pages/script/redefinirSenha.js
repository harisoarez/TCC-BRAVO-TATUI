const token = location.hash.slice(1);
const formulario = document.getElementById("formRedefinir");
const mensagem = document.getElementById("mensagem");
if (!/^[a-f0-9]{64}$/.test(token)) {
    formulario.hidden = true;
    mensagem.textContent = "Solicite um novo link pela página de login.";
} else {
    history.replaceState(null, "", location.pathname);
    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        const botao = formulario.querySelector("button");
        botao.disabled = true;
        try {
            const resposta = await fetch("/api/login/redefinir-senha", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token, novaSenha: document.getElementById("novaSenha").value,
                    confirmarSenha: document.getElementById("confirmarSenha").value
                })
            });
            const resultado = await resposta.json();
            mensagem.textContent = resultado.mensagem;
            if (resultado.sucesso) formulario.hidden = true;
        } catch {
            mensagem.textContent = "Não foi possível conectar. Tente novamente.";
        } finally {
            botao.disabled = false;
        }
    });
}
