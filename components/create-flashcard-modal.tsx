"use client"

import type React from "react"

import { useState, useRef } from "react"
import { getSupabaseClient } from "@/lib/supabase/client"

interface CreateFlashcardModalProps {
  topicId: string
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
}

export default function CreateFlashcardModal({ topicId, isOpen, onClose, onCreated }: CreateFlashcardModalProps) {
  const [frontText, setFrontText] = useState("")
  const [frontImage, setFrontImage] = useState<File | null>(null)
  const [frontImagePreview, setFrontImagePreview] = useState<string>("")

  const [backText, setBackText] = useState("")
  const [backMedia, setBackMedia] = useState<File | null>(null)
  const [backMediaType, setBackMediaType] = useState<"text" | "image" | "audio" | "video">("text")
  const [backMediaPreview, setBackMediaPreview] = useState<string>("")

  const [recordingAudio, setRecordingAudio] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)

  const [loading, setLoading] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  const handleFrontImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFrontImage(file)
      const reader = new FileReader()
      reader.onloadend = () => setFrontImagePreview(reader.result as string)
      reader.readAsDataURL(file)
    }
  }

  const handleBackMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setBackMedia(file)
      const reader = new FileReader()
      reader.onloadend = () => setBackMediaPreview(reader.result as string)
      reader.readAsDataURL(file)
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []

      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" })
        setRecordedBlob(blob)
        setBackMediaType("audio")
        if (audioRef.current) {
          audioRef.current.src = URL.createObjectURL(blob)
        }
      }

      recorder.start()
      setMediaRecorder(recorder)
      setRecordingAudio(true)
    } catch (error) {
      console.error("Error accessing microphone:", error)
    }
  }

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop()
      mediaRecorder.stream.getTracks().forEach((track) => track.stop())
      setRecordingAudio(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!frontText.trim() || !backText.trim()) return

    setLoading(true)
    const supabase = getSupabaseClient()

    try {
      let frontImageUrl = null
      let backMediaUrl = null

      // Upload front image if provided
      if (frontImage) {
        const fileName = `front-${Date.now()}-${frontImage.name}`
        const { error: uploadError, data } = await supabase.storage.from("flashcards").upload(fileName, frontImage)
        if (uploadError) throw uploadError
        frontImageUrl = data?.path
      }

      // Upload back media if provided
      if (backMedia) {
        const extension = backMediaType === "audio" ? "webm" : backMedia.name.split(".").pop()
        const fileName = `back-${backMediaType}-${Date.now()}.${extension}`
        const { error: uploadError, data } = await supabase.storage.from("flashcards").upload(fileName, backMedia)
        if (uploadError) throw uploadError
        backMediaUrl = data?.path
      } else if (recordedBlob) {
        const fileName = `back-audio-${Date.now()}.webm`
        const { error: uploadError, data } = await supabase.storage.from("flashcards").upload(fileName, recordedBlob)
        if (uploadError) throw uploadError
        backMediaUrl = data?.path
      }

      // Get max order_index for this topic
      const { data: existingCards } = await supabase
        .from("cards")
        .select("order_index")
        .eq("topic_id", topicId)
        .order("order_index", { ascending: false })
        .limit(1)

      const maxOrderIndex = existingCards && existingCards.length > 0 ? existingCards[0].order_index : -1
      const newOrderIndex = maxOrderIndex + 1

      // Create flashcard
      const { error: insertError } = await supabase.from("cards").insert([
        {
          topic_id: topicId,
          front: frontText,
          front_image_url: frontImageUrl,
          front_type: frontImage ? "image" : "text",
          back: backText,
          back_type: backMediaType,
          back_image_url: backMediaType === "image" ? backMediaUrl : null,
          back_audio_url: backMediaType === "audio" ? backMediaUrl : null,
          back_video_url: backMediaType === "video" ? backMediaUrl : null,
          order_index: newOrderIndex,
        },
      ])

      if (insertError) throw insertError

      // Reset form
      setFrontText("")
      setFrontImage(null)
      setFrontImagePreview("")
      setBackText("")
      setBackMedia(null)
      setBackMediaType("text")
      setBackMediaPreview("")
      setRecordedBlob(null)
      onClose()
      onCreated()
    } catch (error) {
      console.error("Error creating flashcard:", error)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div 
        className="border border-white/20 rounded-xl p-6 w-full max-w-2xl my-8 backdrop-blur-sm"
        style={{
          background: "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(196, 181, 253, 0.2) 100%)",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
        }}
      >
        <h2 className="text-2xl font-bold mb-4">Create New Flashcard</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Front Side */}
          <div className="border-b border-white/20 pb-6">
            <h3 className="text-lg font-semibold mb-4">Front Side</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Question / Prompt *</label>
                <input
                  type="text"
                  placeholder="Enter question or prompt"
                  value={frontText}
                  onChange={(e) => setFrontText(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Front Image (Optional)</label>
                {frontImagePreview && (
                  <div className="mb-3">
                    <img
                      src={frontImagePreview || "/placeholder.svg"}
                      alt="Front preview"
                      className="w-full h-32 object-cover rounded-lg border border-white/20"
                    />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFrontImageChange}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
                />
              </div>
            </div>
          </div>

          {/* Back Side */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Back Side (Answer)</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Answer Text *</label>
                <textarea
                  placeholder="Enter answer"
                  value={backText}
                  onChange={(e) => setBackText(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 resize-none backdrop-blur-sm"
                  rows={3}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Add Media (Optional)</label>
                <div className="flex gap-2 mb-4 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setBackMediaType("text")}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      backMediaType === "text"
                        ? "bg-primary text-primary-foreground"
                        : "border border-white/20 hover:bg-white/10 backdrop-blur-sm"
                    }`}
                  >
                    Text Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackMediaType("image")}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      backMediaType === "image"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border hover:bg-card"
                    }`}
                  >
                    Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackMediaType("audio")}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      backMediaType === "audio"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border hover:bg-card"
                    }`}
                  >
                    Audio
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackMediaType("video")}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      backMediaType === "video"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border hover:bg-card"
                    }`}
                  >
                    Video
                  </button>
                </div>

                {backMediaType !== "text" && (
                  <div className="space-y-3">
                    {backMediaType === "audio" && (
                      <>
                        <div className="flex gap-2">
                          {!recordingAudio ? (
                            <button
                              type="button"
                              onClick={startRecording}
                              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                            >
                              Record Audio
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={stopRecording}
                              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors animate-pulse"
                            >
                              Stop Recording
                            </button>
                          )}
                        </div>
                        {recordedBlob && audioRef.current?.src && (
                          <audio
                            ref={audioRef}
                            controls
                            className="w-full bg-white/10 border border-white/20 rounded-lg backdrop-blur-sm"
                          />
                        )}
                        <div className="text-sm text-muted-foreground">Or upload an audio file:</div>
                      </>
                    )}

                    <input
                      type="file"
                      accept={backMediaType === "image" ? "image/*" : backMediaType === "audio" ? "audio/*" : "video/*"}
                      onChange={handleBackMediaChange}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
                    />

                    {backMediaPreview && (
                      <div className="mt-3">
                        {backMediaType === "image" && (
                          <img
                            src={backMediaPreview || "/placeholder.svg"}
                            alt="Back media preview"
                            className="w-full h-32 object-cover rounded-lg border border-white/20"
                          />
                        )}
                        {backMediaType === "audio" && (
                          <audio
                            src={backMediaPreview}
                            controls
                            className="w-full bg-white/10 border border-white/20 rounded-lg backdrop-blur-sm"
                          />
                        )}
                        {backMediaType === "video" && (
                          <video
                            src={backMediaPreview}
                            controls
                            className="w-full h-48 object-cover rounded-lg border border-white/20"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Flashcard"}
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
