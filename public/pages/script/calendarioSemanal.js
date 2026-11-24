(function () {
    const horas = Array.from({ length: 12 }, (_, indice) => String(indice + 7).padStart(2, "0"));
    const diasDaSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
    const dataDia = data => [data.getFullYear(), String(data.getMonth() + 1).padStart(2, "0"),
        String(data.getDate()).padStart(2, "0")].join("-");
    let mostrando = false;

    function mudarModo(semanal) {
        mostrando = semanal;
        document.getElementById("gradeMensal").hidden = semanal;
        document.getElementById("gradeSemanal").hidden = !semanal;
        document.getElementById("controleMes").setAttribute("aria-pressed", String(!semanal));
        document.getElementById("controleSemana").setAttribute("aria-pressed", String(semanal));
        renderizar();
    }

    function criarBotao(texto, acao) {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = texto;
        botao.addEventListener("click", acao);
        return botao;
    }

    function renderizar() {
        const tabela = document.getElementById("tabelaSemanal");
        if (!mostrando || !tabela) return;

        const inicio = new Date(dataSelecionada);
        inicio.setDate(inicio.getDate() - (inicio.getDay() + 6) % 7);
        const datas = Array.from({ length: 7 }, (_, indice) => {
            const data = new Date(inicio);
            data.setDate(inicio.getDate() + indice);
            return data;
        });
        document.getElementById("periodoSemana").textContent = diasDaSemana.format(datas[0]) + " a " + diasDaSemana.format(datas[6]);
        const aulasPorDia = new Map(datas.map(data => [dataDia(data), []]));
        for (const aula of obterAulasVisiveis()) aulasPorDia.get(aula.data)?.push(aula);
        const podeEditar = isPrivilegiado();

        tabela.replaceChildren();
        const cabecalho = tabela.createTHead().insertRow();
        for (const texto of ["Hora", ...datas.map(data => diasDaSemana.format(data))]) {
            const th = document.createElement("th");
            th.scope = "col";
            th.textContent = texto;
            cabecalho.append(th);
        }
        const corpo = tabela.createTBody();
        for (const hora of horas) {
            const linha = corpo.insertRow();
            const rotulo = document.createElement("th");
            rotulo.scope = "row";
            rotulo.textContent = hora + ":00";
            linha.append(rotulo);
            for (const [dia, aulasDia] of aulasPorDia) {
                const celula = linha.insertCell();
                for (const aula of aulasDia.filter(item => item.hora.startsWith(hora))) {
                    const botao = criarBotao(aula.hora + " · " + aula.titulo, evento => abrirResumo(aula.id, evento));
                    botao.className = "evento-semanal";
                    botao.dataset.tipo = aula.tipo;
                    botao.title = formatarNomeSala(aula.sala);
                    if (podeEditar) {
                        botao.draggable = true;
                        botao.addEventListener("dragstart", evento => {
                            evento.dataTransfer.setData("text/plain", String(aula.id));
                            evento.dataTransfer.effectAllowed = "move";
                        });
                    }
                    celula.append(botao);
                }
                if (podeEditar) {
                    const adicionar = criarBotao("+", () => {
                        selecionarDia(dia);
                        abrirNovoAgendamento();
                        document.getElementById("formHora").value = hora + ":00";
                    });
                    adicionar.className = "adicionar-semanal";
                    adicionar.setAttribute("aria-label", "Agendar em " + dia + " às " + hora + ":00");
                    celula.append(adicionar);
                    celula.addEventListener("dragover", evento => evento.preventDefault());
                    celula.addEventListener("drop", evento => {
                        evento.preventDefault();
                        const id = Number(evento.dataTransfer.getData("text/plain"));
                        const aula = aulas.find(item => Number(item.id) === id);
                        if (!aula) return;
                        abrirEdicao(aula.id);
                        document.getElementById("formData").value = dia;
                        document.getElementById("formHora").value = hora + ":" + aula.hora.slice(3);
                    });
                }
            }
        }
        document.getElementById("diasForaDaGrade").textContent =
            [...aulasPorDia.values()].flat().some(aula => !horas.includes(aula.hora.slice(0, 2)))
                ? "Aulas fora de 07h–19h aparecem na agenda diária e na visão mensal." : "";
    }

    function deslocar(dias) {
        const novaData = new Date(dataSelecionada);
        novaData.setDate(dataSelecionada.getDate() + dias);
        dataAtual = new Date(novaData);
        selecionarDia(dataDia(novaData));
    }

    document.addEventListener("DOMContentLoaded", () => {
        document.getElementById("controleMes").addEventListener("click", () => mudarModo(false));
        document.getElementById("controleSemana").addEventListener("click", () => mudarModo(true));
        document.getElementById("semanaAnterior").addEventListener("click", () => deslocar(-7));
        document.getElementById("semanaSeguinte").addEventListener("click", () => deslocar(7));
    });

    window.renderizarGradeSemanal = renderizar;
})();
