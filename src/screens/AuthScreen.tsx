// path= src/screens/AuthScreen.tsx
"use client"

import { type FormEvent, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { passwordRequirements, validatePassword } from '@/lib/password'

export default function AuthScreen() {
  const supabase = createClient()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setMessage(null)
    setIsSubmitting(true)

    try {
      if (showForgot) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
        })
        if (resetError) throw resetError
        setMessage('Check your email for a password reset link. Use it to choose a new password.')
        return
      }

      if (showCreate) {
        const passwordError = validatePassword(password)
        if (passwordError) throw new Error(passwordError)
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })

        if (signUpError) throw signUpError

        if (!data.session) {
          setMessage('Check your email to confirm your account, then sign in.')
          return
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
      }

      // Use a full request so the server and proxy receive the session cookie
      // written by the browser Supabase client before resolving the destination.
      window.location.assign('/auth/redirect')
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to authenticate. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen flex overflow-hidden" style={{ background: '#11358B', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
      {/* Animated Orbs */}
      <div className="orb absolute w-96 h-96 rounded-full top-[-80px] left-[-80px]"
        style={{ background: 'radial-gradient(circle, rgba(97,146,252,0.18) 0%, transparent 70%)' }} />
      <div className="orb-2 absolute w-80 h-80 rounded-full bottom-[-60px] right-[30%]"
        style={{ background: 'radial-gradient(circle, rgba(97,146,252,0.14) 0%, transparent 70%)' }} />
      <div className="orb-3 absolute w-64 h-64 rounded-full top-[40%] right-[-40px]"
        style={{ background: 'radial-gradient(circle, rgba(199,239,102,0.10) 0%, transparent 70%)' }} />

      {/* Left Panel — desktop only */}
      <div className="hidden lg:flex flex-col justify-center flex-1 px-16 relative z-10">
        <div className="max-w-md">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#C7EF66' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#11358B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-2xl font-bold" style={{ color: '#EFF0F4' }}>Auxilio AI</span>
          </div>

          <h1 className="text-5xl font-extrabold leading-tight mb-6" style={{ color: '#EFF0F4' }}>
            Master your interview with AI that adapts to <span style={{ color: '#C7EF66' }}>you.</span>
          </h1>
          <p className="text-lg mb-10" style={{ color: 'rgba(239,240,244,0.65)' }}>
            Intelligent interview coaching that learns your strengths and closes your gaps.
          </p>

          <div className="space-y-4">
            {[
              'Upload study materials or practice curated questions',
              'Real-time scoring on accuracy and semantic similarity',
              'Identify weak spots instantly with adaptive questioning',
            ].map((item) => (
              <div key={item} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5"
                  style={{ background: '#C7EF66' }}>
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="#11358B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span style={{ color: 'rgba(239,240,244,0.80)', fontFamily: 'Inter, sans-serif' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel — Card */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-10">
        <div className="w-full max-w-md rounded-3xl p-8"
          style={{
            background: '#EFF0F4',
            boxShadow: '0 25px 50px -12px rgba(17,53,139,0.5)',
          }}>
          {/* Logo — mobile */}
          <div className="flex lg:hidden items-center gap-2 mb-8 justify-center">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#C7EF66' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#11358B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-xl font-bold" style={{ color: '#11358B' }}>Auxilio AI</span>
          </div>

          <div className="mb-2">
            <h2 className="text-2xl font-bold mb-1" style={{ color: '#11358B' }}>
              {showForgot ? 'Reset your password' : showCreate ? 'Create account' : 'Welcome back'}
            </h2>
            <p className="text-sm" style={{ color: 'rgba(17,53,139,0.55)', fontFamily: 'Inter, sans-serif' }}>
              {showForgot ? 'Enter your email and we will send a reset link' : showCreate ? 'Start your interview journey' : 'Sign in to continue'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {showCreate && !showForgot && (
              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: '#11358B' }}>Full Name</label>
                <input type="text" placeholder="Alex Johnson" value={fullName} onChange={e => setFullName(e.target.value)} required
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                  style={{
                    background: 'white',
                    border: '1.5px solid rgba(97,146,252,0.3)',
                    color: '#11358B',
                    fontFamily: 'Inter, sans-serif',
                  }}
                  onFocus={e => { e.target.style.borderColor = '#C7EF66'; e.target.style.boxShadow = '0 0 0 3px rgba(199,239,102,0.2)' }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(97,146,252,0.3)'; e.target.style.boxShadow = 'none' }}
                />
              </div>
            )}
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: '#11358B' }}>Email</label>
              <input type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                style={{
                  background: 'white',
                  border: '1.5px solid rgba(97,146,252,0.3)',
                  color: '#11358B',
                  fontFamily: 'Inter, sans-serif',
                }}
                onFocus={e => { e.target.style.borderColor = '#C7EF66'; e.target.style.boxShadow = '0 0 0 3px rgba(199,239,102,0.2)' }}
                onBlur={e => { e.target.style.borderColor = 'rgba(97,146,252,0.3)'; e.target.style.boxShadow = 'none' }}
              />
            </div>
            {!showForgot && <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: '#11358B' }}>Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required minLength={showCreate ? 8 : 1}
                  className="w-full px-4 py-3 pr-16 rounded-xl text-sm outline-none transition-all duration-200"
                  style={{
                    background: 'white',
                    border: '1.5px solid rgba(97,146,252,0.3)',
                    color: '#11358B',
                    fontFamily: 'Inter, sans-serif',
                  }}
                  onFocus={e => { e.target.style.borderColor = '#C7EF66'; e.target.style.boxShadow = '0 0 0 3px rgba(199,239,102,0.2)' }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(97,146,252,0.3)'; e.target.style.boxShadow = 'none' }}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
                  style={{ color: '#6192FC' }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {showCreate && <p className="mt-1 text-xs" style={{ color: 'rgba(17,53,139,0.55)' }}>{passwordRequirements}</p>}
            </div>}

            {!showCreate && !showForgot && (
              <div className="text-right">
                <button type="button" onClick={() => { setShowForgot(true); setError(null); setMessage(null) }}
                  className="text-xs font-semibold" style={{ color: '#6192FC', textDecoration: 'underline' }}>
                  Forgot password?
                </button>
              </div>
            )}

            {showForgot && (
              <p className="text-xs" style={{ color: 'rgba(17,53,139,0.55)', fontFamily: 'Inter, sans-serif' }}>
                We will email a secure link that opens the password update screen.
              </p>
            )}

            {error && (
              <p className="rounded-lg p-3 text-sm" role="alert" style={{ background: '#FDE8E7', color: '#A12727' }}>
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-lg p-3 text-sm" role="status" style={{ background: '#E7F6D0', color: '#11358B' }}>
                {message}
              </p>
            )}

            <button type="submit" disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl font-bold text-sm transition-all duration-200 mt-2"
              style={{ background: '#C7EF66', color: '#11358B', boxShadow: '0 8px 20px rgba(199,239,102,0.25)', opacity: isSubmitting ? 0.7 : 1 }}
              onMouseEnter={e => (e.currentTarget.style.background = '#b8e050')}
              onMouseLeave={e => (e.currentTarget.style.background = '#C7EF66')}>
              {isSubmitting ? 'Please wait…' : showForgot ? 'Send reset link' : `${showCreate ? 'Create Account' : 'Sign In'}`}
            </button>
          </form>

          <div className="mt-6 text-center text-sm" style={{ fontFamily: 'Inter, sans-serif' }}>
            <span style={{ color: 'rgba(17,53,139,0.55)' }}>
              {showForgot ? 'Remembered your password? ' : showCreate ? 'Already have an account? ' : "Don't have an account? "}
            </span>
            <button onClick={() => { setShowForgot(false); setShowCreate(!showCreate); setError(null); setMessage(null) }}
              className="font-semibold transition-all duration-150"
              style={{ color: '#6192FC', textDecoration: 'underline' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#11358B')}
              onMouseLeave={e => (e.currentTarget.style.color = '#6192FC')}>
              {showForgot ? 'Sign in' : showCreate ? 'Sign in' : 'Create account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
