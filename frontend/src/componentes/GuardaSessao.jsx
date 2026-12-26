import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useSessao } from "../contextos/Sessao.jsx";
import { useToast } from "./Basicos.jsx";

// Confidencialidade: num computador compartilhado, a conta não fica aberta para sempre.
// Depois de 15 minutos sem uso (o último com aviso na tela), a sessão é encerrada.
export const MINUTOS_SEM_USO = Number(import.meta.env.VITE_MINUTOS_SEM_USO) || 15;
const LIMITE = MINUTOS_SEM_USO * 60_000;
const AVISO = Math.min(60_000, LIMITE / 2);
const SINAIS_DE_USO = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"];

export function GuardaSessao() {
  const { usuario, sair, t } = useSessao();
  const toast = useToast();
  const navegar = useNavigate();
  const ultimoUso = useRef(Date.now());
  const janela = useRef(null);
  const [faltam, setFaltam] = useState(null); // segundos até sair; null = sem aviso na tela
  const avisando = useRef(false);
  avisando.current = faltam !== null;

  // O relógio lê as funções daqui, então trocar de idioma não reinicia a contagem.
  const encerrar = useRef(null);
  encerrar.current = (texto) => {
    sair();
    navegar("/entrar", { replace: true });
    if (texto) toast(t(texto));
  };

  const logado = Boolean(usuario);
  useEffect(() => {
    if (!logado) return setFaltam(null);
    ultimoUso.current = Date.now();
    const usou = () => {
      // Com o aviso aberto só vale o botão "Continuar": um esbarrão no mouse não conta.
      if (!avisando.current && Date.now() - ultimoUso.current < LIMITE - AVISO) ultimoUso.current = Date.now();
    };
    SINAIS_DE_USO.forEach((s) => window.addEventListener(s, usou, { passive: true, capture: true }));
    const relogio = setInterval(() => {
      // Ver um trailer ou um filme é estar usando, mesmo sem mexer no mouse.
      const vendo = document.querySelector(".modal-trailer") || [...document.querySelectorAll("video")].some((v) => !v.paused) ||
        // O player do YouTube não nos conta se está tocando: vale o tempo do filme, com folga para anúncios.
        Date.now() < Number(document.querySelector("[data-assistindo-ate]")?.dataset.assistindoAte);
      if (vendo && !document.hidden) usou();
      const resta = LIMITE - (Date.now() - ultimoUso.current);
      if (resta <= 0) encerrar.current("sessao.encerrada");
      else setFaltam(resta <= AVISO ? Math.ceil(resta / 1000) : null);
    }, 1000);
    return () => {
      clearInterval(relogio);
      SINAIS_DE_USO.forEach((s) => window.removeEventListener(s, usou, { capture: true }));
    };
  }, [logado]);

  const continuar = () => {
    ultimoUso.current = Date.now();
    setFaltam(null);
  };

  const aberta = logado && faltam !== null;
  useEffect(() => {
    if (aberta) janela.current?.showModal(); // o <dialog> já prende o foco e fecha com Esc
  }, [aberta]);

  if (!aberta) return null;
  return (
    <dialog ref={janela} className="janela-sessao" aria-labelledby="sessao-titulo" aria-describedby="sessao-texto"
      onCancel={(e) => { e.preventDefault(); continuar(); }}>
      <h2 id="sessao-titulo">{t("sessao.titulo")}</h2>
      <p id="sessao-texto">{t("sessao.texto")}</p>
      <p className="sessao-contagem" role="timer">{faltam}s</p>
      <div className="acoes">
        <button type="button" className="botao" onClick={continuar}>{t("sessao.continuar")}</button>
        <button type="button" className="botao secundario" onClick={() => encerrar.current()}>{t("sessao.sair")}</button>
      </div>
    </dialog>
  );
}
