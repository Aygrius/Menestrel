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

function calcular(largura: number, altura: number): number {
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

  const aplicar = () => {
    const z = calcular(telaL(), telaA())
    if (z === fator && document.documentElement.style.getPropertyValue('--uz')) return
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
  window.addEventListener('resize', aplicar)
  w.zoomDaUi = zoomDaUi
}

instalar()
