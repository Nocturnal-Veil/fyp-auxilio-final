import InterviewScreen from '@/screens/InterviewScreen'
import DashboardShell from '@/components/shared/DashboardShell'
import { Suspense } from 'react'

export default function ContentInterviewPage() {
  return <DashboardShell mode="user"><Suspense fallback={null}><InterviewScreen type="content" /></Suspense></DashboardShell>
}
