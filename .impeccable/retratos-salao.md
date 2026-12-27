# Retratos do Salão do Herói (ChatGPT)

Pedido do usuário (27/12/2026): "Faça você mesmo, e salve o progresso para continuar
outro dia se o crédito do chatgpt acabar." Meta: 72 retratos (6 raças × 2 gêneros ×
6 profissões), 2:3, gerados no ChatGPT do usuário pelo Chrome. Rodada atual: os 12
humanos. As outras raças só depois, com lista mostrada antes.

## Como continuar

1. Abrir https://chatgpt.com/ numa conversa nova (uma por retrato).
2. Enviar o texto-base com [QUEM] e [FIGURINO] do próximo item ☐ da lista.
3. Conferir: vertical 2:3, cintura para cima, rosto para quem olha, fundo escuro liso,
   sem texto nem moldura. Até 3 correções; se não acertar, marcar ↻ e seguir.
4. Abrir a imagem e baixar (seta no alto à direita; vai para Downloads).
5. Rodar `node scripts/retrato-salao.cjs "<png baixado>" <raça>-<gênero>-<profissão>`:
   converte para `public/retratos/` (1024×1536, webp 86), acrescenta a chave em
   `SALAO_RETRATOS` (`src/08-personagens/personagens.jsx`) e marca ✔ aqui.
6. Se o ChatGPT avisar que o limite de imagens acabou, PARAR e anotar
   a data e o item em que parou.

## Texto-base

Crie uma imagem. Pintura a óleo realista, retrato de personagem de RPG de fantasia
medieval, formato vertical 2:3. [QUEM], por volta dos 30 anos, enquadrado da cintura
para cima, corpo levemente em três quartos e o rosto voltado para quem olha, expressão
firme e serena. [FIGURINO]. Luz quente de vela ou fogueira vinda do alto à esquerda,
sombras profundas, pinceladas visíveis, paleta de couro, bronze e ouro velho. Fundo
escuro, liso e uniforme, quase preto acastanhado, sem cenário e sem manchas claras,
escurecendo até as bordas. A cabeça ocupa o terço superior, com uma pequena folga
acima; a figura fica centralizada. Sem texto, sem moldura, sem assinatura, sem marca
d'água.

[QUEM]: "Um homem humano, ladino" / "Uma mulher humana, guerreira" (com "enquadrada").

## Figurinos

- Guerreiro: Veste armadura de couro e cota de malha gastas pelo uso, com um manto escuro sobre um ombro; o punho de uma espada aparece junto à cintura
- Ladino: Veste couro escuro justo, com o capuz baixado sobre os ombros; o punho de uma adaga aparece junto à cintura
- Sacerdote: Veste túnica clara com sobreveste bordada e um símbolo sagrado de bronze ao peito
- Mago: Veste um manto longo de lã escura com bordas bordadas; um livro antigo vai preso ao cinto
- Rastreador: Veste gibão de couro e capa verde-musgo, com uma aljava ao ombro e a ponta de um arco aparecendo atrás
- Bardo: Veste gibão de veludo vinho com a gola aberta e leva um alaúde a tiracolo

## Lista (✔ feito · ☐ falta · ↻ refazer)

✔ humano-masculino-guerreiro (27/12, aprovado pelo usuário)
✔ humano-masculino-ladino (27/12)
✔ humano-masculino-sacerdote (27/12)
☐ humano-masculino-mago
☐ humano-masculino-rastreador
☐ humano-masculino-bardo
☐ humano-feminino-guerreiro
☐ humano-feminino-ladino
☐ humano-feminino-sacerdote
☐ humano-feminino-mago
☐ humano-feminino-rastreador
☐ humano-feminino-bardo

## Diário

- 27/12/2026: guerreiro, ladino e sacerdote feitos. Depois do sacerdote o ChatGPT (conta
  gratuita) avisou: limite de criação de imagens atingido, volta em **28/12 às 12:19**.
  Saíram 3 imagens no dia. Próximo: **humano-masculino-mago**.
