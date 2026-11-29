"use client"

import { type FormEvent, type ReactNode, useState } from 'react'
import { useRouter } from 'next/navigation'

export interface ProfileData {
  full_name: string | null
  target_role: string | null
  experience_level: string | null
  professional_status: string | null
  profession: string | null
  interests: string[]
}

type EditableProfile = {
  name: string
  role: string
  profession: string
  experience: string
  situation: string
  interests: string[]
}

const experienceOptions = [
  ['student', 'Student'],
  ['entry', 'Entry level'],
  ['mid', 'Mid level'],
  ['senior', 'Senior level'],
  ['lead', 'Lead / manager'],
]

const situationOptions = [
  ['student', 'Student'],
  ['working-professional', 'Working professional'],
  ['career-switcher', 'Career switcher'],
  ['job-seeker', 'Job seeker'],
  ['other', 'Other'],
]

const interestOptions = [
  'Software engineering',
  'System design',
  'Data & AI',
  'DevOps',
  'Cloud',
  'Cybersecurity',
  'Product management',
  'Computer science',
]

const interestValues: Record<string, string> = {
  'Software engineering': 'Software Engineering',
  'System design': 'System Design',
  'Data & AI': 'Data & AI',
  DevOps: 'DevOps',
  Cloud: 'Cloud',
  Cybersecurity: 'Cybersecurity',
  'Product management': 'Product Management',
  'Computer science': 'Computer Science',
}

