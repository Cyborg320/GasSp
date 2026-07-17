// =====================================================
// BANCO LOCAL
// =====================================================

let fechamento =
    JSON.parse(
        localStorage.getItem("fechamentoGas")
    ) || [];

let historico =
    JSON.parse(
        localStorage.getItem("historicoGas")
    ) || [];


// =====================================================
// CONFIGURAÇÃO DAS TABELAS
// =====================================================

const TABELAS = {

    76: {
        minimo: 76,
        maximo: 120
    },

    78: {
        minimo: 78,
        maximo: 120
    },

    80: {
        minimo: 80,
        maximo: 120
    }

};


// =====================================================
// PREÇOS DOS GASES
// =====================================================

const PRECO_P20 = 130;

const PRECO_P45 = 300;


// =====================================================
// FORMATAÇÃO DE DINHEIRO
// =====================================================

function dinheiro(valor) {

    return Number(valor).toLocaleString(
        "pt-BR",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );

}


// =====================================================
// ARREDONDAMENTO
// =====================================================

function arredondar(valor) {

    return Math.round(
        (
            Number(valor) +
            Number.EPSILON
        ) * 100
    ) / 100;

}


// =====================================================
// CALCULADORA DE CARGA
// =====================================================

function calcularCarga() {

    const campoValor =
        document.getElementById(
            "valorCarga"
        );

    const campoTabela =
        document.getElementById(
            "tabela"
        );

    const resultado =
        document.getElementById(
            "resultadoCarga"
        );


    if (
        !campoValor ||
        !campoTabela ||
        !resultado
    ) {

        alert(
            "Erro: campos da calculadora não encontrados."
        );

        return;

    }


    const valor =
        arredondar(
            Number(
                campoValor.value
            )
        );


    const tabela =
        Number(
            campoTabela.value
        );


    if (
        !valor ||
        valor <= 0
    ) {

        alert(
            "Digite um valor válido."
        );

        return;

    }


    if (
        !TABELAS[tabela]
    ) {

        alert(
            "Selecione uma tabela válida."
        );

        return;

    }


    const calculo =
        encontrarMelhorCombinacao(
            valor,
            tabela
        );


    if (
        !calculo
    ) {

        resultado.innerHTML = `

            <h3>
                ⚠️ Nenhuma combinação encontrada
            </h3>

            <p>
                Não foi possível fechar exatamente
                o valor informado.
            </p>

            <p>
                Os valores dos gases devem ficar
                entre R$${dinheiro(tabela)}
                e R$120,00.
            </p>

        `;

        return;

    }


    mostrarResultado(
        valor,
        tabela,
        calculo
    );

}


// =====================================================
// ENCONTRA A MELHOR COMBINAÇÃO
// =====================================================
//
// REGRA:
//
// 1. A tabela selecionada define o valor mínimo:
//
//    Tabela 76 → R$76
//    Tabela 78 → R$78
//    Tabela 80 → R$80
//
// 2. Primeiro tira o máximo possível
//    pelo valor da tabela.
//
// 3. Calcula a sobra.
//
// 4. Procura uma divisão exata da sobra.
//
// 5. Cada complemento precisa ficar
//    entre o mínimo da tabela e R$120.
//
// 6. O total precisa fechar exatamente.
//
// 7. Nunca pode sobrar dinheiro.
//
// =====================================================

function encontrarMelhorCombinacao(
    valor,
    tabela
) {


    const minimo =
        TABELAS[tabela].minimo;


    const maximo =
        TABELAS[tabela].maximo;


    const maiorQuantidade =
        Math.floor(
            valor /
            tabela
        );


    /*
    Começa sempre pelo máximo
    possível de gases na tabela.

    Exemplo:

    R$18.338 / 78

    Começa em:

    235 × 78

    Depois:

    234 × 78

    Depois:

    233 × 78

    E assim por diante.
    */


    for (
        let quantidadePrincipal =
            maiorQuantidade;

        quantidadePrincipal >= 0;

        quantidadePrincipal--
    ) {


        const totalPrincipal =
            arredondar(
                quantidadePrincipal *
                tabela
            );


        const sobra =
            arredondar(
                valor -
                totalPrincipal
            );


        // =============================================
        // SE FECHOU EXATAMENTE
        // =============================================

        if (
            sobra === 0
        ) {

            return {

                quantidadePrincipal,

                totalPrincipal,

                sobra: 0,

                complementos: [],

                total: valor,

                quantidadeTotal:
                    quantidadePrincipal

            };

        }


        /*
        Se a sobra for menor que
        o valor mínimo da tabela,
        não pode formar um gás válido.
        */


        if (
            sobra < minimo
        ) {

            continue;

        }


        /*
        Procura uma divisão exata
        da sobra.

        Exemplo:

        Sobra = 696

        Testa:

        696 / 1
        696 / 2
        696 / 3
        696 / 4
        ...

        Só aceita quando o resultado
        estiver entre o mínimo e R$120.
        */


        const complementos =
            encontrarDivisaoDaSobra(
                sobra,
                minimo,
                maximo
            );


        if (
            !complementos
        ) {

            continue;

        }


        const totalComplementos =
            complementos.reduce(
                (
                    total,
                    valorGas
                ) =>
                    total +
                    valorGas,

                0
            );


        const totalFinal =
            arredondar(
                totalPrincipal +
                totalComplementos
            );


        if (
            totalFinal !== valor
        ) {

            continue;

        }


        return {

            quantidadePrincipal,

            totalPrincipal,

            sobra,

            complementos,

            total: totalFinal,

            quantidadeTotal:
                quantidadePrincipal +
                complementos.length

        };

    }


    return null;

}


