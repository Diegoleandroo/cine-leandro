import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { MOLA } from "../animacoes.js";
import { Mensagem, Pagina, formatarData } from "../componentes/Basicos.jsx";
import { LOCALES } from "../componentes/Conexao.jsx";
import { Poster } from "../componentes/Filmes.jsx";
import { Player } from "../componentes/Player.jsx";
import { CapaYoutube, PlayerYoutube } from "../componentes/PlayerYoutube.jsx";
import { useSessao } from "../contextos/Sessao.jsx";
import { useCartaz } from "../sessao/cartazes.js";
import { ehNovo, useCatalogo } from "../sessao/catalogo.js";
import { CONFERIDO_EM, abreAqui, acharFilme, simples, sugestoes, tituloDe, urlDaFonte } from "../sessao/filmes.js";
import { OUTRAS_PLATAFORMAS, PLATAFORMAS, acharPlataforma } from "../sessao/plataformas.js";
import { esquecerProgresso, lerProgresso } from "../sessao/progresso.js";
import { NaoEncontrada } from "./Outras.jsx";

const PREVIA = 6; // filmes por plataforma antes do "Ver todos"
const PREVIA_VIDEOS = 4; // as capas do YouTube são mais largas
const GENEROS = ["acao", "animacao", "comedia", "documentario", "drama", "experimental", "fantasia", "faroeste", "ficcao", "infantil", "narrativa", "romance", "suspense", "terror", "variado"];
const lerFiltros = (p) => ({
  plataforma: acharPlataforma(p.get("plataforma"))?.id ?? "",
  genero: GENEROS.includes(p.get("genero")) ? p.get("genero") : "",
  busca: p.get("busca") ?? "",
});
const chaveDoAudio = (f) => (f.mudo ? "sg.mudo" : f.audio ? `sg.audio${f.audio}` : "sg.semDialogos");

// O clique no filme: abre aqui ou leva à página dele na plataforma.
export function LinkDoFilme({ filme, children, seta = true, ...props }) {
  const { t } = useSessao();
  if (abreAqui(filme)) return <Link to={`/sessao/${filme.id}`} {...props}>{children}</Link>;
  return (
    <a href={filme.url} target="_blank" rel="noopener noreferrer" {...props}>
      {children} {seta && <span aria-hidden="true">↗</span>}<span className="sr-only"> ({t("sg.novaAba")})</span>
    </a>
  );
}

function Idade({ filme }) {
  const { t } = useSessao();
  if (filme.idade === undefined) return null;
  const selo = filme.idade || "L";
  const texto = filme.idade ? t("sg.idade", { n: filme.idade }) : t("sg.livre");
  return <span className={`classificacao c${selo}`} title={texto}><span aria-hidden="true">{selo}</span><span className="sr-only">{texto}</span></span>;
}

function Cartao({ filme }) {
  const { t, prefs } = useSessao();
  const titulo = tituloDe(filme, prefs.idioma);
  const [ref, cartaz] = useCartaz(filme);
  // Sem imagem, o Poster desenha o cartaz tipográfico.
  const poster = { id: `gratis-${filme.id}`, titulo, ano: filme.ano, generos: [{ id: filme.genero, nome: t(`sg.genero.${filme.genero}`) }], poster_url: cartaz };
  return (
    <motion.li className="cartaz" layout="position" whileHover={{ y: -6 }} transition={MOLA}>
      <LinkDoFilme filme={filme} className="cartaz-link" seta={false}>
        <div className="cartaz-imagem" ref={ref}>
          {filme.video ? <div className="capa-video"><CapaYoutube video={filme.video} /></div> : <Poster filme={poster} compartilhado={false} />}
          {ehNovo(filme) && <span className="selo-novo">{t("sg.novo")}</span>}
        </div>
        <strong className="cartaz-titulo">{titulo}{!abreAqui(filme) && <span aria-hidden="true"> ↗</span>}</strong>
      </LinkDoFilme>
      <p className="cartaz-meta">
        <Idade filme={filme} />
        {filme.ano && <span>{filme.ano}</span>}{filme.minutos && <span>{t("sg.minutos", { n: filme.minutos })}</span>}{(filme.video || cartaz) && <span>{t(`sg.genero.${filme.genero}`)}</span>}
      </p>
    </motion.li>
  );
}

