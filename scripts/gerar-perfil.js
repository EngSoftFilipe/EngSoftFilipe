// Gera os SVGs do README do perfil (profile/*.svg)
// Uso: node scripts/gerar-perfil.js
// Para mudar um texto, edite os dados abaixo e rode o script de novo.
// Para usar uma foto no cabeçalho, coloque o arquivo em assets/img/avatar.jpg (ou .png)

const { writeFileSync, mkdirSync, readFileSync, existsSync } = require("fs");
const { join } = require("path");

const RAIZ = join(__dirname, "..");
const SAIDA = join(RAIZ, "profile");

const CORES = {
    fundo: "#141414",
    superficie: "#1c1c1c",
    superficie2: "#242424",
    linha: "#2e2e2e",
    texto: "#ececec",
    textoSuave: "#a3a3a3",
    textoApagado: "#6b6b6b",
    laranja: "#f0a03c",
    verde: "#4cd964",
    azul: "#4aa3e8",
    vermelho: "#ff5a5f",
    escuroNoLaranja: "#1a1a1a"
};

const LARGURA = 880;
const ALTURA_CABECALHO = 304;

// ---------------------------------------------------------------------------
// Dados
// ---------------------------------------------------------------------------

const CABECALHO = {
    nome: "Filipe Gabriel",
    iniciais: "FG",
    cargo: "Desenvolvedor back-end Java e Spring Boot",
    estudo: "Engenharia de Software, 5º período",
    frase: "Entender o porquê antes de escrever o código."
};

const TITULOS = {
    sobre: "Sobre",
    destaque: "Projeto em destaque",
    projetos: "Outros projetos",
    stack: "Stack",
    emBreve: "Em breve",
    atividade: "Atividade",
    contato: "Contato"
};

// Cada item é uma linha (quebra feita à mão, porque SVG não quebra texto sozinho)
const SOBRE = [
    "Sou estudante de Engenharia de Software e construo APIs REST com Java e Spring Boot.",
    "Gosto de entender o porquê de cada decisão: por que a regra vai no banco e não só no",
    "código, por que um erro nunca pode vazar o SQL, por que o contrato da API vem antes.",
    "Meu foco é o back-end, com o objetivo de me tornar full stack: o front vem junto.",
    "Hoje estudo Spring Security e JWT, com segurança andando junto em cada projeto."
];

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
    requisicoes: [
        ["POST", "/study-sessions", "201"],
        ["POST", "/study-sessions", "409"],
        ["GET", "/study-sessions/abc", "400"],
        ["DELETE", "/study-sessions/{id}", "204"]
    ],
    respostaAberta: 1,
    corpoResposta: [
        ["title", "\"Conflict\""],
        ["status", "409"],
        ["detail", "\"Já existe uma sessão registrada nesta data.\""]
    ],
    tecnologias: ["Java 21", "Spring Boot 4", "PostgreSQL", "Flyway", "Docker"]
};

const PROJETOS = [
    {
        arquivo: "projeto-spring-data-jpa",
        nome: "spring-data-jpa",
        tipo: "Projeto de curso",
        descricao: ["API de uma livraria com autores e livros:", "JPA, MapStruct e handler global de erros."],
        tecnologias: ["Spring Data JPA", "MapStruct"],
        ilustracao: "diagrama"
    },
    {
        arquivo: "projeto-products-api",
        nome: "products-api",
        tipo: "Projeto de curso",
        descricao: ["Minha primeira API REST com Spring Boot:", "camadas, JPA, injeção de dependência e testes."],
        tecnologias: ["Spring Boot", "JUnit"],
        ilustracao: "endpoints"
    },
    {
        arquivo: "projeto-exercicios-sb",
        nome: "exercicios-sb",
        tipo: "Projeto de curso",
        descricao: ["CRUD de produtos com páginas em HTML, CSS", "e JavaScript consumindo a API."],
        tecnologias: ["Spring Boot", "JavaScript"],
        ilustracao: "navegador"
    },
    {
        arquivo: "projeto-campo-minado",
        nome: "campo-minado",
        tipo: "Projeto de curso",
        descricao: ["Campo minado jogado no terminal, com", "orientação a objetos e testes em JUnit."],
        tecnologias: ["Java", "JUnit"],
        ilustracao: "terminal"
    }
];

