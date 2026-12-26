// De onde vêm os filmes novos da Sessão Grátis. Só fontes abertas ou APIs oficiais:
// - Tela Brasil: catálogo público (JSON) da própria plataforma;
// - Pluto TV: API do TMDB, com os dados da JustWatch (o crédito aparece na tela);
// - YouTube: YouTube Data API, só dos canais verificados da lista abaixo.
// Cada função devolve filmes no mesmo formato de src/sessao/plataformas.js.

const ESPERA = 20_000;

async function json(url, opcoes = {}) {
  const r = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(ESPERA), headers: { Accept: "application/json", ...opcoes.headers } });
  // O endereço pode levar a chave da API: a mensagem de erro nunca o mostra inteiro.
  if (!r.ok) throw new Error(`${new URL(url).hostname} respondeu ${r.status}`);
  return r.json();
}

// ------------------------------------------------------------ Tela Brasil

const TELA = "https://cdn.telabrasil.cultura.gov.br";
const GENEROS_TELA = { "Animação": "animacao", "Documentário": "documentario", "Experimental": "experimental", "Ficção": "narrativa" };
const MINUSCULAS = new Set(["a", "o", "as", "os", "e", "é", "de", "da", "do", "das", "dos", "em", "na", "no", "nas", "nos", "um", "uma", "por", "para", "com", "que", "ao", "à"]);

// "DEUS E O DIABO NA TERRA DO SOL" -> "Deus e o Diabo na Terra do Sol"
export function arrumarTitulo(t) {
  const limpo = t.trim().replace(/\s+/g, " ");
  if (limpo !== limpo.toUpperCase()) return limpo;
  let inicio = true;
  return limpo.split(" ").map((p) => {
    const baixa = p.toLowerCase();
    const palavra = !inicio && MINUSCULAS.has(baixa) ? baixa : baixa.replace(/\p{L}/u, (l) => l.toUpperCase());
    inicio = /[:.!?–-]$/.test(p);
    return palavra;
  }).join(" ");
}

export async function telaBrasil() {
  const titulos = [];
  for (let caminho = "/api/v1/titles.json", pagina = 0; caminho && pagina < 60; pagina++) {
    const d = await json(TELA + caminho);
    titulos.push(...d.results);
    caminho = d.next;
  }
  if (titulos.length < 50) throw new Error("catálogo da Tela Brasil veio incompleto");
  return {
    filmes: titulos
      .filter((t) => t.format?.name === "Longa-metragem" && t.content_type === "titles.singletitle")
      .map((t) => ({
        id: `tela-${t.id}`, plataforma: "TELA_BRASIL", url: `https://telabrasil.cultura.gov.br/obra/${t.id}`,
        titulo: arrumarTitulo(t.name), ano: t.production_year || null, minutos: t.duration || null,
        genero: GENEROS_TELA[t.genres?.[0]?.name] ?? "narrativa",
        idade: t.classification === "L" ? 0 : Number(String(t.classification).replace(/\D/g, "")) || undefined,
        imagem: t.poster_mobile || t.poster || null,
      })),
    existentes: titulos.map((t) => `tela-${t.id}`), // tudo o que está no ar, para tirar da lista o que saiu
  };
}

// ------------------------------------------------------------ Pluto TV (TMDB + JustWatch)

const GENEROS_TMDB = { 28: "acao", 12: "acao", 16: "animacao", 35: "comedia", 80: "suspense", 99: "documentario", 18: "drama", 10751: "infantil", 14: "fantasia", 27: "terror", 9648: "suspense", 10749: "romance", 878: "ficcao", 53: "suspense", 10752: "drama", 37: "faroeste" };
const PAGINAS_PLUTO = 10; // 20 filmes por página, dos mais populares

