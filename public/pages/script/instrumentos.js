(function () {
    const cards = document.getElementById("cards");
    const mensagem = document.getElementById("estadoInstrumentos");
    if (!cards || !mensagem) return;

    function criarCard(instrumento) {
        const card = document.createElement("a");
        card.className = "card";
        card.href = "/site/instSelecionado.html?id=" + encodeURIComponent(instrumento.id_instrumento);
        card.innerHTML = '<div class="imagem"><img alt="" loading="lazy"></div>' +
            '<div class="conteudo"><div class="conteudo-topo"><h3 class="card-titulo"></h3>' +
            '<span class="card-subtitulo"></span></div><div class="card-link">' +
            '<span>Ver detalhes</span><span class="seta-link" aria-hidden="true">→</span></div></div>';

        card.querySelector("h3").textContent = instrumento.nome;
        card.querySelector(".card-subtitulo").textContent = instrumento.categoria || "Aulas de música";

        const imagem = card.querySelector("img");
        const padrao = "/images/exemplo_bravo.jpg";
        imagem.addEventListener("error", () => { imagem.src = padrao; }, { once: true });
        try {
            const url = new URL(instrumento.imagem_url || padrao, location.href);
            imagem.src = url.origin === location.origin || url.protocol === "https:" ? url.href : padrao;
        } catch {
            imagem.src = padrao;
        }
        return card;
    }

    async function carregarInstrumentos() {
        try {
            const resposta = await fetch("/api/instrumentos?ativo=1&aulas=1");
            const dados = await resposta.json();
            if (!resposta.ok || !dados.sucesso || !Array.isArray(dados.dados)) {
                throw new Error("Catálogo indisponível.");
            }
            cards.replaceChildren(...dados.dados.map(criarCard));
            mensagem.textContent = dados.dados.length ? "" : "Nenhum instrumento disponível para aulas.";
        } catch {
            mensagem.textContent = "Não foi possível carregar os instrumentos. Recarregue a página para tentar novamente.";
        }
    }

    carregarInstrumentos();
})();
