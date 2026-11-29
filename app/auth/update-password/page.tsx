"use client"

import { type FormEvent, useState } from "react"

import { useRouter } from "next/navigation"

import { createClient } from "@/utils/supabase/client"

import { passwordRequirements, validatePassword } from "@/lib/password"

export default function UpdatePasswordPage() {
  const router = useRouter()

  const supabase = createClient()

  const [password, setPassword] = useState("")

  const [confirmPassword, setConfirmPassword] = useState("")

  const [showPassword, setShowPassword] = useState(false)

  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [error, setError] = useState<string | null>(null)

  const [message, setMessage] = useState<string | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError(null)

    if (password !== confirmPassword) {
      setError("Passwords do not match.")

      return
    }

    const passwordError = validatePassword(password)

    if (passwordError) {
      setError(passwordError)

      return
    }

    setIsSubmitting(true)

    const { error: updateError } = await supabase.auth.updateUser({ password })

    setIsSubmitting(false)

    if (updateError) {
      setError(updateError.message)

      return
    }

    setMessage("Password updated. Redirecting to sign in…")

    setTimeout(() => router.replace("/login"), 1200)
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{
        background: "#11358B",
        fontFamily: "Plus Jakarta Sans, sans-serif",
      }}
    >
      <div
        className="w-full max-w-md rounded-3xl p-8"
        style={{
          background: "#EFF0F4",
          boxShadow: "0 25px 50px -12px rgba(17,53,139,0.5)",
        }}
      >
        <h1 className="text-2xl font-bold mb-1" style={{ color: "#11358B" }}>
          Create a new password
        </h1>
        <p
          className="text-sm mb-6"
          style={{
            color: "rgba(17,53,139,0.55)",
            fontFamily: "Inter, sans-serif",
          }}
        >
          Choose a new password for your Auxilio AI account.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="New password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 pr-20 rounded-xl text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
              style={{ color: "#6192FC" }}
              aria-label={
                showPassword ? "Hide new password" : "Show new password"
              }
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <p className="text-xs" style={{ color: "rgba(17,53,139,0.55)" }}>
            {passwordRequirements}
          </p>
          <div className="relative">
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 pr-20 rounded-xl text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
              style={{ color: "#6192FC" }}
              aria-label={
                showConfirmPassword
                  ? "Hide confirmed password"
                  : "Show confirmed password"
              }
            >
              {showConfirmPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error && (
            <p
              className="rounded-lg p-3 text-sm"
              role="alert"
              style={{ background: "#FDE8E7", color: "#A12727" }}
            >
              {error}
            </p>
          )}
          {message && (
            <p
              className="rounded-lg p-3 text-sm"
              role="status"
              style={{ background: "#E7F6D0", color: "#11358B" }}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl font-bold text-sm"
            style={{
              background: "#C7EF66",
              color: "#11358B",
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? "Please wait…" : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  )
}
