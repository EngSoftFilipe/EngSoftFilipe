// Gera assets/stats.svg e assets/linguagens.svg com as cores do portfólio
// Baseado no easy-github-profile (github.com/BerkaySevinc/easy-github-profile), licença MIT

const { writeFileSync, mkdirSync, readFileSync } = require("fs");
const { join } = require("path");

const CORES = {
    fundo: "#141414",
    borda: "#2e2e2e",
    trilho: "#2a2a2a",
    texto: "#ececec",
    textoSuave: "#a3a3a3",
    laranja: "#f0a03c",
    vermelhoLuz: "#ff5a5f",
    verdeLuz: "#4cd964"
};

// Cor fixa de cada linguagem (tons do portfólio)
const CORES_POR_LINGUAGEM = {
    Java: "#ff5a5f",
    TypeScript: "#4aa3e8",
    JavaScript: "#f7df1e",
    HTML: "#f0a03c",
    CSS: "#6f42c1",
    C: "#8a8a8a"
};

// Linguagens fora da lista acima usam estas cores, na ordem
const CORES_RESERVA = ["#4cd964", "#e6c07b", "#5fd4c4", "#d98ad6"];

const FONTE = "'Grotesk', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const NUMEROS = "'Bebas', Impact, sans-serif";
const MONO = "'Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const LARGURA = 880;

function lerConfig() {
    try {
        return JSON.parse(readFileSync(join(__dirname, "..", "config.json"), "utf8"));
    } catch {
        return {};
    }
}

function escaparXml(texto) {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

async function consultarGitHub(usuario, token) {
    const query = `query($login: String!) {
        user(login: $login) {
            followers { totalCount }
            contributionsCollection {
                totalCommitContributions
                totalPullRequestContributions
                restrictedContributionsCount
                contributionYears
                contributionCalendar {
                    weeks { contributionDays { date contributionCount } }
                }
            }
            repositories(ownerAffiliations: OWNER, isFork: false, first: 100) {
                totalCount
                nodes {
                    stargazerCount
                    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
                        edges { size node { name } }
                    }
                }
            }
        }
    }`;

    const resposta = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
            "User-Agent": "perfil-cards",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ query, variables: { login: usuario } })
    });

    if (!resposta.ok) throw new Error(`GitHub respondeu ${resposta.status}`);
    const json = await resposta.json();
    if (json.errors?.length) throw new Error(json.errors[0].message);
    return json.data.user;
}

function calcularStats(user) {
    const contrib = user.contributionsCollection;
    return [
        { rotulo: "Commits no último ano", valor: contrib.totalCommitContributions + contrib.restrictedContributionsCount },
        { rotulo: "Repositórios", valor: user.repositories.totalCount },
        { rotulo: "Pull requests", valor: contrib.totalPullRequestContributions },
        { rotulo: "Estrelas", valor: user.repositories.nodes.reduce((soma, repo) => soma + repo.stargazerCount, 0) }
    ];
}

function calcularLinguagens(user, excluir, maximo) {
    const totais = new Map();
    for (const repo of user.repositories.nodes) {
        for (const { size, node } of repo.languages.edges) {
            if (excluir.includes(node.name)) continue;
            totais.set(node.name, (totais.get(node.name) || 0) + size);
        }
    }
    const lista = [...totais.entries()]
        .map(([nome, tamanho]) => ({ nome, tamanho }))
        .sort((a, b) => b.tamanho - a.tamanho)
        .slice(0, maximo);
    const soma = lista.reduce((s, l) => s + l.tamanho, 0) || 1;
    let reserva = 0;
    return lista.map((l) => ({
        ...l,
        pct: l.tamanho / soma,
        cor: CORES_POR_LINGUAGEM[l.nome] || CORES_RESERVA[reserva++ % CORES_RESERVA.length]
    }));
}

// As mesmas fontes do README, embutidas no SVG (o GitHub não carrega fontes externas em imagens)
function fonteEmBase64(arquivo) {
    return readFileSync(join(__dirname, "..", "assets", "fonts", arquivo)).toString("base64");
}

function estiloDasFontes() {
    return `<style>
@font-face{font-family:'Bebas';src:url(data:font/woff2;base64,${fonteEmBase64("bebas-neue-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:'Grotesk';src:url(data:font/woff2;base64,${fonteEmBase64("space-grotesk-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:'Mono';src:url(data:font/woff2;base64,${fonteEmBase64("jetbrains-mono-latin-400-normal.woff2")}) format('woff2')}
</style>`;
}

