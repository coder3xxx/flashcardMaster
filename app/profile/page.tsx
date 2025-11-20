"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import Link from "next/link"

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const supabase = getSupabaseClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login")
        return
      }
      setUser(session.user)
      fetchProfile(session.user.id)
    })
  }, [router])

  const fetchProfile = async (userId: string) => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single()

    if (!error && data) {
      setProfile(data)
      setUsername(data.username)
    }
    setLoading(false)
  }

  const handleUpdateProfile = async () => {
    setUpdating(true)
    const supabase = getSupabaseClient()

    const { error } = await supabase.from("profiles").update({ username }).eq("id", user.id)

    if (!error) {
      alert("Profile updated successfully")
    } else {
      alert("Error updating profile")
    }
    setUpdating(false)
  }

  const handleChangePassword = async () => {
    if (!newPassword.trim()) {
      alert("Please enter a new password")
      return
    }

    setUpdating(true)
    const supabase = getSupabaseClient()

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (!error) {
      alert("Password changed successfully")
      setNewPassword("")
    } else {
      alert("Error changing password")
    }
    setUpdating(false)
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#1a1a2e] to-background">
      {/* Navigation */}
      <nav className="border-b border-border/30 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
          >
            Flashcard Master
          </Link>
          <Link href="/dashboard" className="px-4 py-2 rounded-lg border border-border hover:bg-card transition-colors">
            Back to Dashboard
          </Link>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Profile Settings</h1>

        {/* Profile Section */}
        <div className="bg-card border border-border/30 rounded-xl p-6 mb-6 glow-effect">
          <h2 className="text-2xl font-semibold mb-6">User Information</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={user?.email}
                disabled
                className="w-full bg-background border border-border/50 rounded-lg px-4 py-2 text-muted-foreground focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="username" className="block text-sm font-medium mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-background border border-border/50 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>
            <button
              onClick={handleUpdateProfile}
              disabled={updating}
              className="w-full px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {updating ? "Updating..." : "Update Profile"}
            </button>
          </div>
        </div>

        {/* Password Section */}
        <div className="bg-card border border-border/30 rounded-xl p-6 glow-effect">
          <h2 className="text-2xl font-semibold mb-6">Change Password</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium mb-2">
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-background border border-border/50 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>
            <button
              onClick={handleChangePassword}
              disabled={updating}
              className="w-full px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {updating ? "Changing..." : "Change Password"}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
