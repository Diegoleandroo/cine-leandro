import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { useConexao, verificarConexao } from "../conexao.js";
import { useSessao } from "../contextos/Sessao.jsx";
import { useToast } from "./Basicos.jsx";

export const LOCALES = { PT: "pt-BR", EN: "en-US", ES: "es-ES" };
export const hora = (ms, idioma) => new Date(ms).toLocaleTimeString(LOCALES[idioma], { hour: "2-digit", minute: "2-digit" });

// Faixa no topo quando o servidor cai. Some sozinha quando ele volta.
export function FaixaConexao() {
  const { t, prefs } = useSessao();
  const { situacao, copiaDe } = useConexao();
  const toast = useToast();
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    const voltou = () => toast(t("conexao.voltou"));
    window.addEventListener("cine:reconectado", voltou);
    return () => window.removeEventListener("cine:reconectado", voltou);
  }, [toast, t]);

  const tentar = async () => {
    setVerificando(true);
    await verificarConexao();
    setVerificando(false);
  };

  return (
    <div role="status" className="faixa-area">
      <AnimatePresence>
        {situacao === "fora" && (
          <motion.div className="faixa-conexao" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <div>
              <p>
                <strong>{t("conexao.fora")}</strong>{" "}
                {copiaDe ? t("conexao.copia", { hora: hora(copiaDe, prefs.idioma) }) : t("conexao.tentando")}
              </p>
              <button type="button" className="botao secundario pequeno" onClick={tentar} disabled={verificando}>
                {verificando ? t("conta.aguarde") : t("conexao.tentarAgora")}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Bolinha verde/vermelha no rodapé. Com login, leva ao painel de Qualidade.
export function IndicadorConexao() {
  const { t, usuario } = useSessao();
  const { situacao } = useConexao();
  return (
    <p className="indicador">
      <span className={`luz luz-${situacao}`} aria-hidden="true" />
      {t(`conexao.estado.${situacao}`)}
      {usuario && <> · <Link className="link" to="/qualidade">{t("qualidade.titulo")}</Link></>}
    </p>
  );
}
