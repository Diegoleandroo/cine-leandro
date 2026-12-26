// Cartazes oficiais dos filmes da Sessão Grátis, buscados no TMDB pela nossa própria API.
// Cada um é pedido só quando aparece na tela, poucos por vez, e o endereço fica guardado
// no navegador: na próxima visita não há nova busca.

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { api } from "../api.js";
import { useSessao } from "../contextos/Sessao.jsx";

const AO_MESMO_TEMPO = 4;
const VALIDADE = 30 * 24 * 60 * 60 * 1000; // 30 dias
const chave = (idioma) => `cine.cartazes:${idioma}`;

function lerGuardados(idioma) {
  try {
    return JSON.parse(localStorage.getItem(chave(idioma))) || {};
  } catch {
    return {};
  }
}
function guardado(filme, idioma) {
  const c = lerGuardados(idioma)[filme.id];
  return c && Date.now() - c.quando < VALIDADE ? c.url : null;
}

const fila = [];
let rodando = 0;
function naVez(tarefa) {
  return new Promise((pronto) => {
    fila.push(() => tarefa().then(pronto));
    andar();
  });
}
function andar() {
  while (rodando < AO_MESMO_TEMPO && fila.length) {
    rodando++;
    fila.shift()().finally(() => {
      rodando--;
      andar();
    });
  }
}

const emAndamento = new Map();
function buscar(filme, idioma) {
  const id = `${idioma}:${filme.id}`;
  if (!emAndamento.has(id)) {
    const pedido = naVez(async () => {
      try {
        const d = await api(`/filmes/tmdb-${filme.tmdb}`, { semCopia: true });
        // Confere o ano: melhor ficar sem imagem do que mostrar o cartaz de outro filme.
        if (!d.poster_url || Math.abs(d.ano - filme.ano) > 1) return null;
        localStorage.setItem(chave(idioma), JSON.stringify({ ...lerGuardados(idioma), [filme.id]: { url: d.poster_url, quando: Date.now() } }));
        return d.poster_url;
      } catch {
        return null; // sem servidor ou sem TMDB: fica o cartaz desenhado
      }
    }).finally(() => emAndamento.delete(id));
    emAndamento.set(id, pedido);
  }
  return emAndamento.get(id);
}

// Devolve [ref, url]. Coloque a ref no elemento do cartaz; url é null enquanto não há imagem.
export function useCartaz(filme) {
  const { prefs } = useSessao();
  const ref = useRef(null);
  const visivel = useInView(ref, { once: true, margin: "200px" });
  const [url, setUrl] = useState(() => filme.imagem ?? (filme.tmdb ? guardado(filme, prefs.idioma) : null));
  useEffect(() => {
    if (filme.imagem) return setUrl(filme.imagem);
    if (!filme.tmdb || !visivel) return;
    const pronto = guardado(filme, prefs.idioma);
    if (pronto) return setUrl(pronto);
    let vivo = true;
    buscar(filme, prefs.idioma).then((u) => vivo && setUrl(u));
    return () => (vivo = false);
  }, [filme, prefs.idioma, visivel]);
  return [ref, url];
}