// =====================================================
// ENCONTRA A MELHOR DIVISÃO DA SOBRA
// =====================================================
//
// Exemplo:
//
// SOBRA = R$696
//
// Tabela 78:
//
// 696 ÷ 1 = 696 ❌
// 696 ÷ 2 = 348 ❌
// 696 ÷ 3 = 232 ❌
// 696 ÷ 4 = 174 ❌
// 696 ÷ 5 = 139 ❌
// 696 ÷ 6 = 116 ✅
// 696 ÷ 8 = 87  ✅
//
// O sistema analisa as possibilidades válidas.
//
// =====================================================

function encontrarDivisaoDaSobra(
    sobra,
    minimo,
    maximo
) {


    const combinacoes = [];


    const maiorQuantidade =
        Math.floor(
            sobra /
            minimo
        );


    /*
    Testa todas as quantidades
    possíveis de gases.
    */


    for (
        let quantidade = 1;

        quantidade <= maiorQuantidade;

        quantidade++
    ) {


        const valorGas =
            sobra /
            quantidade;


        /*
        A divisão precisa ser exata.

        Exemplo:

        164 / 2 = 82 ✅

        165 / 2 = 82,5 ❌
        */


        if (
            !Number.isInteger(
                valorGas
            )
        ) {

            continue;

        }


        /*
        O valor precisa respeitar
        o mínimo e o máximo.
        */


        if (
            valorGas < minimo ||
            valorGas > maximo
        ) {

            continue;

        }


        combinacoes.push({

            quantidade,

            valorGas

        });

    }


    if (
        combinacoes.length === 0
    ) {

        return null;

    }


    /*
    PRIORIDADE:

    O sistema procura a melhor divisão.

    Para evitar valores muito altos
    e manter uma quantidade razoável
    de gases, prioriza a divisão
    com o menor número de gases.

    Exemplo:

    696:

    6 × 116
    8 × 87

    Escolhe:

    6 × 116
    */


    const melhor =
        combinacoes[0];


    return Array(
        melhor.quantidade
    ).fill(
        melhor.valorGas
    );

}


// =====================================================
// MOSTRA O RESULTADO COMPLETO
// =====================================================

