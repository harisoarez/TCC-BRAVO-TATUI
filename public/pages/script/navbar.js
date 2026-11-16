// Navbar

(function () {
    const API_BASE = (window.location.port === "3000" || (!window.location.port && window.location.protocol === "http:")) ? "" : "http://localhost:3000";

    function decodificarToken(token) {
        if (!token) return null;
        try {
            const partes = token.split(".");
            if (partes.length !== 3) return null;
            const payloadBase64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
            const jsonStr = decodeURIComponent(
                atob(payloadBase64)
                    .split("")
                    .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                    .join("")
            );
            return JSON.parse(jsonStr);
        } catch (e) {
            return null;
        }
    }

    function obterUsuarioLogado() {
        const token = localStorage.getItem("authToken");
        if (!token) return null;

        const payload = decodificarToken(token);
        let u = {};
        try {
            const usuarioJson = localStorage.getItem("usuario");
            if (usuarioJson) u = JSON.parse(usuarioJson);
        } catch (e) {}

        const tipoFinal = (payload?.tipo_usuario || u.tipo_usuario || u.tipo || "normal").toLowerCase();
        const nomeFinal = payload?.nome || u.nome || "Usuário";
        const emailFinal = payload?.email || u.email || "";
        const idFinal = payload?.id_usuario || u.id_usuario || u.id;

        return {
            id: idFinal,
            id_usuario: idFinal,
            nome: nomeFinal,
            email: emailFinal,
            tipo: tipoFinal,
            tipo_usuario: tipoFinal,
            foto_url: u.foto_url || "",
            descricao: u.descricao || "",
            telefone: u.telefone || "",
            token: token,
        };
    }

    function inicializarNavbar() {
        const nav = document.getElementById("nav-bar");
        if (!nav) return;

        const usuario = obterUsuarioLogado();
        const paginaAtual = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();

        const isOrquestra = paginaAtual.includes("orquestra");
        const isIndex = paginaAtual === "index.html" || paginaAtual === "" || paginaAtual === "index";
        const isFormacaoSelecionada = paginaAtual.includes("formacaoselecionada");
        const isFormacoes = paginaAtual.includes("formacao");
        const isInstSelecionado = paginaAtual.includes("instselecionado");
        const isInstrumentos = paginaAtual.includes("inst") || isOrquestra;
        const isCardapio = paginaAtual.includes("cardapio");
        const isCalendario = paginaAtual.includes("calendario");
        const isLogin = paginaAtual.includes("login");

        // Tema da página
        let temaPagina = "nav-tema-index";
        if (isOrquestra) {
            temaPagina = "nav-tema-orquestra";
        } else if (isCardapio) {
            temaPagina = "nav-tema-cardapio";
        } else if (isCalendario) {
            temaPagina = "nav-tema-calendario";
        } else if (isFormacaoSelecionada) {
            temaPagina = "nav-tema-formacao-selecionada";
        } else if (isFormacoes) {
            temaPagina = "nav-tema-formacoes";
        } else if (isInstSelecionado) {
            temaPagina = "nav-tema-inst-selecionado";
        } else if (isInstrumentos) {
            temaPagina = "nav-tema-instrumentos";
        } else if (isLogin) {
            temaPagina = "nav-tema-login";
        }

        
        const todosTemasNavbar = [
            "nav-tema-index",
            "nav-tema-orquestra",
            "nav-tema-cardapio",
            "nav-tema-calendario",
            "nav-tema-formacoes",
            "nav-tema-formacao-selecionada",
            "nav-tema-instrumentos",
            "nav-tema-inst-selecionado",
            "nav-tema-login"
        ];
        nav.classList.remove(...todosTemasNavbar);
        nav.classList.add(temaPagina);

        // Identifica se está na página do Instituto Musical (Aulas / Instrumentos)
        const isInstituto = (paginaAtual.includes("instrumentos") || isInstSelecionado) && !isOrquestra;
        const logoSrc = isInstituto ? "../images/logo_imbt.png" : "../images/logo_bravo.png";
        const logoTexto = isInstituto ? "IMBT" : "BRAVO TATUÍ";
        const logoTitulo = isInstituto ? "IMBT" : "Instituto Musical Bravo Tatuí";

        // Logo
        const logoHtml = `
            <div class="logo-container">
                <a href="./index.html" class="logo-link" title="${logoTitulo}">
                    <img src="${logoSrc}" alt="${logoTitulo}" class="logo-tilapia logo-img">
                    <span class="logo-text">${logoTexto}</span>
                </a>
            </div>
        `;

        // Links
        const linkCalendarioHtml = usuario ? `
            <a href="./calendario.html?token=${encodeURIComponent(usuario.token)}" class="${isCalendario ? 'link-ativo' : ''}">
                Calendário
            </a>
        ` : "";

        const linkPainelAdminHtml = (usuario && (usuario.tipo === "admin" || usuario.tipo === "owner")) ? `
            <a href="${API_BASE || 'http://localhost:3000'}/paginas/dashboard?token=${encodeURIComponent(usuario.token)}" style="color: #F5D696; font-weight:600;">
                Painel
            </a>
        ` : "";

        const linkMatriculaHtml = (usuario && (usuario.tipo === "aluno" || usuario.tipo === "normal")) ? `
            <a href="${API_BASE || 'http://localhost:3000'}/paginas/matricula?token=${encodeURIComponent(usuario.token)}" style="color: #38bdf8; font-weight:600;">
                Matrícula
            </a>
        ` : "";

        const linksCentraisHtml = `
            <div class="nav-links-center">
                <a href="./index.html" class="${isIndex ? 'link-ativo' : ''}">Início</a>
                <a href="./formacoes.html" class="${isFormacoes ? 'link-ativo' : ''}">Bravo Tatuí</a>
                <a href="./instrumentos.html" class="${isInstrumentos ? 'link-ativo' : ''}">Instituto Musical Bravo Tatuí</a>
                <a href="./cardapio.html" class="${isCardapio ? 'link-ativo' : ''}">Coffee Bravo</a>
                ${linkCalendarioHtml}
                ${linkPainelAdminHtml}
                ${linkMatriculaHtml}
            </div>
        `;

        // Usuário
        let areaUsuarioHtml = "";

        if (!usuario) {
            // Não autenticado
            areaUsuarioHtml = `
                <div class="nav-user-area">
                    <div class="user-guest-box">
                        <div class="avatar-guest" title="Não conectado">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                            </svg>
                        </div>
                        <a href="./login.html" class="btn-entrar-nav">Entrar</a>
                    </div>
                </div>
            `;
        } else {
            // LOGADO: Borda colorida por tipo de usuário (Sem Emojis nos Badges):
            
            
            
            
            let classeBorda = "borda-normal";
            let rotuloCargo = "Aluno";
            let badgeClass = "normal";

            if (usuario.tipo === "owner") {
                classeBorda = "borda-owner";
                rotuloCargo = "Proprietário";
                badgeClass = "owner";
            } else if (usuario.tipo === "admin") {
                classeBorda = "borda-admin";
                rotuloCargo = "Admin";
                badgeClass = "admin";
            } else if (usuario.tipo === "professor") {
                classeBorda = "borda-admin";
                rotuloCargo = "Professor";
                badgeClass = "admin";
            }

            const primeiroNome = usuario.nome.split(" ")[0];

            // Botão adicionar conta
            const botaoAdicionarConta = (usuario.tipo === "owner" || usuario.tipo === "admin") ? `
                <button type="button" class="btn-nav-adicionar-conta" onclick="window.abrirModalCriarConta()">
                    + Adicionar Conta
                </button>
            ` : "";

            const avatarConteudo = usuario.foto_url ? `
                <img src="${usuario.foto_url}" alt="${usuario.nome}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">
            ` : `
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
            `;

            areaUsuarioHtml = `
                <div class="nav-user-area">
                    <div class="user-logged-box">
                        ${botaoAdicionarConta}
                        <div class="avatar-perfil ${classeBorda}" onclick="window.abrirModalPerfilGlobal()" title="${usuario.nome} (${rotuloCargo}) - Clique para ver ou editar seu perfil" style="cursor: pointer; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                            ${avatarConteudo}
                        </div>
                        <div class="user-info-col" onclick="window.abrirModalPerfilGlobal()" title="Clique para ver ou editar seu perfil" style="cursor: pointer;">
                            <span class="user-nome-texto">${primeiroNome}</span>
                            <span class="user-badge-cargo ${badgeClass}">${rotuloCargo}</span>
                        </div>
                        <button type="button" class="btn-nav-sair-logout" onclick="window.fazerLogoutNav()" title="Encerrar sessão">
                            Sair
                        </button>
                    </div>
                </div>
            `;
        }

        
        nav.innerHTML = `
            ${logoHtml}
            ${linksCentraisHtml}
            <div class="nav-right-cluster">
                ${areaUsuarioHtml}
                <button type="button" class="btn-hamburger-nav" id="btnHamburgerNav" aria-label="Abrir menu de navegação" title="Abrir menu">
                    <span class="hamburger-bar"></span>
                    <span class="hamburger-bar"></span>
                    <span class="hamburger-bar"></span>
                </button>
            </div>
        `;

        // Menu mobile
        injetarMenuMobileDrawer(usuario, {
            isIndex,
            isFormacoes,
            isInstrumentos,
            isInstituto,
            isCardapio,
            isCalendario,
            isLogin,
            temaPagina
        });

        // Modal de perfil
        if (usuario) {
            injetarModalPerfilGlobal(usuario);
        }

        // Modal criar conta
        if (usuario && (usuario.tipo === "owner" || usuario.tipo === "admin")) {
            injetarModalCriarConta(usuario);
        }

        // Unifica cabeçalho superior (.header) e navbar (#nav-bar) em um wrapper sticky único em y=0
        // Isso elimina a colisão e parada mecânica que ocorria quando a navbar tentava grudar no topo
        let wrapper = document.getElementById("bravoHeaderGlobalWrapper");
        let headerTop = nav.previousElementSibling;
        if (!wrapper && headerTop && (headerTop.classList.contains("header") || headerTop.classList.contains("header-top") || headerTop.tagName === "HEADER")) {
            wrapper = document.createElement("div");
            wrapper.id = "bravoHeaderGlobalWrapper";
            headerTop.parentNode.insertBefore(wrapper, headerTop);
            wrapper.appendChild(headerTop);
            wrapper.appendChild(nav);
        } else if (wrapper && !headerTop) {
            headerTop = wrapper.querySelector(".header, .header-top, header.header");
        }

        // Aplica o mesmo tema no wrapper e no header superior para mesclar completamente
        if (wrapper) {
            wrapper.classList.remove(...todosTemasNavbar);
            wrapper.classList.add(temaPagina);
        }
        if (headerTop) {
            headerTop.classList.remove(...todosTemasNavbar);
            headerTop.classList.add(temaPagina);
        }

        // Configuração da Navbar Inteligente (Hide on Scroll Down, Show on Scroll Up)
        configurarNavbarScroll(nav, wrapper);
    }

    // Configuração de comportamento de rolagem inteligente para a navbar
    function configurarNavbarScroll(nav, wrapper) {
        const elementoAlvo = wrapper || nav;
        if (!elementoAlvo || elementoAlvo.dataset.scrollConfigurado === "true") return;
        elementoAlvo.dataset.scrollConfigurado = "true";

        let lastScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
        let accumulatedDelta = 0;
        let ticking = false;

        function isInteracaoAberta() {
            // Se o menu mobile drawer estiver aberto, não esconde a navbar
            const mobileDrawer = document.getElementById("menuMobileDrawer");
            if (mobileDrawer && mobileDrawer.classList.contains("aberto")) return true;

            // Se o modal de perfil de usuário estiver aberto, não esconde
            const modalPerfil = document.getElementById("modalPerfilGlobalSite");
            if (modalPerfil && !modalPerfil.classList.contains("oculto")) return true;

            // Se o modal de criação de conta estiver aberto, não esconde
            const modalConta = document.getElementById("modalCriarContaGlobal");
            if (modalConta && !modalConta.classList.contains("oculto")) return true;

            // Se o foco de teclado/acessibilidade estiver dentro da navbar, mantém visível
            if (nav.contains(document.activeElement) && document.activeElement !== document.body) return true;

            return false;
        }

        function ocultarHeader() {
            if (wrapper) {
                wrapper.classList.add("header-hidden");
                wrapper.classList.remove("header-visible");
            }
            nav.classList.add("nav-hidden");
            nav.classList.remove("nav-visible");
        }

        function exibirHeader() {
            if (wrapper) {
                wrapper.classList.remove("header-hidden");
                wrapper.classList.add("header-visible");
            }
            nav.classList.remove("nav-hidden");
            nav.classList.add("nav-visible");
        }

        function onScroll() {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const currentScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
                    const delta = currentScrollY - lastScrollY;

                    if (isInteracaoAberta()) {
                        exibirHeader();
                        accumulatedDelta = 0;
                    } else if (currentScrollY <= 8) {
                        // No topo absoluto da página: sempre visível
                        exibirHeader();
                        accumulatedDelta = 0;
                    } else if (delta > 0) {
                        // Rolagem para baixo (scroll down)
                        if (accumulatedDelta < 0) accumulatedDelta = 0;
                        accumulatedDelta += delta;

                        // Esconde imediatamente com a rolagem para baixo, sem esperar e sem congelar
                        if (accumulatedDelta > 4) {
                            ocultarHeader();
                        }
                    } else if (delta < 0) {
                        // Rolagem para cima (scroll up)
                        if (accumulatedDelta > 0) accumulatedDelta = 0;
                        accumulatedDelta += delta;

                        // Se rolou para cima pelo menos 5px, reaparece suavemente
                        if (accumulatedDelta < -5) {
                            exibirHeader();
                        }
                    }

                    lastScrollY = currentScrollY;
                    ticking = false;
                });
                ticking = true;
            }
        }

        window.addEventListener("scroll", onScroll, { passive: true });

        // Garante exibição caso a navegação por âncoras mude o scroll
        window.addEventListener("hashchange", () => {
            exibirHeader();
            accumulatedDelta = 0;
        });

        window.__exibirHeaderGlobal = exibirHeader;
    }

    // Navbar
    window.abrirMenuMobile = function () {
        if (typeof window.__exibirHeaderGlobal === "function") {
            window.__exibirHeaderGlobal();
        } else {
            const nav = document.getElementById("nav-bar");
            if (nav) {
                nav.classList.remove("nav-hidden");
                nav.classList.add("nav-visible");
            }
        }
        const drawer = document.getElementById("menuMobileDrawer");
        if (drawer) {
            drawer.classList.add("aberto");
            document.body.style.overflow = "hidden";
        }
    };

    window.fecharMenuMobile = function () {
        const drawer = document.getElementById("menuMobileDrawer");
        if (drawer) {
            drawer.classList.remove("aberto");
            document.body.style.overflow = "";
        }
    };

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            window.fecharMenuMobile();
        }
    });

    function injetarMenuMobileDrawer(usuario, paginas) {
        let drawerExistente = document.getElementById("menuMobileDrawer");
        if (drawerExistente) {
            drawerExistente.remove();
        }

        const linkCalendarioDrawer = usuario ? `
            <a href="./calendario.html?token=${encodeURIComponent(usuario.token)}" class="menu-mobile-link ${paginas.isCalendario ? 'link-ativo-mobile' : ''}" onclick="window.fecharMenuMobile();">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                <span>Calendário</span>
            </a>
        ` : "";

        const linkPainelDrawer = (usuario && (usuario.tipo === "admin" || usuario.tipo === "owner")) ? `
            <a href="${API_BASE || 'http://localhost:3000'}/paginas/dashboard?token=${encodeURIComponent(usuario.token)}" class="menu-mobile-link link-destaque-gold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                <span>Painel Administrativo</span>
            </a>
        ` : "";

        const linkMatriculaDrawer = (usuario && (usuario.tipo === "aluno" || usuario.tipo === "normal")) ? `
            <a href="${API_BASE || 'http://localhost:3000'}/paginas/matricula?token=${encodeURIComponent(usuario.token)}" class="menu-mobile-link link-destaque-blue">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                <span>Matrícula do Aluno</span>
            </a>
        ` : "";

        const linkAddContaDrawer = (usuario && (usuario.tipo === "admin" || usuario.tipo === "owner")) ? `
            <button type="button" class="menu-mobile-btn-addconta" onclick="window.fecharMenuMobile(); window.abrirModalCriarConta();">
                + Adicionar Conta de Usuário
            </button>
        ` : "";

        let userAreaDrawerHtml = "";
        if (!usuario) {
            userAreaDrawerHtml = `
                <div class="menu-mobile-user-card guest">
                    <div class="avatar-guest-mobile">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                    </div>
                    <div class="guest-info-mobile">
                        <span>Olá, Visitante</span>
                        <a href="./login.html" class="btn-entrar-drawer">Fazer Login</a>
                    </div>
                </div>
            `;
        } else {
            let rotuloCargo = "Aluno";
            let badgeClass = "normal";
            if (usuario.tipo === "owner") { rotuloCargo = "Proprietário"; badgeClass = "owner"; }
            else if (usuario.tipo === "admin") { rotuloCargo = "Admin"; badgeClass = "admin"; }
            else if (usuario.tipo === "professor") { rotuloCargo = "Professor"; badgeClass = "admin"; }

            const avatarMobile = usuario.foto_url ? `
                <img src="${usuario.foto_url}" alt="${usuario.nome}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">
            ` : `
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
            `;

            userAreaDrawerHtml = `
                <div class="menu-mobile-user-card logged">
                    <div class="user-card-main-mobile" onclick="window.fecharMenuMobile(); window.abrirModalPerfilGlobal();" style="cursor: pointer;">
                        <div class="avatar-perfil-mobile">
                            ${avatarMobile}
                        </div>
                        <div class="user-dados-mobile">
                            <span class="user-nome-mobile">${usuario.nome}</span>
                            <span class="user-badge-cargo ${badgeClass}">${rotuloCargo}</span>
                        </div>
                    </div>
                    <div class="user-card-botoes-mobile">
                        <button type="button" class="btn-drawer-perfil" onclick="window.fecharMenuMobile(); window.abrirModalPerfilGlobal();">Editar Perfil</button>
                        <button type="button" class="btn-drawer-sair" onclick="window.fazerLogoutNav();">Sair</button>
                    </div>
                </div>
            `;
        }

        const drawerTemaClasse = paginas.temaPagina ? `drawer-${paginas.temaPagina}` : "";
        let instaLinkDrawer = "https://www.instagram.com/bravo_tatui/";
        let instaNomeDrawer = "@bravo_tatui";
        if (paginas.isInstrumentos || paginas.isOrquestra || paginas.isInstSelecionado) {
            instaLinkDrawer = "https://www.instagram.com/imbtoficial/";
            instaNomeDrawer = "@imbtoficial";
        } else if (paginas.isCardapio) {
            instaLinkDrawer = "https://www.instagram.com/coffee_bravo/";
            instaNomeDrawer = "@coffee_bravo";
        }

        const isInstitutoMobile = paginas.isInstituto || (paginas.isInstrumentos && !paginas.isOrquestra);
        const logoSrcMobile = isInstitutoMobile ? "../images/logo_imbt.png" : "../images/logo_bravo.png";
        const logoTextoMobile = isInstitutoMobile ? "IMBT" : "BRAVO TATUÍ";
        const logoTituloMobile = isInstitutoMobile ? "IMBT" : "Instituto Musical Bravo Tatuí";

        const drawerHtml = `
            <div id="menuMobileDrawer" class="menu-mobile-drawer-overlay ${drawerTemaClasse}" role="dialog" aria-modal="true" aria-label="Menu de Navegação">
                <div class="menu-mobile-drawer">
                    <div class="menu-mobile-header">
                        <a href="./index.html" class="menu-mobile-logo-link" onclick="window.fecharMenuMobile();" title="${logoTituloMobile}">
                            <img src="${logoSrcMobile}" alt="${logoTituloMobile}" class="menu-logo-img">
                            <span class="menu-logo-text">${logoTextoMobile}</span>
                        </a>
                        <button type="button" class="btn-fechar-menu-mobile" id="btnFecharMenuMobile" aria-label="Fechar menu">&times;</button>
                    </div>

                    <div class="menu-mobile-scrollable">
                        ${userAreaDrawerHtml}

                        <nav class="menu-mobile-nav">
                            <a href="./index.html" class="menu-mobile-link ${paginas.isIndex ? 'link-ativo-mobile' : ''}" onclick="window.fecharMenuMobile();">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
                                <span>Início</span>
                            </a>
                            <a href="./formacoes.html" class="menu-mobile-link ${paginas.isFormacoes ? 'link-ativo-mobile' : ''}" onclick="window.fecharMenuMobile();">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
                                <span>Bravo Tatuí (Eventos)</span>
                            </a>
                            <a href="./instrumentos.html" class="menu-mobile-link ${paginas.isInstrumentos ? 'link-ativo-mobile' : ''}" onclick="window.fecharMenuMobile();">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>
                                <span>Instituto Musical Bravo Tatuí</span>
                            </a>
                            <a href="./cardapio.html" class="menu-mobile-link ${paginas.isCardapio ? 'link-ativo-mobile' : ''}" onclick="window.fecharMenuMobile();">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"></path><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path><line x1="6" y1="1" x2="6" y2="4"></line><line x1="10" y1="1" x2="10" y2="4"></line><line x1="14" y1="1" x2="14" y2="4"></line></svg>
                                <span>Coffee Bravo</span>
                            </a>
                            ${linkCalendarioDrawer}
                            ${linkPainelDrawer}
                            ${linkMatriculaDrawer}
                            ${linkAddContaDrawer}
                        </nav>

                        <div class="menu-mobile-footer">
                            <a href="https://wa.me/5515996257683" target="_blank" class="btn-drawer-whatsapp">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                                <span>WhatsApp: (15) 99625-7683</span>
                            </a>
                            <a href="${instaLinkDrawer}" target="_blank" rel="noopener noreferrer" class="btn-drawer-insta">
                                <img src="../images/Instagram_icon.png" alt="Instagram" width="16" height="16">
                                <span>${instaNomeDrawer}</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML("beforeend", drawerHtml);

        const btnHamburguer = document.getElementById("btnHamburgerNav");
        const btnFechar = document.getElementById("btnFecharMenuMobile");
        const overlay = document.getElementById("menuMobileDrawer");

        if (btnHamburguer) {
            btnHamburguer.onclick = window.abrirMenuMobile;
        }
        if (btnFechar) {
            btnFechar.onclick = window.fecharMenuMobile;
        }
        if (overlay) {
            overlay.onclick = function (e) {
                if (e.target === overlay) window.fecharMenuMobile();
            };
        }
    }

    // Modal adicionar conta
    function injetarModalCriarConta(usuarioLogado) {
        if (document.getElementById("modalCriarContaGlobal")) return;

        const isOwner = usuarioLogado.tipo === "owner";

        const campoTipoUsuario = isOwner ? `
            <div class="form-grupo-conta">
                <label for="campoNovoTipo">Tipo de Conta (Permissão do Proprietário)</label>
                <select id="campoNovoTipo" onchange="window.alternarTipoContaGlobal(this.value)">
                    <option value="normal">Aluno</option>
                    <option value="professor">Professor (Docente)</option>
                    <option value="admin">Administrador</option>
                </select>
                <small style="color: #94a3b8; font-size: 11px;">Como Proprietário, você pode criar contas com nível de Administrador, Professor ou Aluno.</small>
            </div>
        ` : `
            <div class="form-grupo-conta">
                <label for="campoNovoTipo">Tipo de Conta</label>
                <select id="campoNovoTipo" onchange="window.alternarTipoContaGlobal(this.value)">
                    <option value="normal">Aluno</option>
                    <option value="professor">Professor (Docente)</option>
                </select>
                <small style="color: #94a3b8; font-size: 11px;">Administradores podem criar contas de Alunos e Professores.</small>
            </div>
        `;

        const cursosPadrao = ['Piano', 'Violino', 'Bateria', 'Canto', 'Violão', 'Clarinete', 'Saxofone', 'Flauta', 'Teoria Musical'];
        const especialidadesPadrao = [
            'Piano', 'Violino', 'Violoncelo', 'Viola de Arco', 'Contrabaixo Acústico',
            'Flauta Transversal', 'Saxofone', 'Clarinete', 'Trompete', 'Bateria Acústica',
            'Violão Acústico', 'Canto', 'Teoria Musical'
        ];

        const chipsCursosHtml = cursosPadrao.map((c, i) => `
            <label class="tag-check-chip ${i === 0 ? 'ativo' : ''}">
                <input type="checkbox" name="cursosContaSite" value="${c}" ${i === 0 ? 'checked' : ''}>
                <span>${c}</span>
            </label>
        `).join('');

        const chipsEspHtml = especialidadesPadrao.map((esp, i) => `
            <label class="tag-check-chip ${i === 0 ? 'ativo' : ''}">
                <input type="checkbox" name="espContaSite" value="${esp}" ${i === 0 ? 'checked' : ''}>
                <span>${esp}</span>
            </label>
        `).join('');

        const modalDiv = document.createElement("div");
        modalDiv.id = "modalCriarContaGlobal";
        modalDiv.className = "modal-overlay-conta oculto";
        modalDiv.innerHTML = `
            <div class="modal-card-conta">
                <div class="modal-header-conta">
                    <h2>Adicionar Nova Conta</h2>
                    <button type="button" class="btn-fechar-modal-conta" onclick="window.fecharModalCriarConta()">&times;</button>
                </div>

                <div id="feedbackCriarConta" class="feedback-criar-conta"></div>

                <form id="formCriarContaGlobal">
                    <div class="form-grupo-conta">
                        <label for="campoNovoNome">Nome Completo</label>
                        <input type="text" id="campoNovoNome" placeholder="Ex: Maria Clara Silva" required>
                    </div>

                    <div class="form-grupo-conta">
                        <label for="campoNovoEmail">E-mail</label>
                        <input type="email" id="campoNovoEmail" placeholder="usuario@exemplo.com" required>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <div class="form-grupo-conta">
                            <label for="campoNovoCPF">CPF</label>
                            <input type="text" id="campoNovoCPF" placeholder="000.000.000-00">
                        </div>
                        <div class="form-grupo-conta">
                            <label for="campoNovoTel">Celular / Telefone</label>
                            <input type="text" id="campoNovoTel" placeholder="(15) 99999-0000">
                        </div>
                    </div>

                    ${campoTipoUsuario}

                    <!-- Seção Aluno -->
                    <div id="grupoAlunoContaGlobal">
                        <div class="form-grupo-conta" id="grupoDataNascConta">
                            <label for="campoDataNascimento">Data de Nascimento</label>
                            <input type="date" id="campoDataNascimento">
                            <small style="color: #94a3b8; font-size: 11px;">Usada para controle acadêmico e aniversários do aluno.</small>
                        </div>

                        <div class="form-grupo-conta" id="grupoCursosConta">
                            <label>Cursos Matriculados (Selecione 1 ou mais)</label>
                            <div class="chips-grid">
                                ${chipsCursosHtml}
                            </div>
                            <small style="color: #94a3b8; font-size: 11px;">O aluno pode cursar mais de um instrumento simultaneamente.</small>
                        </div>
                    </div>

                    <!-- Seção Professor -->
                    <div id="grupoProfessorContaGlobal" style="display: none;">
                        <div class="form-grupo-conta" id="grupoEspecialidadesConta">
                            <label>Especialidades / Instrumentos Lecionados (Selecione 1 ou mais)</label>
                            <div class="chips-grid">
                                ${chipsEspHtml}
                            </div>
                            <small style="color: #94a3b8; font-size: 11px;">O professor pode lecionar mais de um instrumento no Instituto Bravo.</small>
                        </div>
                    </div>

                    <div class="form-grupo-conta">
                        <label>Senha Gerada Automaticamente</label>
                        <div class="box-senha-gerada">
                            <div class="linha-senha">
                                <input type="text" id="campoSenhaGerada" class="input-senha-gerada" readonly required>
                                <button type="button" class="btn-acao-senha" onclick="window.gerarNovaSenha()">Gerar Outra</button>
                                <button type="button" id="btnCopiarSenha" class="btn-acao-senha" onclick="window.copiarSenhaGerada()">Copiar</button>
                            </div>
                            <div class="aviso-envio-manual">
                                <span>Copie e envie esta senha para o usuário manualmente. No primeiro acesso, o usuário deverá trocá-la (mín. 8 e máx. 20 caracteres).</span>
                            </div>
                        </div>
                    </div>

                    <button type="submit" id="btnSubmitConta" class="btn-submit-criar-conta">Criar Conta</button>
                </form>
            </div>
        `;

        document.body.appendChild(modalDiv);

        
        modalDiv.addEventListener("change", function(e) {
            if (e.target.matches('.tag-check-chip input[type="checkbox"]')) {
                const label = e.target.closest('.tag-check-chip');
                if (label) {
                    label.classList.toggle('ativo', e.target.checked);
                }
            }
        });

        
        document.getElementById("formCriarContaGlobal").addEventListener("submit", processarCriacaoConta);
    }

    window.alternarTipoContaGlobal = function(tipo) {
        const grupoAluno = document.getElementById("grupoAlunoContaGlobal");
        const grupoProf = document.getElementById("grupoProfessorContaGlobal");
        if (tipo === "normal" || tipo === "aluno") {
            if (grupoAluno) grupoAluno.style.display = "block";
            if (grupoProf) grupoProf.style.display = "none";
        } else if (tipo === "professor") {
            if (grupoAluno) grupoAluno.style.display = "none";
            if (grupoProf) grupoProf.style.display = "block";
        } else {
            if (grupoAluno) grupoAluno.style.display = "none";
            if (grupoProf) grupoProf.style.display = "none";
        }
    };

    // Gerar senha
    function gerarSenhaAleatoria() {
        const maiusculas = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const minusculas = "abcdefghijkmnpqrstuvwxyz";
        const numeros = "23456789";
        const simbolos = "@#$%&!";

        let senha = "";
        senha += maiusculas.charAt(Math.floor(Math.random() * maiusculas.length));
        senha += minusculas.charAt(Math.floor(Math.random() * minusculas.length));
        senha += numeros.charAt(Math.floor(Math.random() * numeros.length));
        senha += simbolos.charAt(Math.floor(Math.random() * simbolos.length));

        const todos = maiusculas + minusculas + numeros + simbolos;
        for (let i = 0; i < 6; i++) {
            senha += todos.charAt(Math.floor(Math.random() * todos.length));
        }

        
        return senha.split("").sort(() => 0.5 - Math.random()).join("");
    }

    window.gerarNovaSenha = function () {
        const input = document.getElementById("campoSenhaGerada");
        if (input) {
            input.value = gerarSenhaAleatoria();
        }
    };

    window.copiarSenhaGerada = function () {
        const input = document.getElementById("campoSenhaGerada");
        const btn = document.getElementById("btnCopiarSenha");
        if (!input || !input.value) return;

        navigator.clipboard.writeText(input.value).then(() => {
            if (btn) {
                const original = btn.textContent;
                btn.textContent = "✓ Copiado!";
                btn.style.borderColor = "#22c55e";
                btn.style.color = "#86efac";
                setTimeout(() => {
                    btn.textContent = original;
                    btn.style.borderColor = "";
                    btn.style.color = "";
                }, 2000);
            }
        }).catch(() => {
            input.select();
            document.execCommand("copy");
            alert("Senha copiada para a área de transferência!");
        });
    };

    window.abrirModalCriarConta = function () {
        if (typeof window.__exibirHeaderGlobal === "function") {
            window.__exibirHeaderGlobal();
        } else {
            const nav = document.getElementById("nav-bar");
            if (nav) {
                nav.classList.remove("nav-hidden");
                nav.classList.add("nav-visible");
            }
        }
        const modal = document.getElementById("modalCriarContaGlobal");
        if (!modal) return;
        window.gerarNovaSenha();
        const fb = document.getElementById("feedbackCriarConta");
        if (fb) fb.style.display = "none";
        modal.classList.remove("oculto");
    };

    window.fecharModalCriarConta = function () {
        const modal = document.getElementById("modalCriarContaGlobal");
        if (modal) modal.classList.add("oculto");
    };

    async function processarCriacaoConta(e) {
        e.preventDefault();

        const btn = document.getElementById("btnSubmitConta");
        const fb = document.getElementById("feedbackCriarConta");
        const token = localStorage.getItem("authToken");

        const nome = document.getElementById("campoNovoNome").value.trim();
        const email = document.getElementById("campoNovoEmail").value.trim();
        const cpf = document.getElementById("campoNovoCPF").value.trim();
        const telefone = document.getElementById("campoNovoTel").value.trim();
        const tipo_usuario = document.getElementById("campoNovoTipo").value;
        const data_nascimento = document.getElementById("campoDataNascimento") ? document.getElementById("campoDataNascimento").value : null;
        const senha = document.getElementById("campoSenhaGerada").value;

        const cursosChecked = Array.from(document.querySelectorAll('input[name="cursosContaSite"]:checked')).map(cb => cb.value.trim());
        const espChecked = Array.from(document.querySelectorAll('input[name="espContaSite"]:checked')).map(cb => cb.value.trim());

        if ((tipo_usuario === "normal" || tipo_usuario === "aluno") && cursosChecked.length === 0) {
            fb.className = "feedback-criar-conta erro";
            fb.textContent = "Selecione ao menos um curso para o aluno.";
            fb.style.display = "block";
            return;
        }

        if (tipo_usuario === "professor" && espChecked.length === 0) {
            fb.className = "feedback-criar-conta erro";
            fb.textContent = "Selecione ao menos uma especialidade para o professor.";
            fb.style.display = "block";
            return;
        }

        btn.disabled = true;
        btn.textContent = "Cadastrando conta...";

        try {
            const resp = await fetch(`${API_BASE}/api/usuarios/criar-conta`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    nome,
                    cpf,
                    email,
                    telefone,
                    tipo_usuario,
                    data_nascimento,
                    cursos: cursosChecked,
                    especialidades: espChecked,
                    senha
                }),
            });

            const dados = await resp.json();

            if (dados.sucesso) {
                fb.className = "feedback-criar-conta sucesso";
                fb.innerHTML = `
                    <strong>Conta criada com sucesso!</strong><br>
                    E-mail: <code>${email}</code><br>
                    Senha Inicial: <code>${senha}</code><br>
                    <em>A senha foi gerada. Copie-a e envie manualmente para o usuário.</em>
                `;
                fb.style.display = "block";
                document.getElementById("formCriarContaGlobal").reset();
                window.gerarNovaSenha();
            } else {
                fb.className = "feedback-criar-conta erro";
                fb.textContent = dados.mensagem || "Erro ao cadastrar conta.";
                fb.style.display = "block";
            }
        } catch (erro) {
            fb.className = "feedback-criar-conta erro";
            fb.textContent = "Erro de conexão com o servidor.";
            fb.style.display = "block";
        } finally {
            btn.disabled = false;
            btn.textContent = "Criar Conta";
        }
    }

    function injetarModalPerfilGlobal(usuarioLogado) {
        if (document.getElementById("modalPerfilGlobalSite")) return;

        const modalDiv = document.createElement("div");
        modalDiv.id = "modalPerfilGlobalSite";
        modalDiv.className = "oculto";
        modalDiv.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); display:none; align-items:center; justify-content:center; z-index:99999;";

        let rotuloCargo = "Aluno";
        if (usuarioLogado.tipo === "owner") rotuloCargo = "Proprietário";
        else if (usuarioLogado.tipo === "admin") rotuloCargo = "Administrador";
        else if (usuarioLogado.tipo === "professor") rotuloCargo = "Professor";

        const fotoSrc = usuarioLogado.foto_url || "";
        const placeholderAvatar = fotoSrc ? `
            <img src="${fotoSrc}" id="sitePreviewFotoPerfil" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">
        ` : `
            <div id="sitePreviewPlaceholder" style="font-size: 26px; color: #F5D696; font-weight: bold;">
                ${(usuarioLogado.nome || 'U').charAt(0)}
            </div>
        `;

        modalDiv.innerHTML = `
            <div style="background:#ffffff; color:#0f172a; width:92%; max-width:480px; border-radius:12px; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.3); font-family:sans-serif; position:relative;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; border-bottom:1px solid #e2e8f0; padding-bottom:12px;">
                    <h3 style="margin:0; font-size:18px; font-weight:800; color:#0f172a;">Meu Perfil de Usuário</h3>
                    <button type="button" onclick="window.fecharModalPerfilGlobal()" style="background:none; border:none; font-size:24px; cursor:pointer; color:#64748b; line-height:1;">&times;</button>
                </div>

                <div style="display:flex; align-items:center; gap:16px; margin-bottom:18px; background:#f8fafc; padding:12px; border-radius:10px; border:1px solid #e2e8f0;">
                    <div style="width:60px; height:60px; border-radius:50%; background:#0f172a; display:flex; align-items:center; justify-content:center; overflow:hidden; border:2px solid #F5D696; flex-shrink:0;">
                        ${placeholderAvatar}
                    </div>
                    <div>
                        <h4 style="margin:0 0 4px 0; font-size:16px; font-weight:800; color:#0f172a;">${usuarioLogado.nome}</h4>
                        <p style="margin:0; font-size:12.5px; color:#64748b;">${usuarioLogado.email} • <strong>${rotuloCargo}</strong></p>
                    </div>
                </div>

                <form id="formPerfilUsuarioSite" enctype="multipart/form-data">
                    <div style="margin-bottom:14px; text-align:left;">
                        <label for="campoSiteFotoPerfil" style="display:block; font-size:12.5px; font-weight:700; margin-bottom:6px; color:#334155;">Trocar Foto de Perfil</label>
                        <input type="file" id="campoSiteFotoPerfil" name="foto" accept="image/*" style="width:100%; font-size:13px; padding:6px; border:1px solid #cbd5e1; border-radius:6px; box-sizing:border-box;">
                        <small style="color:#64748b; font-size:11px;">Formatos aceitos: JPG, PNG, WEBP (até 4MB).</small>
                    </div>

                    <div style="margin-bottom:14px; text-align:left;">
                        <label for="campoSiteTelefone" style="display:block; font-size:12.5px; font-weight:700; margin-bottom:6px; color:#334155;">Telefone / Celular</label>
                        <input type="text" id="campoSiteTelefone" name="telefone" value="${usuarioLogado.telefone || ''}" placeholder="(15) 99999-0000" style="width:100%; font-size:13.5px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; box-sizing:border-box;">
                    </div>

                    <div style="margin-bottom:18px; text-align:left;">
                        <label for="campoSiteDescricao" style="display:block; font-size:12.5px; font-weight:700; margin-bottom:6px; color:#334155;">Sobre Mim / Descrição</label>
                        <textarea id="campoSiteDescricao" name="descricao" rows="3" placeholder="Escreva uma breve descrição..." style="width:100%; font-size:13px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; box-sizing:border-box; resize:vertical;">${usuarioLogado.descricao || ''}</textarea>
                    </div>

                    <div id="mensagemFeedbackPerfilSite" style="display:none; padding:8px 12px; border-radius:6px; font-size:12.5px; margin-bottom:12px; font-weight:600;"></div>

                    <div style="display:flex; justify-content:flex-end; gap:10px;">
                        <button type="button" onclick="window.fecharModalPerfilGlobal()" style="padding:9px 16px; border:1px solid #cbd5e1; background:#f1f5f9; color:#475569; border-radius:6px; font-weight:600; cursor:pointer;">Cancelar</button>
                        <button type="submit" id="btnSalvarPerfilSite" style="padding:9px 20px; border:none; background:#0f172a; color:#F5D696; border-radius:6px; font-weight:700; cursor:pointer;">Salvar Alterações</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modalDiv);

        window.abrirModalPerfilGlobal = function() {
            if (typeof window.__exibirHeaderGlobal === "function") {
                window.__exibirHeaderGlobal();
            } else {
                const nav = document.getElementById("nav-bar");
                if (nav) {
                    nav.classList.remove("nav-hidden");
                    nav.classList.add("nav-visible");
                }
            }
            modalDiv.classList.remove("oculto");
            modalDiv.style.display = "flex";
        };

        window.fecharModalPerfilGlobal = function() {
            modalDiv.classList.add("oculto");
            modalDiv.style.display = "none";
        };

        const formPerfil = document.getElementById("formPerfilUsuarioSite");
        if (formPerfil) {
            formPerfil.addEventListener("submit", async function(e) {
                e.preventDefault();
                const btn = document.getElementById("btnSalvarPerfilSite");
                const feedback = document.getElementById("mensagemFeedbackPerfilSite");
                btn.disabled = true;
                btn.textContent = "Salvando perfil...";

                const token = usuarioLogado.token || localStorage.getItem("authToken");
                const formData = new FormData(this);

                try {
                    const resp = await fetch(`${API_BASE || 'http://localhost:3000'}/api/usuarios/perfil`, {
                        method: "POST",
                        headers: token ? { Authorization: "Bearer " + token } : {},
                        body: formData,
                    });
                    const dados = await resp.json();

                    if (dados.sucesso) {
                        feedback.style.display = "block";
                        feedback.style.background = "#dcfce7";
                        feedback.style.color = "#15803d";
                        feedback.textContent = "✓ " + dados.mensagem;

                        if (dados.fotoUrl) usuarioLogado.foto_url = dados.fotoUrl;
                        if (dados.descricao !== undefined) usuarioLogado.descricao = dados.descricao;
                        const novoTel = document.getElementById("campoSiteTelefone").value;
                        if (novoTel) usuarioLogado.telefone = novoTel;

                        
                        const dadosSalvar = {
                            id_usuario: usuarioLogado.id_usuario || usuarioLogado.id,
                            id: usuarioLogado.id_usuario || usuarioLogado.id,
                            nome: usuarioLogado.nome,
                            email: usuarioLogado.email,
                            tipo_usuario: usuarioLogado.tipo_usuario || usuarioLogado.tipo,
                            tipo: usuarioLogado.tipo,
                            foto_url: usuarioLogado.foto_url,
                            descricao: usuarioLogado.descricao,
                            telefone: usuarioLogado.telefone,
                        };
                        localStorage.setItem("usuario", JSON.stringify(dadosSalvar));

                        setTimeout(() => {
                            window.location.reload();
                        }, 900);
                    } else {
                        feedback.style.display = "block";
                        feedback.style.background = "#fee2e2";
                        feedback.style.color = "#b91c1c";
                        feedback.textContent = "Erro: " + (dados.mensagem || "Falha ao salvar perfil.");
                    }
                } catch (err) {
                    feedback.style.display = "block";
                    feedback.style.background = "#fee2e2";
                    feedback.style.color = "#b91c1c";
                    feedback.textContent = "Erro de conexão ao salvar perfil.";
                } finally {
                    btn.disabled = false;
                    btn.textContent = "Salvar Alterações";
                }
            });
        }
    }

    window.fazerLogoutNav = async function () {
        try {
            await fetch(`${API_BASE || 'http://localhost:3000'}/api/logout`, { credentials: "include" });
        } catch (e) {}
        localStorage.removeItem("authToken");
        localStorage.removeItem("usuario");
        sessionStorage.clear();
        alert("Sessão finalizada.");
        window.location.href = "./login.html";
    };

    
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", inicializarNavbar);
    } else {
        inicializarNavbar();
    }
})();
