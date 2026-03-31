"use client";

import React, { useState, useRef, useEffect } from "react";
import { Volume2, RotateCcw, Play, Pause } from "lucide-react";

type Scene = {
  scene_number?: number;
  background?: string;
  setting?: string;
  character_action?: string;
  dialogue?: string;
  animation_type?: string;
  emotion?: string;
  animation_lottie?: any;
};

const emotionColors: Record<string, string> = {
  calm: "from-blue-500 to-cyan-400",
  excited: "from-yellow-400 to-red-500",
  slow: "from-violet-500 to-indigo-400",
  sad: "from-gray-500 to-blue-700",
  enthusiastic: "from-pink-500 to-orange-400",
  neutral: "from-slate-500 to-slate-400",
};

const emotionEmojis: Record<string, string> = {
  calm: "😌",
  excited: "🤩",
  slow: "🤔",
  sad: "😢",
  enthusiastic: "🎉",
  neutral: "😐",
};

export default function SceneRenderer({
  scene,
  audioUrl,
  onExplainAgain,
  isPlaying = false,
}: {
  scene: Scene;
  audioUrl?: string;
  onExplainAgain?: () => void;
  isPlaying?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mouthOpen, setMouthOpen] = useState(false);

  const emotion = scene.emotion || "neutral";
  const emotionColor = emotionColors[emotion] || emotionColors.neutral;
  const emotionEmoji = emotionEmojis[emotion] || emotionEmojis.neutral;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    const toggleMouth = () => {
      setMouthOpen((prev) => !prev);
    };

    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("play", () => setPlaying(true));
    audio.addEventListener("pause", () => setPlaying(false));
    audio.addEventListener("ended", () => setPlaying(false));

    // Animate mouth during playback
    const mouthInterval = setInterval(() => {
      if (audio.paused === false) {
        toggleMouth();
      }
    }, 200);

    return () => {
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("play", () => setPlaying(true));
      audio.removeEventListener("pause", () => setPlaying(false));
      clearInterval(mouthInterval);
    };
  }, []);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play();
    }
  }, [isPlaying]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#1e293b");
    gradient.addColorStop(1, "#0f172a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Draw animated character with emotion
    drawAnimatedCharacter(ctx, width, height, emotion, mouthOpen);
  }, [emotion, mouthOpen]);

  const drawAnimatedCharacter = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    emotion: string,
    mouthOpen: boolean
  ) => {
    const centerX = width / 2;
    const centerY = height / 2;

    // Character head
    ctx.fillStyle = "#fdbf6e";
    ctx.beginPath();
    ctx.arc(centerX, centerY - 20, 40, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(centerX - 15, centerY - 30, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 15, centerY - 30, 6, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (mouthOpen) {
      ctx.arc(centerX, centerY + 10, 8, 0, Math.PI);
    } else {
      ctx.moveTo(centerX - 8, centerY + 10);
      ctx.lineTo(centerX + 8, centerY + 10);
    }
    ctx.stroke();

    // Emotion indicator
    ctx.font = "20px Arial";
    ctx.fillText(emotionEmoji, centerX - 10, centerY + 50);
  };

  return (
    <div className="w-full space-y-6">
      {/* Canvas Animation */}
      <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl p-6">
        <canvas
          ref={canvasRef}
          width={400}
          height={300}
          className="w-full rounded-lg border-2 border-slate-700"
        />
      </div>

      {/* Scene Information */}
      <div className="space-y-4">
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase mb-2">
            Scene #{scene.scene_number}
          </p>
          <p className="text-lg font-semibold text-slate-200">
            {scene.background || scene.setting}
          </p>
        </div>

        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
          <p className="text-slate-300 italic">{scene.dialogue}</p>
        </div>

        {/* Audio Player */}
        {audioUrl && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (audioRef.current) {
                    if (audioRef.current.paused) {
                      audioRef.current.play();
                    } else {
                      audioRef.current.pause();
                    }
                  }
                }}
                className="p-2 bg-blue-600 hover:bg-blue-500 rounded-full transition"
              >
                {playing ? (
                  <Pause className="w-5 h-5 text-white" />
                ) : (
                  <Play className="w-5 h-5 text-white" />
                )}
              </button>

              <div className="flex-1 bg-slate-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
            <audio
              ref={audioRef}
              src={audioUrl}
              className="hidden"
              crossOrigin="anonymous"
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          {onExplainAgain && (
            <button
              onClick={onExplainAgain}
              className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm font-semibold transition"
            >
              <RotateCcw className="w-4 h-4" />
              Explain Again
            </button>
          )}
          {audioUrl && (
            <button
              onClick={() => {
                if (audioRef.current) {
                  audioRef.current.currentTime = 0;
                  audioRef.current.play();
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-semibold text-white transition"
            >
              <Volume2 className="w-4 h-4" />
              Replay Audio
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
