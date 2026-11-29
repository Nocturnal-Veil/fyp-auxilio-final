import { NextResponse } from 'next/server'

export function routeError(error: unknown) {
  const message = error instanceof Error
    ? error.message
    : error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : 'Unexpected server error.'
  if (message === 'UNAUTHENTICATED') return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })
  if (message === 'FORBIDDEN') return NextResponse.json({ error: 'You do not have permission to do that.' }, { status: 403 })
  if (message.includes('configuration is incomplete') || message.includes('is missing') || message.includes('service is unavailable')) {
    return NextResponse.json({ error: message }, { status: 503 })
  }
  return NextResponse.json({ error: message }, { status: 500 })
}

export const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 })