export async function plutoTv({ TMDB_TOKEN, TMDB_API_KEY }) {
  const tmdb = (caminho, params = {}) => {
    const p = new URLSearchParams({ language: "pt-BR", watch_region: "BR", ...params, ...(TMDB_TOKEN ? {} : { api_key: TMDB_API_KEY }) });
    return json(`https://api.themoviedb.org/3${caminho}?${p}`, TMDB_TOKEN ? { headers: { Authorization: `Bearer ${TMDB_TOKEN}` } } : {});
  };
  const { results: provedores } = await tmdb("/watch/providers/movie");
  const pluto = provedores.find((p) => /^pluto/i.test(p.provider_name));
  if (!pluto) throw new Error("o TMDB não lista a Pluto TV no Brasil");
  const achados = [];
  for (let page = 1, total = 1; page <= Math.min(total, PAGINAS_PLUTO); page++) {
    const d = await tmdb("/discover/movie", { with_watch_providers: pluto.provider_id, sort_by: "popularity.desc", include_adult: false, page });
    achados.push(...d.results);
    total = d.total_pages;
  }
  return {
    filmes: achados.map((f) => ({
      id: `pluto-tmdb-${f.id}`, plataforma: "PLUTO", tmdb: f.id, url: `https://www.themoviedb.org/movie/${f.id}/watch?locale=BR`,
      titulo: f.title, ano: Number(f.release_date?.slice(0, 4)) || null, minutos: null,
      genero: f.genre_ids.map((g) => GENEROS_TMDB[g]).find(Boolean) ?? "variado",
      imagem: f.poster_path ? `https://image.tmdb.org/t/p/w342${f.poster_path}` : null,
    })),
  };
}

// ------------------------------------------------------------ YouTube

export const CANAIS = [
  { nome: "Canal Eba!", id: "UCe6NBXI7ym6TddPh0gEfBvw" },
  { nome: "Europa Filmes", id: "UCxXVNGnoLYuHaudSjm_-lhw" },
];
const PALAVRAS = [["terror", "terror"], ["comédia", "comedia"], ["faroeste", "faroeste"], ["romance", "romance"], ["documentário", "documentario"], ["fantasia", "fantasia"], ["suspense", "suspense"], ["ação", "acao"], ["drama", "drama"]];

const minutosDe = (iso) => {
  const [, h = 0, m = 0] = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/) ?? [];
  return Number(h) * 60 + Number(m);
};
const limparTitulo = (t) => t.split("|")[0].replace(/\s*[-–•]\s*filme.*$/i, "").trim();

export async function youtube({ YOUTUBE_API_KEY }) {
  const yt = (recurso, params) => json(`https://www.googleapis.com/youtube/v3/${recurso}?${new URLSearchParams({ ...params, key: YOUTUBE_API_KEY })}`);
  const filmes = [];
  for (const canal of CANAIS) {
    // A lista "envios" de um canal tem o mesmo código dele, começando com UU.
    for (let pagina = 0, pageToken; pagina < 3 && (pagina === 0 || pageToken); pagina++) {
      const envios = await yt("playlistItems", { part: "contentDetails", playlistId: `UU${canal.id.slice(2)}`, maxResults: 50, ...(pageToken ? { pageToken } : {}) });
      pageToken = envios.nextPageToken;
      const { items } = await yt("videos", { part: "snippet,contentDetails,status", id: envios.items.map((i) => i.contentDetails.videoId).join(",") });
      for (const v of items) {
        const regiao = v.contentDetails.regionRestriction;
        const toca =
          v.status.embeddable && v.status.privacyStatus === "public" && v.snippet.liveBroadcastContent === "none" &&
          v.contentDetails.contentRating?.ytRating !== "ytAgeRestricted" && !regiao?.blocked?.includes("BR") && (!regiao?.allowed || regiao.allowed.includes("BR"));
        const minutos = minutosDe(v.contentDetails.duration);
        if (!toca || minutos < 60 || !/filme/i.test(v.snippet.title) || !/complet/i.test(v.snippet.title)) continue;
        const texto = `${v.snippet.title} ${v.snippet.description}`.toLowerCase();
        filmes.push({
          id: `yt-${v.id}`, plataforma: "YOUTUBE", canal: canal.nome, video: v.id, titulo: limparTitulo(v.snippet.title),
          ano: null, minutos, genero: PALAVRAS.find(([p]) => texto.includes(p))?.[1] ?? "variado", publicado: Date.parse(v.snippet.publishedAt),
        });
      }
    }
  }
  return { filmes };
}
