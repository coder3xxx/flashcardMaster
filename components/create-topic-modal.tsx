"use client"

import type React from "react"

import { useState } from "react"
import { getSupabaseClient } from "@/lib/supabase/client"

interface CreateTopicModalProps {
  moduleId: string
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
}

export default function CreateTopicModal({ moduleId, isOpen, onClose, onCreated }: CreateTopicModalProps) {
  const [title, setTitle] = useState("")
  const [topicImage, setTopicImage] = useState<File | null>(null)
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)
  const [imagePreview, setImagePreview] = useState<string>("")

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setTopicImage(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setLoading(true)
    const supabase = getSupabaseClient()

    try {
      let imageUrl = null

      // Upload image if provided
      if (topicImage) {
        const fileName = `topic-${Date.now()}-${topicImage.name}`
        const { error: uploadError, data } = await supabase.storage.from("flashcards").upload(fileName, topicImage)

        if (uploadError) throw uploadError
        imageUrl = data?.path
      }

      // Get max order_index for this module
      const { data: existingTopics } = await supabase
        .from("topics")
        .select("order_index")
        .eq("module_id", moduleId)
        .order("order_index", { ascending: false })
        .limit(1)

      const maxOrderIndex = existingTopics && existingTopics.length > 0 ? existingTopics[0].order_index : -1
      const newOrderIndex = maxOrderIndex + 1

      // Create topic
      const { error: insertError } = await supabase.from("topics").insert([
        {
          module_id: moduleId,
          title,
          description: description || null,
          image_url: imageUrl,
          order_index: newOrderIndex,
        },
      ])

      if (insertError) throw insertError

      setTitle("")
      setDescription("")
      setTopicImage(null)
      setImagePreview("")
      onClose()
      onCreated()
    } catch (error) {
      console.error("Error creating topic:", error)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div 
        className="border border-white/20 rounded-xl p-6 w-full max-w-md backdrop-blur-sm"
        style={{
          background: "linear-gradient(135deg, rgba(196, 181, 253, 0.2) 0%, rgba(251, 207, 232, 0.2) 100%)",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
        }}
      >
        <h2 className="text-2xl font-bold mb-4">Create New Topic</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Topic Title *</label>
            <input
              type="text"
              placeholder="Enter topic title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Topic Image (Optional)</label>
            {imagePreview && (
              <div className="mb-3">
                <img
                  src={imagePreview || "/placeholder.svg"}
                  alt="Preview"
                  className="w-full h-32 object-cover rounded-lg border border-white/20"
                />
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full bg-background border border-border/50 rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description (Optional)</label>
            <textarea
              placeholder="Enter description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 resize-none backdrop-blur-sm"
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Topic"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-white/20 rounded-lg font-semibold hover:bg-white/10 transition-colors backdrop-blur-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