function mostrarResultado(
    valor,
    tabela,
    calculo
) {


    const resultado =
        document.getElementById(
            "resultadoCarga"
        );


    let html = `

        <div class="resultado-sucesso">

            <h3>
                ✅ CÁLCULO FECHADO COM SUCESSO
            </h3>


            <p>

                <b>Valor informado:</b>

                R$
                ${dinheiro(valor)}

            </p>


            <p>

                <b>Tabela utilizada:</b>

                ${tabela}

            </p>


            <p>

                <b>Valor mínimo da tabela:</b>

                R$
                ${dinheiro(tabela)}

            </p>


            <p>

                <b>Valor máximo permitido:</b>

                R$120,00

            </p>


            <hr>


            <h3>
                📦 CARGA PRINCIPAL
            </h3>


            <p>

                ${calculo.quantidadePrincipal}

                ×

                R$
                ${dinheiro(tabela)}

                =

                R$
                ${dinheiro(
                    calculo.totalPrincipal
                )}

            </p>


            <h3>
                💰 SOBRA DA CARGA PRINCIPAL
            </h3>


            <p>

                R$
                ${dinheiro(
                    calculo.sobra
                )}

            </p>


            <h3>
                ➕ DIVISÃO DA SOBRA
            </h3>

    `;


    if (
        calculo.complementos.length ===
        0
    ) {

        html += `

            <p>
                Nenhum complemento necessário.
            </p>

        `;

    }

    else {


        const agrupados =
            {};


        calculo.complementos.forEach(
            valorGas => {


                if (
                    !agrupados[valorGas]
                ) {

                    agrupados[valorGas] =
                        0;

                }


                agrupados[valorGas]++;

            }
        );


        Object.entries(
            agrupados
        )
        .sort(
            (
                a,
                b
            ) =>
                Number(a[0]) -
                Number(b[0])
        )
        .forEach(
            (
                [
                    valorGas,
                    quantidade
                ]
            ) => {


                const subtotal =
                    Number(
                        valorGas
                    ) *
                    quantidade;


                html += `

                    <p>

                        ${quantidade}

                        ×

                        R$
                        ${dinheiro(
                            valorGas
                        )}

                        =

                        R$
                        ${dinheiro(
                            subtotal
                        )}

                    </p>

                `;

            }
        );

    }


    html += `

            <hr>


            <h3>
                🧮 TOTAL FINAL
            </h3>


            <h2>

                R$
                ${dinheiro(
                    calculo.total
                )}

            </h2>


            <p>

                <b>Sobra final:</b>

                R$0,00

            </p>


            <p>

                <b>Quantidade na tabela:</b>

                ${calculo.quantidadePrincipal}

            </p>


            <p>

                <b>Quantidade de complementos:</b>

                ${calculo.complementos.length}

            </p>


            <p>

                <b>Quantidade total de gases:</b>

                ${calculo.quantidadeTotal}

            </p>

        </div>

    `;


    resultado.innerHTML =
        html;

}


// =====================================================
// CALCULADORA DE RAMPA
// =====================================================

function calcularRampa() {


    const altura =
        Number(
            document.getElementById(
                "altura"
            ).value
        );


    const largura =
        Number(
            document.getElementById(
                "largura"
            ).value
        );


    const comprimento =
        Number(
            document.getElementById(
                "comprimento"
            ).value
        );


    if (
        altura <= 0 ||
        largura <= 0 ||
        comprimento <= 0
    ) {

        alert(
            "Preencha todas as medidas."
        );

        return;

    }


    const volume =
        altura *
        largura *
        comprimento;


    const resultado =
        document.getElementById(
            "resultadoRampa"
        );


    resultado.innerHTML = `

        <h3>
            📦 RESULTADO DA RAMPA
        </h3>


        <p>
            Altura:
            ${altura}
        </p>


        <p>
            Largura:
            ${largura}
        </p>


        <p>
            Comprimento:
            ${comprimento}
        </p>


        <hr>


        <h3>

            Volume:
            ${volume.toFixed(2)}

        </h3>

    `;


    salvarHistorico(
        "Calculadora de Rampa",
        resultado.innerText
    );

}


// =====================================================
// ADICIONAR AO FECHAMENTO
// =====================================================

function adicionarFechamento() {


    const produto =
        document.getElementById(
            "tipoGas"
        );


    const status =
        document.getElementById(
            "statusGas"
        );


    const campoQuantidade =
        document.getElementById(
            "quantidadeGas"
        );


    if (
        !produto ||
        !status ||
        !campoQuantidade
    ) {

        alert(
            "Campos do fechamento não encontrados."
        );

        return;

    }


    const quantidade =
        Number(
            campoQuantidade.value
        );


    if (
        quantidade <= 0
    ) {

        alert(
            "Informe uma quantidade válida."
        );

        return;

    }


    fechamento.push({

        id:
            Date.now(),

        data:
            new Date()
                .toLocaleDateString(
                    "pt-BR"
                ),

        produto:
            produto.value,

        status:
            status.value,

        quantidade

    });


    salvarFechamento();


    mostrarTabela();


    atualizarDashboard();


    campoQuantidade.value =
        "";

}


// =====================================================
// SALVAR FECHAMENTO
// =====================================================

function salvarFechamento() {


    localStorage.setItem(

        "fechamentoGas",

        JSON.stringify(
            fechamento
        )

    );

}


// =====================================================
// MOSTRAR TABELA
// =====================================================

