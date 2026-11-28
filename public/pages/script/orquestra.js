
(function () {
    function escaparHtml(valor) {
        return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[caractere]);
    }



    const videoModal = document.getElementById("videoModal");
    const videoIframe = document.getElementById("videoIframe");
    const modalTitulo = document.getElementById("modalTitulo");

    const barraAdmin = document.getElementById("barraAdminOrquestra");
    const linkPainelOrquestra = document.getElementById("linkPainelOrquestra");
    const modalAdmin = document.getElementById("modalAdminOrquestra");
    const toastStatusAdmin = document.getElementById("toastStatusAdmin");

    let dadosOrquestraCache = {
        conteudo: null,
        videos: []
    };


    function obterUsuarioAtual() {

        let u = {};
        try {
            const raw = localStorage.getItem("usuario");
            if (raw) u = JSON.parse(raw);
        } catch (e) {}

        if (!u.id_usuario && !u.id) return null;
        const tipo = (u.tipo_usuario || u.tipo || "").toLowerCase();
        return {
            tipo,
            nome: u.nome || "Usuário",
            isAdmin: tipo === "admin" || tipo === "owner",
            isOwner: tipo === "owner"
        };
    }

    function checarPermissoesAdmin() {
        const u = obterUsuarioAtual();
        if (u && u.isAdmin) {
            if (barraAdmin) {
                barraAdmin.style.display = "flex";
            }
            if (linkPainelOrquestra) {
                linkPainelOrquestra.href = `/paginas/orquestra`;
            }
        } else {
            if (barraAdmin) {
                barraAdmin.style.display = "none";
            }
        }
    }

    async function carregarDadosOrquestra() {
        try {
            const resp = await fetch(`/api/orquestra`);
            const json = await resp.json();

            if (json.sucesso && json.dados) {
                dadosOrquestraCache = json.dados;
                renderizarConteudoNaPagina(json.dados.conteudo);
                renderizarVideosNaPagina(json.dados.videos);
            }
        } catch (erro) {
            console.warn("Não foi possível carregar dados dinâmicos da orquestra, mantendo conteúdo inicial:", erro);
        }
    }

    function renderizarConteudoNaPagina(c) {
        if (!c) return;

        const displayTitulo = document.getElementById("displayTitulo");
        if (displayTitulo && c.titulo) {
            const partes = c.titulo.split(" ");
            if (partes.length >= 2) {
                const primeira = partes[0];
                const resto = partes.slice(1).join(" ");
                const primeiraParte = document.createElement("span");
                primeiraParte.className = "palavra-orquestra";
                primeiraParte.textContent = primeira;
                const segundaParte = document.createElement("span");
                segundaParte.className = "palavra-bravo";
                segundaParte.textContent = resto;
                displayTitulo.replaceChildren(primeiraParte, " ", segundaParte);
            } else {
                displayTitulo.textContent = c.titulo;
            }
        }

        const displaySubtitulo = document.getElementById("displaySubtitulo");
        if (displaySubtitulo && c.subtitulo) displaySubtitulo.textContent = c.subtitulo;

        const heroImg = document.getElementById("heroOrquestraImg");
        if (heroImg && c.imagem_hero) heroImg.src = c.imagem_hero;

        const displayLegenda = document.getElementById("displayLegendaHero");
        if (displayLegenda && c.legenda_hero) displayLegenda.textContent = c.legenda_hero;

        const p1 = document.getElementById("displayHistoriaP1");
        if (p1 && c.historia_p1) p1.textContent = c.historia_p1;

        const p2 = document.getElementById("displayHistoriaP2");
        if (p2 && c.historia_p2) p2.textContent = c.historia_p2;

        for (const [id, valor] of Object.entries({
            displayEnsaios: c.ensaios, displayParticipacao: c.participacao,
            displayInscricoes: c.inscricoes, displayInstrumentos: c.instrumentos,
        })) {
            const campo = document.getElementById(id);
            campo.textContent = valor || "";
            campo.closest(".info-item").hidden = !valor?.trim();
        }

        const maestroNome = document.getElementById("displayMaestroNome");
        if (maestroNome) {
            maestroNome.textContent = c.maestro_nome || "";
            maestroNome.closest(".card-maestro").hidden = !c.maestro_nome?.trim();
        }

        const maestroCargo = document.getElementById("displayMaestroCargo");
        if (maestroCargo && c.maestro_cargo) maestroCargo.textContent = c.maestro_cargo;

        const maestroSub = document.getElementById("displayMaestroSubtitulo");
        if (maestroSub) maestroSub.textContent = c.maestro_subtitulo || "";

        const maestroFoto = document.getElementById("displayMaestroFoto");
        if (maestroFoto) {
            maestroFoto.closest(".maestro-foto-box").hidden = !c.maestro_foto;
            if (c.maestro_foto) maestroFoto.src = c.maestro_foto;
            else maestroFoto.removeAttribute("src");
        }

        const maestroBio = document.getElementById("displayMaestroBio");
        if (maestroBio) {
            maestroBio.textContent = c.maestro_bio || "";
            maestroBio.closest(".maestro-bio-box").hidden = !c.maestro_bio;
        }

        const linkYt = document.getElementById("linkYoutubeOficial");
        if (linkYt) {
            linkYt.removeAttribute("href");
            try {
                const url = new URL(c.youtube_url);
                if (url.protocol === "https:" && ["youtube.com", "www.youtube.com"].includes(url.hostname)) {
                    linkYt.href = url.href;
                }
            } catch {}
            linkYt.closest(".youtube-btn-wrapper").hidden = !linkYt.hasAttribute("href");
        }
    }

    function renderizarVideosNaPagina(videos) {
        const container = document.getElementById("containerGridVideos");
        if (!container || !Array.isArray(videos)) return;
        const canal = document.getElementById("linkYoutubeOficial");
        container.closest(".secao-videos").hidden = videos.length === 0 && !canal?.hasAttribute("href");
        if (!videos.length) {
            container.replaceChildren();
            return;
        }
        container.replaceChildren(...videos.map(video => {
            const card = document.createElement("article");
            card.className = "card-video";
            card.innerHTML = '<div class="video-thumbnail-container"><img class="video-thumb"><div class="video-overlay-gradient"></div><div class="video-play-btn" aria-hidden="true">▶</div></div><div class="video-info-box"><h3 class="video-titulo"></h3><span class="video-subtitulo"></span></div>';
            card.tabIndex = 0;
            card.setAttribute("role", "button");
            card.setAttribute("aria-label", "Assistir " + video.titulo);
            const imagem = card.querySelector("img");
            imagem.alt = "";
            imagem.loading = "lazy";
            const padrao = "/images/orquestra/orquestra-imbt-principal.webp";
            imagem.addEventListener("error", () => { imagem.src = padrao; }, { once: true });
            try {
                const thumb = new URL(video.thumbnail_url || padrao, location.href);
                imagem.src = thumb.origin === location.origin || thumb.protocol === "https:" ? thumb.href : padrao;
            } catch {
                imagem.src = padrao;
            }
            card.querySelector("h3").textContent = video.titulo;
            card.querySelector("span").textContent = video.data_apresentacao || "Apresentação oficial";
            card.addEventListener("click", () => abrirVideoModal(video.titulo, video.video_url));
            card.addEventListener("keydown", evento => {
                if (!["Enter", " "].includes(evento.key)) return;
                evento.preventDefault();
                card.click();
            });
            return card;
        }));
    }

    window.abrirVideoModal = function (titulo, url) {
        if (!videoModal || !videoIframe) return;

        if (modalTitulo) {
            modalTitulo.textContent = titulo || "Apresentação da Orquestra";
        }

        let videoId;
        try {
            const origem = new URL(url);
            if (origem.protocol !== "https:") return;
            if (origem.hostname === "youtu.be") videoId = origem.pathname.slice(1);
            if (["youtube.com", "www.youtube.com", "www.youtube-nocookie.com"].includes(origem.hostname)) {
                videoId = origem.pathname.startsWith("/embed/") ? origem.pathname.split("/")[2] : origem.searchParams.get("v");
            }
        } catch {
            return;
        }
        if (!/^[\w-]{11}$/.test(videoId || "")) return;
        videoIframe.src = "https://www.youtube-nocookie.com/embed/" + videoId + "?autoplay=1";

        videoModal.classList.add("modal-aberto");
        videoModal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    };

    window.fecharVideoModal = function () {
        if (!videoModal || !videoIframe) return;

        videoModal.classList.remove("modal-aberto");
        videoModal.setAttribute("aria-hidden", "true");
        videoIframe.src = "";
        document.body.style.overflow = "";
    };

    window.abrirModalEdicaoOrquestra = function () {
        if (!modalAdmin) return;

        const c = dadosOrquestraCache.conteudo || {};

        const setVal = (id, val, padrao = "") => {
            const el = document.getElementById(id);
            if (el) el.value = val !== undefined && val !== null ? val : padrao;
        };

        setVal("adminInputTitulo", c.titulo, "ORQUESTRA DO INSTITUTO MUSICAL BRAVO TATUÍ");
        setVal("adminInputSubtitulo", c.subtitulo, "Música, formação e transformação social na Capital da Música");
        setVal("adminInputHeroImg", c.imagem_hero, "../images/orquestra/orquestra-imbt-principal.webp");
        setVal("adminInputHeroLegenda", c.legenda_hero, "Integrantes da Orquestra do Instituto Musical Bravo Tatuí");
        setVal("adminInputHistoriaP1", c.historia_p1, "");
        setVal("adminInputHistoriaP2", c.historia_p2, "");

        setVal("adminInputEnsaios", c.ensaios, "");
        setVal("adminInputParticipacao", c.participacao, "");
        setVal("adminInputInscricoes", c.inscricoes, "");
        setVal("adminInputInstrumentos", c.instrumentos, "");

        setVal("adminInputMaestroNome", c.maestro_nome, "");
        setVal("adminInputMaestroSubtitulo", c.maestro_subtitulo, "");
        setVal("adminInputMaestroFoto", c.maestro_foto, "");
        setVal("adminInputMaestroBio", c.maestro_bio, "");

        setVal("adminInputYoutube", c.youtube_url, "");

        renderizarListaVideosModal();

        modalAdmin.style.display = "flex";
        document.body.style.overflow = "hidden";
        if (toastStatusAdmin) toastStatusAdmin.textContent = "";
    };

    window.fecharModalEdicaoOrquestra = function () {
        if (!modalAdmin) return;
        modalAdmin.style.display = "none";
        document.body.style.overflow = "";
    };

    window.trocarAbaAdmin = function (abaId) {
        const abas = ["textos", "info", "videos"];
        abas.forEach(a => {
            const elAba = document.getElementById(`aba-${a}`);
            if (elAba) elAba.classList.remove("ativa");
        });

        const ativa = document.getElementById(`aba-${abaId}`);
        if (ativa) ativa.classList.add("ativa");

        const botoes = document.querySelectorAll(".modal-admin-tabs .tab-btn");
        botoes.forEach(b => {
            const clickAttr = b.getAttribute("onclick") || "";
            if (clickAttr.includes(abaId)) {
                b.classList.add("ativa");
            } else {
                b.classList.remove("ativa");
            }
        });
    };

    function renderizarListaVideosModal() {
        const container = document.getElementById("adminListaVideosContainer");
        if (!container) return;

        const videos = dadosOrquestraCache.videos || [];
        if (videos.length === 0) {
            container.innerHTML = `<p style="font-size: 12px; color: #94a3b8; text-align: center; padding: 12px;">Nenhum vídeo cadastrado.</p>`;
            return;
        }

        container.innerHTML = videos.map(v => `
            <div class="item-video-admin">
                <div>
                    <strong style="color: #F5D696;">${escaparHtml(v.titulo)}</strong>
                    <div style="font-size: 11px; color: #94a3b8;">${escaparHtml(v.data_apresentacao || 'Sem data')} • ${escaparHtml(v.video_url)}</div>
                </div>
                <button type="button" class="btn-excluir-video-admin" onclick="excluirVideoViaApi(${Number(v.id_video)})">Excluir</button>
            </div>
        `).join("");
    }

    window.mostrarFormNovoVideo = function () {
        const box = document.getElementById("boxNovoVideoRapido");
        if (box) box.style.display = "block";
    };

    window.esconderFormNovoVideo = function () {
        const box = document.getElementById("boxNovoVideoRapido");
        if (box) box.style.display = "none";
    };

    window.salvarConteudoViaApi = async function (e) {
        if (e) e.preventDefault();

        const u = obterUsuarioAtual();
        if (!u || !u.isAdmin) {
            alert("Acesso restrito. Faça login como Administrador.");
            return;
        }

        const btnSalvar = document.getElementById("btnSalvarModalAdmin");
        if (btnSalvar) {
            btnSalvar.disabled = true;
            btnSalvar.textContent = "Salvando...";
        }

        const payload = {
            titulo: document.getElementById("adminInputTitulo").value.trim(),
            subtitulo: document.getElementById("adminInputSubtitulo").value.trim(),
            imagem_hero: document.getElementById("adminInputHeroImg").value.trim(),
            legenda_hero: document.getElementById("adminInputHeroLegenda").value.trim(),
            historia_p1: document.getElementById("adminInputHistoriaP1").value.trim(),
            historia_p2: document.getElementById("adminInputHistoriaP2").value.trim(),
            ensaios: document.getElementById("adminInputEnsaios").value.trim(),
            participacao: document.getElementById("adminInputParticipacao").value.trim(),
            inscricoes: document.getElementById("adminInputInscricoes").value.trim(),
            instrumentos: document.getElementById("adminInputInstrumentos").value.trim(),
            maestro_nome: document.getElementById("adminInputMaestroNome").value.trim(),
            maestro_subtitulo: document.getElementById("adminInputMaestroSubtitulo").value.trim(),
            maestro_foto: document.getElementById("adminInputMaestroFoto").value.trim(),
            maestro_bio: document.getElementById("adminInputMaestroBio").value.trim(),
            youtube_url: document.getElementById("adminInputYoutube").value.trim()
        };

        try {
            const resp = await fetch(`/api/orquestra`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${u.token}`
                },
                body: JSON.stringify(payload)
            });

            const json = await resp.json();

            if (json.sucesso) {
                if (toastStatusAdmin) {
                    toastStatusAdmin.style.color = "#4ade80";
                    toastStatusAdmin.textContent = "✓ Salvo com sucesso!";
                }

                dadosOrquestraCache.conteudo = { ...dadosOrquestraCache.conteudo, ...payload };
                renderizarConteudoNaPagina(dadosOrquestraCache.conteudo);

                setTimeout(() => {
                    fecharModalEdicaoOrquestra();
                }, 800);
            } else {
                if (toastStatusAdmin) {
                    toastStatusAdmin.style.color = "#f87171";
                    toastStatusAdmin.textContent = "✕ " + (json.mensagem || "Erro ao salvar.");
                }
            }
        } catch (erro) {
            console.error("Erro ao salvar dados da orquestra:", erro);
            if (toastStatusAdmin) {
                toastStatusAdmin.style.color = "#f87171";
                toastStatusAdmin.textContent = "✕ Erro de conexão com o servidor.";
            }
        } finally {
            if (btnSalvar) {
                btnSalvar.disabled = false;
                btnSalvar.textContent = "Salvar Todas as Alterações";
            }
        }
    };

    window.adicionarVideoViaApi = async function () {
        const u = obterUsuarioAtual();
        if (!u || !u.isAdmin) return;

        const titulo = document.getElementById("novoVideoTitulo").value.trim();
        const video_url = document.getElementById("novoVideoUrl").value.trim();
        const thumbnail_url = document.getElementById("novoVideoThumb").value.trim();
        const data_apresentacao = document.getElementById("novoVideoTemporada").value.trim();

        if (!titulo || !video_url) {
            alert("Preencha o título e o link do vídeo.");
            return;
        }

        try {
            const resp = await fetch(`/api/orquestra/videos`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${u.token}`
                },
                body: JSON.stringify({
                    titulo,
                    video_url,
                    thumbnail_url,
                    data_apresentacao,
                    ordem: (dadosOrquestraCache.videos ? dadosOrquestraCache.videos.length + 1 : 1)
                })
            });

            const json = await resp.json();
            if (json.sucesso) {
                document.getElementById("novoVideoTitulo").value = "";
                document.getElementById("novoVideoUrl").value = "";
                document.getElementById("novoVideoThumb").value = "";
                document.getElementById("novoVideoTemporada").value = "";
                esconderFormNovoVideo();

                await carregarDadosOrquestra();
                renderizarListaVideosModal();
            } else {
                alert(json.mensagem || "Erro ao adicionar vídeo.");
            }
        } catch (erro) {
            console.error("Erro ao adicionar vídeo:", erro);
            alert("Erro de conexão com o servidor.");
        }
    };

    window.excluirVideoViaApi = async function (id_video) {
        if (!confirm("Deseja realmente remover este vídeo?")) return;

        const u = obterUsuarioAtual();
        if (!u || !u.isAdmin) return;

        try {
            const resp = await fetch(`/api/orquestra/videos/${id_video}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${u.token}`
                }
            });

            const json = await resp.json();
            if (json.sucesso) {
                await carregarDadosOrquestra();
                renderizarListaVideosModal();
            } else {
                alert(json.mensagem || "Erro ao excluir vídeo.");
            }
        } catch (erro) {
            console.error("Erro ao excluir vídeo:", erro);
        }
    };

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            if (videoModal && videoModal.classList.contains("modal-aberto")) {
                fecharVideoModal();
            }
            if (modalAdmin && modalAdmin.style.display === "flex") {
                fecharModalEdicaoOrquestra();
            }
        }
    });

    function inicializar() {
        checarPermissoesAdmin();
        carregarDadosOrquestra();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", inicializar);
    } else {
        inicializar();
    }
})();