// Em ordem de prioridade: stack Java, front-end, banco de dados e ferramentas
const STACK = [
    ["java", "spring", "hibernate", "maven", "junit", "html5", "css3", "javascript"],
    ["postgresql", "mysql", "mongodb", "flyway", "docker", "git", "github", "intellij", "postman"]
];

// Botões da barra que fecha o cabeçalho (cada um vira uma imagem separada, para cada link funcionar)
const BOTOES = [
    { arquivo: "botao-portfolio", texto: "Portfólio", icone: "monograma", destaque: true },
    { arquivo: "botao-linkedin", texto: "LinkedIn", icone: "linkedin" },
    { arquivo: "botao-repositorios", texto: "Repositórios", icone: "github" }
];

// O que vem pela frente nos estudos
const EM_BREVE = [
    ["typescript", "angular", "react", "nodejs", "kubernetes", "aws"]
];

const CONTATO = {
    titulo: "Vamos conversar?",
    texto: "Sobre Java, Spring, back-end ou aquele bug que não sai da cabeça.",
    botao: "LinkedIn"
};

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

function emBase64(...caminho) {
    return readFileSync(join(RAIZ, ...caminho)).toString("base64");
}

// As fontes vão dentro do SVG, porque o GitHub não deixa a imagem carregar arquivos externos
const ESTILO = `<style>
@font-face{font-family:'Bebas';src:url(data:font/woff2;base64,${emBase64("assets", "fonts", "bebas-neue-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:'Grotesk';font-weight:400;src:url(data:font/woff2;base64,${emBase64("assets", "fonts", "space-grotesk-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:'Grotesk';font-weight:500;src:url(data:font/woff2;base64,${emBase64("assets", "fonts", "space-grotesk-latin-500-normal.woff2")}) format('woff2')}
@font-face{font-family:'Mono';src:url(data:font/woff2;base64,${emBase64("assets", "fonts", "jetbrains-mono-latin-400-normal.woff2")}) format('woff2')}
.titulo{font-family:'Bebas',Impact,sans-serif;letter-spacing:0.5px}
.sans{font-family:'Grotesk',-apple-system,'Segoe UI',sans-serif}
.mono{font-family:'Mono',ui-monospace,Consolas,monospace}
</style>`;

// Contorno de um cartão em que cada lado pode ficar "aberto" (sem borda, colado no vizinho).
// Um canto só é arredondado quando os dois lados que se encontram nele estão fechados.
function contornoDoCartao(largura, altura, aberto = {}, raio = 18) {
    const { cima = false, baixo = false, esquerda = false, direita = false } = aberto;
    const r = {
        se: !cima && !esquerda ? raio : 0,
        sd: !cima && !direita ? raio : 0,
        id: !baixo && !direita ? raio : 0,
        ie: !baixo && !esquerda ? raio : 0
    };
    const arco = (raioDoCanto, x, y) => (raioDoCanto ? ` A${raioDoCanto} ${raioDoCanto} 0 0 1 ${x} ${y}` : ` L${x} ${y}`);

    const fundo = `M${r.se} 0 H${largura - r.sd}${arco(r.sd, largura, r.sd)} V${altura - r.id}${arco(r.id, largura - r.id, altura)}`
        + ` H${r.ie}${arco(r.ie, 0, altura - r.ie)} V${r.se}${arco(r.se, r.se, 0)} Z`;

    // a borda fica meio pixel para dentro; lado aberto não é desenhado e os vizinhos vão até a ponta
    const x0 = 0.5, y0 = 0.5, x1 = largura - 0.5, y1 = altura - 0.5;
    const partes = [];
    if (!cima) partes.push(`M${esquerda ? 0 : x0 + r.se} ${y0} H${direita ? largura : x1 - r.sd}`);
    if (!direita) partes.push(`M${x1} ${cima ? 0 : y0 + r.sd} V${baixo ? altura : y1 - r.id}`);
    if (!baixo) partes.push(`M${esquerda ? 0 : x0 + r.ie} ${y1} H${direita ? largura : x1 - r.id}`);
    if (!esquerda) partes.push(`M${x0} ${cima ? 0 : y0 + r.se} V${baixo ? altura : y1 - r.ie}`);
    if (r.se) partes.push(`M${x0} ${y0 + r.se} A${r.se} ${r.se} 0 0 1 ${x0 + r.se} ${y0}`);
    if (r.sd) partes.push(`M${x1 - r.sd} ${y0} A${r.sd} ${r.sd} 0 0 1 ${x1} ${y0 + r.sd}`);
    if (r.id) partes.push(`M${x1} ${y1 - r.id} A${r.id} ${r.id} 0 0 1 ${x1 - r.id} ${y1}`);
    if (r.ie) partes.push(`M${x0 + r.ie} ${y1} A${r.ie} ${r.ie} 0 0 1 ${x0} ${y1 - r.ie}`);

    return `<path d="${fundo}" fill="${CORES.fundo}"/>\n<path d="${partes.join(" ")}" fill="none" stroke="${CORES.linha}"/>`;
}

