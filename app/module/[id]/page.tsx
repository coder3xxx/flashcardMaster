"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import Link from "next/link"
import CreateTopicModal from "@/components/create-topic-modal"

export default function ModulePage() {
  const [module, setModule] = useState<any>(null)
  const [topics, setTopics] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateTopic, setShowCreateTopic] = useState(false)
  const router = useRouter()
  const params = useParams()
  const moduleId = params.id as string

  useEffect(() => {
    const supabase = getSupabaseClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login")
        return
      }
      fetchModule()
      fetchTopics()
    })
  }, [moduleId, router])

  const fetchModule = async () => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("modules").select("*").eq("id", moduleId).single()

    if (!error && data) {
      setModule(data)
    }
  }

  const fetchTopics = async () => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("topics")
      .select("*")
      .eq("module_id", moduleId)
      .order("created_at", { ascending: false })

    if (!error && data) {
      setTopics(data)
    }
    setLoading(false)
  }

  const handleDeleteTopic = async (topicId: string) => {
    const supabase = getSupabaseClient()
    await supabase.from("topics").delete().eq("id", topicId)
    fetchTopics()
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
            Back to Modules
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">{module?.title}</h1>
            <p className="text-muted-foreground">{module?.description}</p>
          </div>
          <button
            onClick={() => setShowCreateTopic(true)}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            + New Topic
          </button>
        </div>

        {topics.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">No topics yet. Create your first one!</p>
            <button
              onClick={() => setShowCreateTopic(true)}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Topic
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topics.map((topic) => (
              <div
                key={topic.id}
                className="bg-card border border-border/30 rounded-xl overflow-hidden hover:border-primary/50 transition-all glow-effect group cursor-pointer"
              >
                {topic.image_url && (
                  <div className="w-full h-32 bg-background/50 relative">
                    <img
                      src={topic.image_url || "/placeholder.svg"}
                      alt={topic.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <Link href={`/topic/${topic.id}`} className="p-6 block hover:bg-background/50 transition-colors">
                  <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
                    {topic.title}
                  </h2>
                  <p className="text-sm text-muted-foreground">{topic.description || "No description"}</p>
                </Link>
                <button
                  onClick={(e) => {
                    e.preventDefault()
                    handleDeleteTopic(topic.id)
                  }}
                  className="px-6 py-2 text-muted-foreground hover:text-destructive transition-colors text-sm w-full border-t border-border/30 hover:bg-destructive/10"
                >
                  Delete Topic
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      <CreateTopicModal
        moduleId={moduleId}
        isOpen={showCreateTopic}
        onClose={() => setShowCreateTopic(false)}
        onCreated={fetchTopics}
      />
    </div>
  )
}