// Os cards de atividade ficam empilhados: cada um no seu cartão, com uma faixa transparente
// embaixo (o respiro) que vira o espacinho até o próximo, já que as imagens ficam grudadas no README
const RESPIRO = 8;

function cartao(altura, titulo, conteudo, respiro = RESPIRO) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${altura + respiro}" viewBox="0 0 ${LARGURA} ${altura + respiro}">
  ${estiloDasFontes()}
  <rect x="0.5" y="0.5" width="${LARGURA - 1}" height="${altura - 1}" rx="18" fill="${CORES.fundo}" stroke="${CORES.borda}"/>
  <text x="28" y="40" font-family="${MONO}" font-size="14" fill="${CORES.laranja}">${escaparXml(titulo)}</text>
${conteudo}
</svg>
`;
}

function svgStats(stats) {
    const larguraItem = (LARGURA - 56) / stats.length;
    const itens = stats.map((s, i) => {
        const x = 28 + i * larguraItem;
        const divisor = i > 0 ? `  <line x1="${x - 14}" y1="66" x2="${x - 14}" y2="118" stroke="${CORES.borda}"/>\n` : "";
        return `${divisor}  <text x="${x}" y="100" font-family="${NUMEROS}" font-size="44" fill="${CORES.texto}">${s.valor}</text>
  <text x="${x}" y="120" font-family="${FONTE}" font-size="13" fill="${CORES.textoSuave}">${escaparXml(s.rotulo)}</text>`;
    }).join("\n");
    return cartao(150, "// github stats", itens);
}

function svgLinguagens(linguagens) {
    if (!linguagens.length) {
        return cartao(110, "// linguagens mais usadas",
            `  <text x="28" y="78" font-family="${FONTE}" font-size="14" fill="${CORES.textoSuave}">Sem dados de linguagens ainda.</text>`);
    }
    const barraX = 28, barraY = 62, barraL = LARGURA - 56, barraA = 12;
    let x = barraX;
    const segmentos = linguagens.map((l, i) => {
        const largura = i === linguagens.length - 1 ? barraX + barraL - x : Math.round(l.pct * barraL);
        const rect = `    <rect x="${x}" y="${barraY}" width="${Math.max(largura, 0)}" height="${barraA}" fill="${l.cor}"/>`;
        x += largura;
        return rect;
    }).join("\n");

    const porLinha = 3;
    const larguraItem = barraL / porLinha;
    const legenda = linguagens.map((l, i) => {
        const lx = barraX + (i % porLinha) * larguraItem;
        const ly = 108 + Math.floor(i / porLinha) * 28;
        return `  <circle cx="${lx + 6}" cy="${ly - 5}" r="6" fill="${l.cor}"/>
  <text x="${lx + 20}" y="${ly}" font-family="${FONTE}" font-size="14" fill="${CORES.texto}">${escaparXml(l.nome)}</text>
  <text x="${lx + larguraItem - 24}" y="${ly}" text-anchor="end" font-family="${MONO}" font-size="13" fill="${CORES.textoSuave}">${(l.pct * 100).toFixed(1)}%</text>`;
    }).join("\n");

    const linhas = Math.ceil(linguagens.length / porLinha);
    const conteudo = `  <clipPath id="barra"><rect x="${barraX}" y="${barraY}" width="${barraL}" height="${barraA}" rx="6"/></clipPath>
  <rect x="${barraX}" y="${barraY}" width="${barraL}" height="${barraA}" rx="6" fill="${CORES.trilho}"/>
  <g clip-path="url(#barra)">
${segmentos}
  </g>
${legenda}`;
    return cartao(96 + linhas * 28, "// linguagens mais usadas", conteudo);
}

// ---------------------------------------------------------------------------
// Cidade de commits: cada dia do último ano vira um terreno vazio ou um prédio
// ---------------------------------------------------------------------------

// Soma as contribuições de todos os anos desde a criação da conta
async function consultarContribuicoesGerais(usuario, token, anos) {
    const blocos = anos.map((ano) =>
        `a${ano}: contributionsCollection(from: "${ano}-01-01T00:00:00Z", to: "${ano}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`
    ).join("\n");
    const query = `query($login: String!) { user(login: $login) { ${blocos} } }`;
    const resposta = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { "User-Agent": "perfil-cards", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ query, variables: { login: usuario } })
    });
    if (!resposta.ok) throw new Error(`GitHub respondeu ${resposta.status}`);
    const json = await resposta.json();
    if (json.errors?.length) throw new Error(json.errors[0].message);
    return Object.values(json.data.user).reduce((soma, ano) => soma + ano.contributionCalendar.totalContributions, 0);
}

