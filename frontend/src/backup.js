// Capacidade de substituição: seus dados saem e entram num formato aberto (JSON),
// então dá para trocar de conta, de computador ou até de sistema sem recomeçar.
// Integridade: o arquivo leva um SHA-256 do conteúdo; se algo mudou no caminho, a
// importação é recusada antes de gravar qualquer coisa.

export const FORMATO = "cine-leandro/copia-de-dados";
const VERSAO = 1;
const TAMANHO_MAXIMO = 200_000;
const MAXIMO_AVISOS = 200;
const OPCOES = {
  tema: ["CLARO", "ESCURO", "ALTO_CONTRASTE"],
  idioma: ["PT", "EN", "ES"],
  tamanho_fonte: ["P", "M", "G"],
  reduzir_animacoes: [true, false],
};
const ID_DE_FILME = /^(tmdb|local)-[\w-]{1,30}$/; // a mesma regra do servidor

async function resumo(dados) {
  if (!globalThis.crypto?.subtle) throw new Error("backup.semCripto"); // só existe em https ou localhost
  const bytes = new TextEncoder().encode(JSON.stringify(dados));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function montarCopia(prefs, avisos) {
  const dados = {
    preferencias: Object.fromEntries(Object.keys(OPCOES).map((k) => [k, prefs[k]])),
    avisos: avisos.filter((a) => !a.enviado).map(({ filme_id, filme_titulo, data_lancamento }) => ({ filme_id, filme_titulo, data_lancamento })),
  };
  return { formato: FORMATO, versao: VERSAO, exportado_em: new Date().toISOString(), sha256: await resumo(dados), dados };
}

export function baixar(copia) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `cine-leandro-${copia.exportado_em.slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Confere tudo ANTES de usar. O erro é a chave do texto que aparece na tela.
export async function lerArquivo(arquivo) {
  if (arquivo.size > TAMANHO_MAXIMO) throw new Error("backup.invalido");
  let copia;
  try {
    copia = JSON.parse(await arquivo.text());
  } catch {
    throw new Error("backup.invalido");
  }
  if (copia?.formato !== FORMATO || copia.versao !== VERSAO) throw new Error("backup.invalido");
  const { preferencias, avisos } = copia.dados || {};
  if (copia.sha256 !== (await resumo(copia.dados))) throw new Error("backup.alterado");
  const prefsOk = preferencias && Object.entries(OPCOES).every(([k, valores]) => valores.includes(preferencias[k]));
  const avisosOk = Array.isArray(avisos) && avisos.length <= MAXIMO_AVISOS && avisos.every((a) => ID_DE_FILME.test(a?.filme_id));
  if (!prefsOk || !avisosOk) throw new Error("backup.invalido");
  return {
    preferencias: Object.fromEntries(Object.keys(OPCOES).map((k) => [k, preferencias[k]])),
    avisos: [...new Set(avisos.map((a) => a.filme_id))],
  };
}
