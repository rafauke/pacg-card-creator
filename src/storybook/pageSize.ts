export type StoryPageSize = 'half-letter' | 'a5' | 'letter' | 'a4'

export const STORY_PAGE_SIZES: Record<StoryPageSize, { w: number; h: number; label: string }> = {
  'half-letter': { w: 139.7, h: 215.9, label: 'Half-letter (5.5 x 8.5 in)' },
  a5: { w: 148, h: 210, label: 'A5 (148 x 210 mm)' },
  letter: { w: 215.9, h: 279.4, label: 'Letter (8.5 x 11 in)' },
  a4: { w: 210, h: 297, label: 'A4 (210 x 297 mm)' },
}
