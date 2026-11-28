const pool = require("../config/database");

const orquestraModel = {
    async garantirTabela() {
        try {
            await pool.query(`
                CREATE TABLE IF NOT EXISTS orquestra_conteudo (
                    id_conteudo INT PRIMARY KEY AUTO_INCREMENT,
                    titulo VARCHAR(150) NOT NULL DEFAULT 'ORQUESTRA DO INSTITUTO MUSICAL BRAVO TATUÍ',
                    subtitulo VARCHAR(255) DEFAULT 'Música, formação e transformação social na Capital da Música',
                    imagem_hero VARCHAR(500) DEFAULT '../images/orquestra/orquestra-imbt-principal.webp',
                    legenda_hero VARCHAR(255) DEFAULT 'Integrantes da Orquestra do Instituto Musical Bravo Tatuí',
                    historia_p1 TEXT,
                    historia_p2 TEXT,
                    ensaios VARCHAR(255) DEFAULT NULL,
                    participacao VARCHAR(255) DEFAULT NULL,
                    inscricoes VARCHAR(255) DEFAULT NULL,
                    instrumentos VARCHAR(255) DEFAULT NULL,
                    maestro_nome VARCHAR(150) DEFAULT NULL,
                    maestro_cargo VARCHAR(150) DEFAULT NULL,
                    maestro_subtitulo VARCHAR(150) DEFAULT NULL,
                    maestro_foto VARCHAR(500) DEFAULT NULL,
                    maestro_bio TEXT,
                    youtube_url VARCHAR(500) DEFAULT NULL,
                    data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);

            await pool.query(`
                CREATE TABLE IF NOT EXISTS orquestra_video (
                    id_video INT PRIMARY KEY AUTO_INCREMENT,
                    titulo VARCHAR(150) NOT NULL,
                    video_url VARCHAR(500) NOT NULL,
                    thumbnail_url VARCHAR(500) NULL,
                    data_apresentacao VARCHAR(100) NULL,
                    ordem INT DEFAULT 0,
                    ativo TINYINT(1) DEFAULT 1,
                    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);

            const [conteudos] = await pool.query("SELECT COUNT(*) AS total FROM orquestra_conteudo");
            if (conteudos[0].total === 0) {
                console.log("Inserindo conteúdo inicial da Orquestra Bravo Tatuí...");
                await pool.query(`
                    INSERT INTO orquestra_conteudo (
                        titulo, subtitulo, imagem_hero, legenda_hero,
                        historia_p1, historia_p2
                    ) VALUES (
                        'ORQUESTRA DO INSTITUTO MUSICAL BRAVO TATUÍ',
                        'Música, formação e transformação social na Capital da Música',
                        '../images/orquestra/orquestra-imbt-principal.webp',
                        'Integrantes da Orquestra do Instituto Musical Bravo Tatuí',
                        'Fundada em 2023, a Orquestra do Instituto Musical Bravo Tatuí é um projeto cultural sem fins lucrativos que promove a formação musical de crianças e jovens. Com 28 integrantes, já se apresentou em espaços como o Museu Paulo Setúbal, a Praça da Matriz de Tatuí, o Céu das Artes e instituições da região.',
                        'Seu repertório reúne obras de Bach, Mozart, Beethoven e Tchaikovsky, trilhas sonoras e músicas populares. A Orquestra integra o trabalho do IMBT, fundado em 2020, e aproxima a comunidade da música por meio de ensaios, apresentações públicas e prática coletiva.'
                    )
                `);
            }

            if (conteudos[0].total > 0) {
                const conteudoInstitucional = [
                    ["subtitulo", "A excelência da música sinfônica e a formação de concerto na Capital da Música", "Música, formação e transformação social na Capital da Música"],
                    ["imagem_hero", "../images/orquestra/orquestra_hero.jpg", "../images/orquestra/orquestra-imbt-principal.webp"],
                    ["legenda_hero", "Nossa Orquestra em concerto no teatro da cidade", "Integrantes da Orquestra do Instituto Musical Bravo Tatuí"],
                    ["historia_p1", "A Orquestra Bravo Tatuí viabiliza a formação e a evolução e a realização em harmonia no Instituto Musical Bravo Tatuí, e é a orquestra mais uma evolução musical a passo do encanto cultural e celeiro de música, como elemento-evolução no Instituto Musical Bravo Tatuí.", "Fundada em 2023, a Orquestra do Instituto Musical Bravo Tatuí é um projeto cultural sem fins lucrativos que promove a formação musical de crianças e jovens. Com 28 integrantes, já se apresentou em espaços como o Museu Paulo Setúbal, a Praça da Matriz de Tatuí, o Céu das Artes e instituições da região."],
                    ["historia_p2", "Nossa missão contemporânea abraça músicos com repertório ativo e sinfônico, a orquestra é de um orgulho imenso para quem ouve e um orgulho de fazer música na Capital da Música (Tatuí).", "Seu repertório reúne obras de Bach, Mozart, Beethoven e Tchaikovsky, trilhas sonoras e músicas populares. A Orquestra integra o trabalho do IMBT, fundado em 2020, e aproxima a comunidade da música por meio de ensaios, apresentações públicas e prática coletiva."],
                    ["ensaios","Sábados, das 14h às 17h",null],
                    ["participacao","Alunos e músicos da comunidade",null],
                    ["inscricoes","Abertas no início de cada semestre",null],
                    ["instrumentos","Cordas, Sopros e Percussão",null],
                    ["maestro_nome","Maestro Gabriel Lima",null],
                    ["maestro_cargo","O MAESTRO",null],
                    ["maestro_subtitulo","Regente Titular & Diretor Musical",null],
                    ["maestro_foto","../images/orquestra/maestro.jpg",null],
                    ["maestro_bio","Maestro Gabriel Lima é um músico com expressiva trajetória na regência e formação orquestral. Com paixão pela música de concerto e realização no Instituto Musical Bravo Tatuí, lidera a orquestra unindo técnica, emoção e excelência artística na Capital da Música.",null],
                    ["youtube_url","https://www.youtube.com/@bravo_tatui",null]
                ];
                for (const [campo, anterior, atual] of conteudoInstitucional) {
                    await pool.query("UPDATE orquestra_conteudo SET ?? = ? WHERE ?? = ?",
                        [campo, atual, campo, anterior]);
                }
            }

            const exemplos = [
                ["Concerto de Primavera - 2025", "jfKfPfyJRdk"],
                ["Apresentação Especial de Fim de Ano", "5qap5aO4i9A"],
                ["Ensaio Geral Aberto", "kJQP7kiw5Fk"],
            ];
            for (const [titulo, videoId] of exemplos) {
                await pool.query("DELETE FROM orquestra_video WHERE BINARY titulo = ? AND BINARY video_url = ?",
                    [titulo, "https://www.youtube.com/embed/" + videoId]);
            }

            console.log("Tabelas da Orquestra inicializadas com sucesso!");
        } catch (erro) {
            console.error("Erro ao inicializar tabelas da Orquestra:", erro);
            throw erro;
        }
    },

    async obterConteudo() {
        try {
            const [linhas] = await pool.query("SELECT * FROM orquestra_conteudo ORDER BY id_conteudo ASC LIMIT 1");
            return linhas[0] || null;
        } catch (erro) {
            console.error("Erro ao obter conteúdo da orquestra:", erro);
            throw erro;
        }
    },

    async atualizarConteudo(dados) {
        try {
            const campos = [];
            const valores = [];

            const camposPermitidos = [
                "titulo", "subtitulo", "imagem_hero", "legenda_hero",
                "historia_p1", "historia_p2",
                "ensaios", "participacao", "inscricoes", "instrumentos",
                "maestro_nome", "maestro_cargo", "maestro_subtitulo", "maestro_foto", "maestro_bio",
                "youtube_url"
            ];

            for (const c of camposPermitidos) {
                if (dados[c] !== undefined) {
                    campos.push(`${c} = ?`);
                    valores.push(dados[c]);
                }
            }

            if (campos.length === 0) return true;

            const sql = `UPDATE orquestra_conteudo SET ${campos.join(", ")} ORDER BY id_conteudo ASC LIMIT 1`;
            await pool.query(sql, valores);
            return true;
        } catch (erro) {
            console.error("Erro ao atualizar conteúdo da orquestra:", erro);
            throw erro;
        }
    },

    async listarVideos(apenasAtivos = false) {
        try {
            const condicao = apenasAtivos ? "WHERE ativo = 1" : "";
            const [linhas] = await pool.query(`SELECT * FROM orquestra_video ${condicao} ORDER BY ordem ASC, id_video DESC`);
            return linhas;
        } catch (erro) {
            console.error("Erro ao listar vídeos da orquestra:", erro);
            throw erro;
        }
    },

    async obterVideoPorId(id_video) {
        try {
            const [linhas] = await pool.query("SELECT * FROM orquestra_video WHERE id_video = ?", [id_video]);
            return linhas[0] || null;
        } catch (erro) {
            console.error("Erro ao obter vídeo da orquestra:", erro);
            throw erro;
        }
    },

    async criarVideo(dados) {
        try {
            const { titulo, video_url, thumbnail_url, data_apresentacao, ordem } = dados;
            const [resultado] = await pool.query(
                `INSERT INTO orquestra_video (titulo, video_url, thumbnail_url, data_apresentacao, ordem, ativo) VALUES (?, ?, ?, ?, ?, 1)`,
                [titulo, video_url, thumbnail_url || "", data_apresentacao || "", ordem || 0]
            );
            return resultado.insertId;
        } catch (erro) {
            console.error("Erro ao criar vídeo da orquestra:", erro);
            throw erro;
        }
    },

    async atualizarVideo(id_video, dados) {
        try {
            const campos = [];
            const valores = [];

            const camposPermitidos = ["titulo", "video_url", "thumbnail_url", "data_apresentacao", "ordem", "ativo"];
            for (const c of camposPermitidos) {
                if (dados[c] !== undefined) {
                    campos.push(`${c} = ?`);
                    valores.push(dados[c]);
                }
            }

            if (campos.length === 0) return true;

            valores.push(id_video);
            const sql = `UPDATE orquestra_video SET ${campos.join(", ")} WHERE id_video = ?`;
            await pool.query(sql, valores);
            return true;
        } catch (erro) {
            console.error("Erro ao atualizar vídeo da orquestra:", erro);
            throw erro;
        }
    },

    async excluirVideo(id_video) {
        try {
            await pool.query("DELETE FROM orquestra_video WHERE id_video = ?", [id_video]);
            return true;
        } catch (erro) {
            console.error("Erro ao excluir vídeo da orquestra:", erro);
            throw erro;
        }
    }
};

module.exports = orquestraModel;
