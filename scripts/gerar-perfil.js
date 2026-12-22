// Gera os SVGs do README do perfil (profile/*.svg) com as cores e fontes do portfólio
// Uso: node scripts/gerar-perfil.js
// Para mudar um texto, edite os dados abaixo e rode o script de novo

const { writeFileSync, mkdirSync, readFileSync } = require("fs");
const { join } = require("path");

const RAIZ = join(__dirname, "..");
const SAIDA = join(RAIZ, "profile");

const CORES = {
    fundo: "#141414",
    superficie: "#1c1c1c",
    linha: "#2e2e2e",
    texto: "#ececec",
    textoSuave: "#a3a3a3",
    laranja: "#f0a03c",
    verde: "#4cd964",
    vermelho: "#ff5a5f"
};

// ---------------------------------------------------------------------------
// Dados
// ---------------------------------------------------------------------------

const CABECALHO = {
    nome: "Filipe Gabriel",
    linhas: [
        "Desenvolvedor back-end Java e Spring Boot",
        "Engenharia de Software na Estácio, conclusão em 2028"
    ],
    // Uma troca HTTP de mentira, no estilo das APIs que eu construo
    requisicao: "GET /filipe",
    resposta: "200 OK",
    corpo: [
        ["foco", "APIs REST em Java"],
        ["estudando", "Spring Security"],
        ["objetivo", "engenheiro de software"]
    ]
};

const DESTAQUE = {
    arquivo: "projeto-study-record",
    nome: "study-record",
    tipo: "Projeto pessoal",
    descricao: "API REST para registrar sessões de estudo: o dia, o tempo e o que foi feito.",
    decisoes: [
        "Uma sessão por dia garantida por UNIQUE no banco",
        "Erros em ProblemDetail, sem stack trace nem SQL",
        "Banco versionado com Flyway e schema validado",
        "Contrato da API documentado antes do código"
    ],
    // Respostas reais da API, testadas no Postman
    trocas: [
        ["POST", "/study-sessions", "201", "Created"],
        ["POST", "/study-sessions", "409", "Conflict"],
        ["GET", "/study-sessions/abc", "400", "Bad Request"],
        ["DELETE", "/study-sessions/{id}", "204", "No Content"]
    ],
    tecnologias: ["Java 21", "Spring Boot 4", "PostgreSQL", "Flyway", "Docker"]
};

const PROJETOS = [
    {
        arquivo: "projeto-spring-data-jpa",
        nome: "spring-data-jpa",
        tipo: "Projeto de curso",
        descricao: [
            "API de uma livraria com autores e livros:",
            "JPA, MapStruct e erros tratados no handler global."
        ],
        tecnologias: ["Spring Data JPA", "MapStruct", "PostgreSQL"]
    },
    {
        arquivo: "projeto-products-api",
        nome: "products-api",
        tipo: "Projeto de curso",
        descricao: [
            "Minha primeira API REST com Spring Boot:",
            "camadas, JPA, injeção de dependência e testes."
        ],
        tecnologias: ["Spring Boot", "JPA", "JUnit"]
    },
    {
        arquivo: "projeto-exercicios-sb",
        nome: "exercicios-sb",
        tipo: "Projeto de curso",
        descricao: [
            "CRUD de produtos com páginas em HTML, CSS",
            "e JavaScript consumindo a API."
        ],
        tecnologias: ["Spring Boot", "JavaScript", "HTML e CSS"]
    },
    {
        arquivo: "projeto-campo-minado",
        nome: "campo-minado",
        tipo: "Projeto de curso",
        descricao: [
            "Campo minado jogado no terminal, com",
            "orientação a objetos e testes em JUnit."
        ],
        tecnologias: ["Java", "JUnit", "Stream API"]
    }
];

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

