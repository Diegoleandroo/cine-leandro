// O atualizador da Sessão Grátis no Docker (serviço "atualizador" do docker-compose.yml).
// Faz o mesmo que o plugin do Vite faz no "npm run dev": busca os catálogos a cada 6 horas.
// O resultado vai para um volume que o nginx do frontend entrega em /catalogo.json.

import { rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { atualizar, publico } from "./atualizador.js";

const PASTA = process.env.PASTA_CATALOGO ?? "/dados";
const CONFERIR_A_CADA = 10 * 60 * 1000;
const { TMDB_TOKEN, TMDB_API_KEY, YOUTUBE_API_KEY } = process.env;
const avisar = (texto) => console.log(`${new Date().toISOString()} ${texto}`);

async function rodar() {
  try {
    const dados = await atualizar({ arquivo: path.join(PASTA, "estado.json"), chaves: { TMDB_TOKEN, TMDB_API_KEY, YOUTUBE_API_KEY }, avisar });
    const destino = path.join(PASTA, "publico.json");
    await writeFile(`${destino}.tmp`, JSON.stringify(publico(dados)));
    await rename(`${destino}.tmp`, destino);
  } catch (e) {
    avisar(`erro ao guardar o catálogo (${e.message})`);
  }
}

// O Docker pede para parar com SIGTERM: sai na hora, sem esperar os 10 segundos.
for (const sinal of ["SIGTERM", "SIGINT"]) process.on(sinal, () => process.exit(0));

await rodar();
setInterval(rodar, CONFERIR_A_CADA);
