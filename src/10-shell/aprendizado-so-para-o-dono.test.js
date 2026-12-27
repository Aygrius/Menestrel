/* ============================================================
   aprendizado-so-para-o-dono.test.js
   ============================================================
   "Quando um personagem aprender uma magia, técnica, etc nova, vai aparecer
    apenas para ele a notificação." (usuário, 27/12/2026)

   O treino fecha no relógio do Mestre (RPC avancar_treinos, que devolve
   `concluidos`); o shell registra uma linha por aprendizado com meta.so_pj, e
   o banco só a entrega ao dono do personagem. Teste de fonte: o shell inteiro
   não monta sem o Supabase da página, e a regra de quem lê mora no SQL.
   ============================================================ */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const shell = readFileSync('src/10-shell/shell.jsx', 'utf8').replace(/\r\n/g, '\n');
const sql = readFileSync('scripts/sql/aprendizado-notifica-so-o-dono-2026-12-27.sql', 'utf8').replace(/\r\n/g, '\n');

describe('a notificação de aprendizado é só de quem aprendeu', () => {
  it('o shell lê os concluídos do treino e registra cada um com so_pj', () => {
    expect(shell).toMatch(/feito\.concluidos/);
    expect(shell).toMatch(/p_meta: \{ pj_id: pj\.id, so_pj: pj\.id, aprendeu:/);
    expect(shell).toMatch(/function textoDoAprendizado\(/);
  });
  it('o banco devolve os concluídos e troca so_pj pelo dono', () => {
    expect(sql).toMatch(/'concluidos', v_feitos/);
    expect(sql).toMatch(/v_meta jsonb := coalesce\(p_meta, '\{\}'::jsonb\) - 'so_para';/);
    expect(sql).toMatch(/jsonb_build_object\('so_para', v_so_para::text\)/);
  });
  it('quem lê o registro só recebe a linha se for o dono: na política e na lista', () => {
    expect(sql.match(/\(meta->>'so_para'\) is null or \(meta->>'so_para'\) =/g) || []).toHaveLength(1);
    expect(sql).toMatch(/\(l\.meta->>'so_para'\) is null or \(l\.meta->>'so_para'\) = auth\.uid\(\)::text/);
  });
});
