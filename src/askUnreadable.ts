import { askConfirm } from './ask.svelte'
import { downloadBlob, slug } from './io/download'
import { countingReader } from './io/imageLibrary'
import { rawToZip } from './io/setFile'
import { plural } from './plural'

export interface UnreadableItem {
  noun: string
  name: string
  jsonName: string
  readRaw: () => Promise<unknown>
}

async function downloadRaw({ name, jsonName, readRaw }: UnreadableItem): Promise<string> {
  const images = countingReader()
  try {
    const bytes = await rawToZip(jsonName, await readRaw(), images.read)
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `${slug(name)}-broken.zip`)
    return images.missing ? `Downloaded without ${plural(images.missing, 'image')}: not found in the browser's storage.` : 'Downloaded.'
  } catch (e) {
    return `Could not download it: ${(e as Error).message}`
  }
}

export function askDeleteUnreadable(item: UnreadableItem): Promise<boolean> {
  return askConfirm({
    title: `Could not open the ${item.noun} "${item.name}"`,
    text: "It's still saved, but the app can't read it. You can download it to keep a copy. The app can't open that file either, but someone may be able to repair it.",
    note: `Deleting removes only this ${item.noun} and can't be undone.`,
    other: { label: 'Download', run: () => downloadRaw(item) },
    confirmLabel: `Delete ${item.noun}`,
  })
}
