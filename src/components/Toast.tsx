/**
 * Toast Component
 * Displays temporary notification messages
 * 
 * Features:
 * - Auto-dismisses after specified duration
 * - Subtle animation
 * - Positioned at top-center
 */

"use client";

import { useEffect, useState } from "react";

interface ToastProps {
  message: string;
  duration?: number; // milliseconds
  onDismiss?: () => void;
}

export function Toast({ message, duration = 3000, onDismiss }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => {
        onDismiss?.();
      }, 150); // Wait for fade-out animation
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 bg-gray-800 text-gray-100 rounded-lg shadow-lg border border-gray-700 transition-opacity duration-150 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
      role="alert"
      aria-live="polite"
    >
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
