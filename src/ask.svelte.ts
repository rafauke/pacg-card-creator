export interface ConfirmQuestion {
  title: string
  text?: string
  items?: string[]
  permanent?: boolean
  note?: string
  checkbox?: string
  other?: { label: string; run: () => Promise<string> }
  confirmLabel: string
}

export interface TextQuestion {
  title: string
  label: string
  value: string
  confirmLabel: string
}

type Asked = { kind: 'confirm'; question: ConfirmQuestion } | { kind: 'text'; question: TextQuestion }

export const ask = $state<{ current: Asked | null }>({ current: null })

let resolveCurrent: ((answer: string | null) => void) | undefined

export function answer(value: string | null) {
  const resolve = resolveCurrent
  resolveCurrent = undefined
  ask.current = null
  resolve?.(value)
}

function open(asked: Asked): Promise<string | null> {
  answer(null)
  ask.current = asked
  return new Promise((resolve) => {
    resolveCurrent = resolve
  })
}

export async function askConfirm(question: ConfirmQuestion): Promise<boolean> {
  return (await open({ kind: 'confirm', question })) !== null
}

export async function askText(question: TextQuestion): Promise<string | null> {
  return (await open({ kind: 'text', question }))?.trim() || null
}
