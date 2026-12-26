// Contexto global: quem está logado e quais são as preferências.
// Sem login, as preferências ficam no navegador; com login, são salvas na conta.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, definirIdiomaDaApi, guardarToken, lerToken } from "../api.js";
import { useReconexoes } from "../conexao.js";
import { apagarCopias } from "../copias.js";
import { LINGUA_HTML, TEXTOS } from "../i18n/textos.js";

const PADRAO = { tema: "ESCURO", idioma: "PT", tamanho_fonte: "M", reduzir_animacoes: false };
const CHAVE_PREFS = "cine.preferencias";
const CHAVE_TEMA_AUTO = "cine.temaAutomatico";

// Adaptabilidade: tema que combina com o ajuste do sistema (Windows, celular...).
const CONSULTAS = ["(prefers-contrast: more)", "(prefers-color-scheme: light)"];
function temaDoSistema() {
  const [contraste, claro] = CONSULTAS.map((c) => window.matchMedia?.(c).matches);
  return contraste ? "ALTO_CONTRASTE" : claro ? "CLARO" : "ESCURO";
}

function temaAutoGuardado() {
  try {
    return localStorage.getItem(CHAVE_TEMA_AUTO) === "1";
  } catch {
    return false;
  }
}

function prefsDoNavegador() {
  try {
    const salvas = JSON.parse(localStorage.getItem(CHAVE_PREFS) || "null");
    if (salvas) return { ...PADRAO, ...salvas };
  } catch {
    /* ignora */
  }
  const lingua = (navigator.language || "pt").slice(0, 2).toUpperCase();
  const tema = window.matchMedia?.("(prefers-contrast: more)").matches ? "ALTO_CONTRASTE" : PADRAO.tema;
  return { ...PADRAO, tema, idioma: ["PT", "EN", "ES"].includes(lingua) ? lingua : "PT" };
}

const Contexto = createContext(null);

export function SessaoProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregandoUsuario, setCarregandoUsuario] = useState(Boolean(lerToken()));
  const [semServidor, setSemServidor] = useState(false); // há login guardado, mas o servidor não respondeu
  const [prefs, setPrefs] = useState(prefsDoNavegador);
  const [temaAuto, setTemaAuto] = useState(temaAutoGuardado);
  const [temaSistema, setTemaSistema] = useState(temaDoSistema);
  const tema = temaAuto ? temaSistema : prefs.tema; // o tema que está valendo na tela
  const reconexoes = useReconexoes();
  const prefsAtuais = useRef(prefs);
  prefsAtuais.current = prefs;
  // Vale já na primeira renderização: as páginas filhas buscam dados antes dos efeitos daqui.
  definirIdiomaDaApi(prefs.idioma);

  // Aplica as preferências no <html>: o CSS reage aos atributos data-*.
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.fonte = prefs.tamanho_fonte;
    html.dataset.reduzir = prefs.reduzir_animacoes ? "sim" : "nao";
    html.lang = LINGUA_HTML[prefs.idioma];
    definirIdiomaDaApi(prefs.idioma);
    try {
      localStorage.setItem(CHAVE_PREFS, JSON.stringify(prefs));
    } catch {
      /* ignora */
    }
  }, [prefs]);

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  // Se a pessoa mudar o tema do sistema com o site aberto, o site acompanha.
  useEffect(() => {
    const consultas = CONSULTAS.map((c) => window.matchMedia?.(c)).filter(Boolean);
    const mudou = () => setTemaSistema(temaDoSistema());
    consultas.forEach((c) => c.addEventListener("change", mudou));
    return () => consultas.forEach((c) => c.removeEventListener("change", mudou));
  }, []);

  // Ao abrir o site com um token guardado, descobre quem é o usuário.
  // Recuperabilidade: se o servidor estiver fora, o login NÃO se perde; quando ele
  // volta (reconexoes muda), tentamos de novo e a pessoa continua de onde parou.
  useEffect(() => {
    if (!lerToken() || usuario) return;
    let vivo = true;
    api("/auth/eu")
      .then((u) => {
        if (!vivo) return;
        setUsuario(u);
        setPrefs(u.preferencias);
        setSemServidor(false);
        setCarregandoUsuario(false);
      })
      .catch((e) => {
        if (!vivo) return;
        if (e.status === 401) {
          guardarToken(null);
          setSemServidor(false);
          setCarregandoUsuario(false);
        } else {
          setSemServidor(true);
        }
      });
    return () => (vivo = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reconexoes]);

  // Se a API disser que a sessão acabou, limpa tudo; as rotas privadas levam ao login.
  useEffect(() => {
    const encerrar = () => {
      guardarToken(null);
      apagarCopias();
      setUsuario(null);
    };
    window.addEventListener("cine:sessao-encerrada", encerrar);
    return () => window.removeEventListener("cine:sessao-encerrada", encerrar);
  }, []);

  const entrarComSessao = useCallback((sessao) => {
    guardarToken(sessao.token);
    setSemServidor(false);
    setCarregandoUsuario(false);
    setUsuario(sessao.usuario);
    setPrefs(sessao.usuario.preferencias);
  }, []);

  // Confidencialidade: limpa este navegador na hora, sem esperar o servidor revogar o token.
  const sair = useCallback(() => {
    api("/auth/logout", { metodo: "POST" }).catch(() => {});
    guardarToken(null);
    apagarCopias();
    setSemServidor(false);
    setCarregandoUsuario(false);
    setUsuario(null);
  }, []);

  const definirTemaAuto = useCallback((ligado) => {
    setTemaAuto(ligado);
    try {
      localStorage.setItem(CHAVE_TEMA_AUTO, ligado ? "1" : "0");
    } catch {
      /* ignora */
    }
  }, []);

  const mudarPrefs = useCallback(
    async (mudancas) => {
      if (mudancas.idioma) definirIdiomaDaApi(mudancas.idioma);
      const antes = prefsAtuais.current;
      if (mudancas.tema) definirTemaAuto(false); // escolheu um tema: vale a escolha
      setPrefs((atual) => ({ ...atual, ...mudancas })); // muda na hora (otimista)
      if (usuario) {
        try {
          setPrefs(await api("/preferencias", { metodo: "PUT", corpo: mudancas }));
        } catch (e) {
          // Integridade: não salvou na conta, então a tela volta ao que está salvo de verdade.
          setPrefs(antes);
          if (mudancas.tema) definirTemaAuto(temaAuto);
          throw e;
        }
      }
    },
    [usuario, temaAuto, definirTemaAuto]
  );

  const t = useCallback(
    (chave, vars = {}) => {
      const texto = TEXTOS[prefs.idioma]?.[chave] ?? TEXTOS.PT[chave] ?? chave;
      return texto.replace(/\{(\w+)\}/g, (_, nome) => vars[nome] ?? "");
    },
    [prefs.idioma]
  );

  const valor = useMemo(
    () => ({ usuario, carregandoUsuario, semServidor, prefs, tema, temaAuto, definirTemaAuto, mudarPrefs, entrarComSessao, sair, t }),
    [usuario, carregandoUsuario, semServidor, prefs, tema, temaAuto, definirTemaAuto, mudarPrefs, entrarComSessao, sair, t]
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useSessao = () => useContext(Contexto);
