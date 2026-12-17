import storybookCss from './storybook.css?inline'

const EMBEDDED_FAMILIES = ['Roboto Condensed', 'Oswald']

let fontCss: Promise<string> | null = null

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

function fontFaceRules(): { css: string; base: string }[] {
  const out: { css: string; base: string }[] = []
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const family = rule.style.getPropertyValue('font-family').replace(/["']/g, '').trim()
      if (EMBEDDED_FAMILIES.includes(family)) out.push({ css: rule.cssText, base: sheet.href ?? location.href })
    }
  }
  return out
}

async function embedFontRule({ css, base }: { css: string; base: string }): Promise<string> {
  const woff2 = css.match(/url\(["']?([^"')]+\.woff2)["']?\)/)
  if (!woff2) return ''
  const res = await fetch(new URL(woff2[1], base))
  if (!res.ok) return ''
  const dataUrl = await blobToDataUrl(await res.blob())
  return css.replace(/src:[^;]+;/, `src: url("${dataUrl}") format("woff2");`)
}

export function embeddedFontCss(): Promise<string> {
  fontCss ??= Promise.all(fontFaceRules().map((r) => embedFontRule(r).catch(() => ''))).then((rules) => rules.join('\n'))
  return fontCss
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('page image failed to load'))
    img.src = src
  })
}

async function inlineBlobImages(root: HTMLElement) {
  for (const img of root.querySelectorAll<HTMLImageElement>('img[src^="blob:"]')) {
    const res = await fetch(img.src)
    img.src = await blobToDataUrl(await res.blob())
  }
}

export async function rasterizePage(pageHtml: string, widthPx: number, heightPx: number, scale: number, css = storybookCss): Promise<HTMLCanvasElement> {
  const fonts = await embeddedFontCss()
  const wrapper = document.createElement('div')
  wrapper.innerHTML = pageHtml
  await inlineBlobImages(wrapper)
  const page = wrapper.firstElementChild as HTMLElement
  page.style.boxShadow = 'none'
  const xhtml = new XMLSerializer().serializeToString(page)
  const style = `<style xmlns="http://www.w3.org/1999/xhtml">${escapeXml(fonts + '\n' + css)}</style>`
  const outW = Math.round(widthPx * scale)
  const outH = Math.round(heightPx * scale)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}" viewBox="0 0 ${widthPx} ${heightPx}">` +
    `<foreignObject x="0" y="0" width="${widthPx}" height="${heightPx}">${style}${xhtml}</foreignObject></svg>`
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
  await img.decode().catch(() => undefined)
  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
