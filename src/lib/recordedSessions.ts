export type RecordedSession = {
  id: string
  sessionId: string
  topicName: string
  startedAt: string
  endedAt: string
  durationSeconds: number
  mimeType: string
  video: Blob
}

const databaseName = 'auxilio-recorded-sessions'
const storeName = 'videos'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser video storage is unavailable.'))
      return
    }
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(storeName)) database.createObjectStore(storeName, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open video storage.'))
  })
}

export async function saveRecordedSession(recording: RecordedSession): Promise<void> {
  const database = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite')
    transaction.objectStore(storeName).put(recording)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the video.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Video save was cancelled.'))
  }).finally(() => database.close())
}

export async function listRecordedSessions(): Promise<RecordedSession[]> {
  const database = await openDatabase()
  return await new Promise<RecordedSession[]>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).getAll()
    request.onsuccess = () => resolve(request.result as RecordedSession[])
    request.onerror = () => reject(request.error ?? new Error('Could not read saved videos.'))
    transaction.oncomplete = () => database.close()
    transaction.onerror = () => { database.close(); reject(transaction.error ?? new Error('Could not read saved videos.')) }
  })
}
