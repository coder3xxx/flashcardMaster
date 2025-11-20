"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import Link from "next/link"

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [modules, setModules] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewModule, setShowNewModule] = useState(false)
  const [newModuleTitle, setNewModuleTitle] = useState("")
  const [newModuleDesc, setNewModuleDesc] = useState("")
  const router = useRouter()

  useEffect(() => {
    const supabase = getSupabaseClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login")
        return
      }
      setUser(session.user)
      fetchModules(session.user.id)
    })
  }, [router])

  const fetchModules = async (userId: string) => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("modules")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    if (!error && data) {
      setModules(data)
    }
    setLoading(false)
  }

  const handleCreateModule = async () => {
    if (!newModuleTitle.trim()) return

    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("modules").insert([
      {
        user_id: user.id,
        title: newModuleTitle,
        description: newModuleDesc,
      },
    ])

    if (!error) {
      setNewModuleTitle("")
      setNewModuleDesc("")
      setShowNewModule(false)
      fetchModules(user.id)
    }
  }

  const handleDeleteModule = async (moduleId: string) => {
    const supabase = getSupabaseClient()
    await supabase.from("modules").delete().eq("id", moduleId)
    fetchModules(user.id)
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
            href="/"
            className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
          >
            Flashcard Master
          </Link>
          <div className="flex gap-3">
            <Link href="/profile" className="px-4 py-2 rounded-lg border border-border hover:bg-card transition-colors">
              Profile
            </Link>
            <button
              onClick={async () => {
                const supabase = getSupabaseClient()
                await supabase.auth.signOut()
                router.push("/auth/login")
              }}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold">Your Modules</h1>
          <button
            onClick={() => setShowNewModule(!showNewModule)}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            + New Module
          </button>
        </div>

        {/* New Module Form */}
        {showNewModule && (
          <div className="bg-card border border-border/30 rounded-xl p-6 mb-8 glow-effect">
            <h3 className="text-xl font-semibold mb-4">Create New Module</h3>
            <input
              type="text"
              placeholder="Module title"
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              className="w-full bg-background border border-border/50 rounded-lg px-4 py-2 mb-4 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
            />
            <textarea
              placeholder="Description (optional)"
              value={newModuleDesc}
              onChange={(e) => setNewModuleDesc(e.target.value)}
              className="w-full bg-background border border-border/50 rounded-lg px-4 py-2 mb-4 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary resize-none"
              rows={3}
            />
            <div className="flex gap-3">
              <button
                onClick={handleCreateModule}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                Create Module
              </button>
              <button
                onClick={() => setShowNewModule(false)}
                className="px-6 py-2 border border-border rounded-lg font-semibold hover:bg-card transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Modules Grid */}
        {modules.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">No modules yet. Create your first one!</p>
            <button
              onClick={() => setShowNewModule(true)}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Module
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((module) => (
              <Link
                key={module.id}
                href={`/module/${module.id}`}
                className="bg-card border border-border/30 rounded-xl p-6 hover:border-primary/50 transition-all glow-effect group cursor-pointer"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
                      {module.title}
                    </h2>
                    <p className="text-sm text-muted-foreground">{module.description || "No description"}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      handleDeleteModule(module.id)
                    }}
                    className="text-muted-foreground hover:text-destructive transition-colors text-sm"
                  >
                    Delete
                  </button>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