function calcularCidade(user, totalGeral) {
    const semanas = user.contributionsCollection.contributionCalendar.weeks;
    const dias = semanas.flatMap((semana, coluna) =>
        semana.contributionDays.map((dia) => ({
            coluna,
            linha: new Date(`${dia.date}T12:00:00Z`).getUTCDay(),
            data: dia.date,
            total: dia.contributionCount
        }))
    );

    let maiorSequencia = 0;
    let sequencia = 0;
    for (const dia of dias) {
        sequencia = dia.total > 0 ? sequencia + 1 : 0;
        maiorSequencia = Math.max(maiorSequencia, sequencia);
    }

    // Hoje ainda sem contribuição não quebra a sequência atual
    let sequenciaAtual = 0;
    const ultimos = [...dias].reverse();
    const inicio = ultimos[0]?.total === 0 ? 1 : 0;
    for (const dia of ultimos.slice(inicio)) {
        if (dia.total === 0) break;
        sequenciaAtual++;
    }

    const melhorDia = dias.reduce((melhor, dia) => (dia.total > melhor.total ? dia : melhor), { total: 0, data: "" });
    const totalNoAno = dias.reduce((soma, dia) => soma + dia.total, 0);

    return {
        dias,
        semanas: semanas.length,
        totalGeral: totalGeral ?? totalNoAno,
        totalNoAno,
        maiorSequencia,
        sequenciaAtual,
        melhorDia
    };
}

// Escurece uma cor hexadecimal (fator 0 a 1), para as faces laterais
function escurecer(hex, fator) {
    const n = parseInt(hex.slice(1), 16);
    const canal = (deslocamento) => Math.round(((n >> deslocamento) & 255) * fator);
    return `rgb(${canal(16)}, ${canal(8)}, ${canal(0)})`;
}

// Número fixo a partir da data, para as janelas acesas não mudarem a cada geração
function sorteioFixo(texto, i) {
    let h = 2166136261;
    for (const c of `${texto}${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return ((h >>> 0) % 100) / 100;
}

const TONS_DA_CIDADE = ["#8a5e26", "#b07230", "#d58c36", CORES.laranja];

// Projeção vista de cima, na diagonal: cada semana anda para a direita e cada dia da semana desce uma linha
const EIXO_SEMANA = { x: 11.5, y: 3.2 };
const EIXO_DIA = { x: -7.5, y: 8.5 };
const OCUPACAO = 0.82; // quanto do terreno o prédio ocupa (o resto vira a rua)

function ponto(origem, a, b, z = 0) {
    return {
        x: origem.x + a * EIXO_SEMANA.x + b * EIXO_DIA.x,
        y: origem.y + a * EIXO_SEMANA.y + b * EIXO_DIA.y - z
    };
}

const coordenadas = (lista) => lista.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

// Prédio sobre o terreno (coluna, linha): topo, face da frente e face da direita, com janelas na frente
function predio(origem, coluna, linha, h, cor, data) {
    const o = OCUPACAO;
    const base = [ponto(origem, coluna, linha), ponto(origem, coluna + o, linha), ponto(origem, coluna + o, linha + o), ponto(origem, coluna, linha + o)];
    const alto = base.map((p) => ({ x: p.x, y: p.y - h }));

    const faces = [
        `<polygon points="${coordenadas([base[3], base[2], alto[2], alto[3]])}" fill="${escurecer(cor, 0.78)}"/>`,
        `<polygon points="${coordenadas([base[1], base[2], alto[2], alto[1]])}" fill="${escurecer(cor, 0.55)}"/>`,
        `<polygon points="${coordenadas(alto)}" fill="${cor}"/>`
    ];

    // Janelas: duas colunas na face da frente, um andar a cada 6px
    const janelas = [];
    for (let andar = 0, z = h - 4; z > 5; andar++, z -= 6) {
        [[0.16, 0.36], [0.5, 0.7]].forEach(([inicio, fim], lado) => {
            const acesa = sorteioFixo(data, andar * 2 + lado) < 0.55;
            const quadro = [
                ponto(origem, coluna + inicio * o, linha + o, z),
                ponto(origem, coluna + fim * o, linha + o, z),
                ponto(origem, coluna + fim * o, linha + o, z - 2.8),
                ponto(origem, coluna + inicio * o, linha + o, z - 2.8)
            ];
            janelas.push(`<polygon points="${coordenadas(quadro)}" fill="${acesa ? "#ffe0a8" : escurecer(cor, 0.5)}"/>`);
        });
    }
    return `    ${faces.join("")}${janelas.join("")}`;
}

