const pool = require("../config/database");
const instalarCardapioOficial = require("../config/cardapioOficial");

const cardapioModel = {
    async garantirTabela() {
        try {
            await pool.query(`
                CREATE TABLE IF NOT EXISTS cardapio_item (
                    id_item INT PRIMARY KEY AUTO_INCREMENT,
                    nome VARCHAR(100) NOT NULL,
                    descricao TEXT,
                    preco DECIMAL(10,2) NOT NULL,
                    categoria VARCHAR(50) NOT NULL,
                    imagem_url VARCHAR(500) NULL,
                    disponivel TINYINT(1) DEFAULT 1,
                    destaque TINYINT(1) DEFAULT 0,
                    ordem INT DEFAULT 0,
                    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);

            await instalarCardapioOficial(pool);
        } catch (erro) {
            console.error("Erro ao garantir tabela do cardápio:", erro);
            throw erro;
        }
    },

    async listarTodos({ categoria, apenasDisponiveis, busca, destaque } = {}) {
        let sql = "SELECT * FROM cardapio_item WHERE 1=1";
        const params = [];

        if (categoria && categoria !== "Todos") {
            sql += " AND categoria = ?";
            params.push(categoria);
        }

        if (apenasDisponiveis === true || apenasDisponiveis === "true" || apenasDisponiveis === 1 || apenasDisponiveis === "1") {
            sql += " AND disponivel = 1";
        }

        if (destaque === true || destaque === "true" || destaque === 1 || destaque === "1") {
            sql += " AND destaque = 1";
        }

        if (busca && busca.trim()) {
            sql += " AND (nome LIKE ? OR descricao LIKE ? OR categoria LIKE ?)";
            const termo = `%${busca.trim()}%`;
            params.push(termo, termo, termo);
        }

        sql += " ORDER BY ordem ASC, id_item ASC";

        const [linhas] = await pool.query(sql, params);
        return linhas;
    },

    async buscarPorId(id) {
        const [linhas] = await pool.query("SELECT * FROM cardapio_item WHERE id_item = ?", [id]);
        return linhas[0] || null;
    },

    async criar({ nome, descricao, preco, categoria, imagem_url, disponivel = 1, destaque = 0, ordem = 0 }) {
        const precoNumerico = parseFloat(preco) || 0.00;
        const [resultado] = await pool.query(
            `INSERT INTO cardapio_item (nome, descricao, preco, categoria, imagem_url, disponivel, destaque, ordem)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                nome.trim(),
                descricao ? descricao.trim() : "",
                precoNumerico,
                categoria ? categoria.trim() : "Outros",
                imagem_url ? imagem_url.trim() : null,
                disponivel ? 1 : 0,
                destaque ? 1 : 0,
                parseInt(ordem) || 0
            ]
        );
        return resultado.insertId;
    },

    async atualizar(id, { nome, descricao, preco, categoria, imagem_url, disponivel, destaque, ordem }) {
        const itemAtual = await this.buscarPorId(id);
        if (!itemAtual) return null;

        const nomeFinal = nome !== undefined ? nome.trim() : itemAtual.nome;
        const descricaoFinal = descricao !== undefined ? (descricao ? descricao.trim() : "") : itemAtual.descricao;
        const precoFinal = preco !== undefined ? parseFloat(preco) : itemAtual.preco;
        const categoriaFinal = categoria !== undefined ? categoria.trim() : itemAtual.categoria;
        const imagemFinal = imagem_url !== undefined ? imagem_url : itemAtual.imagem_url;
        const disponivelFinal = disponivel !== undefined ? (disponivel ? 1 : 0) : itemAtual.disponivel;
        const destaqueFinal = destaque !== undefined ? (destaque ? 1 : 0) : itemAtual.destaque;
        const ordemFinal = ordem !== undefined ? parseInt(ordem) : itemAtual.ordem;

        await pool.query(
            `UPDATE cardapio_item 
             SET nome = ?, descricao = ?, preco = ?, categoria = ?, imagem_url = ?, disponivel = ?, destaque = ?, ordem = ?
             WHERE id_item = ?`,
            [nomeFinal, descricaoFinal, precoFinal, categoriaFinal, imagemFinal, disponivelFinal, destaqueFinal, ordemFinal, id]
        );

        return await this.buscarPorId(id);
    },

    async alternarStatus(id, disponivel) {
        let novoStatus = disponivel;
        if (novoStatus === undefined) {
            const item = await this.buscarPorId(id);
            if (!item) return null;
            novoStatus = item.disponivel ? 0 : 1;
        } else {
            novoStatus = (novoStatus === 1 || novoStatus === "1" || novoStatus === true || novoStatus === "true") ? 1 : 0;
        }

        await pool.query("UPDATE cardapio_item SET disponivel = ? WHERE id_item = ?", [novoStatus, id]);
        return novoStatus;
    },

    async excluir(id) {
        const [resultado] = await pool.query("DELETE FROM cardapio_item WHERE id_item = ?", [id]);
        return resultado.affectedRows > 0;
    },

    async listarCategorias() {
        const [linhas] = await pool.query(
            "SELECT DISTINCT categoria FROM cardapio_item WHERE categoria IS NOT NULL AND categoria <> '' ORDER BY categoria ASC"
        );
        return linhas.map(l => l.categoria);
    },

    async obterEstatisticas() {
        const [total] = await pool.query("SELECT COUNT(*) AS total FROM cardapio_item");
        const [disponiveis] = await pool.query("SELECT COUNT(*) AS total FROM cardapio_item WHERE disponivel = 1");
        const [esgotados] = await pool.query("SELECT COUNT(*) AS total FROM cardapio_item WHERE disponivel = 0");
        const [destaques] = await pool.query("SELECT COUNT(*) AS total FROM cardapio_item WHERE destaque = 1");
        const [categorias] = await pool.query("SELECT COUNT(DISTINCT categoria) AS total FROM cardapio_item");

        return {
            totalItens: total[0]?.total || 0,
            disponiveis: disponiveis[0]?.total || 0,
            esgotados: esgotados[0]?.total || 0,
            destaques: destaques[0]?.total || 0,
            totalCategorias: categorias[0]?.total || 0,
        };
    }
};

module.exports = cardapioModel;
