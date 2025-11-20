"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { getSupabaseClient } from "@/lib/supabase/client"

export default function Home() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = getSupabaseClient()

    supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null)
      setLoading(false)
    })
  }, [])

  const features = [
    { icon: "✨", title: "Smart Cards", desc: "AI-powered spaced repetition" },
    { icon: "📊", title: "Track Progress", desc: "Detailed study statistics" },
    { icon: "🎨", title: "Beautiful UI", desc: "Atmospheric, delightful design" },
  ]

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-[#1a1a2e] to-background">
      {/* Navigation */}
      <nav className="border-b border-border/30 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <a
            href="/"
            className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
          >
            Flashcard Master
          </a>
          <div className="flex gap-3">
            {!loading && !user ? (
              <>
                <Link
                  href="/auth/login"
                  className="px-4 py-2 rounded-lg border border-border hover:bg-card transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/auth/signup"
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Sign Up
                </Link>
              </>
            ) : user ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Dashboard
              </Link>
            ) : null}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent text-balance">
          Master Any Subject with Spaced Repetition
        </h1>
        <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto text-balance">
          Create flashcard decks, study efficiently, and track your progress with an intelligent learning system.
        </p>

        {/* Feature Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {features.map((feature, idx) => (
            <div
              key={idx}
              className="bg-card border border-border/30 rounded-xl p-6 hover:border-primary/50 transition-colors glow-effect"
            >
              <div className="text-4xl mb-3">{feature.icon}</div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.desc}</p>
            </div>
          ))}
        </div>

        <Link
          href="/dashboard"
          className="inline-block px-8 py-3 bg-gradient-to-r from-primary to-secondary rounded-xl text-white font-semibold hover:shadow-lg hover:shadow-primary/50 transition-all"
        >
          Get Started Now
        </Link>
      </section>
    </main>
  )
}
