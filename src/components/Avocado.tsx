export function AvocadoCoin({ className = "coin" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="34" rx="22" ry="26" fill="#7dbe3a" stroke="#10200a" strokeWidth="3" />
      <ellipse cx="32" cy="36" rx="12" ry="14" fill="#c6e27a" />
      <circle cx="32" cy="36" r="7" fill="#6b3a16" />
      <path d="M32 8c2 6 8 8 8 8" fill="none" stroke="#2f6b1d" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Guacha({ jumping }: { jumping: boolean }) {
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true" className={jumping ? "jump" : undefined}>
      <ellipse cx="60" cy="148" rx="28" ry="6" fill="#0006" />
      <ellipse cx="60" cy="86" rx="38" ry="52" fill="#86c441" stroke="#10200a" strokeWidth="4" />
      <ellipse cx="60" cy="92" rx="22" ry="30" fill="#d4ee86" />
      <circle cx="60" cy="96" r="13" fill="#6b3a16" />
      <circle cx="46" cy="70" r="5" fill="#10200a" />
      <circle cx="74" cy="70" r="5" fill="#10200a" />
      <path d="M50 82c6 6 14 6 20 0" fill="none" stroke="#10200a" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 28c4 10 14 14 14 14" fill="none" stroke="#2f6b1d" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="38" cy="128" rx="8" ry="12" fill="#6b3a16" />
      <ellipse cx="82" cy="128" rx="8" ry="12" fill="#6b3a16" />
    </svg>
  );
}
