import { useMemo, useState } from 'react';
import mapData from '@/data/mapPaths.json';
import { cn } from './ui';

const ALIASES: Record<string, string> = {
  cairo: 'al-qahirah', giza: 'al-jizah', alexandria: 'al-iskandariyah',
  aswan: 'aswan', luxor: 'luxor', suez: 'as-suways', ismailia: 'al-isma-iliyah',
  'port-said': 'bur-sa-id', damietta: 'dumyat', dakahlia: 'ad-daqahliyah',
  sharqia: 'ash-sharqiyah', gharbia: 'al-gharbiyah', monufia: 'al-minufiyah',
  qalyubia: 'al-qalyubiyah', beheira: 'al-buhayrah', 'kafr-el-sheikh': 'kafr-ash-shaykh',
  minya: 'al-minya', fayoum: 'al-fayyum', 'beni-suef': 'bani-suwayf', asyut: 'asyut',
  sohag: 'suhaj', qena: 'qina', 'red-sea': 'al-bahr-al-ahmar', 'new-valley': 'al-wadi-at-jadid',
  matrouh: 'matruh', 'north-sinai': 'shamal-sina', 'south-sinai': 'janub-sina',
};
const resolve = (code: string) => ALIASES[code] ?? code;

// Projection constants mirror scripts/buildmap.mjs (equirectangular, aspect-fit).
const WORLD = { w: mapData.world.w, h: mapData.world.h, bbox: [-180, -58, 180, 84] as const, pad: 4 };
const EGYPT = { w: mapData.egypt.w, h: mapData.egypt.h, bbox: [24.6, 22, 37, 31.8] as const, pad: 4 };

function projector(box: { w: number; h: number; bbox: readonly number[]; pad: number }) {
  const [minLon, minLat, maxLon, maxLat] = box.bbox as unknown as number[];
  const sx = (box.w - box.pad * 2) / (maxLon - minLon);
  const sy = (box.h - box.pad * 2) / (maxLat - minLat);
  const s = Math.min(sx, sy);
  const ox = box.pad + ((box.w - box.pad * 2) - (maxLon - minLon) * s) / 2;
  const oy = box.pad + ((box.h - box.pad * 2) - (maxLat - minLat) * s) / 2;
  return (lon: number, lat: number): [number, number] => [ox + (lon - minLon) * s, oy + (maxLat - lat) * s];
}

type Item = { id: string; name: string; ar?: string; d: string };

export function WorldMap({
  onPick, picked, target, reveal, className, showLabels = true,
}: { onPick?: (id: string, name: string) => void; picked?: string | null; target?: string | null; reveal?: boolean; className?: string; showLabels?: boolean }) {
  const [hover, setHover] = useState<Item | null>(null);
  const p = projector(WORLD);
  const items = mapData.world.items as Item[];
  const seas: { ar: string; lon: number; lat: number; size?: number }[] = [
    { ar: 'المحيط الأطلنطي', lon: -33, lat: 26 },
    { ar: 'المحيط الهادي', lon: -140, lat: 5 },
    { ar: 'المحيط الهندي', lon: 76, lat: -22 },
    { ar: 'البحر المتوسط', lon: 18, lat: 36, size: 10 },
    { ar: 'البحر الأحمر', lon: 37.5, lat: 19.5, size: 9 },
    { ar: 'بحر العرب', lon: 62, lat: 12, size: 9 },
    { ar: 'خليج المكسيك', lon: -90, lat: 24, size: 8 },
  ];
  return (
    <div className={cn('relative overflow-hidden rounded-xl2 border border-line bg-navy-deep', className)}>
      <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} className="h-full w-full" role="img" aria-label="خريطة العالم التفاعلية">
        <defs>
          <radialGradient id="seaGrad" cx="50%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#123049" />
            <stop offset="100%" stopColor="#0A1622" />
          </radialGradient>
        </defs>
        <rect width={WORLD.w} height={WORLD.h} fill="url(#seaGrad)" />
        <g stroke="#7FA3C0" strokeOpacity="0.12" strokeWidth="0.6">
          {Array.from({ length: 13 }).map((_, i) => <line key={`h${i}`} x1={0} y1={(i * WORLD.h) / 12} x2={WORLD.w} y2={(i * WORLD.h) / 12} />)}
          {Array.from({ length: 25 }).map((_, i) => <line key={`v${i}`} x1={(i * WORLD.w) / 24} y1={0} x2={(i * WORLD.w) / 24} y2={WORLD.h} />)}
        </g>
        {showLabels && seas.map((s) => {
          const [x, y] = p(s.lon, s.lat);
          return (
            <text key={s.ar} x={x} y={y} fill="#8FB4D0" fillOpacity="0.55" fontSize={s.size ?? 11} textAnchor="middle" className="select-none" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
              {s.ar}
            </text>
          );
        })}
        {items.map((c) => {
          const isPicked = picked === c.id;
          const isTarget = reveal && target === c.id;
          const fill = isTarget ? '#2E9E77' : isPicked ? '#B9832F' : '#D9CBB2';
          return (
            <path
              key={c.id} d={c.d}
              fill={isTarget || isPicked ? fill : '#D9CBB2'} fillOpacity={isTarget || isPicked ? 0.95 : 0.5}
              stroke="#0A1622" strokeWidth="0.35"
              className={cn(onPick && 'cursor-pointer transition-[fill-opacity] duration-150 hover:!fill-opacity-90')}
              onMouseEnter={() => setHover(c)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPick?.(c.id, c.ar || c.name)}
            />
          );
        })}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute bottom-3 start-3 rounded-lg bg-navy-deep/90 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow">
          {hover.ar || hover.name}
        </div>
      )}
    </div>
  );
}

