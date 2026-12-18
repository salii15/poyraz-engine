// Store original bytes and verify them again when launching.
type Entry = { id: string; name: string; file: Blob }
async function store<T>(action: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('poyraz-library', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('games', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('games', 'readwrite')
      const op = action(tx.objectStore('games'))
      tx.oncomplete = () => {
        db.close()
        resolve(op.result)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
export const listGames = () => store<Entry[]>((s) => s.getAll())
export const forget = (id: string) => store((s) => s.delete(id))
export async function install(file: Blob, name: string) {
  const bytes = await file.arrayBuffer()
  const id = Array.from(new Uint8Array(bytes, 4, 32), (n) => n.toString(16).padStart(2, '0')).join(
    '',
  )
  await store((s) => s.put({ id, name, file: new Blob([bytes]) }))
}