export default function ProfileScreen({
  initialProfile,
  onboarding = false,
}: {
  initialProfile: ProfileData
  onboarding?: boolean
}) {
  const router = useRouter()
  const [profile, setProfile] = useState<EditableProfile>(() => toEditableProfile(initialProfile))
  const [editing, setEditing] = useState(onboarding)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = <K extends keyof EditableProfile>(key: K, value: EditableProfile[K]) => {
    setProfile(current => ({ ...current, [key]: value }))
  }

  const toggleInterest = (interest: string) => {
    const value = interestValues[interest]
    update('interests', profile.interests.includes(value)
      ? profile.interests.filter(item => item !== value)
      : [...profile.interests, value])
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: profile.name,
          target_role: profile.role,
          profession: profile.profession,
          experience_level: profile.experience,
          professional_status: profile.situation,
          interests: profile.interests,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to save your profile.')
      setEditing(false)
      router.refresh()
      if (onboarding) router.push('/dashboard')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your profile.')
    } finally {
      setSaving(false)
    }
  }

  const skip = async () => {
    setError('')
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skip: true }),
      })
      if (!response.ok) throw new Error('Unable to skip onboarding.')
      router.push('/dashboard')
    } catch (skipError) {
      setError(skipError instanceof Error ? skipError.message : 'Unable to skip onboarding.')
    }
  }

  if (editing) {
    return (
      <main className="relative min-h-[100dvh] overflow-hidden bg-[#EFF0F4]">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-28 size-96 rounded-full bg-[#6192FC]/10 blur-3xl" />
          <div className="absolute -bottom-36 -left-28 size-96 rounded-full bg-[#C7EF66]/20 blur-3xl" />
        </div>
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-6 md:px-10">
          <Brand />
          {onboarding && <button type="button" onClick={skip} className="text-sm font-bold text-slate-500 transition hover:text-[#11358B]">Skip for now</button>}
        </header>

        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 md:px-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16 lg:pt-14">
          <section className="lg:sticky lg:top-10 lg:self-start">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#6192FC]/15 bg-white/70 px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6192FC] shadow-sm backdrop-blur">
              <span className="size-2 rounded-full bg-[#C7EF66]" />
              2 minutes to set up
            </div>
            <h1 className="max-w-lg text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] text-[#11358B] md:text-5xl">
              Practice that feels made for <span className="relative whitespace-nowrap">you.<span className="absolute bottom-0 left-0 -z-10 h-3 w-full rounded-full bg-[#C7EF66]/80" /></span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-600">
              Tell us where you are and where you want to go. Auxilio AI will shape each interview session around your goals.
            </p>
            <div className="mt-9 hidden space-y-5 lg:block">
              {['Personal details', 'Career context', 'Your interests'].map((step, index) => (
                <div key={step} className="flex items-center gap-4">
                  <div className={`grid size-9 place-items-center rounded-full text-sm font-extrabold ${index === 0 ? 'bg-[#11358B] text-white' : 'border border-slate-200 bg-white text-slate-400'}`}>{index + 1}</div>
                  <span className={`text-sm font-bold ${index === 0 ? 'text-[#11358B]' : 'text-slate-400'}`}>{step}</span>
                </div>
              ))}
            </div>
          </section>

          <form onSubmit={save} className="overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_24px_70px_rgba(17,53,139,0.11)]">
            <div className="border-b border-slate-100 bg-gradient-to-r from-[#11358B] to-[#6192FC] px-6 py-6 text-white sm:px-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-200">Your profile</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">Let’s get to know you</h2>
                </div>
                <div className="grid size-12 place-items-center rounded-2xl bg-white/10"><Icon name="profile" className="size-6" /></div>
              </div>
            </div>
            <div className="space-y-8 p-6 sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" value={profile.name} placeholder="e.g. Alex Morgan" onChange={value => update('name', value)} />
                <Field label="Target role" value={profile.role} placeholder="e.g. Backend Engineer" onChange={value => update('role', value)} />
                <div className="sm:col-span-2"><Field label="Current profession" value={profile.profession} placeholder="e.g. Developer" onChange={value => update('profession', value)} /></div>
              </div>
              <div className="h-px bg-slate-100" />
              <ChoiceGroup label="What’s your experience level?" options={experienceOptions} selected={profile.experience ? [profile.experience] : []} onChange={value => update('experience', value)} />
              <ChoiceGroup label="What best describes you?" options={situationOptions} selected={profile.situation ? [profile.situation] : []} onChange={value => update('situation', value)} />
              <InterestGroup interests={profile.interests} onToggle={toggleInterest} />
            </div>
            <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/70 px-6 py-5 sm:flex-row sm:px-8">
              <p className="text-center text-xs font-medium text-slate-400 sm:text-left">You can change these details anytime.</p>
              <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C7EF66] px-6 py-3.5 text-sm font-extrabold text-[#11358B] shadow-[0_8px_20px_rgba(199,239,102,0.3)] transition hover:-translate-y-0.5 hover:brightness-95 disabled:opacity-60 sm:w-auto">
                {saving ? 'Saving...' : onboarding ? 'Build my profile' : 'Save profile'} <Icon name="arrow" className="size-4" />
              </button>
            </div>
            {error && <p role="alert" className="border-t border-red-100 bg-red-50 px-6 py-3 text-sm text-red-700 sm:px-8">{error}</p>}
          </form>
        </div>
      </main>
    )
  }

  const initials = getInitials(profile.name)
  return (
    <div className="min-h-[100dvh] bg-[#EFF0F4]">
      <header className="flex h-20 items-center justify-between border-b border-slate-200/70 bg-white/80 px-5 backdrop-blur md:px-10 lg:px-12">
        <div className="lg:hidden"><Brand /></div>
        <div className="hidden lg:block">
          <p className="text-sm font-semibold text-slate-400">Account</p>
          <p className="font-extrabold text-[#11358B]">My profile</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-extrabold text-[#11358B]">{profile.name || 'Your name'}</p>
            <p className="text-xs font-medium text-slate-400">{profile.role || 'Add a target role'}</p>
          </div>
          <div className="grid size-10 place-items-center rounded-full bg-[#11358B] text-xs font-extrabold text-white">{initials}</div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 lg:px-12 lg:py-12">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.17em] text-[#6192FC]"><span className="size-2 rounded-full bg-[#C7EF66]" /> Your profile</div>
            <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[#11358B] md:text-4xl">A snapshot of you</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">This helps Auxilio AI tailor your practice to what matters most.</p>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-extrabold text-[#11358B] shadow-sm transition hover:border-[#6192FC]/40 hover:text-[#6192FC] sm:self-auto"><Icon name="edit" className="size-4" /> Edit profile</button>
        </div>

        <section className="relative overflow-hidden rounded-[28px] bg-[#11358B] p-6 text-white shadow-[0_22px_60px_rgba(17,53,139,0.16)] md:p-8">
          <div className="absolute -right-16 -top-20 size-64 rounded-full bg-[#6192FC]/25 blur-2xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="grid size-20 shrink-0 place-items-center rounded-3xl bg-[#C7EF66] text-2xl font-extrabold text-[#11358B] shadow-[0_10px_28px_rgba(199,239,102,0.2)]">{initials}</div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-extrabold tracking-[-0.03em] md:text-3xl">{profile.name || 'Your name'}</h2>
              <p className="mt-1 text-blue-100">{profile.profession || 'Professional'} <span aria-hidden="true">·</span> Aspiring {profile.role || 'candidate'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-blue-100"><Icon name="check" className="size-4 text-[#C7EF66]" /> Profile complete</div>
              <div className="mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-white/10"><div className="h-full w-full rounded-full bg-[#C7EF66]" /></div>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[24px] border border-slate-200/70 bg-white p-6 shadow-[0_12px_35px_rgba(17,53,139,0.06)] md:p-7">
            <div className="mb-6 flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-[#6192FC]/10 text-[#6192FC]"><Icon name="briefcase" className="size-5" /></div><div><h3 className="font-extrabold text-[#11358B]">Career profile</h3><p className="text-xs text-slate-400">Your current path and next goal</p></div></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['Target role', profile.role],
                ['Current profession', profile.profession],
                ['Experience', displayValue(experienceOptions, profile.experience)],
                ['Current stage', displayValue(situationOptions, profile.situation)],
              ].map(([label, value]) => <div key={label} className="rounded-2xl bg-[#EFF0F4] p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-400">{label}</p><p className="mt-2 text-sm font-extrabold text-[#11358B]">{value || 'Not added yet'}</p></div>)}
            </div>
          </section>

          <section className="rounded-[24px] border border-slate-200/70 bg-white p-6 shadow-[0_12px_35px_rgba(17,53,139,0.06)] md:p-7">
            <div className="mb-6 flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-[#C7EF66]/30 text-[#11358B]"><Icon name="layers" className="size-5" /></div><div><h3 className="font-extrabold text-[#11358B]">Focus areas</h3><p className="text-xs text-slate-400">Topics shaping your practice</p></div></div>
            <div className="flex flex-wrap gap-2">{profile.interests.length ? profile.interests.map((interest, index) => <span key={interest} className={`rounded-full px-3.5 py-2 text-xs font-extrabold ${index < 2 ? 'bg-[#C7EF66] text-[#11358B]' : 'bg-[#6192FC]/10 text-[#6192FC]'}`}>{interest}</span>) : <p className="text-sm text-slate-400">No focus areas added yet.</p>}</div>
            <div className="mt-6 rounded-2xl border border-[#6192FC]/10 bg-[#6192FC]/5 p-4"><p className="text-sm font-bold leading-6 text-[#11358B]">Your next practice session will prioritize <span className="text-[#6192FC]">{profile.interests[0] || 'your goals'}</span>.</p></div>
          </section>
        </div>
      </div>
    </div>
  )
}

function toEditableProfile(profile: ProfileData): EditableProfile {
  return {
    name: profile.full_name ?? '',
    role: profile.target_role ?? '',
    profession: profile.profession ?? '',
    experience: profile.experience_level ?? '',
    situation: profile.professional_status ?? '',
    interests: profile.interests ?? [],
  }
}

function getInitials(name: string) {
  return name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'AU'
}

function displayValue(options: string[][], value: string) {
  return options.find(([key]) => key === value)?.[1] ?? value
}

function Brand() {
  return <div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-[#C7EF66] text-[#11358B] shadow-[0_6px_18px_rgba(199,239,102,0.25)]"><Icon name="spark" className="size-5" /></div><div className="text-lg font-extrabold tracking-[-0.03em] text-[#11358B]">Auxilio <span className="text-[#6192FC]">AI</span></div></div>
}

function Field({ label, value, placeholder, onChange, required }: { label: string; value: string; placeholder: string; onChange: (value: string) => void; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-bold text-[#11358B]">{label} {required && <span className="text-[#6192FC]">*</span>}</span><input required={required} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} className="h-13 w-full rounded-xl border border-slate-200 bg-white px-4 text-[15px] font-semibold text-[#11358B] outline-none transition placeholder:text-slate-400 focus:border-[#6192FC] focus:ring-4 focus:ring-[#6192FC]/10" /></label>
}

function ChoiceGroup({ label, options, selected, onChange }: { label: string; options: string[][]; selected: string[]; onChange: (value: string) => void }) {
  return <fieldset><legend className="mb-3 text-sm font-bold text-[#11358B]">{label}</legend><div className="flex flex-wrap gap-2.5">{options.map(([value, labelText]) => { const active = selected.includes(value); return <button type="button" key={value} onClick={() => onChange(value)} className={`rounded-full border px-4 py-2.5 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-[#6192FC]/15 ${active ? 'border-[#6192FC] bg-[#6192FC] text-white shadow-[0_5px_14px_rgba(97,146,252,0.2)]' : 'border-slate-200 bg-white text-slate-600 hover:border-[#6192FC]/50 hover:text-[#11358B]'}`}>{active && <Icon name="check" className="mr-1.5 inline size-4 align-[-3px]" />}{labelText}</button> })}</div></fieldset>
}

function InterestGroup({ interests, onToggle }: { interests: string[]; onToggle: (interest: string) => void }) {
  return <fieldset><legend className="mb-3 text-sm font-bold text-[#11358B]">What would you like to practice?</legend><div className="flex flex-wrap gap-2.5">{interestOptions.map(interest => { const active = interests.includes(interestValues[interest]); return <button type="button" key={interest} onClick={() => onToggle(interest)} className={`rounded-full border px-4 py-2.5 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-[#6192FC]/15 ${active ? 'border-[#C7EF66] bg-[#C7EF66] text-[#11358B] shadow-[0_5px_14px_rgba(199,239,102,0.2)]' : 'border-slate-200 bg-white text-slate-600 hover:border-[#6192FC]/50 hover:text-[#11358B]'}`}>{active && <Icon name="check" className="mr-1.5 inline size-4 align-[-3px]" />}{interest}</button> })}</div></fieldset>
}

function Icon({ name, className = 'size-5' }: { name: 'spark' | 'profile' | 'check' | 'arrow' | 'edit' | 'briefcase' | 'layers'; className?: string }) {
  const paths: Record<string, ReactNode> = {
    spark: <path d="m12 3 1.2 4.1a5.2 5.2 0 0 0 3.6 3.6L21 12l-4.2 1.3a5.2 5.2 0 0 0-3.6 3.6L12 21l-1.2-4.1a5.2 5.2 0 0 0-3.6-3.6L3 12l4.2-1.3a5.2 5.2 0 0 0 3.6-3.6L12 3Z" />,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    edit: <><path d="m14 4 6 6L8 22H2v-6z" /><path d="m12 6 6 6" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18" /></>,
    layers: <><path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 17l9 5 9-5" /></>,
  }
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
