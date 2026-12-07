import { useId } from 'react';

export function LogoMark({ className = 'h-10 w-10', tone = 'auto' }: { className?: string; tone?: 'auto' | 'light' }) {
  const gold = 'rgb(var(--c-gold))';
  const ink = tone === 'light' ? '#F7F4ED' : 'rgb(var(--c-ink))';
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke={ink} strokeOpacity="0.85" strokeWidth="1.4" />
      <circle cx="24" cy="24" r="15.5" fill="none" stroke={gold} strokeWidth="1.2" strokeOpacity="0.9" />
      <path d="M24 3.5v41M4.5 24h39" stroke={ink} strokeOpacity="0.28" strokeWidth="0.9" />
      <path d="M24 8.5c6 4.2 9 9.6 9 15.5s-3 11.3-9 15.5c-6-4.2-9-9.6-9-15.5S18 12.7 24 8.5Z" fill="none" stroke={ink} strokeOpacity="0.35" strokeWidth="0.9" />
      <path d="M24 9.5 29 24l-5 14.5L19 24 24 9.5Z" fill={gold} fillOpacity="0.16" stroke={gold} strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="2.1" fill={gold} />
      <path d="M24 1.5v4M24 42.5v4M1.5 24h4M42.5 24h4" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className={compact ? 'h-8 w-8' : 'h-9 w-9'} tone={light ? 'light' : 'auto'} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[22px] font-bold ${light ? 'text-white' : 'text-ink'}`}>أطلس</span>
        <span className={`text-[9px] font-semibold tracking-[0.42em] ${light ? 'text-white/60' : 'text-muted'}`}>ATLAS</span>
      </span>
    </span>
  );
}

export function AtlasPlate({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 420 420" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`g${id}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#C9A05A" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#C9A05A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`l${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E4C68C" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#A8792E" stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <circle cx="210" cy="210" r="196" fill={`url(#g${id})`} />
      <circle cx="210" cy="210" r="150" fill="none" stroke="#F7F4ED" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="210" cy="210" r="150" fill="none" stroke="#E4C68C" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="2 7" />
      <circle cx="210" cy="210" r="112" fill="none" stroke="#F7F4ED" strokeOpacity="0.16" strokeWidth="1" />
      <ellipse cx="210" cy="210" rx="150" ry="52" fill="none" stroke="#F7F4ED" strokeOpacity="0.18" strokeWidth="1" />
      <ellipse cx="210" cy="210" rx="150" ry="104" fill="none" stroke="#F7F4ED" strokeOpacity="0.12" strokeWidth="1" />
      <ellipse cx="210" cy="210" rx="52" ry="150" fill="none" stroke="#F7F4ED" strokeOpacity="0.18" strokeWidth="1" />
      <ellipse cx="210" cy="210" rx="104" ry="150" fill="none" stroke="#F7F4ED" strokeOpacity="0.12" strokeWidth="1" />
      <path d="M210 60v300M60 210h300" stroke="#F7F4ED" strokeOpacity="0.14" strokeWidth="1" />
      <path d="M210 96 246 210l-36 114-36-114 36-114Z" fill={`url(#l${id})`} fillOpacity="0.22" stroke="#E4C68C" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M210 96 246 210l-36 6-36-6 36-114Z" fill="#E4C68C" fillOpacity="0.5" />
      <circle cx="210" cy="210" r="4" fill="#F7F4ED" />
      <g fill="#E4C68C">
        <circle cx="140" cy="164" r="3.4" />
        <circle cx="268" cy="252" r="3" />
        <circle cx="236" cy="132" r="2.6" />
        <circle cx="164" cy="284" r="2.8" />
      </g>
      <g stroke="#F7F4ED" strokeOpacity="0.35" strokeWidth="1">
        <path d="M140 164 236 132M268 252 164 284" strokeDasharray="3 5" />
      </g>
      <g transform="translate(340 84)">
        <circle r="26" fill="none" stroke="#E4C68C" strokeOpacity="0.7" strokeWidth="1.2" />
        <path d="M0-18 5 0 0 18-5 0Z" fill="#E4C68C" fillOpacity="0.85" />
        <path d="M-18 0H18" stroke="#E4C68C" strokeOpacity="0.5" strokeWidth="1" />
      </g>
    </svg>
  );
}

