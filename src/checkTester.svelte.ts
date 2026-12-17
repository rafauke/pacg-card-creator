const TESTER_KEY = 'pacg-check-tester'

interface CheckTester {
  open: boolean
  adventure: number
  dice: Record<string, string>
}

function load(): CheckTester {
  const defaults: CheckTester = { open: true, adventure: 1, dice: {} }
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(TESTER_KEY) ?? '{}') }
  } catch {
    return defaults
  }
}

export const tester = $state<CheckTester>(load())

export function saveTester() {
  localStorage.setItem(TESTER_KEY, JSON.stringify(tester))
}

export function setAdventure(value: number | null) {
  tester.adventure = Math.max(0, Math.floor(value ?? 0))
  saveTester()
}
