import { isImageRef, type ReadImage } from './imageStore'

export class ImageUrls {
  private urls = new Map<string, string>()
  private loading = 0

  constructor(private readImage: ReadImage) {}

  async load(srcs: string[]): Promise<void> {
    this.loading++
    try {
      await Promise.all(srcs.filter((src) => isImageRef(src) && !this.urls.has(src)).map((ref) => this.add(ref)))
    } finally {
      this.loading--
    }
  }

  private async add(ref: string) {
    const image = await this.readImage(ref).catch(() => null)
    if (image && !this.urls.has(ref)) this.urls.set(ref, URL.createObjectURL(new Blob([image.bytes], { type: image.type })))
  }

  urlOf(src: string): string {
    return isImageRef(src) ? (this.urls.get(src) ?? '') : src
  }

  keepOnly(srcs: string[]) {
    if (this.loading) return
    const kept = new Set(srcs)
    for (const [ref, url] of this.urls) {
      if (kept.has(ref)) continue
      URL.revokeObjectURL(url)
      this.urls.delete(ref)
    }
  }
}
