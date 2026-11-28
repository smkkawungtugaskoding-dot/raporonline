import { useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

interface CaptchaBoxProps {
  code: string;
  onRefresh: () => void;
}

export function generateCaptchaCode(length = 5): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function CaptchaBox({ code, onRefresh }: CaptchaBoxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Soft background gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#EEF6F5');
    grad.addColorStop(1, '#E8EEF5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle interference lines
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(15, 118, 110, 0.22)' : 'rgba(51, 65, 85, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }

    // Characters
    ctx.textBaseline = 'middle';
    const step = w / (code.length + 1);
    for (let i = 0; i < code.length; i++) {
      const char = code[i];
      ctx.save();
      const x = step * (i + 0.85);
      const y = h / 2 + (Math.random() * 6 - 3);
      const angle = (Math.random() - 0.5) * 0.35;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillStyle = i % 2 === 0 ? '#0F766E' : '#1E293B';
      ctx.fillText(char, -7, 0);
      ctx.restore();
    }
  }, [code]);

  return (
    <div className="flex items-center gap-2">
      <canvas
        ref={canvasRef}
        width={156}
        height={44}
        className="rounded-lg border border-slate-200 bg-slate-50 shrink-0"
        aria-label="Kode Captcha Keamanan"
      />
      <button
        type="button"
        onClick={onRefresh}
        title="Muat ulang captcha"
        className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors shrink-0"
      >
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );
}
