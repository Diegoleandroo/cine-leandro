import { useState } from "react";
import { useSessao } from "../contextos/Sessao.jsx";
import { urlDaFonte } from "../sessao/filmes.js";

const FOLGA_ANUNCIOS = 30; // minutos

// O player oficial do YouTube, sem nada por cima (regra deles). Ele só é carregado depois
// do clique: até lá, a página mostra apenas a capa e o YouTube não recebe nada além dela.
export function PlayerYoutube({ filme }) {
  const { t } = useSessao();
  const [ate, setAte] = useState(null);
  return (
    <>
      <div className="palco" data-assistindo-ate={ate ?? undefined}>
        {ate ? (
          <iframe
            src={`https://www.youtube.com/embed/${filme.video}?autoplay=1&rel=0`}
            title={filme.titulo}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" className="capa" onClick={() => setAte(Date.now() + (filme.minutos + FOLGA_ANUNCIOS) * 60_000)}>
            <CapaYoutube video={filme.video} />
            <span className="botao">▶ {t("sg.assistir")}</span>
          </button>
        )}
      </div>
      <p className="nota-player">
        {t("sg.naoTocou")} <a className="link-botao" href={urlDaFonte(filme)} target="_blank" rel="noopener noreferrer">{t("sg.abrirYoutube")} ↗</a>
      </p>
    </>
  );
}

// Nem todo vídeo tem a capa grande: quando falta, o YouTube devolve uma imagem de 120 px.
export function CapaYoutube({ video }) {
  const [arquivo, setArquivo] = useState("hq720");
  return (
    <img src={`https://i.ytimg.com/vi/${video}/${arquivo}.jpg`} alt="" loading="lazy"
      onLoad={(e) => e.currentTarget.naturalWidth <= 120 && setArquivo("mqdefault")}
      onError={() => setArquivo("mqdefault")} />
  );
}
