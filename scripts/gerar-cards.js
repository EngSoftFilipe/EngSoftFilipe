// Gera assets/stats.svg e assets/linguagens.svg com as cores do portfólio
// Baseado no easy-github-profile (github.com/BerkaySevinc/easy-github-profile), licença MIT

const { writeFileSync, mkdirSync, readFileSync } = require("fs");
const { join } = require("path");

const CORES = {
    fundo: "#1c1c1c",
    borda: "#2e2e2e",
    trilho: "#2a2a2a",
    texto: "#ececec",
    textoSuave: "#a3a3a3",
    laranja: "#f0a03c"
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

const FONTE = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const LARGURA = 800;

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

function cartao(altura, titulo, conteudo) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${altura}" viewBox="0 0 ${LARGURA} ${altura}">
  <rect x="0.5" y="0.5" width="${LARGURA - 1}" height="${altura - 1}" rx="14" fill="${CORES.fundo}" stroke="${CORES.borda}"/>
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
        return `${divisor}  <text x="${x}" y="98" font-family="${FONTE}" font-size="32" font-weight="700" fill="${CORES.texto}">${s.valor}</text>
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
}

if (require.main === module) {
    main().catch((erro) => {
        console.error(erro.message);
        process.exit(1);
    });
}

module.exports = { svgStats, svgLinguagens, calcularLinguagens };
