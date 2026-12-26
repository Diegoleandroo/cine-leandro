import { Component } from "react";
import { useSessao } from "../contextos/Sessao.jsx";

// Tolerância a falhas: se uma página quebrar, só ela é trocada por este aviso.
// O menu continua funcionando, e ir para outra página já resolve.
export class ProtecaoDeErro extends Component {
  state = { quebrou: false };

  static getDerivedStateFromError() {
    return { quebrou: true };
  }

  componentDidCatch(erro, info) {
    console.error("Erro numa página do Cine Leandro:", erro, info.componentStack);
  }

  componentDidUpdate(anterior) {
    if (this.state.quebrou && anterior.rota !== this.props.rota) this.setState({ quebrou: false });
  }

  render() {
    if (this.state.quebrou) return <PaginaQuebrada aoTentar={() => this.setState({ quebrou: false })} />;
    return this.props.children;
  }
}

function PaginaQuebrada({ aoTentar }) {
  const { t } = useSessao();
  return (
    <div className="pagina estreita centro" role="alert">
      <h1>{t("quebrou.titulo")}</h1>
      <p className="sub">{t("quebrou.sub")}</p>
      <button type="button" className="botao" onClick={aoTentar}>{t("tentarDeNovo")}</button>
    </div>
  );
}
