(() => {
    const painel = document.querySelector("[data-mensalidade-pix]");
    if (!painel) return;

    const id = painel.dataset.mensalidadePix;
    const consulta = painel.querySelector("[data-pix-consulta]");
    const gerar = painel.querySelector("[data-pix-gerar]");
    const status = painel.querySelector("[role=status]");
    const instrucoes = painel.querySelector("[data-pix-instrucoes]");
    const imagem = painel.querySelector("img");
    const link = painel.querySelector("a");
    const codigo = painel.querySelector("textarea");
    const copiar = painel.querySelector("[data-pix-copiar]");
    const rota = "/paginas/matricula/pix/" + encodeURIComponent(id);
    let timer;
    let carregando = false;

    function exibirInstrucoes(pix) {
        const src = pix.imagem ? "data:image/png;base64," + pix.imagem : "";
        if ((imagem.getAttribute("src") || "") !== src) {
            if (src) imagem.src = src;
            else imagem.removeAttribute("src");
        }
        if (pix.link) link.href = pix.link;
        else link.removeAttribute("href");
        imagem.hidden = !pix.imagem;
        link.hidden = !pix.link;
        if (codigo.value !== (pix.codigo || "")) codigo.value = pix.codigo || "";
        codigo.parentElement.hidden = !pix.codigo;
        copiar.hidden = !pix.codigo;
        instrucoes.hidden = !pix.imagem && !pix.link && !pix.codigo;
    }

    async function atualizar(criar = false) {
        if (carregando) return;
        carregando = true;
        clearTimeout(timer);
        gerar.disabled = consulta.disabled = true;
        status.textContent = criar ? "Preparando a cobrança Pix…" : "Consultando pagamento…";

        try {
            const resposta = await fetch(rota + (criar ? "" : "/consultar"), {
                method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
            });
            const pix = resposta.headers.get("content-type")?.includes("application/json") ? await resposta.json() : {};
            if (!resposta.ok) throw new Error(pix.mensagem || "Não foi possível consultar. Atualize a página e tente novamente.");
            if (pix.estado === "pago") {
                window.location.reload();
                return;
            }

            const aguardando = pix.estado === "aguardando";
            exibirInstrucoes(aguardando ? pix : {});
            gerar.hidden = !["disponivel", "encerrado", "criando"].includes(pix.estado);
            consulta.hidden = !aguardando;
            status.textContent = {
                aguardando: instrucoes.hidden ? "A cobrança está sendo processada pelo Mercado Pago."
                    : "Aguardando a confirmação do Mercado Pago.",
                encerrado: "A cobrança foi encerrada sem confirmação. Você pode gerar um novo Pix.",
                disponivel: "Gere um Pix para pagar esta mensalidade.",
                criando: "A cobrança ainda está sendo preparada. Clique em Pagar com Pix para continuar.",
                revisao: "O pagamento precisa de conferência. Entre em contato com a secretaria.",
            }[pix.estado] || "";
            if (aguardando) timer = setTimeout(atualizar, 15000);
        } catch (erro) {
            status.textContent = erro.message;
            if (criar) gerar.hidden = false;
            else if (!consulta.hidden) timer = setTimeout(atualizar, 30000);
        } finally {
            carregando = false;
            gerar.disabled = consulta.disabled = false;
        }
    }

    gerar.addEventListener("click", () => atualizar(true));
    consulta.addEventListener("click", () => atualizar());
    copiar.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(codigo.value);
            status.textContent = "Código Pix copiado.";
        } catch {
            codigo.focus();
            codigo.select();
            status.textContent = "Selecione e copie o código Pix.";
        }
    });
    if (painel.dataset.pixAberto === "true") atualizar();
})();
