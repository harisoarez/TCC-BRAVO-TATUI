const { createHash } = require("node:crypto");

const itensOficiais = [
    ["Bolo de fubá (fatia)", 4, "Doces", "bolo-de-fuba"],
    ["Bolo recheado (fatia)", 5, "Doces", "bolo-recheado"],
    ["Bolo na marmita", 6, "Doces", "bolo-na-marmita"],
    ["Bolo de pote", 12, "Doces", "bolo-de-pote"],
    ["Cone", 14, "Doces", "cone"],
    ["Bombons (pacote)", 14, "Doces", "bombons"],
    ["Pão na chapa", 5, "Pães", "pao-na-chapa"],
    ["Pão com Nutella", 10, "Pães", "pao-com-nutella"],
    ["Misto quente", 10, "Pães", "misto-quente"],
    ["Pão com queijo tostado", 8, "Pães", "pao-com-queijo"],
    ["Salgado (unidade)", 10, "Salgados", "salgado"],
    ["Pão de queijo (unidade)", 4, "Salgados", "pao-de-queijo"],
    ["Ovos mexidos", 8, "Salgados", "ovos-mexidos"],
    ["Ovos mexidos com presunto e queijo", 10, "Salgados", "ovos-com-presunto-e-queijo"],
    ["Café coado", 6, "Cafés", "cafe-coado"],
    ["Café expresso", 6, "Cafés", "cafe-expresso"],
    ["Leite com achocolatado", 6, "Cafés", "leite-com-achocolatado"],
    ["Cappuccino", 10, "Cafés", "cappuccino"],
    ["Café com leite", 8, "Cafés", "cafe-com-leite"],
    ["Sucos naturais", 10, "Bebidas", "sucos-naturais"],
    ["Refrigerante (200 ml)", 4, "Bebidas", "refrigerante-200-ml"],
    ["Refrigerante lata (350 ml)", 6, "Bebidas", "refrigerante-350-ml"],
    ["Del Valle (lata)", 6, "Bebidas", "del-valle"],
    ["Kapo (suco)", 5, "Bebidas", "kapo"],
    ["Água", 4, "Bebidas", "agua"],
    ["Água com gás", 5, "Bebidas", "agua-com-gas"],
];

// Produtos de demonstração da versão anterior, identificados pelos valores originais.
const assinaturasLegadas = new Set([
    "403d9cf62731fe5b14f7da5aaf8f9415e69236062b0453ead2efa3da09856a64",
    "318314818c0fca45aad99a40f4038acc7a27b93c6a530a0239267e7819c71521",
    "44471f7abd771d0a004a33bad256d4e62d9e2f64bf4f7d2ae081e1a0cb86106b",
    "6f0ff1c2e378897d43e65fdc0a1ec4f98006d58067bb3a216c8bf4e12a8b6be8",
    "43fa97ba60a2fc217d9ef5fdf5d2687e245ce325dbcdcf17d274a46ec666996f",
    "03a0f8b9a1cc6065d6e094a0c44de3df4e8160a1489a3a1316025380f005d25d",
    "636f23cc908c69226c6ecaad789d1b6fea03bde5015d5baa9cf98bdbc144be17",
    "66a4f4ca1b46d30938f83728dd2ae69018eae2e4b00a8e9a2f4a0cf5c00ccab9",
    "72e81f8ca4a39d5825f1afb7428e239b8d1c9173a037ba4aad368c65c65341a6",
    "14b0244c6f7be523caea0aa89c001a484f690ffc4701c72a1a7d2c1a6f089990",
    "e2816f46e8dfd08e45c3921706bfb8f6c74fce842e4bf950312ba5826258ed2e",
    "1de7bca8213a901491d0930456528cc1fb29200e01116dcc8aff51e09c4c1928",
    "f3ca498b7ea4d23c0b7337bdee5d3af269124fafe37776fcfcf24108aa1d51f0",
    "c7b6a40c295e54898aad893db0307f299c9b81ed48658aaa15e48934f3dd75db",
    "e91b9123cad6465627fead48bf3a3296208a5a58c46f557d7c96d5dcf84f7473",
    "5dcbac3f7b9932494cf1e4ab113f2e1c4ff135a31a841c83e199e405764d2b9f",
]);

function assinatura(item) {
    const campos = [item.nome, item.descricao, Number(item.preco), item.categoria, item.imagem_url,
        Number(item.disponivel), Number(item.destaque), Number(item.ordem)];
    return createHash("sha256").update(JSON.stringify(campos)).digest("hex");
}

function caminhoFoto(foto) {
    return "/images/coffee-bravo/" + foto + ".webp";
}

async function instalarCardapioOficial(pool) {
    await pool.query("CREATE TABLE IF NOT EXISTS cardapio_importacao (versao VARCHAR(40) PRIMARY KEY)");
    const db = await pool.getConnection();
    try {
        await db.beginTransaction();
        const [registro] = await db.query("INSERT IGNORE INTO cardapio_importacao (versao) VALUES (?)", ["coffee-bravo-oficial-2026"]);
        if (registro.affectedRows) {
            const [itens] = await db.query("SELECT * FROM cardapio_item FOR UPDATE");
            const legados = itens.filter(item => assinaturasLegadas.has(assinatura(item)));
            if (legados.length) await db.query("DELETE FROM cardapio_item WHERE id_item IN (?)", [legados.map(item => item.id_item)]);
            const idsLegados = new Set(legados.map(item => item.id_item));
            const nomes = new Set(itens.filter(item => !idsLegados.has(item.id_item)).map(item => item.nome.trim().toLowerCase()));
            const novos = itensOficiais.map(([nome, preco, categoria, foto], i) => [nome, preco, categoria, caminhoFoto(foto), i + 1])
                .filter(([nome]) => !nomes.has(nome.toLowerCase()));
            if (novos.length) await db.query("INSERT INTO cardapio_item (nome, preco, categoria, imagem_url, ordem) VALUES ?", [novos]);
        }
        const [fotos] = await db.query("INSERT IGNORE INTO cardapio_importacao (versao) VALUES (?)", ["coffee-bravo-fotos-2026"]);
        if (fotos.affectedRows) {
            for (const [nome, , categoria, foto] of itensOficiais) {
                await db.query(
                    "UPDATE cardapio_item SET imagem_url = ? WHERE nome = ? AND categoria = ? AND (imagem_url IS NULL OR TRIM(imagem_url) = '')",
                    [caminhoFoto(foto), nome, categoria]
                );
            }
        }
        await db.commit();
    } catch (erro) {
        await db.rollback();
        throw erro;
    } finally {
        db.release();
    }
}

module.exports = instalarCardapioOficial;
