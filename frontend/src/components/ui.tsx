import { Role } from '../types';

/* ------------------------------------------------------------------ */
/* Shared presentational helpers: glyphs, role icons, avatars, formatting */
/* ------------------------------------------------------------------ */

export function formatHourRange(start: number, end: number): string {
  const pad = (n: number) => String(n).padStart(2, '0') + ':00';
  return `${pad(start)}–${pad(end)}`;
}

export function formatClock(hoursFromMidnight: number): string {
  const totalMins = Math.round(hoursFromMidnight * 60);
  const h = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

type GlyphProps = { className?: string; size?: number };

export function CheckGlyph({ className, size = 12 }: GlyphProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
      <path d="M2.5 6.2L4.8 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

export function CrossGlyph({ className, size = 12 }: GlyphProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 3L9 9M9 3L3 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

export function TriangleGlyph({ className, size = 12 }: GlyphProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
      <path d="M6 2.2L10.5 9.8H1.5L6 2.2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="miter" />
      <path d="M6 5.2V7.3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function ArrowGlyph({ className, size = 12 }: GlyphProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
      <path d="M1.5 6H10M10 6L7 3M10 6L7 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="square" />
    </svg>
  );
}

/* ---- Role icons (custom, 12px grid, stroke only) -------------------- */

export function RoleIcon({ role, size = 12 }: { role: Role; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 12 12',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.2,
    'aria-hidden': true as const,
    focusable: false as const,
  };
  switch (role) {
    case 'nurse': // medical cross
      return (
        <svg {...common}>
          <path d="M4.6 1.5h2.8v3.1h3.1v2.8H7.4v3.1H4.6V7.4H1.5V4.6h3.1z" strokeLinejoin="miter" />
        </svg>
      );
    case 'doctor': // stethoscope
      return (
        <svg {...common}>
          <path d="M2.5 1.4v3.1a2.6 2.6 0 0 0 5.2 0V1.4" strokeLinecap="square" />
          <path d="M5.1 7.1v.9a2.2 2.2 0 0 0 4.4 0v-.6" strokeLinecap="square" />
          <circle cx="9.5" cy="6.3" r="1.05" />
        </svg>
      );
    case 'technician': // wrench
      return (
        <svg {...common}>
          <path d="M7.6 1.6a2.5 2.5 0 0 0-2.4 3.2L1.7 8.3a1 1 0 0 0 1.4 1.4l3.5-3.5a2.5 2.5 0 0 0 3.2-2.4L8.2 4.7 7 4.4 6.7 3.2z" strokeLinejoin="miter" />
        </svg>
      );
    case 'receptionist': // headset
    default:
      return (
        <svg {...common}>
          <path d="M2.3 7V6a3.7 3.7 0 0 1 7.4 0v1" strokeLinecap="square" />
          <path d="M1.8 6.6h1.4v2.6H1.8zM8.8 6.6h1.4v2.6H8.8z" strokeLinejoin="miter" />
          <path d="M9.5 9.2c0 1.2-1.2 1.4-3 1.4" strokeLinecap="square" />
        </svg>
      );
  }
}

const ROLE_LABEL: Record<Role, string> = {
  doctor: 'doctor',
  nurse: 'nurse',
  technician: 'technician',
  receptionist: 'receptionist',
};

const ROLE_SHORT: Record<Role, string> = {
  doctor: 'doctor',
  nurse: 'nurse',
  technician: 'tech',
  receptionist: 'recept',
};

export function RoleChip({ role }: { role: Role }) {
  return (
    <span className="chip chip--muted" data-role={role} aria-label={ROLE_LABEL[role]}>
      <RoleIcon role={role} />
      <span aria-hidden="true">{ROLE_SHORT[role]}</span>
    </span>
  );
}

/* ---- Deterministic monogram avatar ------------------------------------ */

const TITLE_WORDS = new Set(['dr.', 'dr', 'nurse', 'tech', 'receptionist']);

export function initialsOf(name: string): string {
  const parts = name
    .split(/\s+/)
    .filter(Boolean)
    .filter((p, i) => !(i === 0 && TITLE_WORDS.has(p.toLowerCase())));
  if (parts.length === 0) return '··';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : (parts[0][1] ?? '');
  return (first + last).toUpperCase();
}

export function Avatar({ name, role }: { name: string; role: Role }) {
  return (
    <span className="avatar" data-role={role} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

/* Seniority tag keeps the original SNR / JNR vocabulary */
export function SeniorityTag({ seniority }: { seniority: 'senior' | 'junior' | undefined }) {
  if (!seniority) return <span className="seniority" />;
  return (
    <span
      className="seniority"
      aria-label={seniority === 'senior' ? 'Senior' : 'Junior'}
      title={seniority === 'senior' ? 'Senior' : 'Junior'}
    >
      {seniority === 'senior' ? 'SNR' : 'JNR'}
    </span>
  );
}