function Continuar({ filmes, progresso, aoRemover }) {
  const { t, prefs } = useSessao();
  const itens = filmes.filter((f) => progresso[f.id]).sort((a, b) => progresso[b.id].quando - progresso[a.id].quando);
  if (!itens.length) return null;
  return (
    <section className="continuar" aria-labelledby="titulo-continuar">
      <h2 id="titulo-continuar">{t("sg.continuar")}</h2>
      <ul>
        <AnimatePresence>
          {itens.map((f) => {
            const { segundos, duracao } = progresso[f.id];
            const titulo = tituloDe(f, prefs.idioma);
            return (
              <motion.li key={f.id} layout exit={{ opacity: 0, scale: 0.9 }}>
                <Link to={`/sessao/${f.id}`}>
                  <strong>{titulo}</strong>
                  <span>{t("sg.faltam", { n: Math.max(1, Math.round((duracao - segundos) / 60)) })}</span>
                  <span className="continuar-barra" aria-hidden="true"><i style={{ width: `${(segundos / duracao) * 100}%` }} /></span>
                </Link>
                <button type="button" aria-label={t("sg.remover", { titulo })} title={t("sg.remover", { titulo })} onClick={() => aoRemover(f.id)}>✕</button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </section>
  );
}

export function SessaoGratis() {
  const { t, prefs, usuario } = useSessao();
  const { filmes: todos, quando } = useCatalogo();
  // A escolha mora aqui e é copiada para o endereço: voltar de um filme mantém os filtros.
  const [endereco, setEndereco] = useSearchParams();
  const local = useLocation();
  const [filtros, setFiltros] = useState(() => lerFiltros(endereco));
  const { plataforma: escolhida, genero, busca } = filtros;
  const [progresso, setProgresso] = useState(() => lerProgresso(usuario.id));

  const atuais = useRef(filtros); // sempre o valor mais novo, mesmo com duas mudanças seguidas
  const filtrar = (mudancas) => {
    atuais.current = { ...atuais.current, ...mudancas };
    setFiltros(atuais.current);
    setEndereco(Object.fromEntries(Object.entries(atuais.current).filter(([, v]) => v)), { replace: true, state: { filtrando: true } });
  };
  // O endereço mudou por fora (clicou em "Sessão Grátis" no menu): vale o que está nele.
  useEffect(() => {
    if (local.state?.filtrando) return;
    atuais.current = lerFiltros(endereco);
    setFiltros(atuais.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.key]);

  const combina = (f) => {
    const titulos = typeof f.titulo === "string" ? [f.titulo] : [...Object.values(f.titulo), ...(f.outros || [])];
    return (!genero || f.genero === genero) && titulos.some((tt) => simples(tt).includes(simples(busca)));
  };
  const grupos = PLATAFORMAS.filter((p) => !escolhida || p.id === escolhida)
    .map((p) => ({ ...p, previa: p.id === "YOUTUBE" ? PREVIA_VIDEOS : PREVIA, filmes: todos.filter((f) => f.plataforma === p.id && combina(f)) }))
    .filter((g) => g.filmes.length);
  const resumido = !escolhida && !genero && !busca;

  return (
    <Pagina titulo={t("menu.sessao")}>
      <div className="cabecalho-secao">
        <h1>{t("menu.sessao")}</h1>
        <p className="sub">{t("sg.sub")}</p>
      </div>
      {resumido && <Continuar filmes={todos} progresso={progresso} aoRemover={(id) => { esquecerProgresso(usuario.id, id); setProgresso(lerProgresso(usuario.id)); }} />}

      <div className="plataformas" role="group" aria-label={t("sg.plataforma")}>
        <button type="button" aria-pressed={!escolhida} onClick={() => filtrar({ plataforma: "" })}>{t("sg.todas")}</button>
        {PLATAFORMAS.map((p) => (
          <button key={p.id} type="button" aria-pressed={escolhida === p.id} onClick={() => filtrar({ plataforma: p.id })}>
            <i style={{ background: p.cor }} aria-hidden="true" />{p.nome}
          </button>
        ))}
      </div>
      <div className="barra-filtros barra-sessao">
        <input type="search" value={busca} placeholder={t("sg.buscar")} aria-label={t("sg.buscar")} onChange={(e) => filtrar({ busca: e.target.value })} />
        <label className="filtro">
          <span className="sr-only">{t("sg.genero")}</span>
          <select value={genero} onChange={(e) => filtrar({ genero: e.target.value })}>
            <option value="">{t("sg.todosGeneros")}</option>
            {GENEROS.filter((g) => todos.some((f) => f.genero === g)).map((g) => <option key={g} value={g}>{t(`sg.genero.${g}`)}</option>)}
          </select>
        </label>
      </div>

      <div aria-live="polite">{!grupos.length && <Mensagem tipo="info">{t("sg.nenhum")}</Mensagem>}</div>
      {grupos.map((g) => (
        <section key={g.id} className="grupo-plataforma" aria-labelledby={`plat-${g.id}`}>
          <div className="grupo-topo">
            <div>
              <h2 id={`plat-${g.id}`}><i style={{ background: g.cor }} aria-hidden="true" />{g.nome}</h2>
              <p>{t(`sg.desc.${g.id}`)} <strong>{t(g.abre === "AQUI" ? "sg.abreAqui" : "sg.abreSite")}{g.abre === "SITE" && " ↗"}</strong></p>
              {quando[g.id] && (
                <p className="grupo-atualizado">
                  {t("sg.atualizado", { data: new Date(quando[g.id]).toLocaleString(LOCALES[prefs.idioma], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}
                  {g.id === "PLUTO" && <> · {t("sg.dadosDe")} <a className="link" href="https://www.justwatch.com/br" target="_blank" rel="noopener noreferrer">JustWatch</a>. {t("sg.viaTmdb")}</>}
                </p>
              )}
            </div>
            {resumido && g.filmes.length > g.previa && (
              <button type="button" className="botao secundario pequeno" onClick={() => { filtrar({ plataforma: g.id }); window.scrollTo({ top: 0 }); }}>{t("sg.verTodos", { n: g.filmes.length })}</button>
            )}
          </div>
          <ul className={`grade ${g.id === "YOUTUBE" ? "grade-videos" : ""}`}>
            {(resumido ? g.filmes.slice(0, g.previa) : g.filmes).map((f) => <Cartao key={f.id} filme={f} />)}
          </ul>
        </section>
      ))}

      {!escolhida && (
        <section className="grupo-plataforma" aria-labelledby="mais-plataformas">
          <h2 id="mais-plataformas">{t("sg.outras")}</h2>
          <p>{t("sg.outrasSub")}</p>
          <div className="acoes">
            {OUTRAS_PLATAFORMAS.map((p) => (
              <a key={p.nome} className="botao secundario" href={p.site} target="_blank" rel="noopener noreferrer">
                {p.nome} <span aria-hidden="true">↗</span><span className="sr-only">({t("sg.novaAba")})</span>
              </a>
            ))}
          </div>
        </section>
      )}
      <p className="nota-player">{t("sg.mudam", { data: formatarData(CONFERIDO_EM, prefs.idioma) })}</p>
    </Pagina>
  );
}

function Miniatura({ filme }) {
  const [ref, cartaz] = useCartaz(filme);
  return (
    <span className="veja-capa" ref={ref}>
      {filme.video ? <CapaYoutube video={filme.video} /> : cartaz ? <img src={cartaz} alt="" loading="lazy" className="inteira" /> : <span aria-hidden="true">🎞️</span>}
    </span>
  );
}

function VejaTambem({ filme }) {
  const { t, prefs } = useSessao();
  const { filmes } = useCatalogo();
  return (
    <aside className="veja-tambem" aria-labelledby="titulo-veja">
      <h2 id="titulo-veja">{t("sg.vejaTambem")}</h2>
      <ul>
        {sugestoes(filmes, filme).map((f) => (
          <li key={f.id}>
            <Link to={`/sessao/${f.id}`}>
              <Miniatura filme={f} />
              <span>
                <strong>{tituloDe(f, prefs.idioma)}</strong>
                <small>{f.canal ?? acharPlataforma(f.plataforma).nome}</small>
                <small>{t("sg.minutos", { n: f.minutos })} · {t(`sg.genero.${f.genero}`)}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function Assistir() {
  const { t, prefs } = useSessao();
  const filme = acharFilme(useCatalogo().filmes, useParams().id);
  if (!filme || !abreAqui(filme)) return <NaoEncontrada />;
  const titulo = tituloDe(filme, prefs.idioma);
  const noYoutube = Boolean(filme.video);
  return (
    <Pagina titulo={titulo} className="assistir">
      <Link to="/sessao" className="voltar">← {t("sg.todos")}</Link>
      <div className="assistir-colunas">
        <div>
          {noYoutube ? <PlayerYoutube filme={filme} /> : <Player filme={filme} />}
          <div className="assistir-info">
            <h1>{titulo}</h1>
            <p className="cartaz-meta">
              {filme.ano && <span>{filme.ano}</span>}<span>{t("sg.minutos", { n: filme.minutos })}</span><span>{t(`sg.genero.${filme.genero}`)}</span>
              {!noYoutube && <span>{t(chaveDoAudio(filme))}</span>}
            </p>
            {filme.sinopse && <p className="sinopse">{filme.sinopse[prefs.idioma]}</p>}
            <dl className="ficha">
              {noYoutube && <div><dt>{t("sg.canal")}</dt><dd>{filme.canal}</dd></div>}
              {filme.direcao && <div><dt>{t("sg.direcao")}</dt><dd>{filme.direcao}</dd></div>}
              {!noYoutube && (
                <div>
                  <dt>{t("sg.licenca")}</dt>
                  <dd>{filme.licenca ? <><a className="link" href={filme.licencaUrl} target="_blank" rel="noopener noreferrer">{filme.licenca}</a> · {filme.credito}</> : t("sg.dominio")}</dd>
                </div>
              )}
            </dl>
            {noYoutube ? (
              <p className="nota-player">{t("sg.semIdade")}</p>
            ) : (
              <>
                {filme.mudo && <p className="nota-player">{t("sg.mudoNota")}</p>}
                <p className="nota-player">{t("sg.atalhos")}</p>
                <p className="nota-player"><a className="link-botao" href={urlDaFonte(filme)} target="_blank" rel="noopener noreferrer">{t("sg.fonte")} ↗</a></p>
              </>
            )}
          </div>
        </div>
        <VejaTambem filme={filme} />
      </div>
    </Pagina>
  );
}
