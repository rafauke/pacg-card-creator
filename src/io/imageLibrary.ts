import { delMany, get, keys, setMany } from './appStorage'
import { newId } from '../cards'
import { ImageStore, type ImageSpace } from './imageStore'

const storeFor = (space: ImageSpace) => new ImageStore({ get, setMany, delMany, keys }, newId, Date.now, space)

export const imageLibrary = storeFor('set')
export const storybookImages = storeFor('storybook')
export const journalImages = storeFor('journal')

export function countingReader() {
  const reader = {
    missing: 0,
    read: async (ref: string) => {
      const image = await imageLibrary.read(ref)
      if (!image) reader.missing++
      return image
    },
  }
  return reader
}
