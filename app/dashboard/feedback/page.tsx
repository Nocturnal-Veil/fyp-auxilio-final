import FeedbackScreen from '@/screens/FeedbackScreen'
import DashboardShell from '@/components/shared/DashboardShell'
import { Suspense } from 'react'

export default function FeedbackPage() {
  return <DashboardShell mode="user"><Suspense fallback={null}><FeedbackScreen /></Suspense></DashboardShell>
}
