export const passwordRequirements =
  "At least 8 characters, 1 capital letter, 1 number, and 1 special character."

export function validatePassword(password: string) {
  if (password.length < 8) return "Password must be at least 8 characters."

  if (!/[A-Z]/.test(password))
    return "Password must include at least 1 capital letter."

  if (!/[0-9]/.test(password)) return "Password must include at least 1 number."

  if (!/[^A-Za-z0-9]/.test(password))
    return "Password must include at least 1 special character."

  return null
}
