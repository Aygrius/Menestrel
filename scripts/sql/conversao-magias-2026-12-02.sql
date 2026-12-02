-- Conversão do catálogo de magias para os campos novos (02/12/2026).
-- Gerado do registro de efeitos do motor (magias-efeito.jsx): dano → Direta
-- (dano base e multiplicador na lista mais próxima), efeitos que cabem nas
-- nove condições → condições (valor do nível 1, rodadas da duração),
-- invocação de criatura fixa → Invocação, magia narrativa → Indireta.
-- Só toca magia ainda sem forma e sem condições (as do usuário ficam).

update public.magias set forma='Indireta' where forma is null and condicoes is null and key in ('rompimento_de_harmonia','pseudoconsciencia','transformacao','transporte_dimensional','silencio','vinculo_vital','assombracao','localizar_objeto','conjuracao_demoniaca','armadilha_ilusoria','piedade','recuperacao_fisica','voo','levitacao','laco_mortal','maldicao_da_justica','desintegracao','aura_emocional','mutualidade','mimetismo_animal','prisao_purpura','bote','criacao','milagre_analogo','rugido_intimidador','solo_divino','possessao','prolongamento','retorno_do_martir','necroanimacao','terreno_hostil','telecinese','aprimoramento_animal','cancao_do_controle','expulsao','ira_divina','circulo_profano','chamado_elemental','cataclisma','interdicao_dimensional','sagracao','ritual_de_sangue','ilusoes','visao_de_cena','aprisionar','vinculo','desfazer','soneto_da_morte','ambiente_natural','clarividencia','area_de_paz','convivencia','conversao_energetica','lenda_viva','sobrevivente','contatos_mentais','dominio_elemental','refletir','ordens','passagem_vital','santuario_natural','invocar_instrumento','carcere_de_almas','pesadelo','transformacao_metalica','encarnacao','controle_climatico','despistamento','dominio_demoniaco','centro_de_poder','escuridao','explosao_mistica','forca_sagrada','criptograma_mistico','deteccao_de_magia','elo_animal','forma_espectral','intuicao','leitura','lendas','maldicoes','modificar_espirito','mutacao','necroconhecimento','ventriloquismo','memorizacao','quebra_de_encantos','respiracao_arcana','runas','invisibilidade','leitura_de_habitos','retorno','cacada_marcada','comunhao_natural');
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":4,"rodadas":1}]'::jsonb, alvos=3 where key='restauracao_coletiva' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":3,"rodadas":3}]'::jsonb, alvos=1 where key='bencao_de_plandis' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":2,"rodadas":3}]'::jsonb, alvos=1 where key='esplendor_da_vida' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":1,"rodadas":1}]'::jsonb, alvos=5 where key='suplica_a_ganis' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"velocidade","valor":3,"rodadas":5}]'::jsonb, alvos=3 where key='espirito_felino' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"acao","valor":-2,"rodadas":1}]'::jsonb, alvos=1 where key='medo' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"velocidade","valor":-3,"rodadas":3}]'::jsonb, alvos=3 where key='peso_de_selimon' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, elemento='ar', alvos=1 where key='nevoa_caustica' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":-1,"rodadas":5}]'::jsonb, alvos=1 where key='campo_de_trevas' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":8,"rodadas":1},{"chave":"ataque","valor":1,"rodadas":5}]'::jsonb, alvos=1 where key='sangue_de_batalha' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=8, multiplicador=4, elemento='terra', alvos=5 where key='meteoros' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":6,"rodadas":1}]'::jsonb, alvos=1 where key='seiva_de_maira' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"ataque","valor":4,"rodadas":2}]'::jsonb, alvos=1 where key='arqueirismo' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, alvos=1 where key='onda_destrutiva' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=20, multiplicador=4, elemento='celestial', alvos=1 where key='lamina_de_luz' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=8, multiplicador=4, alvos=1 where key='armadilha_natural' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"velocidade","valor":2,"rodadas":5}]'::jsonb, alvos=1 where key='velocidade' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":6,"rodadas":1},{"chave":"defesa","valor":1,"rodadas":10}]'::jsonb, alvos=1 where key='tempera_da_carne' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":4,"rodadas":1},{"chave":"energia_fisica","valor":4,"rodadas":1}]'::jsonb, alvos=1 where key='mare_restauradora' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, condicoes='[{"chave":"ataque","valor":-1,"rodadas":30}]'::jsonb, alvos=1 where key='auxilio_natural' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":3,"rodadas":1}]'::jsonb where key='alivio_dourado' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"velocidade","valor":-4,"rodadas":2}]'::jsonb, alvos=1 where key='distracao' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=20, multiplicador=8, elemento='celestial', alvos=1 where key='bastao_de_luz' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":6,"rodadas":1}]'::jsonb, alvos=1 where key='mente_serena' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"velocidade","valor":1,"rodadas":99}]'::jsonb, alvos=1 where key='forcar_disputa' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, condicoes='[{"chave":"ataque","valor":-1,"rodadas":3}]'::jsonb, alvos=1 where key='paradoxo' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":15,"rodadas":1},{"chave":"ataque","valor":1,"rodadas":20}]'::jsonb, alvos=1 where key='veu_de_maira' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, elemento='agua', alvos=3 where key='dardos_de_gelo' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, elemento='terra', alvos=1 where key='enxame_de_espinhos' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"ataque","valor":-1,"rodadas":30}]'::jsonb where key='aura_divina' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":4,"rodadas":1},{"chave":"defesa","valor":2,"rodadas":5}]'::jsonb, alvos=1 where key='justa_reparacao' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":8,"rodadas":1}]'::jsonb, alvos=1 where key='descanso_de_cruine' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=8, multiplicador=4, elemento='fogo', alvos=1 where key='frasco_incendiario' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"velocidade","valor":3,"rodadas":5}]'::jsonb where key='cadencia_veloz' and forma is null and condicoes is null;
update public.magias set forma='Invocação', criaturas_invocadas='Enviado I, Enviado II, Enviado III, Enviado IV, Enviado V' where key='ultima_oracao' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=8, multiplicador=4, elemento='infernal', alvos=1 where key='putrefacao' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, alvos=1 where key='terror_fantasma' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, elemento='celestial', alvos=1 where key='verdade_ofuscante' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":4,"rodadas":1}]'::jsonb where key='paz_coletiva' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=8, multiplicador=4, alvos=1 where key='covardia' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":20,"rodadas":1}]'::jsonb, alvos=1 where key='curas_espirituais' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_fisica","valor":4,"rodadas":1}]'::jsonb, alvos=1 where key='curas_fisicas' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=32, multiplicador=4, elemento='infernal', alvos=1 where key='energia_primordial' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=20, multiplicador=4, alvos=1 where key='flecha_divina' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, elemento='infernal', condicoes='[{"chave":"ataque","valor":-1,"rodadas":4}]'::jsonb, alvos=1 where key='degeneracao_fisica' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":8,"rodadas":1}]'::jsonb, alvos=1 where key='curas_heroicas' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"acao","valor":-2,"rodadas":10}]'::jsonb, alvos=1 where key='esconjuracao' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=16, multiplicador=4, elemento='agua', condicoes='[{"chave":"energia_fisica","valor":-1,"rodadas":3}]'::jsonb, alvos=1 where key='hidroataque' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=20, multiplicador=4, elemento='terra', alvos=1 where key='geoataque' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=4, alvos=1 where key='garras' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=4, multiplicador=8, alvos=1 where key='narrativa_real' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=28, multiplicador=4, elemento='celestial', alvos=1 where key='fogo_divino' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=16, multiplicador=4, elemento='fogo', condicoes='[{"chave":"energia_fisica","valor":-1,"rodadas":3}]'::jsonb, alvos=1 where key='piroataque' and forma is null and condicoes is null;
update public.magias set forma='Direta', dano_base=32, multiplicador=4, elemento='fogo', alvos=1 where key='feixes_incandescentes' and forma is null and condicoes is null;
update public.magias set forma='Indireta', condicoes='[{"chave":"energia_heroica","valor":8,"rodadas":1}]'::jsonb, alvos=1 where key='heroismo' and forma is null and condicoes is null;