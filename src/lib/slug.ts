/** Slug internal teknologi. "C", "C++", dan "C#" harus tetap berbeda. */
export const technologySlug = (name: string) =>
  slugify(name.replaceAll('+', ' plus').replaceAll('#', ' sharp')) || [...name].map(char => char.codePointAt(0)!.toString(36)).join('-')

/** Membuat slug dari judul: huruf kecil, tanpa aksen, dipisah tanda hubung. */
export function slugify(input: string, maxLength = 80) {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '')
}