// "respiro" é uma faixa transparente em volta do cartão. Como as imagens ficam grudadas no README,
// é ela que vira o espacinho entre um cartão e o seguinte (título e conteúdo, ou um projeto e outro).
const RESPIRO = 8;

function svg(largura, altura, rotulo, conteudo, aberto = {}, respiro = {}) {
    const { baixo = 0, esquerda = 0, direita = 0 } = respiro;
    const larguraTotal = largura + esquerda + direita;
    const alturaTotal = altura + baixo;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${larguraTotal}" height="${alturaTotal}" viewBox="0 0 ${larguraTotal} ${alturaTotal}" role="img" aria-label="${escaparXml(rotulo)}">
${ESTILO}
<g transform="translate(${esquerda} 0)">
${contornoDoCartao(largura, altura, aberto)}
${conteudo}
</g>
</svg>
`;
}

function texto(x, y, conteudo, { tamanho = 15, peso = 400, cor = CORES.texto, classe = "sans", ancora = "start" } = {}) {
    return `<text x="${x}" y="${y}" class="${classe}" font-size="${tamanho}" font-weight="${peso}" fill="${cor}" text-anchor="${ancora}">${escaparXml(conteudo)}</text>`;
}

// Largura aproximada de um texto, usada só para posicionar etiquetas e linhas
function larguraAproximada(conteudo, tamanho, fator = 0.56) {
    return conteudo.length * tamanho * fator;
}

function etiquetas(x, y, lista) {
    let atual = x;
    return lista.map((item) => {
        const largura = Math.round(larguraAproximada(item, 13, 0.55) + 26);
        const peca = `<rect x="${atual}" y="${y}" width="${largura}" height="28" rx="14" fill="none" stroke="${CORES.linha}"/>`
            + texto(atual + largura / 2, y + 18.5, item, { tamanho: 13, cor: CORES.textoSuave, ancora: "middle" });
        atual += largura + 8;
        return peca;
    }).join("\n");
}

function corDoMetodo(metodo) {
    return { GET: CORES.verde, POST: CORES.laranja, PUT: CORES.azul, PATCH: CORES.azul, DELETE: CORES.vermelho }[metodo] || CORES.texto;
}

function corDoStatus(status) {
    if (status.startsWith("2")) return CORES.verde;
    if (status.startsWith("4")) return CORES.laranja;
    return CORES.vermelho;
}

// Moldura escura onde ficam as ilustrações dos cards
function moldura(x, y, largura, altura) {
    return `<rect x="${x}" y="${y}" width="${largura}" height="${altura}" rx="12" fill="${CORES.superficie}" stroke="${CORES.linha}"/>`;
}

// ---------------------------------------------------------------------------
// Cabeçalho e títulos
// ---------------------------------------------------------------------------

function avatar(x, y, tamanho) {
    const foto = ["avatar.jpg", "avatar.png"].find((nome) => existsSync(join(RAIZ, "assets", "img", nome)));
    if (foto) {
        const tipo = foto.endsWith(".png") ? "png" : "jpeg";
        return `<clipPath id="recorte-avatar"><circle cx="${x + tamanho / 2}" cy="${y + tamanho / 2}" r="${tamanho / 2}"/></clipPath>
<image x="${x}" y="${y}" width="${tamanho}" height="${tamanho}" preserveAspectRatio="xMidYMid slice" clip-path="url(#recorte-avatar)" href="data:image/${tipo};base64,${emBase64("assets", "img", foto)}"/>
<circle cx="${x + tamanho / 2}" cy="${y + tamanho / 2}" r="${tamanho / 2 - 1}" fill="none" stroke="${CORES.laranja}" stroke-width="2"/>`;
    }
    // Sem foto: usa o monograma do portfólio
    return `<rect x="${x}" y="${y}" width="${tamanho}" height="${tamanho}" rx="${tamanho * 0.24}" fill="${CORES.laranja}"/>`
        + texto(x + tamanho / 2, y + tamanho * 0.7, CABECALHO.iniciais, { tamanho: tamanho * 0.56, classe: "titulo", cor: CORES.escuroNoLaranja, ancora: "middle" });
}

function gerarCabecalho() {
    const { nome, cargo, estudo, frase } = CABECALHO;
    const conteudo = [
        avatar(48, 52, 132),
        texto(212, 128, nome.toUpperCase(), { tamanho: 86, classe: "titulo" }),
        texto(214, 166, cargo, { tamanho: 21, peso: 500, cor: CORES.laranja }),
        texto(214, 196, estudo, { tamanho: 16, cor: CORES.textoSuave }),
        `<line x1="48" y1="234" x2="${LARGURA - 48}" y2="234" stroke="${CORES.linha}"/>`,
        `<text x="48" y="280" class="sans" font-size="22" fill="${CORES.texto}"><tspan fill="${CORES.laranja}">“</tspan>${escaparXml(frase)}<tspan fill="${CORES.laranja}">”</tspan></text>`
    ].join("\n");
    return svg(LARGURA, ALTURA_CABECALHO, `${nome}: ${cargo}. ${estudo}.`, conteudo, { baixo: true });
}


function gerarTitulo(chave) {
    const nome = TITULOS[chave].toUpperCase();
    const fimDoTexto = 52 + larguraAproximada(nome, 40, 0.42);
    const conteudo = [
        `<rect x="28" y="22" width="6" height="32" rx="2" fill="${CORES.laranja}"/>`,
        texto(48, 52, nome, { tamanho: 40, classe: "titulo" }),
        `<line x1="${Math.round(fimDoTexto + 16)}" y1="38" x2="${LARGURA - 28}" y2="38" stroke="${CORES.linha}"/>`
    ].join("\n");
    return svg(LARGURA, 76, TITULOS[chave], conteudo, {}, { baixo: RESPIRO });
}

// ---------------------------------------------------------------------------
// Sobre, stack e contato
// ---------------------------------------------------------------------------

function gerarSobre() {
    const linhas = SOBRE.map((linha, i) => texto(40, 56 + i * 30, linha, { tamanho: 17, cor: i === SOBRE.length - 1 ? CORES.textoSuave : CORES.texto }));
    return svg(LARGURA, 64 + SOBRE.length * 30, SOBRE.join(" "), linhas.join("\n"));
}

function gerarStack(grupos) {
    const tamanhoPeca = 64;
    const espaco = 12;
    const linhas = grupos.map((icones, linha) => {
        const larguraLinha = icones.length * tamanhoPeca + (icones.length - 1) * espaco;
        const inicio = (LARGURA - larguraLinha) / 2;
        const y = 32 + linha * (tamanhoPeca + espaco);
        return icones.map((icone, i) => {
            const x = inicio + i * (tamanhoPeca + espaco);
            return `<rect x="${x}" y="${y}" width="${tamanhoPeca}" height="${tamanhoPeca}" rx="14" fill="${CORES.superficie}" stroke="${CORES.linha}"/>
<image x="${x + 13}" y="${y + 13}" width="38" height="38" href="data:image/svg+xml;base64,${emBase64("assets", "icons", `${icone}.svg`)}"/>`;
        }).join("\n");
    }).join("\n");
    const altura = 64 + grupos.length * tamanhoPeca + (grupos.length - 1) * espaco;
    return svg(LARGURA, altura, grupos.flat().join(", "), linhas);
}

function gerarContato() {
    const { titulo, texto: frase, botao } = CONTATO;
    const larguraBotao = Math.round(72 + larguraAproximada(botao, 16, 0.5));
    const conteudo = [
        texto(48, 96, titulo.toUpperCase(), { tamanho: 64, classe: "titulo" }),
        texto(48, 136, frase, { tamanho: 18, cor: CORES.textoSuave }),
        `<rect x="48" y="164" width="${larguraBotao}" height="48" rx="24" fill="${CORES.laranja}"/>`,
        `<rect x="66" y="177" width="22" height="22" rx="5" fill="${CORES.escuroNoLaranja}"/>`,
        texto(77, 194, "in", { tamanho: 14, peso: 500, cor: CORES.laranja, ancora: "middle" }),
        texto(100, 194.5, botao, { tamanho: 16, peso: 500, cor: CORES.escuroNoLaranja })
    ].join("\n");
    return svg(LARGURA, 240, `${titulo} ${frase}`, conteudo);
}

// Os botões formam a barra que fecha o cabeçalho (imagens separadas, para cada link funcionar).
// Ficam juntos à esquerda, alinhados com o conteúdo do cabeçalho, com um respiro pequeno entre eles:
// cada pedaço da barra tem a largura do seu botão; o último estica até o fim e leva o canto da direita.
const MARGEM_BARRA = 48;
const RESPIRO_BOTOES = 5; // metade do espaço entre dois botões (fica um de cada lado)

function larguraDaPilula(rotulo) {
    return Math.round(72 + larguraAproximada(rotulo, 16, 0.5));
}

function larguraDoPedaco(posicao) {
    const pilula = larguraDaPilula(BOTOES[posicao].texto);
    if (posicao === 0) return MARGEM_BARRA + pilula + RESPIRO_BOTOES;
    if (posicao < BOTOES.length - 1) return RESPIRO_BOTOES + pilula + RESPIRO_BOTOES;
    const ocupado = BOTOES.slice(0, -1).reduce((soma, _, i) => soma + larguraDoPedaco(i), 0);
    return LARGURA - ocupado;
}

function gerarBotao({ texto: rotulo, icone, destaque }, posicao, total) {
    const largura = larguraDoPedaco(posicao);
    const altura = 84;
    const r = 18;
    const primeiro = posicao === 0;
    const ultimo = posicao === total - 1;
    const baixo = altura - 0.5;

    const contorno = [
        primeiro ? `M0.5 0 V${baixo - r} A${r} ${r} 0 0 0 ${r + 0.5} ${baixo}` : `M0 ${baixo}`,
        ultimo ? `H${largura - r - 0.5} A${r} ${r} 0 0 0 ${largura - 0.5} ${baixo - r} V0` : `H${largura}`
    ].join(" ");
    const fundo = primeiro
        ? `M0 0 H${largura} V${altura} H${r + 0.5} A${r} ${r} 0 0 1 0 ${altura - r} Z`
        : ultimo
            ? `M0 0 H${largura} V${altura - r} A${r} ${r} 0 0 1 ${largura - r} ${altura} H0 Z`
            : `M0 0 H${largura} V${altura} H0 Z`;

    const alturaPilula = 46;
    const larguraPilula = larguraDaPilula(rotulo);
    const px = primeiro ? MARGEM_BARRA : RESPIRO_BOTOES;
    const py = Math.round((altura - alturaPilula) / 2) - 6;
    const corFundo = destaque ? CORES.laranja : CORES.superficie;
    const corTexto = destaque ? CORES.escuroNoLaranja : CORES.texto;
    const desenhoIcone = icone === "monograma"
        ? `<rect x="${px + 18}" y="${py + 12}" width="22" height="22" rx="6" fill="${CORES.escuroNoLaranja}"/>`
            + texto(px + 29, py + 29, CABECALHO.iniciais, { tamanho: 14, classe: "titulo", cor: CORES.laranja, ancora: "middle" })
        : `<image x="${px + 18}" y="${py + 12}" width="22" height="22" href="data:image/svg+xml;base64,${emBase64("assets", "icons", `${icone}.svg`)}"/>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="${escaparXml(rotulo)}">
${ESTILO}
<path d="${fundo}" fill="${CORES.fundo}"/>
<path d="${contorno}" fill="none" stroke="${CORES.linha}"/>
<rect x="${px + 0.5}" y="${py + 0.5}" width="${larguraPilula - 1}" height="${alturaPilula - 1}" rx="${alturaPilula / 2}" fill="${corFundo}" stroke="${destaque ? CORES.laranja : CORES.linha}"/>
${desenhoIcone}
${texto(px + 52, py + 29.5, rotulo, { tamanho: 16, peso: 500, cor: corTexto })}
</svg>
`;
}

// ---------------------------------------------------------------------------
// Projetos
// ---------------------------------------------------------------------------

function gerarDestaque() {
    const { nome, tipo, descricao, decisoes, requisicoes, respostaAberta, corpoResposta, tecnologias } = DESTAQUE;

    // Ilustração: uma tela de cliente HTTP, com as requisições e a resposta do 409 aberta
    const mx = 24, my = 24, ml = LARGURA - 48, ma = 220;
    const divisao = mx + 330;
    const lista = requisicoes.map(([metodo, rota, status], i) => {
        const y = my + 48 + i * 40;
        const aberta = i === respostaAberta;
        return (aberta ? `<rect x="${mx + 10}" y="${y - 24}" width="310" height="36" rx="8" fill="${CORES.superficie2}"/>` : "")
            + texto(mx + 24, y, metodo, { tamanho: 12.5, classe: "mono", cor: corDoMetodo(metodo) })
            + texto(mx + 88, y, rota, { tamanho: 12.5, classe: "mono", cor: aberta ? CORES.texto : CORES.textoSuave })
            + texto(mx + 306, y, status, { tamanho: 12.5, classe: "mono", cor: corDoStatus(status), ancora: "end" });
    }).join("\n");

    const [, , statusAberto] = requisicoes[respostaAberta];
    const corpo = [
        texto(divisao + 28, my + 40, `${statusAberto} Conflict`, { tamanho: 13, classe: "mono", cor: corDoStatus(statusAberto) }),
        texto(divisao + 28, my + 76, "{", { tamanho: 13, classe: "mono", cor: CORES.textoSuave }),
        ...corpoResposta.map(([chave, valor], i) => {
            const virgula = i < corpoResposta.length - 1 ? "," : "";
            return `<text x="${divisao + 46}" y="${my + 100 + i * 24}" class="mono" font-size="13" fill="${CORES.texto}"><tspan fill="${CORES.laranja}">"${chave}"</tspan>: ${escaparXml(valor)}${virgula}</text>`;
        }),
        texto(divisao + 28, my + 100 + corpoResposta.length * 24, "}", { tamanho: 13, classe: "mono", cor: CORES.textoSuave })
    ].join("\n");

    const tela = [
        moldura(mx, my, ml, ma),
        `<line x1="${divisao}" y1="${my + 1}" x2="${divisao}" y2="${my + ma - 1}" stroke="${CORES.linha}"/>`,
        lista,
        corpo
    ].join("\n");

    // Texto do card
    const base = my + ma;
    const coluna = (LARGURA - 96) / 2;
    const listaDecisoes = decisoes.map((decisao, i) => {
        const x = 48 + (i % 2) * (coluna + 16);
        const y = base + 136 + Math.floor(i / 2) * 30;
        return `<rect x="${x}" y="${y - 9}" width="6" height="6" rx="1" fill="${CORES.laranja}"/>` + texto(x + 18, y, decisao, { tamanho: 15 });
    }).join("\n");

    const conteudo = [
        tela,
        texto(48, base + 66, nome.toUpperCase(), { tamanho: 48, classe: "titulo" }),
        texto(LARGURA - 48, base + 62, tipo, { tamanho: 13, cor: CORES.laranja, ancora: "end" }),
        texto(48, base + 98, descricao, { tamanho: 16, cor: CORES.textoSuave }),
        listaDecisoes,
        etiquetas(48, base + 192, tecnologias)
    ].join("\n");

    return svg(LARGURA, base + 252, `${nome}: ${descricao} ${decisoes.join(". ")}.`, conteudo);
}

// Ilustrações dos cards menores (área de 398 x 150)

function ilustracaoDiagrama(x, y) {
    const tabela = (tx, nome, campos) => {
        const altura = 30 + campos.length * 20;
        return `<rect x="${tx}" y="${y + 18}" width="138" height="${altura}" rx="8" fill="${CORES.superficie2}" stroke="${CORES.linha}"/>`
            + texto(tx + 14, y + 38, nome, { tamanho: 12.5, classe: "mono", cor: CORES.laranja })
            + campos.map((campo, i) => texto(tx + 14, y + 62 + i * 20, campo, { tamanho: 11.5, classe: "mono", cor: CORES.textoSuave })).join("");
    };
    return [
        tabela(x + 30, "autor", ["id", "nome", "nacionalidade"]),
        tabela(x + 230, "livro", ["id", "isbn", "titulo", "id_autor"]),
        `<line x1="${x + 168}" y1="${y + 66}" x2="${x + 230}" y2="${y + 66}" stroke="${CORES.laranja}" stroke-width="1.5"/>`,
        texto(x + 176, y + 60, "1", { tamanho: 11, classe: "mono", cor: CORES.laranja }),
        texto(x + 220, y + 60, "N", { tamanho: 11, classe: "mono", cor: CORES.laranja, ancora: "end" })
    ].join("\n");
}

function ilustracaoEndpoints(x, y) {
    const rotas = [["GET", "/products"], ["POST", "/products"], ["GET", "/products/{id}"], ["PUT", "/products/{id}"], ["DELETE", "/products/{id}"]];
    return rotas.map(([metodo, rota], i) => {
        const ly = y + 32 + i * 25;
        return texto(x + 28, ly, metodo, { tamanho: 12.5, classe: "mono", cor: corDoMetodo(metodo) })
            + texto(x + 96, ly, rota, { tamanho: 12.5, classe: "mono", cor: CORES.textoSuave });
    }).join("\n");
}

function ilustracaoNavegador(x, y) {
    const pontos = [CORES.vermelho, CORES.laranja, CORES.verde]
        .map((cor, i) => `<circle cx="${x + 20 + i * 14}" cy="${y + 18}" r="4.5" fill="${cor}"/>`).join("");
    const campos = [0, 1].map((i) => `<rect x="${x + 24}" y="${y + 50 + i * 34}" width="170" height="24" rx="6" fill="none" stroke="${CORES.linha}"/>`
        + texto(x + 34, y + 66 + i * 34, i === 0 ? "nome do produto" : "preço", { tamanho: 11.5, cor: CORES.textoApagado })).join("");
    const linhasTabela = [0, 1, 2].map((i) => `<rect x="${x + 220}" y="${y + 50 + i * 28}" width="154" height="20" rx="4" fill="${CORES.superficie2}"/>`).join("");
    return [
        pontos,
        `<rect x="${x + 70}" y="${y + 9}" width="${398 - 86}" height="18" rx="9" fill="${CORES.superficie2}"/>`,
        texto(x + 82, y + 22, "localhost:8080/formulario.html", { tamanho: 10.5, classe: "mono", cor: CORES.textoSuave }),
        `<line x1="${x}" y1="${y + 36}" x2="${x + 398}" y2="${y + 36}" stroke="${CORES.linha}"/>`,
        campos,
        `<rect x="${x + 24}" y="${y + 118}" width="80" height="22" rx="6" fill="${CORES.laranja}"/>`,
        texto(x + 64, y + 133, "Salvar", { tamanho: 11.5, peso: 500, cor: CORES.escuroNoLaranja, ancora: "middle" }),
        linhasTabela
    ].join("\n");
}

function ilustracaoTerminal(x, y) {
    // Um tabuleiro no meio de uma partida, com os símbolos do jogo (cada célula tem posição fixa)
    const tabuleiro = [
        ["?", "?", "1", " ", " ", " "],
        ["?", "X", "1", " ", " ", " "],
        ["1", "1", "1", " ", "1", "1"],
        [" ", " ", " ", "1", "?", "?"],
        [" ", " ", " ", "1", "?", "?"]
    ];
    const coluna = (i) => x + 150 + i * 26;
    const corDaCelula = (c) => (c === "?" ? CORES.textoSuave : c === "X" ? CORES.laranja : CORES.azul);
    const cabecalho = [0, 1, 2, 3, 4, 5].map((i) => texto(coluna(i), y + 30, String(i), { tamanho: 12, classe: "mono", cor: CORES.textoApagado, ancora: "middle" })).join("");
    const linhas = tabuleiro.map((linha, l) => {
        const ly = y + 54 + l * 20;
        return texto(coluna(-1), ly, String(l), { tamanho: 12, classe: "mono", cor: CORES.textoApagado, ancora: "middle" })
            + linha.map((c, i) => (c === " " ? "" : texto(coluna(i), ly, c, { tamanho: 12, classe: "mono", cor: corDaCelula(c), ancora: "middle" }))).join("");
    }).join("\n");
    return `${cabecalho}\n${linhas}`;
}

const ILUSTRACOES = {
    diagrama: ilustracaoDiagrama,
    endpoints: ilustracaoEndpoints,
    navegador: ilustracaoNavegador,
    terminal: ilustracaoTerminal
};

// Os projetos ficam em 2 colunas, cada um no seu cartão. Cada imagem ocupa metade da largura;
// o respiro fica do lado de dentro (metade em cada cartão) e embaixo, menos na última linha.
function gerarProjeto(projeto, posicao, total) {
    const { nome, tipo, descricao, tecnologias, ilustracao } = projeto;
    const coluna = posicao % 2;
    const ultimaLinha = Math.floor(posicao / 2) === Math.floor((total - 1) / 2);
    const largura = LARGURA / 2 - RESPIRO / 2;
    const conteudo = [
        moldura(16, 16, largura - 32, 150),
        `<g transform="translate(${(largura - 430) / 2} 0)">`,
        ILUSTRACOES[ilustracao](16, 16),
        "</g>",
        texto(28, 214, nome.toUpperCase(), { tamanho: 32, classe: "titulo" }),
        texto(largura - 28, 210, tipo, { tamanho: 12, cor: CORES.textoSuave, ancora: "end" }),
        texto(28, 244, descricao[0], { tamanho: 14, cor: CORES.textoSuave }),
        texto(28, 266, descricao[1], { tamanho: 14, cor: CORES.textoSuave }),
        etiquetas(28, 288, tecnologias)
    ].join("\n");
    const respiro = {
        baixo: ultimaLinha ? 0 : RESPIRO,
        esquerda: coluna === 1 ? RESPIRO / 2 : 0,
        direita: coluna === 0 ? RESPIRO / 2 : 0
    };
    return svg(largura, 340, `${nome}: ${descricao.join(" ")}`, conteudo, {}, respiro);
}

// ---------------------------------------------------------------------------

mkdirSync(SAIDA, { recursive: true });

const salvar = (nome, conteudo) => writeFileSync(join(SAIDA, `${nome}.svg`), conteudo);

salvar("cabecalho", gerarCabecalho());
BOTOES.forEach((botao, i) => salvar(botao.arquivo, gerarBotao(botao, i, BOTOES.length)));
// emBreve vira titulo-em-breve.svg
Object.keys(TITULOS).forEach((chave) => salvar(`titulo-${chave.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`, gerarTitulo(chave)));
salvar("sobre", gerarSobre());
salvar(DESTAQUE.arquivo, gerarDestaque());
PROJETOS.forEach((projeto, i) => salvar(projeto.arquivo, gerarProjeto(projeto, i, PROJETOS.length)));
salvar("stack", gerarStack(STACK));
salvar("em-breve", gerarStack(EM_BREVE));
salvar("contato", gerarContato());

console.log("SVGs gerados em profile/");
