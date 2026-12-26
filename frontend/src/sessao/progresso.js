// "Continuar assistindo": guarda neste navegador onde cada pessoa parou.
// A chave leva o id da conta, então duas pessoas no mesmo computador não se misturam.

const chave = (usuarioId) => `cine.sessaoGratis:${usuarioId}`;

export function lerProgresso(usuarioId) {
  try {
    return JSON.parse(localStorage.getItem(chave(usuarioId))) || {};
  } catch {
    return {};
  }
}

function gravar(usuarioId, tudo) {
  try {
    localStorage.setItem(chave(usuarioId), JSON.stringify(tudo));
  } catch {
    /* sem armazenamento: o filme toca igual, só não lembra onde parou */
  }
}

export function guardarProgresso(usuarioId, filmeId, segundos, duracao) {
  if (!duracao) return;
  // Mal começou, ou já está nos créditos: não há o que continuar.
  if (segundos < 5 || segundos > duracao * 0.96) return esquecerProgresso(usuarioId, filmeId);
  gravar(usuarioId, { ...lerProgresso(usuarioId), [filmeId]: { segundos, duracao, quando: Date.now() } });
}

export function esquecerProgresso(usuarioId, filmeId) {
  const { [filmeId]: _, ...resto } = lerProgresso(usuarioId);
  gravar(usuarioId, resto);
}
