const painelGrafico = document.querySelector("[data-grafico]");
if (painelGrafico) iniciarGrafico(painelGrafico);

function iniciarGrafico(painel) {
    const dados = JSON.parse(painel.dataset.grafico);
    const canvas = painel.querySelector("canvas");
    const titulo = painel.querySelector("#graficoTitulo");
    const subtitulo = painel.querySelector("#graficoSubtitulo");
    const legenda = painel.querySelector("#boxLegendaSombrinha");
    const detalheLegenda = painel.querySelector("#detalheMesAnterior");
    const alternarTipo = painel.querySelector("#btnAlternarTipo");
    const labelTipo = painel.querySelector("#labelTipoGrafico");
    const abas = [...painel.querySelectorAll("[data-modo-grafico]")];
    const formatarReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

    let modo = "financas";
    let tipo = "line";
    let grafico;

    if (typeof Chart === "undefined") {
        canvas.hidden = true;
        painel.querySelector(".grafico-controles").hidden = true;
        legenda.hidden = true;
        subtitulo.textContent = "Não foi possível carregar os gráficos.";
        return;
    }

    function dadosFinanceiros(emLinha) {
        const { labels, mesAnterior, mesAtual } = dados.financeiro;
        return {
            labels,
            datasets: [
                {
                    label: "Mês anterior (" + dados.mesAnterior + ")",
                    data: mesAnterior,
                    borderColor: "#94a3b8",
                    backgroundColor: emLinha ? "rgba(148, 163, 184, 0.25)" : "rgba(148, 163, 184, 0.5)",
                    borderWidth: emLinha ? 2 : 1,
                    borderDash: emLinha ? [6, 4] : [],
                    borderRadius: 6,
                    fill: emLinha,
                    tension: 0.35
                },
                {
                    label: "Mês atual (" + dados.mesAtual + ")",
                    data: mesAtual,
                    borderColor: "#f5d696",
                    backgroundColor: "#f5d696",
                    borderWidth: emLinha ? 3 : 1,
                    borderRadius: 6,
                    tension: 0.35,
                    pointRadius: emLinha ? 4 : 0
                }
            ]
        };
    }

    function dadosAlunos(emLinha) {
        return {
            labels: dados.usuarios.labels,
            datasets: [{
                label: "Novos alunos",
                data: dados.usuarios.valores,
                borderColor: "#38bdf8",
                backgroundColor: emLinha ? "rgba(56, 189, 248, 0.15)" : "#38bdf8",
                fill: emLinha,
                borderWidth: emLinha ? 3 : 1,
                borderRadius: 6,
                tension: 0.35,
                pointRadius: emLinha ? 4 : 0
            }]
        };
    }

    function renderizar() {
        const financeiro = modo === "financas";
        const emLinha = tipo === "line";
        titulo.textContent = financeiro ? "Resumo Financeiro e Comparativo Mensal" : "Novos Alunos por Mês";
        subtitulo.textContent = financeiro ? "Compare os recebimentos semanais do mês atual com os do mês anterior."
            : "Veja quantos alunos foram cadastrados em cada um dos últimos seis meses.";
        legenda.hidden = !financeiro;
        detalheLegenda.textContent = emLinha ? "Área sombreada" : "Barras cinza";
        painel.classList.toggle("grafico-em-barras", !emLinha);

        const proximoTipo = emLinha ? "Barras" : financeiro ? "Linha com Sombra" : "Linhas";
        labelTipo.textContent = proximoTipo;
        alternarTipo.setAttribute("aria-label", "Mostrar gráfico em " + proximoTipo.toLowerCase());
        for (const aba of abas) {
            const selecionada = aba.dataset.modoGrafico === modo;
            aba.classList.toggle("ativo", selecionada);
            aba.setAttribute("aria-pressed", String(selecionada));
        }

        const dadosSerie = financeiro ? dadosFinanceiros(emLinha) : dadosAlunos(emLinha);
        const grade = { color: "rgba(148, 163, 184, 0.2)" };
        const ticks = { color: "#cbd5e1" };
        const opcoes = {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { labels: { color: "#cbd5e1" } },
                tooltip: { callbacks: {
                    label: ({ dataset, parsed }) => dataset.label + ": " +
                        (financeiro ? formatarReais.format(parsed.y) : parsed.y)
                } }
            },
            scales: {
                x: { grid: grade, ticks },
                y: {
                    beginAtZero: true,
                    grid: grade,
                    ticks: financeiro ? { ...ticks, callback: valor => formatarReais.format(valor) }
                        : { ...ticks, precision: 0 }
                }
            }
        };

        if (grafico && grafico.config.type === tipo) {
            grafico.data = dadosSerie;
            grafico.options = opcoes;
            grafico.update();
            return;
        }
        grafico?.destroy();
        grafico = new Chart(canvas, { type: tipo, data: dadosSerie, options: opcoes });
    }

    for (const aba of abas) {
        aba.addEventListener("click", () => {
            if (aba.dataset.modoGrafico === modo) return;
            modo = aba.dataset.modoGrafico;
            renderizar();
        });
    }
    alternarTipo.addEventListener("click", () => {
        tipo = tipo === "line" ? "bar" : "line";
        renderizar();
    });
    renderizar();
}
