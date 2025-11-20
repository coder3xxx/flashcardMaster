"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import Link from "next/link"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"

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
      .order("order_index", { ascending: true })

    if (!error && data) {
      setModules(data)
    }
    setLoading(false)
  }

  const handleCreateModule = async () => {
    if (!newModuleTitle.trim() || !user) return

    const supabase = getSupabaseClient()

    // Get max order_index for this user
    const { data: existingModules } = await supabase
      .from("modules")
      .select("order_index")
      .eq("user_id", user.id)
      .order("order_index", { ascending: false })
      .limit(1)

    const maxOrderIndex = existingModules && existingModules.length > 0 ? existingModules[0].order_index : -1
    const newOrderIndex = maxOrderIndex + 1

    const { data, error } = await supabase.from("modules").insert([
      {
        user_id: user.id,
        title: newModuleTitle,
        description: newModuleDesc,
        order_index: newOrderIndex,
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

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id && user) {
      const oldIndex = modules.findIndex((module) => module.id === active.id)
      const newIndex = modules.findIndex((module) => module.id === over.id)

      const newModules = arrayMove(modules, oldIndex, newIndex)
      setModules(newModules)

      // Update order_index in database
      const supabase = getSupabaseClient()
      const updates = newModules.map((module, index) => ({
        id: module.id,
        order_index: index,
      }))

      // Batch update all modules
      for (const update of updates) {
        await supabase.from("modules").update({ order_index: update.order_index }).eq("id", update.id)
      }
    }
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
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={modules.map((module) => module.id)} strategy={verticalListSortingStrategy}>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map((module) => (
                  <SortableModule
                    key={module.id}
                    module={module}
                    onDelete={() => handleDeleteModule(module.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </main>
    </div>
  )
}

function SortableModule({ module, onDelete }: { module: any; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: module.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-card border border-border/30 rounded-xl p-6 hover:border-primary/50 transition-all glow-effect group relative"
    >
      <button
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 z-10 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors bg-card/80 backdrop-blur-sm rounded p-1"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <Link href={`/module/${module.id}`} className="cursor-pointer block pr-8">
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
              onDelete()
            }}
            className="text-muted-foreground hover:text-destructive transition-colors text-sm"
          >
            Delete
          </button>
        </div>
      </Link>
    </div>
  )
}
