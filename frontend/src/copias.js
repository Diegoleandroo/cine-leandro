// Cópia local da última resposta boa (Tolerância a falhas).
// Só guarda dados do CATÁLOGO, que são públicos no TMDB. Nada pessoal (conta, avisos,
// preferências) entra aqui: Confidencialidade. Some ao sair da conta ou fechar o navegador.

const PREFIXO = "cine.copia:";
const MAXIMO = 40;
const PERMITIDAS = /^\/api\/(filmes|vitrine|sistema)([/?]|$)/;

const chaves = () => Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIXO));

export function guardarCopia(url, dados) {
  if (!PERMITIDAS.test(url)) return;
  try {
    const todas = chaves();
    if (todas.length >= MAXIMO && !todas.includes(PREFIXO + url)) {
      const hora = (k) => JSON.parse(sessionStorage.getItem(k)).hora;
      sessionStorage.removeItem(todas.reduce((a, b) => (hora(a) <= hora(b) ? a : b)));
    }
    sessionStorage.setItem(PREFIXO + url, JSON.stringify({ hora: Date.now(), dados }));
  } catch {
    /* sem espaço ou sem armazenamento: o site segue normal, só sem a cópia */
  }
}

export function lerCopia(url) {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIXO + url));
  } catch {
    return null;
  }
}

export function apagarCopias() {
  try {
    chaves().forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* ignora */
  }
}
