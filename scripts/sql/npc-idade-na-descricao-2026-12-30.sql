-- 30/12/2026 — A idade que não é data ("Velho", "Meia-idade", "Mais de 300")
-- saiu da tela com a Data de Nascimento. Pedido do usuário: passar esse texto
-- para a descrição. A maioria das descrições já dizia a idade; aqui entram só
-- as que não diziam, e cada frase só entra se a descrição ainda não a tiver.
UPDATE public.npcs SET nascimento = '1460 D.C.' WHERE slug = 'hemilanor_ii' AND nascimento IS NULL;  -- a própria descrição diz "nasceu em 1460"
WITH f(slug, frase, ja) AS (VALUES
  ('ariberto',           'É homem de meia-idade.',                                          'meia-idade'),
  ('celsius_mendrie',    'É homem de meia-idade.',                                          'meia-idade'),
  ('sivas',              'É homem de meia-idade.',                                          'meia-idade'),
  ('columbano',          'Está velho, mas ainda vigoroso.',                                 'vigoros'),
  ('corelom',            'É jovem.',                                                        'jovem'),
  ('piotre',             'É jovem.',                                                        'jovem'),
  ('emeric',             'Já era velho.',                                                   'velho'),
  ('essalie',            'Tem algumas centenas de anos.',                                   'centenas'),
  ('karr',               'Tem pouco mais de trinta anos.',                                  'trinta'),
  ('magnus_supramati',   'Era já muito marcado pela idade.',                                'marcado pela idade'),
  ('mardeil_narmamuk',   'Tem a barba já grisalha.',                                        'grisalh'),
  ('obed',               'Tem mais de cinquenta anos, e ninguém sabe ao certo quantos.',    'cinquenta'),
  ('rarurg',             'Tem mais de trezentos anos.',                                     'trezentos'),
  ('sobrao_larda',       'Afirmam que tem mais de duzentos anos.',                          'duzentos'),
  ('tolomei_litori_xii', 'Tem quase sessenta anos.',                                        'sessenta'),
  ('tealor',             'É o mais jovem dos Barões.',                                      'mais jovem'),
  ('moham',              'É o mais velho dos três Kaliafs.',                                'mais velho')
)
UPDATE public.npcs n SET descricao = rtrim(n.descricao) || ' ' || f.frase
FROM f WHERE n.slug = f.slug AND n.historia_id IS NULL AND n.descricao IS NOT NULL AND n.descricao NOT ILIKE '%' || f.ja || '%'
RETURNING n.slug, right(n.descricao, 110);