function mostrarTabela() {


    const tabela =
        document.getElementById(
            "tabelaFechamento"
        );


    if (
        !tabela
    ) {

        return;

    }


    tabela.innerHTML =
        "";


    fechamento.forEach(
        item => {


            tabela.innerHTML += `

                <tr>

                    <td>
                        ${item.data}
                    </td>


                    <td>
                        ${item.produto}
                    </td>


                    <td>
                        ${item.status}
                    </td>


                    <td>
                        ${item.quantidade}
                    </td>


                    <td>

                        <button
                            onclick="editar(${item.id})"
                        >
                            Editar
                        </button>


                        <button
                            onclick="excluirItem(${item.id})"
                        >
                            Excluir
                        </button>

                    </td>

                </tr>

            `;

        }
    );

}


// =====================================================
// EDITAR
// =====================================================

function editar(id) {


    const item =
        fechamento.find(
            registro =>
                registro.id ===
                id
        );


    if (
        !item
    ) {

        return;

    }


    const novoValor =
        prompt(
            "Nova quantidade:",
            item.quantidade
        );


    if (
        novoValor ===
        null
    ) {

        return;

    }


    const novaQuantidade =
        Number(
            novoValor
        );


    if (
        novaQuantidade <= 0
    ) {

        alert(
            "Quantidade inválida."
        );

        return;

    }


    item.quantidade =
        novaQuantidade;


    salvarFechamento();


    mostrarTabela();


    atualizarDashboard();

}


// =====================================================
// EXCLUIR
// =====================================================

function excluirItem(id) {


    if (
        !confirm(
            "Deseja excluir este item?"
        )
    ) {

        return;

    }


    fechamento =
        fechamento.filter(
            item =>
                item.id !==
                id
        );


    salvarFechamento();


    mostrarTabela();


    atualizarDashboard();

}


// =====================================================
// DASHBOARD
// =====================================================

function atualizarDashboard() {


    const dados = {

        P13Cheio: 0,

        P13Vazio: 0,

        P20Cheio: 0,

        P20Vazio: 0,

        P45Cheio: 0,

        P45Vazio: 0

    };


    fechamento.forEach(
        item => {


            const chave =
                item.produto +
                item.status;


            if (
                Object.prototype.hasOwnProperty.call(
                    dados,
                    chave
                )
            ) {

                dados[chave] +=
                    Number(
                        item.quantidade
                    );

            }

        }
    );


    const ids = {

        P13Cheio:
            "p13Cheio",

        P13Vazio:
            "p13Vazio",

        P20Cheio:
            "p20Cheio",

        P20Vazio:
            "p20Vazio",

        P45Cheio:
            "p45Cheio",

        P45Vazio:
            "p45Vazio"

    };


    Object.keys(
        ids
    ).forEach(
        chave => {


            const elemento =
                document.getElementById(
                    ids[chave]
                );


            if (
                elemento
            ) {

                elemento.innerText =
                    dados[chave];

            }

        }
    );

}


// =====================================================
// HISTÓRICO
// =====================================================

function salvarHistorico(
    tipo,
    texto
) {


    historico.push({

        id:
            Date.now(),

        data:
            new Date()
                .toLocaleString(
                    "pt-BR"
                ),

        tipo,

        texto

    });


    localStorage.setItem(

        "historicoGas",

        JSON.stringify(
            historico
        )

    );

}


// =====================================================
// EXPORTAR DADOS
// =====================================================

function exportarDados() {


    const dados = {

        fechamento,

        historico

    };


    const arquivo =
        new Blob(

            [
                JSON.stringify(
                    dados,
                    null,
                    2
                )
            ],

            {
                type:
                    "application/json"
            }

        );


    const link =
        document.createElement(
            "a"
        );


    const url =
        URL.createObjectURL(
            arquivo
        );


    link.href =
        url;


    link.download =
        "fechamento-gas.json";


    document.body.appendChild(
        link
    );


    link.click();


    document.body.removeChild(
        link
    );


    URL.revokeObjectURL(
        url
    );

}


// =====================================================
// LIMPAR DADOS
// =====================================================

function limparDados() {


    if (
        !confirm(
            "Deseja apagar todos os dados?"
        )
    ) {

        return;

    }


    fechamento =
        [];


    historico =
        [];


    localStorage.removeItem(
        "fechamentoGas"
    );


    localStorage.removeItem(
        "historicoGas"
    );


    mostrarTabela();


    atualizarDashboard();


    const resultadoCarga =
        document.getElementById(
            "resultadoCarga"
        );


    const resultadoRampa =
        document.getElementById(
            "resultadoRampa"
        );


    if (
        resultadoCarga
    ) {

        resultadoCarga.innerHTML =
            "";

    }


    if (
        resultadoRampa
    ) {

        resultadoRampa.innerHTML =
            "";

    }

}


// =====================================================
// INICIALIZAÇÃO
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        mostrarTabela();

        atualizarDashboard();

    }
);