import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSessao } from "../contextos/Sessao.jsx";
import { esquecerProgresso, guardarProgresso, lerProgresso } from "../sessao/progresso.js";
import { urlDaFonte, urlDoVideo } from "../sessao/filmes.js";

const VELOCIDADES = [0.75, 1, 1.25, 1.5, 2];
const SUMIR_CONTROLES = 3000;

export function tempo(s) {
  if (!Number.isFinite(s)) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = String(Math.floor(s % 60)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${seg}` : `${m}:${seg}`;
}

const DESENHOS = {
  tocar: <path d="M7 4.5v15l12-7.5z" />,
  pausar: <path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z" />,
  som: <path d="M3 9v6h4l5 4.5v-15L7 9zM15 8.5a5 5 0 0 1 0 7M17.5 5.5a9 9 0 0 1 0 13" />,
  semSom: <path d="M3 9v6h4l5 4.5v-15L7 9zM16 9.5l5 5M21 9.5l-5 5" />,
  cinema: <path d="M3 6h18v12H3zM7 21h10" />,
  cheia: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  sairCheia: <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />,
};
const SOLIDOS = ["tocar", "pausar"];

function Botao({ desenho, texto, rotulo, ...props }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} {...props}>
      {desenho ? (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className={SOLIDOS.includes(desenho) ? "solido" : ""}>{DESENHOS[desenho]}</svg>
      ) : texto}
    </button>
  );
}

export function Player({ filme }) {
  const { t, prefs, usuario } = useSessao();
  const sistemaReduz = useReducedMotion();
  const semMovimento = prefs.reduzir_animacoes || sistemaReduz;
  const palco = useRef(null);
  const video = useRef(null);
  const [salvo] = useState(() => lerProgresso(usuario.id)[filme.id]);
  // "espera" (antes do primeiro play) | "vendo" | "fim" | "erro"
  const [fase, setFase] = useState("espera");
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [agora, setAgora] = useState(0);
  const [duracao, setDuracao] = useState(filme.minutos * 60);
  const [volume, setVolume] = useState(1);
  const [semSom, setSemSom] = useState(false);
  const [velocidade, setVelocidade] = useState(1);
  const [cheia, setCheia] = useState(false);
  const [cinema, setCinema] = useState(false);
  const [controles, setControles] = useState(true);
  const irPara = useRef(null); // posição a aplicar assim que o vídeo souber a duração
  const relogio = useRef(null);

  const guardar = useCallback(() => {
    const v = video.current;
    if (v && v.readyState > 0 && irPara.current === null) guardarProgresso(usuario.id, filme.id, v.currentTime, v.duration);
  }, [usuario.id, filme.id]);

  // Guarda a cada 5 s, ao fechar a aba e ao sair da página.
  useEffect(() => {
    if (fase !== "vendo") return;
    const id = setInterval(() => !video.current?.paused && guardar(), 5000);
    window.addEventListener("pagehide", guardar);
    return () => {
      clearInterval(id);
      window.removeEventListener("pagehide", guardar);
      guardar();
    };
  }, [fase, guardar]);

  // Modo cinema: o CSS escurece o resto da página por este atributo.
  useEffect(() => {
    document.documentElement.dataset.cinema = cinema ? "sim" : "nao";
    return () => delete document.documentElement.dataset.cinema;
  }, [cinema]);

  useEffect(() => {
    const mudou = () => setCheia(document.fullscreenElement === palco.current);
    document.addEventListener("fullscreenchange", mudou);
    return () => document.removeEventListener("fullscreenchange", mudou);
  }, []);

  useEffect(() => () => clearTimeout(relogio.current), []);
  const mostrarControles = () => {
    setControles(true);
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setControles(false), SUMIR_CONTROLES);
  };

  const tocar = () => video.current.play().catch(() => {}); // recusado ou falhou: o evento de erro cuida da tela
  const comecar = (segundos) => {
    const v = video.current;
    irPara.current = segundos;
    setFase("vendo");
    setCarregando(true);
    if (v.error || v.readyState === 0) v.load();
    else aplicarPosicao();
    tocar();
    mostrarControles();
    palco.current.focus({ preventScroll: true });
  };
  const aplicarPosicao = () => {
    const v = video.current;
    setDuracao(v.duration);
    if (irPara.current !== null) {
      v.currentTime = irPara.current;
      irPara.current = null;
    }
    v.playbackRate = velocidade;
  };

  const alternar = () => (video.current.paused ? tocar() : video.current.pause());
  const buscar = (segundos) => {
    const v = video.current;
    if (!v.duration) return;
    v.currentTime = Math.min(Math.max(segundos, 0), v.duration - 0.5);
    setAgora(v.currentTime);
  };
  const mudarVolume = (n) => {
    const novo = Math.min(1, Math.max(0, n));
    video.current.volume = novo;
    setVolume(novo);
    setSemSom(novo === 0);
  };
  const telaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (palco.current.requestFullscreen) palco.current.requestFullscreen().catch(() => {});
    else video.current.webkitEnterFullscreen?.(); // iPhone
  };

  const tecla = (e) => {
    if (fase !== "vendo" || e.ctrlKey || e.metaKey || e.altKey) return;
    const noControle = e.target !== palco.current; // botões e barras já têm as próprias teclas
    const acoes = {
      " ": !noControle && alternar,
      ArrowLeft: !noControle && (() => buscar(video.current.currentTime - 10)),
      ArrowRight: !noControle && (() => buscar(video.current.currentTime + 10)),
      f: telaCheia,
      c: () => setCinema((x) => !x),
      m: !filme.mudo && (() => setSemSom((x) => !x)),
      Escape: cinema && !cheia && (() => setCinema(false)),
    };
    const acao = acoes[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    mostrarControles();
    if (!acao) return;
    e.preventDefault();
    acao();
  };

  const visiveis = controles || !tocando;
  const calado = filme.mudo || semSom;

  return (
    <div
      ref={palco}
      className={`palco ${fase === "vendo" && !visiveis ? "sem-controles" : ""}`}
      tabIndex={-1}
      role="group"
      aria-label={filme.titulo[prefs.idioma]}
      onKeyDown={tecla}
      onPointerMove={mostrarControles}
      onFocus={mostrarControles}
    >
      <video
        ref={video}
        src={urlDoVideo(filme)}
        preload="metadata"
        playsInline
        muted={calado}
        onClick={() => fase === "vendo" && alternar()}
        onDoubleClick={() => fase === "vendo" && telaCheia()}
        onLoadedMetadata={aplicarPosicao}
        onTimeUpdate={(e) => setAgora(e.currentTarget.currentTime)}
        onPlay={() => setTocando(true)}
        onPause={() => { setTocando(false); guardar(); }}
        onWaiting={() => setCarregando(true)}
        onPlaying={() => setCarregando(false)}
        onCanPlay={() => setCarregando(false)}
        onEnded={() => { setFase("fim"); setCinema(false); esquecerProgresso(usuario.id, filme.id); }}
        onError={() => { if (irPara.current === null && agora) irPara.current = agora; setCarregando(false); setTocando(false); setFase("erro"); }}
      />

      {/* Cortinas: abrem quando o filme começa */}
      <AnimatePresence>
        {!semMovimento && fase === "espera" &&
          ["esquerda", "direita"].map((lado) => (
            <motion.div key={lado} className={`ap-cortina ${lado}`} aria-hidden="true" initial={false}
              exit={{ x: lado === "esquerda" ? "-100%" : "100%" }} transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1] }} />
          ))}
      </AnimatePresence>

      {fase === "vendo" && carregando && <p className="palco-carregando" role="status">{t("sg.carregando")}</p>}

      {fase !== "vendo" && (
        <div className="palco-centro">
          {fase === "erro" ? (
            <>
              <p role="alert">{t("sg.erro")}</p>
              <div className="acoes">
                <button type="button" className="botao" onClick={() => comecar(irPara.current ?? 0)}>{t("tentarDeNovo")}</button>
                <a className="botao secundario" href={urlDaFonte(filme)} target="_blank" rel="noopener noreferrer">{t("sg.abrirFonte")} ↗</a>
              </div>
            </>
          ) : (
            <div className="acoes">
              {fase === "espera" && salvo ? (
                <>
                  <button type="button" className="botao" onClick={() => comecar(salvo.segundos)}>▶ {t("sg.continuarDe", { tempo: tempo(salvo.segundos) })}</button>
                  <button type="button" className="botao secundario" onClick={() => comecar(0)}>{t("sg.doInicio")}</button>
                </>
              ) : (
                <button type="button" className="botao" onClick={() => comecar(0)}>▶ {t(fase === "fim" ? "sg.deNovo" : "sg.assistir")}</button>
              )}
            </div>
          )}
        </div>
      )}

      {fase === "vendo" && (
        <div className="controles">
          <input type="range" className="linha-tempo" min={0} max={Math.floor(duracao)} step={5} value={Math.min(agora, duracao)}
            aria-label={t("sg.posicao")} aria-valuetext={`${tempo(agora)} / ${tempo(duracao)}`} onChange={(e) => buscar(Number(e.target.value))} />
          <div className="controles-linha">
            <Botao desenho={tocando ? "pausar" : "tocar"} rotulo={t(tocando ? "sg.pausar" : "sg.tocar")} onClick={alternar} />
            <Botao texto="−10" rotulo={t("sg.voltar10")} onClick={() => buscar(agora - 10)} />
            <Botao texto="+10" rotulo={t("sg.avancar10")} onClick={() => buscar(agora + 10)} />
            {!filme.mudo && (
              <span className="controle-volume">
                <Botao desenho={semSom ? "semSom" : "som"} rotulo={t(semSom ? "sg.comSom" : "sg.silenciar")} onClick={() => (semSom && volume === 0 ? mudarVolume(0.5) : setSemSom(!semSom))} />
                <input type="range" min={0} max={1} step={0.05} value={semSom ? 0 : volume} aria-label={t("sg.volume")} onChange={(e) => mudarVolume(Number(e.target.value))} />
              </span>
            )}
            <span className="controle-tempo">{tempo(agora)} / {tempo(duracao)}</span>
            <select value={velocidade} aria-label={t("sg.velocidade")} title={t("sg.velocidade")}
              onChange={(e) => { const n = Number(e.target.value); setVelocidade(n); video.current.playbackRate = n; }}>
              {VELOCIDADES.map((n) => <option key={n} value={n}>{n}×</option>)}
            </select>
            <Botao desenho="cinema" rotulo={t("sg.cinema")} aria-pressed={cinema} className="so-largo" onClick={() => setCinema(!cinema)} />
            <Botao desenho={cheia ? "sairCheia" : "cheia"} rotulo={t(cheia ? "sg.sairTelaCheia" : "sg.telaCheia")} onClick={telaCheia} />
          </div>
        </div>
      )}
    </div>
  );
}
