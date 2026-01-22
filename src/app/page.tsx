"use client";

import { useAppState } from "@/contexts/AppStateContext";
import { usePlayback } from "@/hooks/usePlayback";
import { TextInput } from "@/components/TextInput";
import { ReaderDisplay } from "@/components/ReaderDisplay";
import { ThumbZone } from "@/components/ThumbZone";
import { ContextOverlay } from "@/components/ContextOverlay";
import { ProgressBar } from "@/components/ProgressBar";

export default function Home() {
  const { state } = useAppState();
  const { text } = state;
  const hasText = text.tokens.length > 0;

  // Initialize playback hook (manages RSVP loop)
  usePlayback();

  return (
    <main className="min-h-screen bg-black flex flex-col overflow-hidden">
      {/* Top ~65%: Reading area */}
      <div className="flex-1 flex items-center justify-center relative" style={{ height: "65vh" }}>
        {hasText ? (
          <>
            <ReaderDisplay />
            <ContextOverlay />
          </>
        ) : (
          <div className="w-full max-w-md px-4">
            <TextInput />
          </div>
        )}
      </div>

      {/* Bottom ~35%: Thumb control band */}
      {hasText && (
        <div className="relative" style={{ height: "35vh" }}>
          <ThumbZone />
        </div>
      )}

      {/* Progress bar at bottom */}
      {hasText && <ProgressBar />}
    </main>
  );
}
