/** صفحة عنبر على فيسبوك */
export const FACEBOOK_URL = "https://www.facebook.com/61596908645385/";

/** رابط متابعة صفحة عنبر على فيسبوك */
export function FacebookFollow({ className = "" }: { className?: string }) {
  return (
    <a
      href={FACEBOOK_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="صفحة عنبر على فيسبوك"
      className={`inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline ${className}`}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden focusable="false">
        <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.5-3.92 3.77-3.92 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.9h2.78l-.44 2.9h-2.34V22c4.78-.79 8.44-4.94 8.44-9.94Z" />
      </svg>
      تابعنا على فيسبوك
    </a>
  );
}
