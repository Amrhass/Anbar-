/** علامة عنبر: سقف عنبر وحيطانه، وبابه منوّر */
export function Mark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} className={className} aria-hidden>
      <rect width="96" height="96" rx="24" fill="#2b6a3e" />
      <path d="M18 50 L48 26 L78 50" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 47 V72 H69 V47" fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" />
      <rect x="42" y="56" width="12" height="16" rx="2" fill="#f5c542" />
    </svg>
  );
}
