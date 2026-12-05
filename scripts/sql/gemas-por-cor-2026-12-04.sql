-- As gemas lapidadas das Energias viram pintura dos minerais (04/12/2026).
-- Usuário: "rubi vermelho, safira azul, esmeralda verde, e derivados".
update itens set base = 'gema-rubi'      where slug in ('rubi', 'diamante_vermelho') and base = 'gema';
update itens set base = 'gema-safira'    where slug in ('safira', 'diamante_azul', 'agua_marinha') and base = 'gema';
update itens set base = 'gema-esmeralda' where slug in ('esmeralda', 'jade') and base = 'gema';
