import React, { useState } from 'react';
import { Check, Copy, Mic, Share2 } from 'lucide-react';
import type { ShopStory } from '../shared/types';

interface StoriesBroadcastViewProps {
  stories: ShopStory[];
  onTogglePublish: (storyId: string) => Promise<void>;
  onTriggerVoiceStory: (prompt: string) => void;
}

export function StoriesBroadcastView({
  stories,
  onTogglePublish,
  onTriggerVoiceStory,
}: StoriesBroadcastViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (story: ShopStory) => {
    try {
      await navigator.clipboard.writeText(`${story.title}\n\n${story.curatedMessage}`);
      setCopiedId(story.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-emerald-700">
            Voice-to-Community Extension
          </div>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            Spoken Shop Stories & Vernacular Broadcasts
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Shopkeepers speak fresh mandi arrivals, festival combos, or customer appreciation notes
            naturally at the counter. DukaanVaani curates them into ready-to-share Hinglish,
            Tanglish, Marathi, or Kannada WhatsApp broadcasts for regular neighborhood buyers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onTriggerVoiceStory(
                'Aaj ka WhatsApp status bana do Hinglish mein ki fresh Alphonso mangoes aur Amul butter subah aa gaya hai, 20 minute home delivery free hai.'
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            Capture New Offer by Voice
          </button>
        </div>
      </div>

      {/* Stories Grid */}
      {stories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Share2 className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800">No broadcasts curated yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Speak any daily deal or store update in the Live Counter to generate a shareable card.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {stories.map((story) => (
            <article
              key={story.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {story.language} ·{' '}
                    {story.channel === 'whatsapp_status'
                      ? 'WhatsApp Status'
                      : 'Neighborhood Broadcast'}{' '}
                    · ~{story.estimatedReach} local reach
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    {story.timestamp}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-slate-900">{story.title}</h3>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {story.curatedMessage}
                </div>

                <div className="text-xs text-slate-500">
                  Spoken input: &ldquo;{story.spokenSummary}&rdquo;
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onTogglePublish(story.id)}
                  className={`text-xs font-medium cursor-pointer ${
                    story.published ? 'text-emerald-700 hover:text-emerald-800' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {story.published ? 'Published to Counter Broadcast · Pause' : 'Draft · Publish Now'}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy(story)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === story.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied for WhatsApp
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy WhatsApp Card
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
