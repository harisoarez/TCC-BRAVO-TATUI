(function () {
    function atualizarResponsavel(input) {
        const grupo = document.getElementById(input.dataset.responsavel);
        if (!grupo) return;
        const limite = new Date();
        limite.setFullYear(limite.getFullYear() - 18);
        const maior = new Date(input.value + "T00:00:00") <= limite;
        grupo.hidden = !input.value || maior;
    }
    document.addEventListener("change", evento => {
        if (evento.target.matches("input[data-responsavel]")) atualizarResponsavel(evento.target);
    });
    window.lerResponsaveisBravo = function (dataId) {
        const input = document.getElementById(dataId);
        const grupo = input && document.getElementById(input.dataset.responsavel);
        if (!grupo || grupo.hidden) return [];
        const campos = [...grupo.querySelectorAll("input")].map(campo => campo.value.trim());
        if (campos.every(campo => !campo)) return [];
        const [nome, telefone, email, parentesco] = campos;
        return [{ nome, telefone, email, parentesco }];
    };
})();
