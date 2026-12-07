type IconName =
  | 'compass' | 'book' | 'exam' | 'map' | 'clock' | 'cards' | 'trophy' | 'flame' | 'star' | 'wallet'
  | 'users' | 'chart' | 'settings' | 'bell' | 'search' | 'menu' | 'close' | 'check' | 'play' | 'pause'
  | 'download' | 'print' | 'plus' | 'edit' | 'trash' | 'left' | 'right' | 'sun' | 'moon' | 'lock'
  | 'sparkle' | 'graduation' | 'calendar' | 'qr' | 'support' | 'logout' | 'eye' | 'shield' | 'globe'
  | 'video' | 'file' | 'user' | 'money' | 'trend' | 'info' | 'warning' | 'copy' | 'refresh' | 'target'
  | 'grid' | 'list' | 'chevron' | 'filter' | 'send' | 'ticket' | 'building' | 'phone' | 'mail' | 'pin';

const P: Record<IconName, string> = {
  compass: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.6 6.4-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1Z',
  book: 'M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Zm10-1.5V8h4.5M8 12h8M8 16h6',
  exam: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 5h6M9 12h6M9 16h3',
  map: 'M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6 9 3Zm0 0v15M15 6v15',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3.5 2',
  cards: 'M7 8h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm2-4h6a2 2 0 0 1 2 2v1M9 13h6M9 16h4',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4Zm0 1H5v2a3 3 0 0 0 3 3m8-5h3v2a3 3 0 0 1-3 3m-4 3v4m-3 2h6',
  flame: 'M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3s1-3 1-7.5Z',
  star: 'm12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2-5.5-3-5.5 3 1.1-6.2L3 9.6l6.3-.9L12 3Z',
  wallet: 'M3 8a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Zm0 3h16m-4 3h2',
  users: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3 2.7-5 6-5s6 2 6 5m1-13a3 3 0 0 1 0 6m2 7c0-2.4-1.4-4.2-3.5-4.8',
  chart: 'M4 20V6m0 14h16M8 17V11m4 6V8m4 9v-4',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 0-.2-1.7l2-1.5-2-3.4-2.3.9A8 8 0 0 0 15 4.3L14.6 2H9.4L9 4.3a8 8 0 0 0-2.5 1.1l-2.3-.9-2 3.4 2 1.5A8 8 0 0 0 4 12c0 .6.1 1.2.2 1.7l-2 1.5 2 3.4 2.3-.9A8 8 0 0 0 9 19.7l.4 2.3h5.2l.4-2.3a8 8 0 0 0 2.5-1.1l2.3.9 2-3.4-2-1.5c.1-.5.2-1.1.2-1.7Z',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Zm3.5 9a2.5 2.5 0 0 0 5 0',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 5 5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm4 12 5 5L20 6',
  play: 'M8 5.5v13l11-6.5-11-6.5Z',
  pause: 'M8 5h3v14H8V5Zm5 0h3v14h-3V5Z',
  download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 19h16',
  print: 'M7 8V3h10v5M7 18H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7v-7Z',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4l10-10-4-4L4 16v4Zm10-14 4 4',
  trash: 'M4 7h16M9 7V4h6v3m-8 0 1 14h8l1-14',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  sun: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7 1.4-1.4M4.9 19.1l1.4-1.4m11.4 0 1.4 1.4M4.9 4.9l1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',
  lock: 'M6 11h12v9H6v-9Zm3 0V7a3 3 0 0 1 6 0v4',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 10 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z',
  graduation: 'M3 9l9-4 9 4-9 4-9-4Zm3 3v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5',
  calendar: 'M4 6h16v14H4V6Zm4-3v4m8-4v4M4 11h16',
  qr: 'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 3h3v3h-3v-3Zm3-3h3v3',
  support: 'M12 3a9 9 0 0 1 9 9v4a3 3 0 0 1-3 3h-2v-7h5M3 12v4a3 3 0 0 0 3 3h2v-7H3m9-5a5 5 0 0 1 5 5v7H8v-7a5 5 0 0 1 4-5Z',
  logout: 'M15 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h9m3-7h-8m8 0-3-3m3 3-3 3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  shield: 'M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6l8-3Zm-3 9 2.5 2.5L15 9',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z',
  video: 'M3 7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm13 3 5-3v10l-5-3',
  file: 'M6 3h8l4 4v14H6V3Zm8 0v4h4M9 12h6M9 16h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-3.3 3.6-6 8-6s8 2.7 8 6',
  money: 'M3 7h18v10H3V7Zm9 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  trend: 'M4 16l5-5 4 3 7-8m0 0h-5m5 0v5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v.5M12 11v6',
  warning: 'M12 4 2 20h20L12 4Zm0 5v6m0 3v.5',
  copy: 'M8 8h10v12H8V8Zm-2 8H4V4h12v2',
  refresh: 'M4 12a8 8 0 0 1 13.7-5.7L20 8m0-4v4h-4M20 12a8 8 0 0 1-13.7 5.7L4 16m0 4v-4h4',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 3.5v1',
  grid: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6v.5M4 12v.5M4 18v.5',
  chevron: 'm8 10 4 4 4-4',
  filter: 'M3 5h18l-7 8v6l-4-2v-4L3 5Z',
  send: 'M4 12 20 4l-6 16-3-7-7-1Z',
  ticket: 'M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2 2 2 0 0 0 0 4 2 2 0 0 1 0 4 2 2 0 0 1-2 2H6a2 2 0 0 1-2-2 2 2 0 0 0 0-4 2 2 0 0 1 0-4Zm10-2v12',
  building: 'M5 21V5l7-2 7 2v16M9 9h.5M14 9h.5M9 13h.5M14 13h.5M10 21v-4h4v4',
  phone: 'M6 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z',
  mail: 'M3 6h18v12H3V6Zm0 0 9 7 9-7',
  pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
};

export default function Icon({ name, className = 'h-5 w-5', strokeWidth = 1.7 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}
export type { IconName };
