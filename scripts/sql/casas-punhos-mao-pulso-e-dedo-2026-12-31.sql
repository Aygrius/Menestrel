-- ============================================================
-- casas-punhos-mao-pulso-e-dedo-2026-12-31.sql
-- ============================================================
-- Pedido do usuário (31/12/2026): "a casa 'pulso' vai sair e os itens que iam
-- ali vão ficar junto com 'dedo' que agora se chamará 'pulso e dedo'. A casa
-- Cintura vai ficar no lugar de 'pulso'. As duas casas 'Mão' serão 'Punhos'.
-- Criaremos uma nova casa chamada 'Mão' no lugar de 'Cintura', onde vão ficar
-- os itens de luva e manopla. Os avambraço vão continuar em 'Braço'."
--
-- No banco: a região nova é `luva` (rótulo "Mão"); `mao` segue sendo a das
-- armas e escudos (rótulo "Punhos"). Bracelete e pulseira: pulso -> dedo.
-- Luva de pano: pulso -> luva. Manopla: braco -> luva (a Carapaça dos Braços,
-- peça natural de criatura, fica no braço). `pulso` continua aceito pela
-- CHECK, como os outros nomes antigos.
--
-- itens_historia usa o vocabulário antigo e não tinha pulso nem manopla: não muda.
--
-- Desfazer: voltar slot_equip de bracelete_%/pulseira_%/luva_% para 'pulso' e
-- de manopla_%/peca_manopla para 'braco'; o mesmo em vesteSlot/slot.
-- ============================================================

alter table itens drop constraint itens_slot_equip_chk;
alter table itens add constraint itens_slot_equip_chk check (slot_equip is null or slot_equip = any (array[
  'cabeca','orelha','rosto','pescoco','ombro','costas','dorso','peito','braco','dedo','luva','pulso','mao',
  'perna','cintura','canela','pe','alforje',
  'orelhas','pernas','ombros','pes','bracos','dedos','maos','corpo']));

update itens set slot_equip = 'luva' where slot_equip = 'pulso' and slug like 'luva\_%';
update itens set slot_equip = 'dedo' where slot_equip = 'pulso';
update itens set slot_equip = 'luva'
 where slot_equip in ('braco', 'bracos') and (slug like 'manopla\_%' or slug = 'peca_manopla');


update personagens p
   set inventario = jsonb_set(p.inventario, '{itens}', (
     select jsonb_agg(case
       when x->>'vesteSlot' = 'pulso' and (x->>'slug') like 'luva\_%' then jsonb_set(x, '{vesteSlot}', '"luva"')
       when x->>'vesteSlot' = 'pulso' then jsonb_set(x, '{vesteSlot}', '"dedo"')
       when x->>'slot' in ('braco', 'bracos') and ((x->>'slug') like 'manopla\_%' or (x->>'slug') = 'peca_manopla')
         then jsonb_set(x, '{slot}', '"luva"')
       else x end)
     from jsonb_array_elements(p.inventario->'itens') x))
 where jsonb_typeof(p.inventario->'itens') = 'array'
   and exists (select 1 from jsonb_array_elements(p.inventario->'itens') x
                where x->>'vesteSlot' = 'pulso'
                   or (x->>'slot' in ('braco', 'bracos')
                       and ((x->>'slug') like 'manopla\_%' or (x->>'slug') = 'peca_manopla')));

update criaturas c
   set equipamento = (
     select jsonb_agg(case
       when e->>'slot' in ('braco', 'bracos') and ((e->>'slug') like 'manopla\_%' or (e->>'slug') = 'peca_manopla')
         then jsonb_set(e, '{slot}', '"luva"') else e end)
     from jsonb_array_elements(c.equipamento) e)
 where jsonb_typeof(c.equipamento) = 'array'
   and exists (select 1 from jsonb_array_elements(c.equipamento) e
                where e->>'slot' in ('braco', 'bracos')
                  and ((e->>'slug') like 'manopla\_%' or (e->>'slug') = 'peca_manopla'));
