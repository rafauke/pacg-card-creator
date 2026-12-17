const COPIED = [
  'boxSizing', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'fontStretch', 'fontVariant', 'lineHeight', 'letterSpacing', 'wordSpacing',
  'textAlign', 'textIndent', 'textTransform', 'tabSize', 'overflowWrap', 'wordBreak', 'direction',
] as const

export interface CaretBox {
  left: number
  top: number
  bottom: number
}

export function caretBox(area: HTMLTextAreaElement, index: number): CaretBox {
  const style = getComputedStyle(area)
  const copy = document.createElement('div')
  for (const name of COPIED) copy.style[name] = style[name]
  copy.style.position = 'fixed'
  copy.style.left = '0'
  copy.style.top = '0'
  copy.style.visibility = 'hidden'
  copy.style.whiteSpace = 'pre-wrap'
  copy.style.width = `${area.offsetWidth}px`
  copy.style.overflowY = area.offsetWidth - area.clientWidth - area.clientLeft * 2 > 1 ? 'scroll' : 'hidden'
  const spot = document.createElement('span')
  spot.textContent = area.value.slice(index).split('\n')[0] || '.'
  copy.append(area.value.slice(0, index), spot)
  document.body.append(copy)
  const spotBox = spot.getClientRects()[0]
  const copyBox = copy.getBoundingClientRect()
  copy.remove()
  const box = area.getBoundingClientRect()
  return {
    left: box.left + spotBox.left - copyBox.left - area.scrollLeft,
    top: box.top + spotBox.top - copyBox.top - area.scrollTop,
    bottom: box.top + spotBox.bottom - copyBox.top - area.scrollTop,
  }
}
