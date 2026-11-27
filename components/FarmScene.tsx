/** مشهد مزرعة دواجن مرسوم (SVG) للهيرو: سما، شجر، عنبر تسمين، وفراخ في الحقل */
export function FarmScene({ className = "" }: { className?: string }) {
  const hens = [
    [180, 520, 1], [250, 548, 0.9], [330, 530, 1.05], [880, 540, 1], [960, 520, 0.85], [1040, 552, 1.1], [420, 560, 0.95],
  ] as const;
  return (
    <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="عنبر دواجن وسط الحقول">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb6e6" />
          <stop offset=".55" stopColor="#bcdcf2" />
          <stop offset="1" stopColor="#e9f3ea" />
        </linearGradient>
        <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8cbf5a" />
          <stop offset="1" stopColor="#4f8a37" />
        </linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9aa3a6" />
          <stop offset="1" stopColor="#6f7a7e" />
        </linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfaf5" />
          <stop offset="1" stopColor="#e3e1d6" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".3" stopColor="#0c1a10" stopOpacity="0" />
          <stop offset=".62" stopColor="#0c1a10" stopOpacity=".5" />
          <stop offset="1" stopColor="#0c1a10" stopOpacity=".88" />
        </linearGradient>
        <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
        </radialGradient>
        <g id="hen">
          <ellipse cx="0" cy="14" rx="20" ry="4" fill="#2f5a22" opacity=".35" />
          <path d="M-18 0c0-12 10-20 22-18 8 1 12 6 14 10l6-10c4 3 3 9 0 12-2 10-12 16-24 16-10 0-18-4-18-10z" fill="#fffdf6" />
          <path d="M-18 0c4 6 12 8 22 7" stroke="#e8e2cf" strokeWidth="3" fill="none" />
          <circle cx="14" cy="-12" r="7" fill="#fffdf6" />
          <path d="M11 -20c2-4 6-4 7 0 2-3 6-2 5 2" fill="#d23b2c" />
          <path d="M21 -12l6 2-6 2z" fill="#e7a52b" />
          <circle cx="16" cy="-13" r="1.3" fill="#222" />
          <path d="M16 -7c2 3 1 5-1 6" stroke="#d23b2c" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M-4 12v8M4 12v8" stroke="#e7a52b" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </defs>

      <rect width="1200" height="640" fill="url(#sky)" />
      <circle cx="930" cy="130" r="150" fill="url(#sun)" />
      <circle cx="930" cy="130" r="42" fill="#fffbe8" />
      <g fill="#fff" opacity=".85">
        <ellipse cx="220" cy="120" rx="110" ry="26" />
        <ellipse cx="290" cy="100" rx="70" ry="30" />
        <ellipse cx="640" cy="80" rx="90" ry="20" />
        <ellipse cx="700" cy="66" rx="50" ry="22" />
      </g>

      {/* خط الشجر البعيد */}
      <path d="M0 330c40-30 70-10 100-30s60-20 90 0 50-40 90-20 60 10 90-10 70-20 100 5 60-25 100-5 60 15 100-10 80-10 110 10 50-30 90-10 70 5 100-10 60-5 90 10 50-20 90-5 80 5 140-10v120H0z" fill="#3f6f3a" />
      <path d="M0 360c60-20 120 10 200-5s140-15 220 0 160 10 260-5 180-10 280 5 160 0 240-10v120H0z" fill="#5c8f45" />

      {/* الحقل */}
      <path d="M0 400c200-25 420-20 640-8s420 10 560-6v254H0z" fill="url(#field)" />
      <path d="M400 640c30-90 80-170 150-238" stroke="#c9b98a" strokeWidth="38" fill="none" opacity=".55" strokeLinecap="round" />

      {/* عنبر التسمين */}
      <g transform="translate(-170 -10)">
        <ellipse cx="640" cy="414" rx="330" ry="16" fill="#284d22" opacity=".35" />
        <path d="M330 330h620v84H330z" fill="url(#wall)" />
        <path d="M310 336l40-58h570l50 58z" fill="url(#roof)" />
        <path d="M350 278h570l8 12H344z" fill="#c3c9cb" opacity=".7" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={360 + i * 64} y="348" width="40" height="18" rx="3" fill="#5c6a70" opacity=".75" />
        ))}
        <rect x="610" y="372" width="56" height="42" rx="3" fill="#8b6a46" />
        <rect x="636" y="372" width="2" height="42" fill="#6d5236" />
        <circle cx="905" cy="390" r="16" fill="#7c8a8f" />
        <path d="M905 376v28M891 390h28" stroke="#5b676b" strokeWidth="3" />
        <rect x="960" y="300" width="22" height="114" rx="4" fill="#d9dcd4" />
        <path d="M955 300h32l-16-18z" fill="#9aa3a6" />
      </g>

      {/* الفراخ */}
      {hens.map(([x, y, s], i) => (
        <use key={i} href="#hen" transform={`translate(${x} ${y}) scale(${i % 2 ? -s : s} ${s})`} />
      ))}

      {/* عشب أمامي */}
      <path d="M0 600c40-14 80 6 120-6s90-8 140 4 120-4 180 2 140 8 220-4 160 6 260-2 180 4 280-6v52H0z" fill="#3e7a2d" />
      <rect width="1200" height="640" fill="url(#shade)" />
    </svg>
  );
}
