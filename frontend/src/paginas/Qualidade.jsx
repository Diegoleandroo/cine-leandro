import { useState } from "react";
import { motion } from "motion/react";
import { api } from "../api.js";
import { sequencia, surgir } from "../animacoes.js";
import { useConexao, verificarConexao } from "../conexao.js";
import { LOCALES } from "../componentes/Conexao.jsx";
import { MINUTOS_SEM_USO } from "../componentes/GuardaSessao.jsx";
import { Pagina, useDados } from "../componentes/Basicos.jsx";
import { useSessao } from "../contextos/Sessao.jsx";
import { qualidade } from "../i18n/qualidade.js";

const CATEGORIAS = [
  { chave: "seguranca", itens: ["autenticidade", "confidencialidade", "integridade"] },
  { chave: "confiabilidade", itens: ["disponibilidade", "tolerancia", "recuperabilidade"] },
  { chave: "portabilidade", itens: ["substituicao", "adaptabilidade"] },
];

export default function Qualidade() {
  const { t, prefs } = useSessao();
  const { situacao, latencia, ultima } = useConexao();
  const { dados: sistema } = useDados(() => api("/sistema"), []);
  const [verificando, setVerificando] = useState(false);
  const textos = qualidade[prefs.idioma].itens;

  const verificar = async () => {
    setVerificando(true);
    await verificarConexao();
    setVerificando(false);
  };

  return (
    <Pagina titulo={t("qualidade.titulo")}>
      <h1>{t("qualidade.titulo")}</h1>
      <p className="sub">{t("qualidade.sub")}</p>

      <section className="painel" aria-labelledby="painel-titulo">
        <div className="painel-topo">
          <h2 id="painel-titulo">
            <span className={`luz luz-${situacao}`} aria-hidden="true" /> {t("qualidade.agora")}: {t(`conexao.estado.${situacao}`)}
          </h2>
          <button type="button" className="botao secundario pequeno" onClick={verificar} disabled={verificando}>
            {verificando ? t("conta.aguarde") : t("qualidade.verificar")}
          </button>
        </div>
        <dl className="ficha">
          <div><dt>{t("qualidade.resposta")}</dt><dd>{latencia === null ? "—" : `${latencia} ms`}</dd></div>
          <div><dt>{t("qualidade.ultima")}</dt><dd>{ultima ? new Date(ultima).toLocaleTimeString(LOCALES[prefs.idioma]) : "—"}</dd></div>
          <div><dt>{t("qualidade.catalogo")}</dt><dd>{sistema?.catalogo ?? "—"}</dd></div>
          <div><dt>{t("qualidade.sessao")}</dt><dd>{t("qualidade.minutos", { n: MINUTOS_SEM_USO })}</dd></div>
        </dl>
      </section>

      {CATEGORIAS.map((c) => (
        <section key={c.chave} className="categoria" aria-labelledby={`cat-${c.chave}`}>
          <h2 id={`cat-${c.chave}`}>{t(`qualidade.${c.chave}`)}</h2>
          <motion.div className="cartoes" variants={sequencia} initial="inicial" animate="visivel">
            {c.itens.map((i) => (
              <motion.article key={i} variants={surgir} className="cartao-qualidade">
                <h3>{textos[i].nome}</h3>
                <p>{textos[i].oque}</p>
                <h4>{t("qualidade.ja")}</h4>
                <ul>{textos[i].ja.map((x) => <li key={x}>{x}</li>)}</ul>
                <h4 className="novo">{t("qualidade.novo")}</h4>
                <ul className="novo">{textos[i].novo.map((x) => <li key={x}>{x}</li>)}</ul>
              </motion.article>
            ))}
          </motion.div>
        </section>
      ))}
    </Pagina>
  );
}
