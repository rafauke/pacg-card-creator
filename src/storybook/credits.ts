import { COMMUNITY_USE_LINE } from '../bottomLine'

export const CREDITS_PAGE = `## Credits

:::table Made By
Story | Your Name
Scenario design | Your Name, Another Name
Editing | Editor Name
Cover art | Artist Name
Illustrations | Artist Name, Another Artist
Maps | Mapmaker Name
Playtesting | Name, Name, Name
:::

### Art and Other Works:

- *Title of the Work* by Author Name, example.com/work. CC BY 4.0, creativecommons.org/licenses/by/4.0. Cropped and recolored.
- *Another Work* by Author Name, example.com/another. CC BY-SA 4.0, creativecommons.org/licenses/by-sa/4.0. No changes.
- *Old Painting* by Painter Name, 1870. Public domain, from example.com/painting.
- *Character Portrait* by Artist Name. Used with permission.

### Legal:

- ${COMMUNITY_USE_LINE}
`

export const HAS_CREDITS = /^##\s+Credits\s*$/im
