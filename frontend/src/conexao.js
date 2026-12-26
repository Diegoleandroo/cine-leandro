// Estado da conexão com o servidor (Disponibilidade e Recuperabilidade).
// - confere /api/saude a cada 60 s; se cair, passa a conferir a cada 5 s;
// - quando volta, dispara "cine:reconectado" e as telas buscam os dados de novo sozinhas.

import { useEffect, useState, useSyncExternalStore } from "react";

const INTERVALO_NORMAL = 60_000;
const INTERVALO_FORA = 5_000;
const LIMITE_VERIFICACAO = 6_000;

// situacao: "verificando" | "ok" | "fora". copiaDe: hora da cópia que está na tela (ou null).
let estado = { situacao: "verificando", latencia: null, ultima: null, copiaDe: null };
const ouvintes = new Set();

function mudar(novo) {
  estado = { ...estado, ...novo };
  ouvintes.forEach((avisar) => avisar());
}

export const estadoDaConexao = () => estado;

// A API avisa quando precisou mostrar uma cópia guardada em vez do dado novo.
export function marcarCopia(hora) {
  if (estado.copiaDe === null || hora < estado.copiaDe) mudar({ copiaDe: hora });
}

let emAndamento = null;

export function verificarConexao() {
  emAndamento ??= conferir().finally(() => (emAndamento = null));
  return emAndamento;
}

async function conferir() {
  const inicio = performance.now();
  let ok = false;
  try {
    const r = await fetch("/api/saude", { cache: "no-store", signal: AbortSignal.timeout(LIMITE_VERIFICACAO) });
    ok = r.ok && (await r.json()).status === "ok";
  } catch {
    /* sem resposta: ok continua false */
  }
  const voltou = ok && estado.situacao === "fora";
  mudar({
    situacao: ok ? "ok" : "fora",
    latencia: ok ? Math.round(performance.now() - inicio) : null,
    ultima: Date.now(),
    ...(ok ? { copiaDe: null } : {}),
  });
  if (voltou) window.dispatchEvent(new Event("cine:reconectado"));
  return ok;
}

// Liga o vigia. Devolve a função que desliga.
export function vigiarConexao() {
  let relogio;
  let ligado = true;
  const agendar = () => {
    clearTimeout(relogio);
    if (ligado) relogio = setTimeout(ciclo, estado.situacao === "fora" ? INTERVALO_FORA : INTERVALO_NORMAL);
  };
  const ciclo = async () => {
    if (!document.hidden) await verificarConexao(); // aba escondida não gasta rede
    agendar();
  };
  const voltouParaAba = () => !document.hidden && ciclo();
  // Se a situação mudar por outro caminho (uma tela falhou), o ritmo muda junto.
  let anterior = estado.situacao;
  const aoMudar = () => {
    if (estado.situacao !== anterior) {
      anterior = estado.situacao;
      agendar();
    }
  };
  ouvintes.add(aoMudar);
  document.addEventListener("visibilitychange", voltouParaAba);
  window.addEventListener("online", ciclo);
  window.addEventListener("offline", ciclo);
  ciclo();
  return () => {
    ligado = false;
    clearTimeout(relogio);
    ouvintes.delete(aoMudar);
    document.removeEventListener("visibilitychange", voltouParaAba);
    window.removeEventListener("online", ciclo);
    window.removeEventListener("offline", ciclo);
  };
}

export function useConexao() {
  return useSyncExternalStore((avisar) => {
    ouvintes.add(avisar);
    return () => ouvintes.delete(avisar);
  }, estadoDaConexao);
}

// Número que aumenta a cada reconexão: colocado nas dependências, faz a tela buscar de novo.
export function useReconexoes() {
  const [vezes, setVezes] = useState(0);
  useEffect(() => {
    const mais = () => setVezes((n) => n + 1);
    window.addEventListener("cine:reconectado", mais);
    return () => window.removeEventListener("cine:reconectado", mais);
  }, []);
  return vezes;
}
