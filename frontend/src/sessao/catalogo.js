// O catálogo que está valendo: a lista escolhida a dedo (filmes.js) + o que o atualizador
// trouxe das plataformas (/catalogo.json). As telas usam useCatalogo() e se redesenham
// sozinhas quando chega filme novo.

import { useSyncExternalStore } from "react";
import { FILMES, simples } from "./filmes.js";
import { acharPlataforma } from "./plataformas.js";

const CONFERIR_A_CADA = 5 * 60 * 1000;
const NOVO_POR = 14 * 24 * 60 * 60 * 1000; // 14 dias com o selo "Novo"

// Só aceitamos endereços das próprias plataformas, mesmo que o arquivo venha adulterado.
const ENDERECOS = {
  TELA_BRASIL: /^https:\/\/telabrasil\.cultura\.gov\.br\/obra\/\d+$/,
  PLUTO: /^https:\/\/www\.themoviedb\.org\/movie\/\d+\/watch\?locale=BR$/,
};
const IMAGENS = /^https:\/\/(cdn\.telabrasil\.cultura\.gov\.br|image\.tmdb\.org)\//;
const confiavel = (nome) => (f) =>
  f?.plataforma === nome && typeof f.id === "string" && typeof f.titulo === "string" &&
  (nome === "YOUTUBE" ? /^[\w-]{11}$/.test(f.video) : ENDERECOS[nome]?.test(f.url)) && (!f.imagem || IMAGENS.test(f.imagem));

export const ehNovo = (f) => Boolean(f.desde) && Date.now() - f.desde < NOVO_POR;

const texto = (f) => simples(typeof f.titulo === "string" ? f.titulo : f.titulo.PT);
const iguais = (a, b) =>
  a.id === b.id || (a.video && a.video === b.video) || (a.plataforma === b.plataforma && ((a.tmdb && a.tmdb === b.tmdb) || texto(a) === texto(b)));

export function montar(automatico) {
  let filmes = [...FILMES];
  const quando = {};
  for (const [nome, d] of Object.entries(automatico ?? {})) {
    if (!acharPlataforma(nome) || !d?.quando) continue;
    quando[nome] = d.quando;
    // Saiu da plataforma? Sai da nossa lista também.
    if (d.existentes) filmes = filmes.filter((f) => f.plataforma !== nome || d.existentes.includes(f.id));
    const chegaram = d.filmes.filter(confiavel(nome));
    // Já está na lista escolhida: aproveita só a data e a imagem que faltava.
    filmes = filmes.map((f) => {
      const c = f.plataforma === nome && chegaram.find((x) => iguais(f, x));
      return c ? { ...f, desde: c.desde, imagem: f.tmdb || f.video ? undefined : c.imagem } : f;
    });
    filmes.push(...chegaram.filter((c) => !filmes.some((f) => iguais(f, c))));
  }
  // Os novos primeiro, do mais recente ao mais antigo; o resto fica na ordem.
  const novos = filmes.filter(ehNovo).sort((a, b) => b.desde - a.desde);
  return { filmes: [...novos, ...filmes.filter((f) => !ehNovo(f))], quando };
}

let estado = montar(null);
let ultimoTexto = "";
const ouvintes = new Set();

export async function carregarCatalogo() {
  try {
    const r = await fetch("/catalogo.json", { cache: "no-cache" });
    const recebido = await r.text();
    if (!r.ok || recebido === ultimoTexto) return;
    const novo = montar(JSON.parse(recebido));
    ultimoTexto = recebido;
    estado = novo;
    ouvintes.forEach((avisar) => avisar());
  } catch {
    /* sem o arquivo (ou com ele estragado), vale a lista escolhida a dedo */
  }
}

export function vigiarCatalogo() {
  carregarCatalogo();
  const relogio = setInterval(() => !document.hidden && carregarCatalogo(), CONFERIR_A_CADA);
  const voltou = () => !document.hidden && carregarCatalogo();
  document.addEventListener("visibilitychange", voltou);
  return () => {
    clearInterval(relogio);
    document.removeEventListener("visibilitychange", voltou);
  };
}

export const useCatalogo = () =>
  useSyncExternalStore((avisar) => {
    ouvintes.add(avisar);
    return () => ouvintes.delete(avisar);
  }, () => estado);
