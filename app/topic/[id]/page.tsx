"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import Link from "next/link"
import CreateFlashcardModal from "@/components/create-flashcard-modal"

export default function TopicPage() {
  const [topic, setTopic] = useState<any>(null)
  const [cards, setCards] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateCard, setShowCreateCard] = useState(false)
  const [flipped, setFlipped] = useState<Record<string, boolean>>({})
  const router = useRouter()
  const params = useParams()
  const topicId = params.id as string

  useEffect(() => {
    const supabase = getSupabaseClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login")
        return
      }
      fetchTopic()
      fetchCards()
    })
  }, [topicId, router])

  const fetchTopic = async () => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("topics").select("*").eq("id", topicId).single()

    if (!error && data) {
      setTopic(data)
    }
  }

  const fetchCards = async () => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("cards")
      .select("*")
      .eq("topic_id", topicId)
      .order("created_at", { ascending: false })

    if (!error && data) {
      setCards(data)
    }
    setLoading(false)
  }

  const handleDeleteCard = async (cardId: string) => {
    const supabase = getSupabaseClient()
    await supabase.from("cards").delete().eq("id", cardId)
    fetchCards()
  }

  const toggleFlip = (cardId: string) => {
    setFlipped((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }))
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
            Back
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">{topic?.title}</h1>
            {topic?.image_url && (
              <img
                src={topic.image_url || "/placeholder.svg"}
                alt={topic.title}
                className="w-full max-w-md h-32 object-cover rounded-lg mb-4"
              />
            )}
            <p className="text-muted-foreground">{topic?.description}</p>
          </div>
          <button
            onClick={() => setShowCreateCard(true)}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            + New Card
          </button>
        </div>

        {cards.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">No flashcards yet. Create your first one!</p>
            <button
              onClick={() => setShowCreateCard(true)}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Card
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map((card) => (
              <div key={card.id} className="space-y-4">
                {/* Flip Card */}
                <div
                  onClick={() => toggleFlip(card.id)}
                  className="h-64 bg-card border border-border/30 rounded-xl p-6 cursor-pointer hover:border-primary/50 transition-all glow-effect flex flex-col items-center justify-center text-center transform-gpu perspective"
                  style={{
                    transform: flipped[card.id] ? "rotateY(180deg)" : "rotateY(0deg)",
                    transition: "transform 0.6s",
                  }}
                >
                  {!flipped[card.id] ? (
                    <div className="space-y-4">
                      {card.front_image_url && (
                        <img
                          src={card.front_image_url || "/placeholder.svg"}
                          alt="Front"
                          className="w-full h-24 object-cover rounded-lg"
                        />
                      )}
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Question</p>
                        <p className="text-lg font-semibold">{card.front}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">Click to reveal answer</p>
                    </div>
                  ) : (
                    <div className="space-y-4 w-full">
                      {card.back_type === "image" && card.back_image_url && (
                        <img
                          src={card.back_image_url || "/placeholder.svg"}
                          alt="Answer"
                          className="w-full h-24 object-cover rounded-lg"
                        />
                      )}
                      {card.back_type === "audio" && card.back_audio_url && (
                        <audio src={card.back_audio_url} controls className="w-full" />
                      )}
                      {card.back_type === "video" && card.back_video_url && (
                        <video src={card.back_video_url} controls className="w-full h-24 rounded-lg" />
                      )}
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Answer</p>
                        <p className="text-base">{card.back}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Delete Button */}
                <button
                  onClick={() => handleDeleteCard(card.id)}
                  className="w-full px-4 py-2 text-muted-foreground hover:text-destructive transition-colors text-sm border border-border/30 rounded-lg hover:bg-destructive/10"
                >
                  Delete Card
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      <CreateFlashcardModal
        topicId={topicId}
        isOpen={showCreateCard}
        onClose={() => setShowCreateCard(false)}
        onCreated={fetchCards}
      />
    </div>
  )
}
