'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Copy, Download, RefreshCw, Check, Sparkles } from 'lucide-react'

// Theme colors — Sunset design system
const THEME_VARS = {
  '--background': '30 40% 98%',
  '--foreground': '20 40% 10%',
  '--card': '30 40% 96%',
  '--card-foreground': '20 40% 10%',
  '--popover': '30 40% 96%',
  '--popover-foreground': '20 40% 10%',
  '--primary': '24 95% 53%',
  '--primary-foreground': '30 40% 98%',
  '--secondary': '30 35% 92%',
  '--secondary-foreground': '20 40% 10%',
  '--muted': '30 30% 90%',
  '--muted-foreground': '20 20% 40%',
  '--accent': '12 80% 50%',
  '--accent-foreground': '30 40% 98%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '30 40% 98%',
  '--border': '30 35% 88%',
  '--input': '30 30% 80%',
  '--ring': '24 95% 53%',
  '--radius': '0.875rem',
} as React.CSSProperties

const AGENT_ID = '698bf771b9de56aec2b46d70'

const TONES = ['Professional', 'Casual', 'Inspirational', 'Educational']

interface GeneratedPost {
  post_text: string
  tone_used: string
  character_count: number
  hashtags: string[]
  image_description: string
}

export default function Home() {
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Professional')
  const [audience, setAudience] = useState('')
  const [loading, setLoading] = useState(false)
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null)
  const [generatedImage, setGeneratedImage] = useState<string | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleGenerate = async () => {
    if (!topic.trim()) return

    setLoading(true)
    setCopySuccess(false)
    setImageError(false)

    try {
      const message = `Generate a LinkedIn post about: ${topic}\nTone: ${tone}${audience ? `\nTarget Audience: ${audience}` : ''}`
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response) {
        // Parse the response - the result contains the JSON string
        let postData: GeneratedPost | null = null

        try {
          // Try parsing result.response.result directly if it's a string
          if (typeof result.response.result === 'string') {
            postData = JSON.parse(result.response.result)
          } else if (result.response.result && typeof result.response.result === 'object') {
            postData = result.response.result as GeneratedPost
          }
        } catch (parseError) {
          console.error('Parse error:', parseError)
          // Fallback: extract from raw response if available
          if (result.response.message) {
            try {
              postData = JSON.parse(result.response.message)
            } catch (e) {
              console.error('Fallback parse failed:', e)
            }
          }
        }

        if (postData) {
          setGeneratedPost(postData)

          // Extract image from module_outputs (TOP LEVEL - not inside response)
          const files = Array.isArray(result.module_outputs?.artifact_files)
            ? result.module_outputs.artifact_files
            : []
          const imageUrl = files[0]?.file_url ?? ''
          setGeneratedImage(imageUrl)
        }
      }
    } catch (error) {
      console.error('Generation error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!generatedPost) return

    try {
      await navigator.clipboard.writeText(generatedPost.post_text)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (error) {
      console.error('Copy failed:', error)
    }
  }

  const handleDownloadImage = () => {
    if (!generatedImage) return

    const link = document.createElement('a')
    link.href = generatedImage
    link.download = 'linkedin-post-image.png'
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleRegenerate = () => {
    handleGenerate()
  }

  const topicCharCount = topic.length

  return (
    <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-[hsl(30,50%,97%)] via-[hsl(20,45%,95%)] to-[hsl(40,40%,96%)] text-foreground">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Sparkles className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-semibold tracking-tight text-foreground">
              LinkedIn Post Generator
            </h1>
          </div>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Create engaging LinkedIn posts with AI-generated visuals in seconds
          </p>
        </div>

        {/* Input Card Section */}
        <Card className="mb-8 border-border bg-card/75 backdrop-blur-[16px] shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold tracking-tight">Create Your Post</CardTitle>
            <CardDescription className="text-muted-foreground leading-relaxed">
              Enter your topic, select a tone, and let AI craft the perfect post
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Topic Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Topic or Idea
              </label>
              <Textarea
                value={topic}
                onChange={(e) => {
                  if (e.target.value.length <= 500) {
                    setTopic(e.target.value)
                  }
                }}
                placeholder="What do you want to share? (e.g., AI transforming daily workflows, leadership lessons, industry insights)"
                className="min-h-[120px] resize-none bg-background border-input focus:ring-primary"
                maxLength={500}
              />
              <div className="flex justify-end">
                <span className={`text-xs ${topicCharCount > 450 ? 'text-accent' : 'text-muted-foreground'}`}>
                  {topicCharCount}/500
                </span>
              </div>
            </div>

            {/* Tone Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Tone
              </label>
              <div className="flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className={`px-4 py-2 rounded-[0.875rem] font-medium text-sm transition-all duration-300 ${
                      tone === t
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'bg-secondary text-secondary-foreground hover:bg-muted'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Audience Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Target Audience <span className="text-muted-foreground font-normal">(Optional)</span>
              </label>
              <Input
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g., Tech professionals, Entrepreneurs, Marketing leaders"
                className="bg-background border-input focus:ring-primary"
              />
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={!topic.trim() || loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-300 py-6 text-lg font-semibold rounded-[0.875rem]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Generating Your Post...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  Generate Post
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Preview Section */}
        {generatedPost && (
          <div className="space-y-6">
            {/* Split Layout: Text (Left) | Image (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Post Text Preview */}
              <Card className="border-border bg-card/75 backdrop-blur-[16px] shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-semibold tracking-tight">Post Content</CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      {generatedPost.character_count} characters
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Post Text */}
                  <div className="bg-background/50 border border-border rounded-[0.875rem] p-4 min-h-[300px]">
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {generatedPost.post_text}
                    </div>
                  </div>

                  {/* Hashtags */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Hashtags
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(generatedPost.hashtags) && generatedPost.hashtags.map((tag, i) => (
                        <Badge key={i} variant="outline" className="bg-secondary/50 text-secondary-foreground border-border">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Tone Badge */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Tone:</span>
                    <Badge className="bg-accent/20 text-accent border-accent/30">
                      {generatedPost.tone_used}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Image Preview */}
              <Card className="border-border bg-card/75 backdrop-blur-[16px] shadow-lg">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold tracking-tight">AI-Generated Visual</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image Display */}
                  {generatedImage && !imageError ? (
                    <div className="rounded-[0.875rem] overflow-hidden border border-border bg-background/50">
                      <img
                        src={generatedImage}
                        alt={generatedPost.image_description || 'Generated LinkedIn post image'}
                        className="w-full h-auto object-contain max-h-[400px]"
                        onError={() => setImageError(true)}
                      />
                    </div>
                  ) : generatedImage && imageError ? (
                    <div className="rounded-[0.875rem] border border-border bg-background/50 p-8 text-center min-h-[300px] flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">Image failed to load</p>
                    </div>
                  ) : (
                    <div className="rounded-[0.875rem] border border-border bg-background/50 p-8 text-center min-h-[300px] flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">No image generated</p>
                    </div>
                  )}

                  {/* Image Description */}
                  {generatedPost.image_description && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Image Description
                      </label>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {generatedPost.image_description}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Action Bar */}
            <Card className="border-border bg-card/75 backdrop-blur-[16px] shadow-lg">
              <CardContent className="pt-6">
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    className="flex-1 min-w-[160px] border-border hover:bg-secondary rounded-[0.875rem] transition-all duration-300"
                  >
                    {copySuccess ? (
                      <>
                        <Check className="mr-2 h-4 w-4 text-green-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy Post Text
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={handleDownloadImage}
                    disabled={!generatedImage}
                    variant="outline"
                    className="flex-1 min-w-[160px] border-border hover:bg-secondary rounded-[0.875rem] transition-all duration-300"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Image
                  </Button>

                  <Button
                    onClick={handleRegenerate}
                    disabled={loading}
                    variant="outline"
                    className="flex-1 min-w-[160px] border-border hover:bg-secondary rounded-[0.875rem] transition-all duration-300"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Regenerating...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Regenerate
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Empty State - Show when no post generated yet */}
        {!generatedPost && !loading && (
          <Card className="border-border bg-card/75 backdrop-blur-[16px] shadow-lg">
            <CardContent className="py-16 text-center">
              <Sparkles className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2 text-foreground">Ready to Create</h3>
              <p className="text-muted-foreground leading-relaxed max-w-md mx-auto">
                Enter your topic above and click "Generate Post" to create a professional LinkedIn post with an AI-generated image
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
