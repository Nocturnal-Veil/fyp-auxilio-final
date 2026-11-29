import { describe, expect, it } from 'vitest'
import { chunkPages, DocumentInputError, MAX_DOCUMENT_SIZE, validatePdf } from './documents'

const fileOf = (size: number, type: string) => new File([new Uint8Array(size)], 'notes.pdf', { type })
const words = (count: number) => Array.from({ length: count }, (_, i) => `w${i}`).join(' ')

describe('validatePdf()', () => {
  it('accepts a 1 KB application/pdf file', () => expect(() => validatePdf(fileOf(1024, 'application/pdf'))).not.toThrow())
  it('accepts a file of exactly 10 MB', () => expect(() => validatePdf(fileOf(MAX_DOCUMENT_SIZE, 'application/pdf'))).not.toThrow())
  it('rejects a file larger than 10 MB', () => expect(() => validatePdf(fileOf(MAX_DOCUMENT_SIZE + 1, 'application/pdf'))).toThrow('PDF files must be between 1 byte and 10 MB.'))
  it('rejects an empty file', () => expect(() => validatePdf(fileOf(0, 'application/pdf'))).toThrow(DocumentInputError))
  it('rejects a non-PDF MIME type', () => expect(() => validatePdf(fileOf(1024, 'text/plain'))).toThrow('Only PDF files are accepted.'))
})

describe('chunkPages()', () => {
  it('keeps a 300-word page as one chunk', () => {
    const chunks = chunkPages({ pageNumber: 1, text: words(300) })
    expect(chunks).toHaveLength(1)
    expect(chunks[0].text.split(' ')).toHaveLength(300)
  })
  it('splits a 1,500-word page into 700-word chunks with 100-word overlap', () => {
    const chunks = chunkPages({ pageNumber: 2, text: words(1500) })
    expect(chunks.map((chunk) => chunk.text.split(' ').length)).toEqual([700, 700, 300])
    expect(chunks[1].text.startsWith('w600 ')).toBe(true)
    expect(chunks.every((chunk) => chunk.pageNumber === 2)).toBe(true)
  })
  it('numbers chunks in order starting at 0', () => {
    expect(chunkPages({ pageNumber: 1, text: words(1500) }).map((chunk) => chunk.chunkIndex)).toEqual([0, 1, 2])
  })
  it('returns a single chunk for exactly 700 words', () => expect(chunkPages({ pageNumber: 1, text: words(700) })).toHaveLength(1))
})
