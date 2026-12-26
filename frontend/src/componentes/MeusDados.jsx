import { useRef, useState } from "react";
import { api } from "../api.js";
import { baixar, lerArquivo, montarCopia } from "../backup.js";
import { useSessao } from "../contextos/Sessao.jsx";
import { Mensagem, mensagemDe } from "./Basicos.jsx";

// Exportar e importar preferências e avisos (dentro de Preferências).
export function MeusDados() {
  const { t, prefs, mudarPrefs } = useSessao();
  const escolher = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const [pendente, setPendente] = useState(null); // arquivo conferido, esperando a confirmação
  const [recado, setRecado] = useState(null); // { tipo, texto }

  const comCuidado = async (tarefa) => {
    setOcupado(true);
    setRecado(null);
    try {
      await tarefa();
    } catch (e) {
      const texto = e.message?.startsWith("backup.") ? t(e.message) : mensagemDe(e, t);
      setRecado({ tipo: "erro", texto });
    } finally {
      setOcupado(false);
    }
  };

  const exportar = () =>
    comCuidado(async () => {
      baixar(await montarCopia(prefs, await api("/avisos")));
      setRecado({ tipo: "sucesso", texto: t("backup.exportado") });
    });

  const conferir = (arquivo) =>
    arquivo && comCuidado(async () => {
      setPendente(null);
      setPendente(await lerArquivo(arquivo));
    });

  const importar = () =>
    comCuidado(async () => {
      await mudarPrefs(pendente.preferencias);
      let novos = 0;
      let pulados = 0; // já existia, já estreou ou saiu do catálogo
      for (const filme_id of pendente.avisos) {
        try {
          await api("/avisos", { metodo: "POST", corpo: { filme_id } });
          novos++;
        } catch (e) {
          if (e.codigo === "rede" || e.status === 401) throw e; // pode repetir depois: nada duplica
          pulados++;
        }
      }
      setPendente(null);
      setRecado({ tipo: "sucesso", texto: t("backup.importado", { novos, pulados }) });
    });

  return (
    <>
      <p className="sub">{t("backup.sub")}</p>
      <div className="acoes">
        <button type="button" className="botao secundario" onClick={exportar} disabled={ocupado}>⬇ {t("backup.exportar")}</button>
        <button type="button" className="botao secundario" onClick={() => escolher.current.click()} disabled={ocupado}>⬆ {t("backup.importar")}</button>
        <input ref={escolher} type="file" accept="application/json,.json" hidden
          onChange={(e) => { conferir(e.target.files[0]); e.target.value = ""; }} />
      </div>
      {pendente && (
        <div className="backup-confirmar" role="group" aria-label={t("backup.importar")}>
          <p>{t("backup.confirmar", { avisos: pendente.avisos.length })}</p>
          <div className="acoes">
            <button type="button" className="botao pequeno" onClick={importar} disabled={ocupado}>{ocupado ? t("conta.aguarde") : t("backup.aplicar")}</button>
            <button type="button" className="botao fantasma pequeno" onClick={() => setPendente(null)} disabled={ocupado}>{t("backup.cancelar")}</button>
          </div>
        </div>
      )}
      {recado && <Mensagem tipo={recado.tipo}>{recado.texto}</Mensagem>}
    </>
  );
}
