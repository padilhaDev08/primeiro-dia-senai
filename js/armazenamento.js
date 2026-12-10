// Progresso salvo só neste aparelho (localStorage). Nunca quebra se o navegador bloquear.
const CHAVE = 'primeiroDia.v1';

export function carregar() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; }
}
export function salvar(dados) {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { /* sem armazenamento: segue sem salvar */ }
}
