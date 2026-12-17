export const THEME_CHOICES = [
  { id: 'auto', label: 'Auto' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
] as const

export type ThemeChoice = (typeof THEME_CHOICES)[number]['id']

const THEME_KEY = 'pacg-theme'
const systemDark = matchMedia('(prefers-color-scheme: dark)')

export const theme = $state<{ choice: ThemeChoice }>({
  choice: THEME_CHOICES.find((c) => c.id === localStorage.getItem(THEME_KEY))?.id ?? 'auto',
})

function applyTheme() {
  const system = systemDark.matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme.choice === 'auto' ? system : theme.choice
}

export function setTheme(choice: ThemeChoice) {
  theme.choice = choice
  if (choice === 'auto') localStorage.removeItem(THEME_KEY)
  else localStorage.setItem(THEME_KEY, choice)
  applyTheme()
}

systemDark.addEventListener('change', applyTheme)