export function EgyptMap({
  onPick, picked, target, reveal, className, showLabels = true,
}: { onPick?: (id: string, name: string) => void; picked?: string | null; target?: string | null; reveal?: boolean; className?: string; showLabels?: boolean }) {
  const [hover, setHover] = useState<Item | null>(null);
  const items = mapData.egypt.items as Item[];
  const targetId = target ? resolve(target) : null;
  const pickedId = picked ? resolve(picked) : null;
  const p = projector(EGYPT);
  const seaLabels = [
    { ar: 'البحر المتوسط', lon: 29.5, lat: 32.2, size: 11 },
    { ar: 'البحر الأحمر', lon: 36.2, lat: 25, size: 10 },
    { ar: 'خليج السويس', lon: 33.2, lat: 28.6, size: 8 },
    { ar: 'خليج العقبة', lon: 34.9, lat: 28.9, size: 8 },
    { ar: 'ليبيا', lon: 25.4, lat: 29.5, size: 9 },
    { ar: 'السودان', lon: 31.5, lat: 22.6, size: 9 },
  ];
  return (
    <div className={cn('relative overflow-hidden rounded-xl2 border border-line bg-navy-deep', className)}>
      <svg viewBox={`0 0 ${EGYPT.w} ${EGYPT.h}`} className="h-full w-full" role="img" aria-label="خريطة مصر التفاعلية">
        <defs>
          <radialGradient id="seaGrad2" cx="50%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#123049" />
            <stop offset="100%" stopColor="#0A1622" />
          </radialGradient>
        </defs>
        <rect width={EGYPT.w} height={EGYPT.h} fill="url(#seaGrad2)" />
        {showLabels && seaLabels.map((s) => {
          const [x, y] = p(s.lon, s.lat);
          return <text key={s.ar} x={x} y={y} fill="#8FB4D0" fillOpacity="0.6" fontSize={s.size} textAnchor="middle" className="select-none">{s.ar}</text>;
        })}
        {items.map((g) => {
          const isPicked = pickedId === g.id;
          const isTarget = reveal && targetId === g.id;
          return (
            <path
              key={g.id} d={g.d}
              fill={isTarget ? '#2E9E77' : isPicked ? '#B9832F' : '#D9CBB2'} fillOpacity={isTarget || isPicked ? 0.95 : 0.45}
              stroke="#0A1622" strokeWidth="0.7"
              className={cn(onPick && 'cursor-pointer transition-[fill-opacity] duration-150 hover:!fill-opacity-90')}
              onMouseEnter={() => setHover(g)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPick?.(g.id, g.ar || g.name)}
            />
          );
        })}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute bottom-3 start-3 rounded-lg bg-navy-deep/90 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow">
          {hover.ar || hover.name}
        </div>
      )}
    </div>
  );
}

export function useMapLookup() {
  return useMemo(() => {
    const byId = new Map<string, Item>();
    [...(mapData.world.items as Item[]), ...(mapData.egypt.items as Item[])].forEach((i) => byId.set(i.id, i));
    return {
      nameOf: (code: string) => {
        const item = byId.get(resolve(code));
        return item?.ar || item?.name || code;
      },
    };
  }, []);
}
