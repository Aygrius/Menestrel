-- A pintura de cada peça dos cinco primeiros conjuntos de armadura mágica (30/12/2026,
-- usuário: "Quero todas as 72 pinturas."). `itens.arte` aponta para public/equip/<arte>.webp.
-- Infernal, Muralha de Verrogar, Blur e Celestial entram quando as pinturas existirem.
update itens i
   set arte = 'armadura-' || c.chave || '-' || replace(left(i.slug, length(i.slug) - length(c.chave) - 1), '_', '-')
  from (values ('pequeninos'), ('portis'), ('elemental'), ('amien'), ('filanti')) as c(chave)
 where i.conjunto in ('leve-' || c.chave, 'media-' || c.chave)
   and i.slot_equip is not null
   and i.slug like '%\_' || c.chave;
