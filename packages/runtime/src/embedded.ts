// Avoid expanding large assets into a JS array of individual characters.
// Each complete Base64 group is four characters for three bytes.
export function embeddedBytes(encoded: string) {
  const length = encoded.length
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0
  const result = new Uint8Array(Math.floor((length * 3) / 4) - padding)
  const block = 64 * 1024
  let offset = 0
  for (let start = 0; start < length; start += block) {
    const data = atob(encoded.slice(start, start + block))
    for (let i = 0; i < data.length; i++) result[offset++] = data.charCodeAt(i)
  }
  if (offset !== result.length) throw Error('Gömülü veri uzunluğu geçersiz.')
  return result
}
