const orquestraModel = require("../models/orquestraModel");

const orquestraController = {
    async obterDados(req, res) {
        try {
            const conteudo = await orquestraModel.obterConteudo();
            const videos = await orquestraModel.listarVideos(true);

            return res.status(200).json({
                sucesso: true,
                dados: {
                    conteudo: conteudo || {
                        titulo: "ORQUESTRA DO INSTITUTO MUSICAL BRAVO TATUÍ",
                        subtitulo: "Música, formação e transformação social na Capital da Música",
                        imagem_hero: "../images/orquestra/orquestra-imbt-principal.webp",
                        legenda_hero: "Integrantes da Orquestra do Instituto Musical Bravo Tatuí",
                        historia_p1: "Fundada em 2023, a Orquestra do Instituto Musical Bravo Tatuí é um projeto cultural sem fins lucrativos que promove a formação musical de crianças e jovens. Com 28 integrantes, já se apresentou em espaços como o Museu Paulo Setúbal, a Praça da Matriz de Tatuí, o Céu das Artes e instituições da região.",
                        historia_p2: "Seu repertório reúne obras de Bach, Mozart, Beethoven e Tchaikovsky, trilhas sonoras e músicas populares. A Orquestra integra o trabalho do IMBT, fundado em 2020, e aproxima a comunidade da música por meio de ensaios, apresentações públicas e prática coletiva."
                    },
                    videos: videos || []
                }
            });
        } catch (erro) {
            console.error("Erro na rota GET /api/orquestra:", erro);
            return res.status(500).json({
                sucesso: false,
                mensagem: "Erro ao buscar informações da Orquestra."
            });
        }
    },

    async atualizarConteudo(req, res) {
        try {
            const dados = req.body;
            await orquestraModel.atualizarConteudo(dados);
            const atualizado = await orquestraModel.obterConteudo();

            return res.status(200).json({
                sucesso: true,
                mensagem: "Conteúdo da Orquestra atualizado com sucesso!",
                dados: atualizado
            });
        } catch (erro) {
            console.error("Erro na rota PUT /api/orquestra:", erro);
            return res.status(500).json({
                sucesso: false,
                mensagem: "Erro ao atualizar conteúdo da página da Orquestra."
            });
        }
    },

    async listarVideos(req, res) {
        try {
            const videos = await orquestraModel.listarVideos(true);
            return res.status(200).json({
                sucesso: true,
                dados: videos
            });
        } catch (erro) {
            console.error("Erro ao listar vídeos da orquestra:", erro);
            return res.status(500).json({
                sucesso: false,
                mensagem: "Erro ao listar vídeos da orquestra."
            });
        }
    },

    async criarVideo(req, res) {
        try {
            const { titulo, video_url, thumbnail_url, data_apresentacao, ordem } = req.body;

            if (!titulo || !video_url) {
                return res.status(400).json({
                    sucesso: false,
                    mensagem: "Título e Link do Vídeo são obrigatórios."
                });
            }

            let urlFinal = video_url.trim();
            if (urlFinal.includes("watch?v=")) {
                urlFinal = urlFinal.replace("watch?v=", "embed/");
            } else if (urlFinal.includes("youtu.be/")) {
                urlFinal = urlFinal.replace("youtu.be/", "www.youtube.com/embed/");
            }

            const id = await orquestraModel.criarVideo({
                titulo: titulo.trim(),
                video_url: urlFinal,
                thumbnail_url: thumbnail_url ? thumbnail_url.trim() : "/images/orquestra/orquestra-imbt-principal.webp",
                data_apresentacao: data_apresentacao ? data_apresentacao.trim() : "",
                ordem: ordem ? Number(ordem) : 0
            });

            return res.status(201).json({
                sucesso: true,
                mensagem: "Vídeo cadastrado com sucesso!",
                id_video: id
            });
        } catch (erro) {
            console.error("Erro ao criar vídeo da orquestra:", erro);
            return res.status(500).json({
                sucesso: false,
                mensagem: "Erro ao cadastrar novo vídeo."
            });
        }
    },

    async atualizarVideo(req, res) {
        try {
            const id = req.params.id;
            const dados = req.body;

            if (dados.video_url) {
                let urlFinal = dados.video_url.trim();
                if (urlFinal.includes("watch?v=")) {
                    urlFinal = urlFinal.replace("watch?v=", "embed/");
                } else if (urlFinal.includes("youtu.be/")) {
                    urlFinal = urlFinal.replace("youtu.be/", "www.youtube.com/embed/");
                }
                dados.video_url = urlFinal;
            }

            await orquestraModel.atualizarVideo(id, dados);

            return res.status(200).json({
                sucesso: true,
                mensagem: "Vídeo atualizado com sucesso!"
            });
        } catch (erro) {
            console.error("Erro ao atualizar vídeo da orquestra:", erro);
            return res.status(500).json({
                sucesso: false,
                mensagem: "Erro ao atualizar dados do vídeo."
            });
        }
    },

    async excluirVideo(req, res) {
        try {
            const id = req.params.id;
            await orquestraModel.excluirVideo(id);

            return res.status(200).json({
                sucesso: true,
                mensagem: "Vídeo removido com sucesso!"
            });
        } catch (erro) {
            console.error("Erro ao excluir vídeo da orquestra:", erro);
            return res.status(500).json({
                sucesso: false,
                mensagem: "Erro ao remover vídeo."
            });
        }
    }
};

module.exports = orquestraController;
