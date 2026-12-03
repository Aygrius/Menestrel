// src/zoom-ui.ts — a interface cresce nos monitores muito grandes (03/12/2026)
// ─────────────────────────────────────────────────────────────────────────────
// Usuário: "Em monitores muito grandes, eu quero que as páginas cresçam para
// se ajustar ao tamanho" — e, escolhendo entre as duas saídas, "Ampliar a
// interface inteira".
//
// O QUE FAZ: o mesmo que o Ctrl + do navegador, sozinho. A partir de uma tela
// de 2200 × 1200, a página é desenhada como se a tela tivesse 1920 × 1080 e
// ampliada por inteiro (`zoom` no <html>): letra, casa, botão e janela crescem
// juntos, na proporção.
//
// POR QUE AS MEDIDAS SÃO CORRIGIDAS AQUI. O `zoom` do CSS não é o zoom do
// navegador: com ele, getBoundingClientRect, clientX/clientY e innerHeight
// devolvem pixels da TELA (já ampliados), mas o que o código escreve de volta
// num `style.left` é pixel da PÁGINA, que a ampliação multiplica de novo — o
// balão ia parar no dobro da distância (medido no Chrome 158: rect.left 200
// para um `left: 100px` sob zoom 2). O navegador, no Ctrl +, devolve tudo em
// pixel da página. Este módulo faz o mesmo, num lugar só, para as ~70 leituras
// de coordenada e os ~60 portais do app continuarem certos sem mexer em cada um.
//
// E O 100vh. Sob `zoom`, `100dvh` vale a altura da tela em pixel da página —
// ampliado, passa da janela. O CSS divide as unidades de tela por `--uz`
// (index.css e os estilos das telas): `calc(100dvh / var(--uz, 1))`.
//
// Carregado ANTES de tudo (main.tsx): ninguém mede nada antes dele.
// Abaixo de 2200 × 1200 o fator é 1 e nada muda — notebook e monitor comum
// seguem exatamente como eram.
// ─────────────────────────────────────────────────────────────────────────────

const BASE_L = 1920
const BASE_A = 1080
const MIN_L = 2200
const MIN_A = 1200

type Medidas = { innerWidth: PropertyDescriptor | undefined; innerHeight: PropertyDescriptor | undefined }

let fator = 1

/** O fator de agora (1 fora dos monitores muito grandes). */
export function zoomDaUi(): number { return fator }

/* DESLIGADA POR PADRÃO (03/12/2026, usuário: "Na tela maior, o sistema fica
   piscando, os cards da ficha, etc. Some e depois volta, depois some
   novamente"). Não se reproduziu sem placa de vídeo (prévias a 2560 × 1440 e
   3840 × 2050, nenhuma troca de zoom nem mudança no DOM em 4 s) — a suspeita
   é a placa sofrendo com a página inteira ampliada (camadas e desfoques
   grandes). Até descobrir, a ampliação só liga com o interruptor:
     localStorage.setItem('menestrel.zoomUi', '1')   e recarregar
   Sem ele, o fator é 1 e nada muda. */
function ligadaPeloUsuario(): boolean {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem('menestrel.zoomUi') === '1' } catch { return false }
}

function calcular(largura: number, altura: number): number {
  if (!ligadaPeloUsuario()) return 1
  if (largura < MIN_L || altura < MIN_A) return 1
  const z = Math.min(largura / BASE_L, altura / BASE_A)
  // Degraus de 5%: o redimensionar da janela não fica tremendo a cada pixel.
  return Math.max(1, Math.round(z * 20) / 20)
}

function instalar() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const w = window as unknown as Record<string, unknown>
  if (w.__zoomUiInstalado) return
  w.__zoomUiInstalado = true

  // As medidas originais (em pixel da tela), lidas antes da correção.
  const orig: Medidas = {
    innerWidth: Object.getOwnPropertyDescriptor(window, 'innerWidth')
      || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), 'innerWidth'),
    innerHeight: Object.getOwnPropertyDescriptor(window, 'innerHeight')
      || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), 'innerHeight'),
  }
  const telaL = () => (orig.innerWidth && orig.innerWidth.get ? orig.innerWidth.get.call(window) : 0) as number
  const telaA = () => (orig.innerHeight && orig.innerHeight.get ? orig.innerHeight.get.call(window) : 0) as number

  /* SEM PISCAR (03/12/2026, usuário: "Na tela maior, o sistema fica piscando,
     os cards da ficha, etc. Some e depois volta"). Ampliar faz a barra de
     rolagem aparecer ou sumir; ela muda a medida da janela em ~17px, e a conta
     pulava de degrau (1,30 ↔ 1,35) — a ampliação nova mexia na barra de
     novo, e o ciclo não parava. Agora a ampliação só muda quando a diferença
     passa de 0,1 (ou liga/desliga), e o redimensionar espera a janela parar. */
  const aplicar = () => {
    const novo = calcular(telaL(), telaA())
    const ligado = !!document.documentElement.style.getPropertyValue('--uz')
    const z = (ligado && novo !== 1 && fator !== 1 && Math.abs(novo - fator) < 0.1) ? fator : novo
    if (z === fator && ligado) return
    fator = z
    const raiz = document.documentElement
    if (z === 1) {
      raiz.style.removeProperty('zoom')
      raiz.style.setProperty('--uz', '1')
    } else {
      raiz.style.setProperty('zoom', String(z))
      raiz.style.setProperty('--uz', String(z))
    }
    raiz.dataset.zoomUi = String(z)
  }

  // ── As leituras em pixel da página ─────────────────────────────────────
  const div = (v: number) => (fator === 1 ? v : v / fator)

  const rectOrig = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const r = rectOrig.call(this)
    if (fator === 1) return r
    return new DOMRect(r.x / fator, r.y / fator, r.width / fator, r.height / fator)
  }

  const definirLeitura = (proto: object, nome: string) => {
    const d = Object.getOwnPropertyDescriptor(proto, nome)
    if (!d || !d.get) return
    const get = d.get
    Object.defineProperty(proto, nome, {
      configurable: true, enumerable: d.enumerable,
      get(this: unknown) { return div(get.call(this) as number) },
    })
  }
  ;['clientX', 'clientY', 'pageX', 'pageY', 'x', 'y'].forEach((n) => definirLeitura(MouseEvent.prototype, n))
  if (typeof Touch !== 'undefined') ['clientX', 'clientY', 'pageX', 'pageY'].forEach((n) => definirLeitura(Touch.prototype, n))

  if (orig.innerWidth && orig.innerWidth.get) {
    Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => div(telaL()) })
  }
  if (orig.innerHeight && orig.innerHeight.get) {
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => div(telaA()) })
  }

  // elementFromPoint recebe pixel da página e o navegador espera o da tela.
  const efp = Document.prototype.elementFromPoint
  Document.prototype.elementFromPoint = function (this: Document, x: number, y: number) {
    return efp.call(this, x * fator, y * fator)
  }
  const efps = Document.prototype.elementsFromPoint
  Document.prototype.elementsFromPoint = function (this: Document, x: number, y: number) {
    return efps.call(this, x * fator, y * fator)
  }

  aplicar()
  let espera: ReturnType<typeof setTimeout> | null = null
  window.addEventListener('resize', () => {
    if (espera) clearTimeout(espera)
    espera = setTimeout(() => { espera = null; aplicar() }, 250)
  })
  w.zoomDaUi = zoomDaUi
}

instalar()