type CoverKey = 'pyramids' | 'nile' | 'cairo' | 'luxor' | 'suez' | 'desert' | 'museum' | 'map' | 'compass';

export function CoverArt({ name, className = '' }: { name: string; className?: string }) {
  const key = (['pyramids', 'nile', 'cairo', 'luxor', 'suez', 'desert', 'museum', 'map', 'compass'].includes(name) ? name : 'compass') as CoverKey;
  const id = useId().replace(/:/g, '');
  const gold = '#D9B77C';
  return (
    <svg viewBox="0 0 400 250" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#16293F" />
          <stop offset="55%" stopColor="#0E1E30" />
          <stop offset="100%" stopColor="#0A1522" />
        </linearGradient>
        <radialGradient id={`glow${id}`} cx="50%" cy="20%" r="70%">
          <stop offset="0%" stopColor="#D9B77C" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#D9B77C" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="250" fill={`url(#bg${id})`} />
      <rect width="400" height="250" fill={`url(#glow${id})`} />
      <g stroke="#F7F4ED" strokeOpacity="0.07" strokeWidth="1">
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M0 ${28 * i + 12}H400`} />)}
        {Array.from({ length: 13 }).map((_, i) => <path key={i} d={`M${32 * i + 8} 0V250`} />)}
      </g>
      <g fill="none" stroke={gold} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {key === 'pyramids' && (<>
          <circle cx="316" cy="70" r="20" fill={gold} fillOpacity="0.18" stroke="none" />
          <path d="M64 196 146 78l82 118H64Z" fill="#F7F4ED" fillOpacity="0.05" />
          <path d="M166 196 232 106l66 90H166Z" fill="#F7F4ED" fillOpacity="0.04" />
          <path d="M258 196 302 142l44 54h-88Z" fill="#F7F4ED" fillOpacity="0.03" />
          <path d="M20 196h360" strokeOpacity="0.5" />
          <path d="M20 214h360" strokeOpacity="0.2" strokeDasharray="4 8" />
        </>)}
        {key === 'nile' && (<>
          <path d="M196 250c-6-40 14-64 6-96-6-24-22-34-16-58 4-16 18-24 22-42" strokeWidth="6" strokeOpacity="0.5" />
          <path d="M208 250c2-34-8-58 4-88 10-26 30-36 26-60" strokeWidth="2" strokeOpacity="0.7" />
          <path d="M188 54c-26-14-58-16-84-6 22 18 54 26 84 24" strokeOpacity="0.5" />
          <path d="M232 54c26-12 58-12 82 0-22 16-54 22-82 20" strokeOpacity="0.5" />
          <circle cx="202" cy="42" r="14" strokeOpacity="0.7" />
        </>)}
        {key === 'cairo' && (<>
          <path d="M30 196h340" strokeOpacity="0.5" />
          <path d="M70 196v-54h44v54M126 196v-72h52v72M196 196v-46h40v46M252 196v-66h48v66M314 196v-40h34v40" fill="#F7F4ED" fillOpacity="0.05" />
          <path d="M148 124c0-16 12-26 26-26s26 10 26 26" strokeOpacity="0.8" />
          <path d="M174 98V84m-6 0h12" strokeOpacity="0.8" />
          <path d="M276 130c0-14 10-22 22-22s22 8 22 22" strokeOpacity="0.7" />
          <path d="M298 108V94" strokeOpacity="0.7" />
          <path d="M60 196v-30c0-12 8-20 20-20s20 8 20 20v30" strokeOpacity="0.5" />
        </>)}
        {key === 'luxor' && (<>
          <path d="M40 70h320M40 82h320" strokeOpacity="0.6" />
          <path d="M76 82v114M124 82v114M172 82v114M220 82v114M268 82v114M316 82v114" strokeOpacity="0.45" />
          <path d="M64 82c4-12 20-12 24 0M112 82c4-12 20-12 24 0M160 82c4-12 20-12 24 0M208 82c4-12 20-12 24 0M256 82c4-12 20-12 24 0M304 82c4-12 20-12 24 0" strokeOpacity="0.7" />
          <path d="M30 196h340" strokeOpacity="0.5" />
          <path d="M30 214h340" strokeOpacity="0.2" strokeDasharray="4 8" />
        </>)}
        {key === 'suez' && (<>
          <path d="M150 250c-10-60 6-110 26-160 8-20 12-40 10-60" strokeWidth="10" strokeOpacity="0.18" />
          <path d="M170 250c-6-58 8-106 28-154" strokeOpacity="0.6" />
          <path d="M120 60c22-12 44-8 58 8M60 120c30-18 62-12 82 10M40 190c34-20 70-12 92 12" strokeOpacity="0.35" />
          <path d="M252 150h58l-8 20h-42l-8-20Zm14 20v10m24-10v10" strokeOpacity="0.8" />
          <path d="M286 150v-16" strokeOpacity="0.8" />
        </>)}
        {key === 'desert' && (<>
          <circle cx="300" cy="76" r="24" fill={gold} fillOpacity="0.2" stroke="none" />
          <path d="M0 170c60-40 110-40 160-6 44 30 96 26 140-14 34-32 66-38 100-20v120H0V170Z" fill="#F7F4ED" fillOpacity="0.04" />
          <path d="M0 200c70-30 120-24 170 6 46 28 92 20 132-14 30-26 62-30 98-14" strokeOpacity="0.6" />
          <path d="M0 226c70-24 122-16 172 12 44 24 88 16 128-12" strokeOpacity="0.3" />
        </>)}
        {key === 'museum' && (<>
          <path d="M60 196h280M74 196v-92h252v92M60 104 200 52l140 52H60Z" fill="#F7F4ED" fillOpacity="0.05" />
          <path d="M112 196v-64M152 196v-64M192 196v-64M232 196v-64M272 196v-64" strokeOpacity="0.5" />
          <path d="M60 132h280" strokeOpacity="0.3" />
        </>)}
        {key === 'map' && (<>
          <circle cx="200" cy="125" r="86" strokeOpacity="0.45" />
          <ellipse cx="200" cy="125" rx="86" ry="34" strokeOpacity="0.28" />
          <ellipse cx="200" cy="125" rx="86" ry="62" strokeOpacity="0.2" />
          <ellipse cx="200" cy="125" rx="34" ry="86" strokeOpacity="0.28" />
          <ellipse cx="200" cy="125" rx="62" ry="86" strokeOpacity="0.2" />
          <path d="M200 39v172M114 125h172" strokeOpacity="0.2" />
          <path d="M200 62 222 125l-22 66-22-66 22-63Z" fill={gold} fillOpacity="0.25" strokeOpacity="0.9" />
        </>)}
        {key === 'compass' && (<>
          <circle cx="200" cy="125" r="76" strokeOpacity="0.4" />
          <circle cx="200" cy="125" r="56" strokeOpacity="0.25" strokeDasharray="2 6" />
          <path d="M200 49v152M124 125h152" strokeOpacity="0.18" />
          <path d="M200 66 226 125l-26 59-26-59 26-59Z" fill={gold} fillOpacity="0.22" strokeOpacity="0.9" />
          <circle cx="200" cy="125" r="3.5" fill={gold} stroke="none" />
        </>)}
      </g>
    </svg>
  );
}

export function TeacherFrame({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-xl2 border border-line bg-navy text-white ${className}`}>
      <div className="absolute inset-0 grid-lines opacity-40" />
      <div className="relative flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="grid h-24 w-24 place-items-center rounded-full border border-gold/40 bg-white/5">
          <span className="font-display text-3xl text-gold">ع . ع</span>
        </div>
        <p className="text-sm font-semibold">مكان مخصص لصورة أ/ عماد عادل</p>
        <p className="max-w-[22ch] text-[11px] leading-5 text-white/55">لم نضع صورة بديلة أو صورة مزيفة. يُرفع الملف الأصلي من إعدادات المنصة.</p>
      </div>
    </div>
  );
}
