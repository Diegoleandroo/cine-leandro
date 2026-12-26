// Plugin do Vite: mantém a Sessão Grátis atualizada enquanto o "npm run dev" está aberto.
// - busca os catálogos ao iniciar (se já passaram 6 horas) e depois a cada 6 horas;
// - guarda o resultado em .catalogo/catalogo.json e o entrega em /catalogo.json;
// - se uma plataforma falhar, fica valendo a última lista boa dela.
// As chaves são lidas de backend/.env aqui, no computador. Elas nunca vão para o navegador.

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { plutoTv, telaBrasil, youtube } from "./fontes.js";

const HORA = 60 * 60 * 1000;
const VALIDADE = 6 * HORA;
const DEPOIS_DE_ERRO = HORA / 2;
const CONFERIR_A_CADA = 10 * 60 * 1000;

const FONTES = {
  TELA_BRASIL: { buscar: telaBrasil, pronta: () => true },
  PLUTO: { buscar: plutoTv, pronta: (c) => Boolean(c.TMDB_TOKEN || c.TMDB_API_KEY) },
  YOUTUBE: { buscar: youtube, pronta: (c) => Boolean(c.YOUTUBE_API_KEY) },
};

async function lerChaves(arquivo) {
  const texto = await readFile(arquivo, "utf8").catch(() => "");
  const pares = texto.split(/\r?\n/).map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean);
  return Object.fromEntries(pares.map(([, nome, valor]) => [nome, valor.replace(/^["']|["']$/g, "")]));
}

// Junta o que chegou com o que já conhecíamos. "desde" = quando o filme apareceu para nós.
export function juntar(anterior, chegou, agora) {
  const primeira = !anterior?.quando; // na primeira busca tudo é conhecido: nada é "novo"
  const vistos = { ...anterior?.vistos };
  const filmes = chegou.filmes.map(({ publicado, ...f }) => {
    vistos[f.id] ??= publicado ?? (primeira ? 0 : agora);
    return vistos[f.id] ? { ...f, desde: vistos[f.id] } : f;
  });
  const unicos = [...new Map(filmes.map((f) => [f.id, f])).values()];
  return { quando: agora, tentativa: agora, erro: null, filmes: unicos, existentes: chegou.existentes ?? null, vistos };
}

export async function atualizar({ arquivo, chaves, agora = Date.now(), fontes = FONTES, avisar = () => {} }) {
  const dados = await readFile(arquivo, "utf8").then(JSON.parse).catch(() => ({}));
  let mudou = false;
  for (const [nome, fonte] of Object.entries(fontes)) {
    const antes = dados[nome];
    if (!fonte.pronta(chaves)) continue;
    if (antes && agora - antes.tentativa < (antes.erro ? DEPOIS_DE_ERRO : VALIDADE)) continue;
    mudou = true;
    try {
      dados[nome] = juntar(antes, await fonte.buscar(chaves), agora);
      avisar(`${nome}: ${dados[nome].filmes.length} filmes`);
    } catch (e) {
      dados[nome] = { filmes: [], vistos: {}, existentes: null, quando: null, ...antes, tentativa: agora, erro: e.message };
      avisar(`${nome}: não deu para atualizar (${e.message})`);
    }
  }
  if (mudou) {
    await mkdir(path.dirname(arquivo), { recursive: true });
    await writeFile(`${arquivo}.tmp`, JSON.stringify(dados));
    await rename(`${arquivo}.tmp`, arquivo); // troca de uma vez: ninguém lê o arquivo pela metade
  }
  return dados;
}

// O que o navegador recebe: só a lista e a hora de cada plataforma.
export function publico(dados) {
  return Object.fromEntries(Object.entries(dados).map(([nome, d]) => [nome, { quando: d.quando, filmes: d.filmes, existentes: d.existentes }]));
}

export function catalogoAutomatico() {
  let arquivo;
  let env;
  let avisar;
  const ler = () => readFile(arquivo, "utf8").then(JSON.parse).catch(() => ({}));
  return {
    name: "cine-catalogo-automatico",
    configResolved(config) {
      arquivo = path.join(config.root, ".catalogo", "catalogo.json");
      env = path.join(config.root, "..", "backend", ".env");
      avisar = (texto) => config.logger.info(`[Sessão Grátis] ${texto}`, { timestamp: true });
    },
    configureServer(servidor) {
      let ocupado = false;
      const rodar = async () => {
        if (ocupado) return;
        ocupado = true;
        try {
          await atualizar({ arquivo, chaves: await lerChaves(env), avisar });
        } catch (e) {
          avisar(`erro ao guardar o catálogo (${e.message})`);
        } finally {
          ocupado = false;
        }
      };
      rodar();
      const relogio = setInterval(rodar, CONFERIR_A_CADA);
      servidor.httpServer?.once("close", () => clearInterval(relogio));
      servidor.middlewares.use("/catalogo.json", async (_, resposta) => {
        resposta.setHeader("Content-Type", "application/json; charset=utf-8");
        resposta.setHeader("Cache-Control", "no-cache");
        resposta.end(JSON.stringify(publico(await ler())));
      });
    },
    // No site publicado vai junto a última lista guardada.
    async generateBundle() {
      this.emitFile({ type: "asset", fileName: "catalogo.json", source: JSON.stringify(publico(await ler())) });
    },
  };
}