function escaparXml(texto) {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function fonteEmBase64(arquivo) {
    return readFileSync(join(RAIZ, "assets", "fonts", arquivo)).toString("base64");
}

// As fontes vão dentro do SVG, porque o GitHub não deixa a imagem carregar arquivos externos
const ESTILO = `<style>
@font-face{font-family:'Plex';font-weight:400;src:url(data:font/woff2;base64,${fonteEmBase64("ibm-plex-sans-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:'Plex';font-weight:500;src:url(data:font/woff2;base64,${fonteEmBase64("ibm-plex-sans-latin-500-normal.woff2")}) format('woff2')}
@font-face{font-family:'Mono';font-weight:400;src:url(data:font/woff2;base64,${fonteEmBase64("jetbrains-mono-latin-400-normal.woff2")}) format('woff2')}
.sans{font-family:'Plex',-apple-system,'Segoe UI',sans-serif}
.mono{font-family:'Mono',ui-monospace,Consolas,monospace}
</style>`;

function svg(largura, altura, rotulo, conteudo) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="${escaparXml(rotulo)}">
${ESTILO}
<rect x="0.5" y="0.5" width="${largura - 1}" height="${altura - 1}" rx="16" fill="${CORES.fundo}" stroke="${CORES.linha}"/>
${conteudo}
</svg>
`;
}

function texto(x, y, conteudo, { tamanho = 15, peso = 400, cor = CORES.texto, classe = "sans", ancora = "start" } = {}) {
    return `<text x="${x}" y="${y}" class="${classe}" font-size="${tamanho}" font-weight="${peso}" fill="${cor}" text-anchor="${ancora}">${escaparXml(conteudo)}</text>`;
}

// Largura aproximada do texto, só para posicionar as etiquetas de tecnologia
function larguraAproximada(conteudo, tamanho) {
    return conteudo.length * tamanho * 0.56;
}

function etiquetas(x, y, lista) {
    let atual = x;
    return lista.map((item) => {
        const largura = Math.round(larguraAproximada(item, 13) + 24);
        const peca = `<rect x="${atual}" y="${y}" width="${largura}" height="26" rx="13" fill="none" stroke="${CORES.linha}"/>`
            + texto(atual + largura / 2, y + 17.5, item, { tamanho: 13, cor: CORES.textoSuave, ancora: "middle" });
        atual += largura + 8;
        return peca;
    }).join("\n");
}

function corDoStatus(status) {
    if (status.startsWith("2")) return CORES.verde;
    if (status.startsWith("4")) return CORES.laranja;
    return CORES.vermelho;
}

// ---------------------------------------------------------------------------
// SVGs
// ---------------------------------------------------------------------------

function gerarCabecalho() {
    const { nome, linhas, requisicao, resposta, corpo } = CABECALHO;

    const esquerda = [
        texto(44, 96, nome, { tamanho: 46, peso: 500 }),
        `<rect x="44" y="116" width="56" height="3" fill="${CORES.laranja}"/>`,
        texto(44, 152, linhas[0], { tamanho: 19, cor: CORES.texto }),
        texto(44, 180, linhas[1], { tamanho: 16, cor: CORES.textoSuave })
    ].join("\n");

    // Painel da troca HTTP no lado direito
    const px = 490;
    const linhasCorpo = corpo.map(([chave, valor], i) => {
        const virgula = i < corpo.length - 1 ? "," : "";
        return `<text x="${px + 36}" y="${154 + i * 22}" class="mono" font-size="13" fill="${CORES.textoSuave}"><tspan fill="${CORES.laranja}">"${escaparXml(chave)}"</tspan>: "${escaparXml(valor)}"${virgula}</text>`;
    }).join("\n");

    const direita = [
        `<rect x="${px}" y="32" width="346" height="196" rx="12" fill="${CORES.superficie}" stroke="${CORES.linha}"/>`,
        `<text x="${px + 20}" y="64" class="mono" font-size="14" fill="${CORES.texto}"><tspan fill="${CORES.laranja}">GET</tspan> ${escaparXml(requisicao.replace("GET ", ""))}</text>`,
        `<text x="${px + 20}" y="92" class="mono" font-size="14" fill="${CORES.verde}">${escaparXml(resposta)}</text>`,
        `<line x1="${px + 20}" y1="108" x2="${px + 326}" y2="108" stroke="${CORES.linha}"/>`,
        `<text x="${px + 20}" y="132" class="mono" font-size="13" fill="${CORES.textoSuave}">{</text>`,
        linhasCorpo,
        `<text x="${px + 20}" y="${154 + corpo.length * 22}" class="mono" font-size="13" fill="${CORES.textoSuave}">}</text>`
    ].join("\n");

    const rotulo = `${nome}: ${linhas.join(". ")}.`;
    return svg(880, 260, rotulo, `${esquerda}\n${direita}`);
}

function gerarDestaque() {
    const { nome, tipo, descricao, decisoes, trocas, tecnologias } = DESTAQUE;

    const topo = [
        texto(40, 58, nome, { tamanho: 28, peso: 500 }),
        texto(840, 56, tipo, { tamanho: 13, cor: CORES.laranja, ancora: "end" }),
        texto(40, 90, descricao, { tamanho: 16, cor: CORES.textoSuave })
    ].join("\n");

    const listaDecisoes = decisoes.map((decisao, i) => {
        const y = 140 + i * 30;
        return `<rect x="40" y="${y - 9}" width="6" height="6" rx="1" fill="${CORES.laranja}"/>`
            + texto(58, y, decisao, { tamanho: 15 });
    }).join("\n");

    // Painel com as respostas da API
    const px = 448;
    const painel = [`<rect x="${px}" y="116" width="392" height="${28 + trocas.length * 28}" rx="12" fill="${CORES.superficie}" stroke="${CORES.linha}"/>`]
        .concat(trocas.map(([metodo, rota, status, frase], i) => {
            const y = 146 + i * 28;
            return texto(px + 18, y, metodo, { tamanho: 12.5, classe: "mono", cor: CORES.laranja })
                + texto(px + 88, y, rota, { tamanho: 12.5, classe: "mono", cor: CORES.texto })
                + texto(px + 374, y, `${status} ${frase}`, { tamanho: 12.5, classe: "mono", cor: corDoStatus(status), ancora: "end" });
        }))
        .join("\n");

    const rodape = etiquetas(40, 274, tecnologias);

    const rotulo = `${nome}: ${descricao} ${decisoes.join(". ")}.`;
    return svg(880, 330, rotulo, `${topo}\n${listaDecisoes}\n${painel}\n${rodape}`);
}

function gerarProjeto(projeto) {
    const { nome, tipo, descricao, tecnologias } = projeto;

    const conteudo = [
        texto(28, 50, nome, { tamanho: 21, peso: 500 }),
        texto(402, 48, tipo, { tamanho: 12, cor: CORES.textoSuave, ancora: "end" }),
        texto(28, 84, descricao[0], { tamanho: 14, cor: CORES.textoSuave }),
        texto(28, 106, descricao[1], { tamanho: 14, cor: CORES.textoSuave }),
        etiquetas(28, 132, tecnologias)
    ].join("\n");

    const rotulo = `${nome}: ${descricao.join(" ")}`;
    return svg(430, 186, rotulo, conteudo);
}

// ---------------------------------------------------------------------------

mkdirSync(SAIDA, { recursive: true });

writeFileSync(join(SAIDA, "cabecalho.svg"), gerarCabecalho());
writeFileSync(join(SAIDA, `${DESTAQUE.arquivo}.svg`), gerarDestaque());
PROJETOS.forEach((projeto) => writeFileSync(join(SAIDA, `${projeto.arquivo}.svg`), gerarProjeto(projeto)));

console.log("SVGs gerados em profile/");