function terreno(origem, coluna, linha) {
    const o = OCUPACAO;
    const base = [ponto(origem, coluna, linha), ponto(origem, coluna + o, linha), ponto(origem, coluna + o, linha + o), ponto(origem, coluna, linha + o)];
    return `    <polygon points="${coordenadas(base)}" fill="${CORES.trilho}"/>`;
}

// Desenho do avião visto de cima, inspirado no Airbus A380 (bico para a direita):
// fuselagem larga de dois andares, asas grandes enflechadas, quatro turbinas e cauda larga.
// Com sombra = true, as mesmas peças saem em preto, para a sombra ter o formato do avião
function pecasDoAviao(sombra = false) {
    const cor = (valor) => (sombra ? "#000" : valor);
    const corpo = cor(CORES.texto);
    const contorno = sombra ? "none" : "#cfcfcf";
    const asa = (lado) => `<path d="M6,${4.5 * lado} L-15,${25 * lado} L-20,${25 * lado} L-10,${4.5 * lado} Z" fill="${corpo}"/>`;
    const turbina = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="1.5" fill="${corpo}" stroke="${contorno}" stroke-width="0.6"/>`;
    const estabilizador = (lado) => `<path d="M-19,${4 * lado} L-27,${12 * lado} L-29.5,${12 * lado} L-24,${4 * lado} Z" fill="${corpo}"/>`;

    const pecas = [
        asa(-1), asa(1),
        estabilizador(-1), estabilizador(1),
        turbina(1.5, -10), turbina(1.5, 10), turbina(-5.5, -17), turbina(-5.5, 17),
        `<path d="M-26,-4 L16,-4.6 Q26,-4.2 29.5,0 Q26,4.2 16,4.6 L-26,4 Q-30,0 -26,-4 Z" fill="${corpo}"/>`
    ];
    if (!sombra) {
        pecas.push(
            `<rect x="-28" y="-0.6" width="10" height="1.2" rx="0.6" fill="${CORES.laranja}"/>`,
            `<path d="M21,-2.6 Q26.5,-2.2 28.2,0 Q26.5,2.2 21,2.6 Q22.5,0 21,-2.6 Z" fill="#2b2b2b"/>`,
            `<circle class="luz" cx="-17.5" cy="-25" r="1.2" fill="${CORES.vermelhoLuz}"/>`,
            `<circle class="luz" cx="-17.5" cy="25" r="1.2" fill="${CORES.verdeLuz}"/>`
        );
    }
    return pecas.join("");
}

// O avião sobrevoa a cidade na mesma diagonal das semanas, com a sombra correndo no chão
function aviao(origem, semanas) {
    const altitude = 112;
    const inicio = ponto(origem, -8, 3.5);
    const fim = ponto(origem, semanas + 8, 3.5);
    const angulo = (Math.atan2(EIXO_SEMANA.y, EIXO_SEMANA.x) * 180) / Math.PI;
    const caminho = (nome, z) => `@keyframes ${nome}{`
        + `0%{transform:translate(${inicio.x.toFixed(1)}px,${(inicio.y - z).toFixed(1)}px);opacity:0}`
        + `4%{opacity:1}66%{opacity:1}`
        + `70%{transform:translate(${fim.x.toFixed(1)}px,${(fim.y - z).toFixed(1)}px);opacity:0}`
        + `100%{transform:translate(${fim.x.toFixed(1)}px,${(fim.y - z).toFixed(1)}px);opacity:0}}`;

    return {
        estilo: `  <style>
    ${caminho("voo", altitude)}
    ${caminho("sombra", 0)}
    @keyframes balanco{0%,100%{transform:translateY(0) rotate(${angulo.toFixed(1)}deg) scale(1.05)}50%{transform:translateY(-4px) rotate(${(angulo - 2).toFixed(1)}deg) scale(1.05)}}
    .voo{animation:voo 26s linear infinite}
    .sombra{animation:sombra 26s linear infinite}
    .balanco{animation:balanco 4.5s ease-in-out infinite}
    @keyframes pisca{0%,70%,100%{opacity:1}75%,95%{opacity:0.15}}
    .luz{animation:pisca 1.4s steps(1) infinite}
  </style>`,
        // A sombra é o mesmo desenho em preto, achatado pela perspectiva do chão
        sombra: `  <g class="sombra"><g transform="rotate(${angulo.toFixed(1)}) scale(1.05,0.65)" opacity="0.35">${pecasDoAviao(true)}</g></g>`,
        aviao: `  <g class="voo"><g class="balanco">${pecasDoAviao()}</g></g>`
    };
}

function svgCidade(cidade) {
    const altura = 470;
    const alturaMaxima = 66;
    const larguraCidade = cidade.semanas * EIXO_SEMANA.x - 7 * EIXO_DIA.x;
    const origem = { x: (LARGURA - larguraCidade) / 2 - 7 * EIXO_DIA.x, y: 134 };
    const maior = Math.max(1, ...cidade.dias.map((dia) => dia.total));

    // Desenha de trás para a frente: quem está mais acima na tela vem primeiro
    const profundidade = (dia) => dia.coluna * EIXO_SEMANA.y + dia.linha * EIXO_DIA.y;
    const ordenados = [...cidade.dias].sort((a, b) => profundidade(a) - profundidade(b) || a.coluna - b.coluna);

    const construcoes = ordenados.map((dia) => {
        if (dia.total === 0) return terreno(origem, dia.coluna, dia.linha);
        const proporcao = dia.total / maior;
        const cor = TONS_DA_CIDADE[Math.min(3, Math.floor(proporcao * 4))];
        // Dia com poucas contribuições vira um prédio baixo; dia forte vira um arranha-céu
        return predio(origem, dia.coluna, dia.linha, Math.round(8 + proporcao * alturaMaxima), cor, dia.data);
    }).join("\n");

    const [, mes, diaDoMes] = cidade.melhorDia.data.split("-");
    const numeros = [
        { valor: cidade.totalGeral, rotulo: "Contribuição geral" },
        { valor: cidade.totalNoAno, rotulo: "Contribuição no ano" },
        { valor: cidade.maiorSequencia, rotulo: "Maior sequência" },
        { valor: cidade.sequenciaAtual, rotulo: "Sequência atual" },
        { valor: cidade.melhorDia.total, rotulo: mes ? `Melhor dia (${diaDoMes}/${mes})` : "Melhor dia" }
    ];
    const larguraItem = (LARGURA - 56) / numeros.length;
    const rodape = numeros.map((n, i) => {
        const x = 28 + i * larguraItem;
        const divisor = i > 0 ? `  <line x1="${x - 12}" y1="386" x2="${x - 12}" y2="440" stroke="${CORES.borda}"/>\n` : "";
        return `${divisor}  <text x="${x}" y="420" font-family="${NUMEROS}" font-size="44" fill="${i === 0 ? CORES.laranja : CORES.texto}">${n.valor}</text>
  <text x="${x}" y="442" font-family="${FONTE}" font-size="13" fill="${CORES.textoSuave}">${escaparXml(n.rotulo)}</text>`;
    }).join("\n");

    const voo = aviao(origem, cidade.semanas);
    const conteudo = `  <text x="${LARGURA - 28}" y="40" text-anchor="end" font-family="${FONTE}" font-size="13" fill="${CORES.textoSuave}">Cada prédio é um dia de commits</text>
${voo.estilo}
${construcoes}
${voo.sombra}
${voo.aviao}
  <line x1="28" y1="370" x2="${LARGURA - 28}" y2="370" stroke="${CORES.borda}"/>
${rodape}`;
    return cartao(altura, "// cidade de commits", conteudo, 0);
}

function salvar(nome, conteudo) {
    const pasta = join(__dirname, "..", "assets");
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, nome), conteudo, "utf8");
    console.log(`Gerado assets/${nome}`);
}

async function main() {
    const config = lerConfig();
    const usuario = process.env.GITHUB_REPOSITORY_OWNER;
    const token = process.env.GITHUB_TOKEN;
    if (!usuario || !token) {
        console.error("Faltam as variáveis GITHUB_REPOSITORY_OWNER e GITHUB_TOKEN.");
        process.exit(1);
    }

    const user = await consultarGitHub(usuario, token);
    salvar("stats.svg", svgStats(calcularStats(user)));
    salvar("linguagens.svg", svgLinguagens(calcularLinguagens(user, config.excluirLinguagens || [], config.maximoLinguagens || 6)));
    const anos = user.contributionsCollection.contributionYears || [];
    const totalGeral = anos.length ? await consultarContribuicoesGerais(usuario, token, anos) : undefined;
    salvar("cidade.svg", svgCidade(calcularCidade(user, totalGeral)));
}

if (require.main === module) {
    main().catch((erro) => {
        console.error(erro.message);
        process.exit(1);
    });
}

module.exports = { svgStats, svgLinguagens, calcularLinguagens, svgCidade, calcularCidade };
