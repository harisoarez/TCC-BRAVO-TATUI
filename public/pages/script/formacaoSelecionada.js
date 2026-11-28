
(function () {
    const formacoesData = {
        plus: {
            id: "plus",
            nome: "Plus",
            prefixo: "Bravo",
            cor: "#A4ADE5",
            badge: "QUARTETO DE CORDAS & PIANO",
            subtitulo: "Quarteto de cordas e piano",
            descricao: "Uma formação sofisticada e versátil, que une a elegância do quarteto de cordas à versatilidade harmônica do piano, ampliando as possibilidades musicais entre o repertório clássico e o popular, com riqueza de sonoridades e liberdade de interpretação.",
            instrumentos: [
                { nome: "Violino I", desc: "Melodias principais e brilho agudo" },
                { nome: "Violino II", desc: "Harmonia vocal e contraponto" },
                { nome: "Viola de Arco", desc: "Corpo harmônico e timbre aveludado" },
                { nome: "Violoncelo", desc: "Graves solenes e profundidade acústica" },
                { nome: "Piano", desc: "Sustentação harmônica e dinâmicas ricas" }
            ],
            estilos: ["Clássico","Popular"],
            imagem: "/images/formacoes/plus.webp"
        },

        classic: {
            id: "classic",
            nome: "Classic",
            prefixo: "Bravo",
            cor: "#7DEEBF",
            badge: "QUARTETO DE CORDAS PURO",
            subtitulo: "Quarteto de cordas (dois violinos, viola e violoncelo)",
            descricao: "A elegância e a sofisticação do quarteto de cordas em uma apresentação que valoriza a beleza da música clássica, com um repertório refinado, marcado por grandes compositores e obras atemporais.",
            instrumentos: [
                { nome: "Violino I", desc: "Voz líder e solos expressivos" },
                { nome: "Violino II", desc: "Costura melódica e preenchimento" },
                { nome: "Viola de Arco", desc: "Profundidade aveludada do médio-grave" },
                { nome: "Violoncelo", desc: "Fundação rítmica e ressonância dramática" }
            ],
            estilos: ["Música clássica"],
            imagem: "/images/formacoes/classic.webp"
        },

        gold: {
            id: "gold",
            nome: "Gold",
            prefixo: "Bravo",
            cor: "#F7B345",
            badge: "VOZ, CORDAS & METAIS",
            subtitulo: "Voz, violino, violoncelo, piano, trompete, trombone e percussão",
            descricao: "Uma formação musical sofisticada e envolvente, que une voz, violino, violoncelo, piano, trompete, trombone e percussão em uma experiência sonora marcante. Um repertório versátil e cuidadosamente selecionado, que transita por diferentes estilos musicais, proporcionando elegância, emoção e grandiosidade para momentos especiais.",
            instrumentos: [
                { nome: "Voz", desc: "" },
                { nome: "Violino", desc: "" },
                { nome: "Violoncelo", desc: "" },
                { nome: "Piano", desc: "" },
                { nome: "Trompete", desc: "" },
                { nome: "Trombone", desc: "" },
                { nome: "Percussão", desc: "" }
            ],
            estilos: [],
            imagem: "/images/formacoes/gold.webp"
        },

        trio: {
            id: "trio",
            nome: "Trio",
            prefixo: "Bravo",
            cor: "#98DEFA",
            badge: "EQUILÍBRIO & SENSIBILIDADE",
            subtitulo: "Violino, violoncelo e piano",
            descricao: "A elegância e a sofisticação da música ao vivo em uma formação especial com violino, violoncelo e piano. Um repertório cuidadosamente selecionado, que transita entre o clássico e o contemporâneo, proporcionando uma experiência musical emocionante e inesquecível.",
            instrumentos: [
                { nome: "Violino", desc: "Condução melódica primária" },
                { nome: "Violoncelo", desc: "Contrapontos líricos e sustentação grave" },
                { nome: "Piano", desc: "Base rítmica e riqueza harmônica" }
            ],
            estilos: ["Clássico","Contemporâneo"],
            imagem: "/images/formacoes/trio.webp"
        },

        master: {
            id: "master",
            nome: "Master",
            prefixo: "Bravo",
            cor: "#6CCAD5",
            badge: "ORQUESTRAÇÃO COMPACTA & METAIS",
            subtitulo: "Quarteto de cordas, piano, dois trompetes e percussão",
            descricao: "Uma formação musical de sonoridade grandiosa e perfil orquestral, reunindo quarteto de cordas, piano, dois trompetes e percussão. Uma experiência musical sofisticada, com arranjos envolventes e repertório diversificado, capaz de transformar cada apresentação em um verdadeiro espetáculo.",
            instrumentos: [
                { nome: "Quarteto de Cordas", desc: "2 violinos, viola e violoncelo para textura clássica" },
                { nome: "2 Trompetes", desc: "Brilho metálico e chamadas majestosas" },
                { nome: "Piano", desc: "" },
                { nome: "Percussão", desc: "" }
            ],
            estilos: ["Clássicos","Trilhas sonoras","Música internacional","MPB","Pop","Rock","Temas épicos","Grandes sucessos de diferentes estilos e épocas"],
            imagem: "/images/formacoes/master.webp"
        },

        duo: {
            id: "duo",
            nome: "Duo",
            prefixo: "Bravo",
            cor: "#599FB2",
            badge: "DELICADEZA & MINIMALISMO",
            subtitulo: "Instrumento solista e acompanhamento harmônico",
            descricao: "Uma formação musical elegante e versátil, que une a expressividade de um instrumento solista, como violino, flauta ou saxofone, à harmonia de piano, violão ou guitarra. Um encontro de sonoridades que proporciona uma experiência musical personalizada, com repertório diversificado que transita entre o clássico, o popular, o romântico e os grandes sucessos de diferentes estilos e épocas.",
            instrumentos: [
                { nome: "Instrumento solista", desc: "Violino, flauta ou saxofone" },
                { nome: "Acompanhamento", desc: "Piano, violão ou guitarra" }
            ],
            estilos: ["Clássico","Popular","Romântico","Grandes sucessos"],
            imagem: "/images/formacoes/duo.webp"
        },

        basic: {
            id: "basic",
            nome: "Brasic",
            prefixo: "Bravo",
            cor: "#38BDF8",
            badge: "CORDAS, PIANO & PERCUSSÃO",
            subtitulo: "Violino, violoncelo, piano e percussão",
            descricao: "A sofisticação da música de câmara com a energia da música brasileira. Uma formação que une violino, violoncelo, piano e percussão em uma experiência musical envolvente, com um repertório versátil que passeia por diferentes estilos e ritmos, do clássico ao popular.",
            instrumentos: [
                { nome: "Violino", desc: "" },
                { nome: "Violoncelo", desc: "" },
                { nome: "Piano", desc: "" },
                { nome: "Percussão", desc: "" }
            ],
            estilos: ["Música brasileira","Clássico","Popular"],
            imagem: "/images/formacoes/basic.webp"
        },

        solo: {
            id: "solo",
            nome: "Solo",
            prefixo: "Bravo",
            cor: "#14B8A6",
            badge: "INSTRUMENTO SOLISTA",
            subtitulo: "Instrumento solista escolhido para a ocasião",
            descricao: "Elegância, versatilidade e personalidade musical em uma apresentação exclusiva. Uma formação que valoriza o talento de instrumentos solistas, como violino, saxofone, flauta, violão, piano, violoncelo, trompete, entre outros, com um repertório diversificado que transita entre o clássico e o popular, criando a trilha sonora perfeita para cada ocasião.",
            instrumentos: [
                { nome: "Instrumento solista", desc: "Violino, saxofone, flauta, violão, piano, violoncelo, trompete ou outro instrumento" }
            ],
            estilos: ["Clássico","Popular"],
            imagem: "/images/formacoes/solo.webp"
        },

        combo: {
            id: "combo",
            nome: "Combo",
            prefixo: "Bravo",
            cor: "#3B82F6",
            badge: "ENERGIA VIBRANTE & BRILHO",
            subtitulo: "Violino, piano, dois trompetes e percussão",
            descricao: "Uma formação musical elegante e marcante, composta por violino, piano, dois trompetes e percussão. Com uma sonoridade imponente e versátil, proporciona momentos de grande emoção, incluindo a possibilidade de clarinadas especiais para anunciar a tão aguardada entrada da noiva.",
            instrumentos: [
                { nome: "Piano", desc: "Harmonia encorpada e ritmo" },
                { nome: "Violino", desc: "Contrapontos expressivos e textura clássica" },
                { nome: "2 Trompetes", desc: "Fanfarras triunfais e linhas melódicas brilhantes" },
                { nome: "Percussão Dinâmica", desc: "Condução rítmica envolvente" }
            ],
            estilos: ["Clássicos","Músicas românticas","Temas tradicionais de casamento","Trilhas instrumentais","Música popular","Música internacional","Pop","Jazz"],
            imagem: "/images/formacoes/combo.webp"
        },

        folk: {
            id: "folk",
            nome: "Folk",
            prefixo: "Bravo",
            cor: "#C27848",
            badge: "RÚSTICO, AFETIVO & AMADEIRADO",
            subtitulo: "Acordeon, ukulele, violão, bandolim e cajón",
            descricao: "Uma formação musical autêntica e cheia de personalidade, que reúne acordeon, ukulele, violão, bandolim e cajón em uma combinação sonora singular. Ideal para repertórios especiais, passeando pela música folk, regional, country, brasileira e por diferentes ritmos da música popular, com muito charme, identidade e versatilidade.",
            instrumentos: [
                { nome: "Acordeon", desc: "" },
                { nome: "Ukulele", desc: "" },
                { nome: "Violão", desc: "" },
                { nome: "Bandolim", desc: "" },
                { nome: "Cajón", desc: "" }
            ],
            estilos: ["Folk","Regional","Country","Música brasileira","Música popular"],
            imagem: "/images/formacoes/folk.webp"
        },

        tutti: {
            id: "tutti",
            nome: "Tutti",
            prefixo: "Bravo",
            cor: "#F43F5E",
            badge: "VOZ, QUARTETO & METAIS",
            subtitulo: "Voz, quarteto de cordas, piano, percussão, trompete e trombone",
            descricao: "Bravo Tutti é a formação musical mais completa e grandiosa do Bravo Tatuí! Uma combinação sofisticada de voz, quarteto de cordas, piano, percussão, trompete e trombone, reunindo a riqueza sonora dos principais instrumentos para transformar cada cerimônia em uma experiência musical única, emocionante e inesquecível. Um repertório amplo e personalizado, com arranjos especiais para cada momento da celebração.",
            instrumentos: [
                { nome: "Voz", desc: "" },
                { nome: "Quarteto de cordas", desc: "Dois violinos, viola e violoncelo" },
                { nome: "Piano", desc: "" },
                { nome: "Percussão", desc: "" },
                { nome: "Trompete", desc: "" },
                { nome: "Trombone", desc: "" }
            ],
            estilos: ["Repertório personalizado"],
            imagem: "/images/formacoes/tutti.webp"
        },

        acustic: {
            id: "acustic",
            nome: "Acoustic",
            prefixo: "Bravo",
            cor: "#AE7257",
            badge: "BANDA ACÚSTICA CONTEMPORÂNEA",
            subtitulo: "Voz, piano, violino, contrabaixo e bateria",
            descricao: "Uma formação musical sofisticada e envolvente, que reúne voz, piano, violino, contrabaixo e bateria em uma experiência sonora única. Um repertório versátil que passeia pelo pop, jazz, MPB, clássicos internacionais e grandes sucessos da música, criando a atmosfera perfeita para eventos especiais.",
            instrumentos: [
                { nome: "Voz", desc: "" },
                { nome: "Piano", desc: "" },
                { nome: "Violino", desc: "" },
                { nome: "Contrabaixo", desc: "" },
                { nome: "Bateria", desc: "" }
            ],
            estilos: ["Pop","Jazz","MPB","Clássicos internacionais","Grandes sucessos"],
            imagem: "/images/formacoes/acustic.webp"
        },

        jazz: {
            id: "jazz",
            nome: "Jazz",
            prefixo: "Bravo",
            cor: "#F9975E",
            badge: "JAZZ, BLUES & SOUL",
            subtitulo: "Voz, cordas, metais, piano, guitarra e percussão",
            descricao: "Uma experiência musical sofisticada e envolvente, que une a elegância do jazz à versatilidade da música ao vivo, com voz, cordas, metais, piano, guitarra e percussão. Um repertório cuidadosamente selecionado, que passeia pelo jazz, blues, soul, pop internacional, clássicos e grandes sucessos da música brasileira, criando uma atmosfera única e memorável.",
            instrumentos: [
                { nome: "Voz", desc: "" },
                { nome: "Cordas", desc: "" },
                { nome: "Metais", desc: "" },
                { nome: "Piano", desc: "" },
                { nome: "Guitarra", desc: "" },
                { nome: "Percussão", desc: "" }
            ],
            estilos: ["Jazz","Blues","Soul","Pop internacional","Clássicos","Música brasileira"],
            imagem: "/images/formacoes/jazz.webp"
        },

        orquestra: {
            id: "orquestra",
            nome: "Orquestra",
            prefixo: "Bravo",
            cor: "#F5D696",
            badge: "FORMAÇÃO SINFÔNICA",
            subtitulo: "Formação sinfônica com 23 músicos",
            descricao: "Uma formação sinfônica completa em sua essência, reunindo a riqueza e a diversidade dos instrumentos de uma grande orquestra em uma versão compacta e sofisticada, composta por 23 músicos. A grandiosidade da música orquestral em uma experiência única e emocionante!",
            instrumentos: [],
            estilos: [],
            imagem: "/images/formacoes/orquestra.webp"
        },

        electro: {
            id: "electro",
            nome: "Electro",
            prefixo: "Bravo",
            cor: "#818CF8",
            badge: "BRAVO TATUÍ",
            subtitulo: "Consulte os detalhes da formação",
            descricao: "Entre em contato com a equipe Bravo Tatuí para consultar o repertório e a disponibilidade da formação.",
            instrumentos: [],
            estilos: [],
            imagem: "/images/formacoes/electro.webp"
        },

        personalizada: {
            id: "personalizada",
            nome: "Personalize sua Formação Musical",
            prefixo: "",
            cor: "#F5D696",
            badge: "PROJETO ARTÍSTICO SOB MEDIDA",
            subtitulo: "Personalize com os instrumentos e estilo de sua preferência!",
            descricao: "Selecione os instrumentos de sua preferência e envie o pedido à equipe Bravo Tatuí para consultar a disponibilidade.",
            instrumentos: [],
            estilos: [],
            imagem: "/images/formacoes/personalizada.webp"
        }
    };

    const catalogoInstrumentos = [
        {
            categoria: "Cordas de Arco & Harpa", itens: [
                { id: "violino", nome: "Violino", desc: "Melodias agudas brilhantes" },
                { id: "viola", nome: "Viola de Arco", desc: "Harmonia aveludada intermediária" },
                { id: "violoncelo", nome: "Violoncelo", desc: "Graves líricos e nobres" },
                { id: "contrabaixo", nome: "Contrabaixo Acústico", desc: "Fundação rítmica profunda" },
                { id: "harpa", nome: "Harpa Clássica", desc: "Toque etéreo e angelical" }
            ]
        },
        {
            categoria: "Teclas & Harmonia", itens: [
                { id: "piano", nome: "Piano Elétrico / Cauda", desc: "Sustentação harmônica essencial" },
                { id: "violao", nome: "Violão Acústico / Folk", desc: "Dedilhado acolhedor e rítmico" },
                { id: "guitarra", nome: "Guitarra Semi-Acústica", desc: "Charme jazzístico e vintage" },
                { id: "acordeon", nome: "Acordeon", desc: "Fole emotivo e calor regional" },
                { id: "ukulele", nome: "Ukulelê", desc: "Leveza e atmosfera solar" }
            ]
        },
        {
            categoria: "Sopros (Metais & Madeiras)", itens: [
                { id: "clarim", nome: "Clarim Triunfal (com Estandarte)", desc: "Anúncios régios de entrada" },
                { id: "trompete", nome: "Trompete", desc: "Fanfarras triunfais e brilho" },
                { id: "trombone", nome: "Trombone", desc: "Metais médios encorpados" },
                { id: "saxofone", nome: "Saxofone (Alto / Tenor / Soprano)", desc: "Sensualidade e swing melódico" },
                { id: "flauta", nome: "Flauta Transversal", desc: "Docilidade lírica e suavidade" },
                { id: "clarinete", nome: "Clarinete", desc: "Pureza sonora clássica" }
            ]
        },
        {
            categoria: "Percussão & Ritmo", itens: [
                { id: "percussao_sinfonica", nome: "Percussão Sinfônica", desc: "Tímpanos, pratos e sinos solenes" },
                { id: "bateria", nome: "Bateria Acústica", desc: "Pulso rítmico contemporâneo" },
                { id: "cajon", nome: "Cajon / Percussão Leve", desc: "Acústico despojado e orgânico" }
            ]
        },
        {
            categoria: "Vozes & Coral", itens: [
                { id: "voz_feminina", nome: "Voz Solista Feminina", desc: "Interpretação lírica e emocionante" },
                { id: "voz_masculina", nome: "Voz Solista Masculina", desc: "Imponência vocal e calor" },
                { id: "coral", nome: "Coral / Quarteto Vocal", desc: "Textura polifônica majestosa" }
            ]
        }
    ];

    let instrumentosSelecionados = new Set();

    const listaFormacoesIds = Object.keys(formacoesData);

    function hexParaRgba(hex, alpha) {
        let c = hex.replace("#", "");
        if (c.length === 3) {
            c = c.split("").map(char => char + char).join("");
        }
        const num = parseInt(c, 16);
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }


    async function carregarInstrumentosDaApi() {
        try {
            const resp = await fetch(`/api/instrumentos?eventos=1&ativo=1`);
            const dados = await resp.json();
            if (dados.sucesso && Array.isArray(dados.dados) && dados.dados.length > 0) {
                const mapaCategorias = {};
                dados.dados.forEach(inst => {
                    const cat = inst.categoria || "Geral";
                    if (!mapaCategorias[cat]) {
                        mapaCategorias[cat] = {
                            categoria: cat,
                            icone: inst.icone || "",
                            itens: []
                        };
                    }
                    mapaCategorias[cat].itens.push({
                        id: `inst-${inst.id_instrumento}`,
                        nome: inst.nome,
                        desc: inst.descricao ? (inst.descricao.length > 60 ? inst.descricao.substring(0, 57) + "..." : inst.descricao) : "Instrumento musical"
                    });
                });

                catalogoInstrumentos = Object.values(mapaCategorias);
                renderizarHtmlSeletorInstrumentos();
            }
        } catch (e) {
        }
    }

    function renderizarHtmlSeletorInstrumentos() {
        const container = document.getElementById("containerCategoriasInstrumentos");
        if (!container) return;

        container.innerHTML = catalogoInstrumentos.map(cat => `
            <div class="custom-cat-block">
                <div class="custom-cat-header">
                    ${cat.icone ? `<span class="custom-cat-icon">${cat.icone}</span>` : ""}
                    <h3>${cat.categoria}</h3>
                </div>
                <div class="custom-inst-grid">
                    ${cat.itens.map(inst => {
                        const estaSelecionado = instrumentosSelecionados.has(inst.nome);
                        return `
                            <div class="custom-inst-card ${estaSelecionado ? 'selecionado' : ''}" 
                                 onclick="window.toggleInstrumentoPersonalizado('${inst.nome}')"
                                 id="inst-card-${inst.id}"
                                 data-nome="${inst.nome}">
                                <div class="card-check-indicator">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
                                        <polyline points="20 6 9 17 4 12"></polyline>
                                    </svg>
                                </div>
                                <div class="card-inst-text">
                                    <strong class="card-inst-name">${inst.nome}</strong>
                                    <small class="card-inst-desc">${inst.desc}</small>
                                </div>
                            </div>
                        `;
                    }).join("")}
                </div>
            </div>
        `).join("");

        atualizarResumoPersonalizado();
    }

    function inicializarSeletorDeInstrumentos() {
        renderizarHtmlSeletorInstrumentos();
        carregarInstrumentosDaApi();
    }

    window.toggleInstrumentoPersonalizado = function (nomeInstrumento) {
        if (instrumentosSelecionados.has(nomeInstrumento)) {
            instrumentosSelecionados.delete(nomeInstrumento);
        } else {
            instrumentosSelecionados.add(nomeInstrumento);
        }

        document.querySelectorAll(".custom-inst-card").forEach(el => {
            const nomeCard = el.getAttribute("data-nome");
            if (instrumentosSelecionados.has(nomeCard)) {
                el.classList.add("selecionado");
            } else {
                el.classList.remove("selecionado");
            }
        });

        atualizarResumoPersonalizado();
    };

    window.limparInstrumentosPersonalizados = function () {
        instrumentosSelecionados.clear();
        document.querySelectorAll(".custom-inst-card").forEach(c => c.classList.remove("selecionado"));
        const obsEl = document.getElementById("campoObservacoesPersonalizadas");
        if (obsEl) obsEl.value = "";
        atualizarResumoPersonalizado();
    };

    function atualizarResumoPersonalizado() {
        const contadorEl = document.getElementById("contadorInstrumentos");
        const tagsContainer = document.getElementById("tagsInstrumentosSelecionados");
        const lista = Array.from(instrumentosSelecionados);

        if (contadorEl) contadorEl.textContent = lista.length;

        if (tagsContainer) {
            if (lista.length === 0) {
                tagsContainer.innerHTML = `<span class="nenhum-selecionado">Nenhum instrumento selecionado ainda. Clique nas opções acima para montar sua formação.</span>`;
            } else {
                tagsContainer.innerHTML = lista.map(nome => `
                    <span class="tag-chip-selected">
                        <span>${nome}</span>
                        <button type="button" class="btn-remove-chip" onclick="event.stopPropagation(); window.toggleInstrumentoPersonalizado('${nome}')" title="Remover instrumento">&times;</button>
                    </span>
                `).join("");
            }
        }

        window.atualizarMensagemWhatsappPersonalizada();
    }

    window.atualizarMensagemWhatsappPersonalizada = function () {
        const btnWhatsapp = document.getElementById("btnWhatsapp");
        const textoBtn = document.getElementById("textoBtnWhatsapp");
        const obsEl = document.getElementById("campoObservacoesPersonalizadas");
        const obs = obsEl ? obsEl.value.trim() : "";
        const lista = Array.from(instrumentosSelecionados);

        let mensagem = "";
        if (lista.length === 0) {
            mensagem = `Olá! Tenho interesse em montar uma formação musical sob medida com o Instituto Bravo Tatuí. Gostaria de receber uma consultoria sobre instrumentos e orçamentos.`;
            if (textoBtn) textoBtn.textContent = `Solicitar Consultoria no WhatsApp`;
        } else {
            mensagem = `Olá! Montei minha formação personalizada no site Bravo Tatuí com ${lista.length} instrumento(s):\n- ${lista.join("\n- ")}`;
            if (obs) {
                mensagem += `\n\nObservações/Músicas desejadas:\n"${obs}"`;
            }
            mensagem += `\n\nGostaria de receber um orçamento exclusivo!`;
            if (textoBtn) textoBtn.textContent = `Solicitar Orçamento (${lista.length} instrumentos)`;
        }

        if (btnWhatsapp) {
            btnWhatsapp.href = `https://wa.me/5515996257683?text=${encodeURIComponent(mensagem)}`;
        }
    };

    function renderizarFormacao(formacaoId) {
        const dados = formacoesData[formacaoId] || formacoesData.plus;
        const idAtivo = dados.id;
        const isPersonalizada = idAtivo === "personalizada";

        const nomeCompleto = dados.prefixo ? `${dados.prefixo} ${dados.nome}` : dados.nome;
        document.title = `${nomeCompleto} | Instituto Musical Bravo Tatuí`;

        const breadcrumbCurrent = document.getElementById("breadcrumbCurrent");
        if (breadcrumbCurrent) {
            breadcrumbCurrent.textContent = nomeCompleto;
        }

        const root = document.documentElement;
        const cor = dados.cor;
        root.style.setProperty("--formation-color", cor);
        root.style.setProperty("--formation-glow", hexParaRgba(cor, 0.22));
        root.style.setProperty("--formation-border", hexParaRgba(cor, 0.38));
        root.style.setProperty("--formation-badge-bg", hexParaRgba(cor, 0.12));
        root.style.setProperty("--formation-light-overlay", hexParaRgba(cor, 0.05));
        root.style.setProperty("--navbar-formation-bg", `linear-gradient(180deg, ${hexParaRgba(cor, 0.08)} 0%, #090a12 100%)`);
        root.style.setProperty("--navbar-formation-border", hexParaRgba(cor, 0.28));

        const badgeTexto = document.getElementById("badgeTexto");
        if (badgeTexto) badgeTexto.textContent = dados.badge;

        const tituloEl = document.getElementById("tituloFormacao");
        if (tituloEl) {
            if (dados.prefixo) {
                tituloEl.innerHTML = `${dados.prefixo} <span class="destaque" style="color: ${cor};">${dados.nome}</span>`;
            } else {
                tituloEl.innerHTML = `<span class="destaque" style="color: ${cor};">${dados.nome}</span>`;
            }
        }

        const subtituloEl = document.getElementById("subtituloFormacao");
        if (subtituloEl) subtituloEl.textContent = dados.subtitulo;

        const descricaoEl = document.getElementById("descricaoLonga");
        if (descricaoEl) descricaoEl.textContent = dados.descricao;

        const secaoPadrao = document.getElementById("secaoInstrumentosPadrao");
        const secaoPersonalizada = document.getElementById("secaoInstrumentosPersonalizada");
        const secaoAvisoCustom = document.getElementById("secaoAvisoCustom");
        const tituloCta = document.getElementById("tituloCta");
        const descricaoCta = document.getElementById("descricaoCta");

        if (isPersonalizada) {
            if (secaoPadrao) secaoPadrao.style.display = "none";
            if (secaoPersonalizada) secaoPersonalizada.style.display = "block";
            if (secaoAvisoCustom) secaoAvisoCustom.style.display = "block";
            if (tituloCta) tituloCta.textContent = "Seu Projeto Sob Medida";
            if (descricaoCta) descricaoCta.textContent = "Converse com a equipe Bravo Tatuí sobre o repertório, os horários e a sonorização do seu evento.";
            window.limparInstrumentosPersonalizados();
        } else {
            if (secaoPadrao) secaoPadrao.style.display = dados.instrumentos.length ? "block" : "none";
            if (secaoPersonalizada) secaoPersonalizada.style.display = "none";
            if (secaoAvisoCustom) secaoAvisoCustom.style.display = "none";
            if (tituloCta) tituloCta.textContent = `Deseja a formação ${nomeCompleto} no seu Evento?`;
            if (descricaoCta) descricaoCta.textContent = "Receba atendimento exclusivo e tire todas as suas dúvidas diretamente com a equipe artística do Instituto Musical Bravo Tatuí.";

            const instContainer = document.getElementById("instrumentosContainer");
            if (instContainer) {
                instContainer.innerHTML = dados.instrumentos.map(inst => `
                    <div class="instrument-pill">
                        ${inst.icone ? `<span class="inst-icon">${inst.icone}</span>` : ""}
                        <div class="inst-info">
                            <strong>${inst.nome}</strong>
                            ${inst.desc ? `<small>${inst.desc}</small>` : ""}
                        </div>
                    </div>
                `).join("");
            }

            const btnWhatsapp = document.getElementById("btnWhatsapp");
            const textoBtn = document.getElementById("textoBtnWhatsapp");
            if (btnWhatsapp) {
                const mensagem = `Olá! Gostaria de solicitar um orçamento e saber a disponibilidade da formação ${nomeCompleto} para o meu evento com o Instituto Bravo Tatuí.`;
                btnWhatsapp.href = `https://wa.me/5515996257683?text=${encodeURIComponent(mensagem)}`;
            }
            if (textoBtn) {
                textoBtn.textContent = `Solicitar Orçamento no WhatsApp`;
            }
        }

        const estilosContainer = document.getElementById("estilosContainer");
        if (estilosContainer) {
            estilosContainer.closest("section").hidden = dados.estilos.length === 0;
            estilosContainer.innerHTML = dados.estilos.map(estilo => `
                <span class="style-chip">
                    <span class="chip-bullet" style="background-color: ${cor};"></span>
                    ${estilo}
                </span>
            `).join("");
        }

        const imgEl = document.getElementById("imagemFormacao");
        if (imgEl) {
            imgEl.onerror = () => {
                imgEl.onerror = null;
                imgEl.src = "/images/partituras.webp";
                imgEl.alt = "Partitura musical";
            };
            imgEl.alt = `Imagem ilustrativa de ${nomeCompleto}`;
            imgEl.src = dados.imagem;
        }

        const tagFoto = document.getElementById("tagFoto");
        if (tagFoto) {
            tagFoto.textContent = `Bravo Tatuí • ${nomeCompleto}`;
        }

        const currentIndex = listaFormacoesIds.indexOf(idAtivo);
        const prevIndex = (currentIndex - 1 + listaFormacoesIds.length) % listaFormacoesIds.length;
        const nextIndex = (currentIndex + 1) % listaFormacoesIds.length;

        const prevFormacao = formacoesData[listaFormacoesIds[prevIndex]];
        const nextFormacao = formacoesData[listaFormacoesIds[nextIndex]];

        const btnPrev = document.getElementById("btnPrevFormacao");
        const labelPrev = document.getElementById("labelPrevFormacao");
        if (btnPrev && labelPrev) {
            btnPrev.href = `./formacaoSelecionada.html?id=${prevFormacao.id}`;
            labelPrev.textContent = prevFormacao.prefixo ? `${prevFormacao.prefixo} ${prevFormacao.nome}` : prevFormacao.nome;
            labelPrev.style.color = prevFormacao.cor;
        }

        const btnNext = document.getElementById("btnNextFormacao");
        const labelNext = document.getElementById("labelNextFormacao");
        if (btnNext && labelNext) {
            btnNext.href = `./formacaoSelecionada.html?id=${nextFormacao.id}`;
            labelNext.textContent = nextFormacao.prefixo ? `${nextFormacao.prefixo} ${nextFormacao.nome}` : nextFormacao.nome;
            labelNext.style.color = nextFormacao.cor;
        }

        atualizarPillsStrip(idAtivo);
    }

    function popularControlesDeNavegacao() {
        const pillsTrack = document.getElementById("pillsTrack");
        if (pillsTrack) {
            pillsTrack.innerHTML = listaFormacoesIds.map(id => {
                const item = formacoesData[id];
                const nomeCurto = item.nome;
                return `
                    <a href="./formacaoSelecionada.html?id=${item.id}" 
                       class="pill-link" 
                       id="pill-${item.id}"
                       data-id="${item.id}"
                       style="--pill-color: ${item.cor};">
                        <span class="pill-dot" style="background-color: ${item.cor};"></span>
                        <span class="pill-title">${nomeCurto}</span>
                    </a>
                `;
            }).join("");
        }
    }

    function atualizarPillsStrip(idAtivo) {
        listaFormacoesIds.forEach(id => {
            const pill = document.getElementById(`pill-${id}`);
            if (pill) {
                if (id === idAtivo) {
                    pill.classList.add("ativo");
                    pill.style.borderColor = formacoesData[id].cor;
                    pill.style.boxShadow = `0 0 15px ${hexParaRgba(formacoesData[id].cor, 0.4)}`;
                } else {
                    pill.classList.remove("ativo");
                    pill.style.borderColor = "";
                    pill.style.boxShadow = "";
                }
            }
        });
    }

    function iniciar() {
        popularControlesDeNavegacao();
        inicializarSeletorDeInstrumentos();

        const params = new URLSearchParams(window.location.search);
        let idParam = (params.get("id") || "plus").toLowerCase();

        if (!formacoesData[idParam]) {
            idParam = "plus";
        }

        renderizarFormacao(idParam);

        window.addEventListener("popstate", () => {
            const currentParams = new URLSearchParams(window.location.search);
            const currentId = currentParams.get("id") || "plus";
            renderizarFormacao(currentId);
        });

        window.addEventListener("pageshow", () => {
            const currentParams = new URLSearchParams(window.location.search);
            const currentId = (currentParams.get("id") || "").toLowerCase();
            if (currentId === "personalizada") {
                if (typeof window.limparInstrumentosPersonalizados === "function") {
                    window.limparInstrumentosPersonalizados();
                }
            }
        });

        window.addEventListener("pagehide", () => {
            if (typeof window.limparInstrumentosPersonalizados === "function") {
                window.limparInstrumentosPersonalizados();
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciar);
    } else {
        iniciar();
    }
})();
