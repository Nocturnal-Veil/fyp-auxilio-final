import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Auxilio AI',
  description: 'Auxilio AI interview practice app',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}