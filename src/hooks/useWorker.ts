/**
 * React hook for Web Worker integration
 * Handles worker initialization, communication, and cleanup
 * 
 * IMPORTANT: This hook must be used in client components only (use 'use client' directive)
 * Web Workers require browser APIs and cannot run in server components
 */

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type {
  TokenizeMessage,
  TokenizeResult,
  ErrorMessage,
} from "@/worker/tokenizer.worker";

export interface UseWorkerResult {
  isLoading: boolean;
  error: string | null;
  tokenize: (text: string) => void;
  result: TokenizeResult | null;
}

/**
 * Hook to use the tokenizer Web Worker
 * @returns Object with loading state, error, tokenize function, and result
 */
export function useWorker(): UseWorkerResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TokenizeResult | null>(null);
  const workerRef = useRef<Worker | null>(null);

  // Initialize worker on mount (client-side only)
  useEffect(() => {
    // Only create worker in browser environment
    if (typeof window === "undefined") {
      return;
    }

    try {
      // Create worker using Next.js App Router pattern with import.meta.url
      // This allows webpack to properly bundle the worker file
      const worker = new Worker(
        new URL("../worker/tokenizer.worker.ts", import.meta.url),
        { type: "module" }
      );

      worker.onmessage = (event: MessageEvent<TokenizeResult | ErrorMessage>) => {
        const message = event.data;

        if (message.type === "tokenize-result") {
          setResult(message);
          setIsLoading(false);
          setError(null);
        } else if (message.type === "error") {
          setError(message.error);
          setIsLoading(false);
          setResult(null);
        }
      };

      worker.onerror = (event) => {
        setError(event.message || "Worker error occurred");
        setIsLoading(false);
        setResult(null);
      };

      workerRef.current = worker;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to create worker";
      setError(errorMessage);
      setIsLoading(false);
    }

    // Cleanup worker on unmount
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  // Tokenize function
  const tokenize = useCallback(
    (text: string) => {
      if (!workerRef.current) {
        setError("Worker not initialized");
        return;
      }

      setIsLoading(true);
      setError(null);
      setResult(null);

      const message: TokenizeMessage = {
        type: "tokenize",
        text,
      };

      workerRef.current.postMessage(message);
    },
    []
  );

  return {
    isLoading,
    error,
    tokenize,
    result,
  };
}
