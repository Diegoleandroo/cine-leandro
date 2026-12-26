// Cliente da API do Django. Guarda o token de login e manda o idioma em cada pedido.

import { estadoDaConexao, marcarCopia, verificarConexao } from "./conexao.js";
import { guardarCopia, lerCopia } from "./copias.js";

const CHAVE_TOKEN = "cine.token";

// O login fica guardado só enquanto o navegador estiver aberto (sessionStorage).
// Fechou o navegador, a sessão acaba: na próxima vez, o sistema abre na apresentação e no Entrar.
// (Antes ficava no localStorage e o usuário continuava logado para sempre naquele computador.)
try {
  localStorage.removeItem(CHAVE_TOKEN); // limpa o login antigo que ficou guardado
} catch {
  /* navegador sem armazenamento */
}

export function lerToken() {
  try {
    return sessionStorage.getItem(CHAVE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarToken(token) {
  try {
    if (token) sessionStorage.setItem(CHAVE_TOKEN, token);
    else sessionStorage.removeItem(CHAVE_TOKEN);
  } catch {
    /* navegador sem armazenamento: o login dura só enquanto a página estiver aberta */
  }
}

export class ErroApi extends Error {
  constructor(status, corpo) {
    super(corpo?.mensagem || "Erro inesperado.");
    this.status = status;
    this.codigo = corpo?.erro;
    this.campos = corpo?.campos;
  }
}

let idiomaAtual = "PT";
export const definirIdiomaDaApi = (idioma) => (idiomaAtual = idioma);

// Tolerância a falhas: quem só LÊ (GET) pode tentar de novo sem risco. Quem GRAVA
// (POST, PUT, DELETE) é enviado uma vez só, para nunca gravar em dobro (Integridade).
const ESPERAS = [400, 1200]; // ms antes da 2ª e da 3ª tentativa
const LIMITE_LEITURA = 12_000;
const LIMITE_GRAVACAO = 20_000;
const esperar = (ms) => new Promise((pronto) => setTimeout(pronto, ms));

// Uma tentativa. Devolve { fora: true } quando o servidor não respondeu direito.
async function pedir(url, opcoes, limite) {
  try {
    const resposta = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(limite) });
    if (resposta.status === 204) return { resposta, dados: null };
    const dados = await resposta.json().catch(() => null);
    // Erro 5xx sem JSON não veio do Django: foi o proxy dizendo que ele está fora do ar.
    if (resposta.status >= 500 && !dados?.erro) return { fora: true };
    return { resposta, dados };
  } catch (e) {
    return { fora: true, demorou: e.name === "TimeoutError" };
  }
}

export async function api(caminho, { metodo = "GET", corpo, semCopia = false } = {}) {
  const leitura = metodo === "GET";
  const separador = caminho.includes("?") ? "&" : "?";
  const url = `/api${caminho}${leitura ? `${separador}idioma=${idiomaAtual}` : ""}`;
  const headers = { Accept: "application/json" };
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  const token = lerToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const opcoes = { method: metodo, headers, body: corpo !== undefined ? JSON.stringify(corpo) : undefined };
  const limite = leitura ? LIMITE_LEITURA : LIMITE_GRAVACAO;

  let r = await pedir(url, opcoes, limite);
  if (leitura) {
    for (const ms of ESPERAS) {
      // Já sabemos que o servidor caiu (ou ele está lento demais): não adianta insistir agora.
      if (!r.fora || r.demorou || estadoDaConexao().situacao === "fora") break;
      await esperar(ms);
      r = await pedir(url, opcoes, limite);
    }
  }

  if (r.fora) {
    // Se a sessão mudou enquanto esperávamos (a pessoa saiu), a cópia não é mais dela.
    const copia = leitura && lerToken() === token ? lerCopia(url) : null;
    if (copia) marcarCopia(copia.hora);
    verificarConexao();
    if (copia) return copia.dados;
    throw new ErroApi(0, { erro: "rede" });
  }

  const { resposta, dados } = r;
  if (resposta.status === 401 && dados?.erro === "nao_autenticado" && lerToken() === token) {
    // Sessão acabou (token expirou ou foi revogado): avisa o app para voltar ao login.
    window.dispatchEvent(new Event("cine:sessao-encerrada"));
  }
  if (!resposta.ok) throw new ErroApi(resposta.status, dados);
  if (leitura && !semCopia && lerToken() === token) guardarCopia(url, dados);
  return dados;
}
