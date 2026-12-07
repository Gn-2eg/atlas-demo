import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { cn } from './ui';
import { fmtDuration } from '@/lib/format';
import { assetUrl } from '@/lib/standalone';

export default function VideoPlayer({
  src, watermark, startAt = 0, onProgress, onEnded, className,
}: {
  src: string; watermark?: string; startAt?: number; onProgress?: (sec: number, duration: number) => void; onEnded?: () => void; className?: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(startAt);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const lastSaved = useRef(0);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onLoaded = () => {
      setDuration(v.duration || 0);
      setReady(true);
      if (startAt > 1 && startAt < (v.duration || 0) - 5) v.currentTime = startAt;
    };
    const onTime = () => {
      setTime(v.currentTime);
      if (onProgress && v.currentTime - lastSaved.current > 8) {
        lastSaved.current = v.currentTime;
        onProgress(v.currentTime, v.duration || 0);
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => { setPlaying(false); if (onProgress) onProgress(v.currentTime, v.duration || 0); };
    const onEnd = () => { setPlaying(false); if (onProgress) onProgress(v.duration || 0, v.duration || 0); onEnded?.(); };
    const onError = () => setFailed(true);
    v.addEventListener('loadedmetadata', onLoaded);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('ended', onEnd);
    v.addEventListener('error', onError);
    return () => {
      v.removeEventListener('loadedmetadata', onLoaded);
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('ended', onEnd);
      v.removeEventListener('error', onError);
      if (onProgress && v.currentTime > 0) onProgress(v.currentTime, v.duration || 0);
    };
    // مقصود: إعادة التهيئة عند تغيّر مصدر الفيديو فقط
  }, [src]);

  const toggle = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setFailed(true));
    else v.pause();
  }, []);

  const seek = (pct: number) => {
    const v = ref.current;
    if (!v || !v.duration) return;
    v.currentTime = (pct / 100) * v.duration;
    setTime(v.currentTime);
  };

  const changeRate = (r: number) => {
    setRate(r);
    if (ref.current) ref.current.playbackRate = r;
  };

  const pct = duration ? (time / duration) * 100 : 0;

  return (
    <div className={cn('group relative overflow-hidden rounded-xl2 border border-line bg-navy-deep', className)}>
      <div className="relative aspect-video w-full">
        <video ref={ref} src={assetUrl(src)} className="h-full w-full bg-black object-contain" playsInline preload="metadata" muted={muted} onClick={toggle} />
        {watermark && (
          <div className="pointer-events-none absolute inset-0 select-none">
            <span className="absolute end-4 top-4 rounded bg-black/35 px-2 py-1 text-[10px] font-semibold tracking-wide text-white/70">{watermark}</span>
            <span className="absolute bottom-24 start-6 text-[11px] font-semibold text-white/20">{watermark}</span>
          </div>
        )}
        {!playing && ready && !failed && (
          <button onClick={toggle} className="absolute inset-0 grid place-items-center bg-navy-deep/25" aria-label="تشغيل">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-gold text-navy-deep shadow-lg transition-transform hover:scale-105">
              <Icon name="play" className="ms-0.5 h-7 w-7" />
            </span>
          </button>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center bg-navy-deep/90 p-6 text-center">
            <div>
              <Icon name="warning" className="mx-auto h-7 w-7 text-gold" />
              <p className="mt-2 text-[13px] font-semibold text-white">تعذّر تشغيل الفيديو</p>
              <p className="mt-1 max-w-sm text-[11.5px] leading-6 text-white/60">تأكد من اتصال الإنترنت. الملف التجريبي موجود في مجلد /videos على الاستضافة.</p>
            </div>
          </div>
        )}
        {!ready && !failed && <div className="absolute inset-0 animate-pulse bg-navy" />}
      </div>

      <div className="space-y-2 bg-navy-deep px-3 py-2.5 text-white">
        <input
          type="range" min={0} max={100} step={0.1} value={pct} onChange={(e) => seek(Number(e.target.value))}
          className="h-1 w-full cursor-pointer appearance-none rounded bg-white/20 accent-gold" aria-label="شريط التقدم"
        />
        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <button onClick={toggle} className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 hover:bg-white/20" aria-label={playing ? 'إيقاف' : 'تشغيل'}>
            <Icon name={playing ? 'pause' : 'play'} className="h-4 w-4" />
          </button>
          <span className="tabular-nums text-white/70">{fmtDuration(time)} / {fmtDuration(duration)}</span>
          <div className="ms-auto flex items-center gap-1.5">
            <select value={rate} onChange={(e) => changeRate(Number(e.target.value))} aria-label="سرعة التشغيل"
              className="rounded-md border border-white/15 bg-white/10 px-1.5 py-1 text-[11px] text-white">
              {[0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => <option key={r} value={r} className="text-ink">{r}×</option>)}
            </select>
            <button onClick={() => setMuted((m) => !m)} className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 hover:bg-white/20" aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}>
              <Icon name={muted ? 'close' : 'video'} className="h-4 w-4" />
            </button>
            <button onClick={() => { const v = ref.current; if (v?.requestFullscreen) void v.requestFullscreen(); }} className="hidden h-8 items-center gap-1 rounded-lg bg-white/10 px-2 text-[11px] hover:bg-white/20 sm:flex">
              ملء الشاشة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
