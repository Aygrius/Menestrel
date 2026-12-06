/* ============================================================
   compendio-tabela.js — ajudantes de teste da tabela do Compêndio
   ============================================================
   De 05/12/2026 a 06/12/2026 as listas mostraram um grupo por vez, escolhido
   em chips. Desde 06/12 ("porque não usamos o filtro dentro do buscar,
   apenas digitando o grupo que queremos filtrar?", usuário) os chips saíram:
   sem grupo na busca, a lista mostra todos os grupos. Os ajudantes ficam com
   o mesmo nome para os testes que os chamam.
   ============================================================ */
const linhasAVista = () => [...document.querySelectorAll('.mn-tabela tbody tr')];

/* A linha com esse nome. Primeiro o nome exato ("Águia" não pode casar com
   "Águia Real"); sem ele, a linha que contém o texto. */
export function linhaEmQualquerGrupo(nome) {
  const exata = (tr) => { const n = tr.querySelector('.mn-tabela-nome'); return !!n && (n.textContent || '').trim() === nome; };
  const contem = (tr) => (tr.textContent || '').includes(nome);
  return linhasAVista().find(exata) || linhasAVista().find(contem);
}

/* Os nomes de todas as linhas, sem repetir. */
export function nomesDeTodosOsGrupos() {
  const nomes = new Set();
  document.querySelectorAll('.mn-tabela-nome').forEach((el) => nomes.add((el.textContent || '').trim()));
  return [...nomes];
}
