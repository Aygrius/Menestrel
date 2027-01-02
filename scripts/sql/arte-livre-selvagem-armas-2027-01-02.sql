-- 02/01/2027, usuário: "Crie imagens próprias para os itens Livre (mais pobres e simples) e
-- Selvagem (mais tribais)"; "Crie uma imagem própria para as adagas"; Lança de Cavalaria, Martelo
-- de Guerra e Marreta de Guerra "merecem um desenho próprio". O Mangual Duplo ficou pendente.
update itens set arte = 'armadura-' || substring(slug from '(livre|selvagem)$') || '-' ||
       replace(regexp_replace(slug, '_(livre|selvagem)$', ''), '_', '-')
  where conjunto ~ '^(leve|media|pesada)-(livre|selvagem)$' and slug !~ '^conjunto_' and arte is null;
-- O item "Conjunto" mostra o peitoral do próprio desenho.
update itens set arte = 'armadura-' || substring(slug from '(livre|selvagem)$') || '-' ||
       case split_part(slug, '_', 2) when 'leve' then 'colete' when 'media' then 'cota-parcial' else 'cota-completa' end
  where slug ~ '^conjunto_(leve|media|pesada)_(livre|selvagem)$' and arte is null;
update itens set arte = 'arma-' || replace(slug, '_', '-')
  where slug in ('adaga','faca','faca_de_arremesso','punhal','lanca_de_cavalaria','martelo_de_guerra','marreta_de_guerra')
    and arte is null;
-- O Mangual Duplo saiu na segunda tentativa, no mesmo dia.
update itens set arte = 'arma-mangual-duplo' where slug = 'mangual_duplo' and arte is null;
