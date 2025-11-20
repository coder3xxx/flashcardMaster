"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import NavHeader from "@/components/nav-header"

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
      <NavHeader />

      <main className="max-w-2xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Profile Settings</h1>

        {/* Profile Section */}
        <div 
          className="border border-white/20 rounded-xl p-6 mb-6 backdrop-blur-sm"
          style={{
            background: "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(196, 181, 253, 0.2) 100%)",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
          }}
        >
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
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-muted-foreground focus:outline-none backdrop-blur-sm"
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
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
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
        <div 
          className="border border-white/20 rounded-xl p-6 backdrop-blur-sm"
          style={{
            background: "linear-gradient(135deg, rgba(196, 181, 253, 0.2) 0%, rgba(251, 207, 232, 0.2) 100%)",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
          }}
        >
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
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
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
