-- A pintura de cada peça dos quatro conjuntos de armadura mágica que faltavam (31/12/2026):
-- Infernal (média), Muralha de Verrogar, Blur e Celestial (pesadas). Fecha as 72 pinturas
-- pedidas em 30/12/2026 ("Quero todas as 72 pinturas."). `itens.arte` aponta para
-- public/equip/<arte>.webp. Conferido antes: 32 peças, 32 artes distintas, nenhuma tinha arte.
update itens i
   set arte = 'armadura-' || replace(c.chave, '_', '-') || '-' || replace(left(i.slug, length(i.slug) - length(c.chave) - 1), '_', '-')
  from (values ('infernal', 'media-infernal'), ('muralha_verrogar', 'pesada-muralha-verrogar'),
               ('blur', 'pesada-blur'), ('celestial', 'pesada-celestial')) as c(chave, conj)
 where i.conjunto = c.conj
   and i.slot_equip is not null
   and i.slug like '%\_' || c.chave;
