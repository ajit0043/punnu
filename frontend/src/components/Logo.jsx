export function Logo({ size = 42 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="atsLogo" x1="8" y1="6" x2="56" y2="58">
          <stop offset="0" stopColor="#93C5FD" />
          <stop offset="0.45" stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <path d="M32 6 56 52H8Z" fill="url(#atsLogo)" />
      <path d="M18 40c8-16 20-16 28 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M24 34c5-8 11-8 16 0" fill="none" stroke="#DBEAFE" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Icon({ name }) {
  const paths = {
    home: "M4 10.5 12 4l8 6.5V20H4Z",
    building: "M4 20V6h10v14M14 20V9h6v11M7 9h2M7 12h2M7 15h2M16 12h2M16 15h2M3 20h18",
    layers: "M12 3 3 8l9 5 9-5-9-5Zm-9 8 9 5 9-5M3 16l9 5 9-5",
    users: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 19v-1a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v1M16 11a3 3 0 1 0 0-6M22 19v-1a4 4 0 0 0-3-3.87",
    card: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm0 4h16M7 14h4",
    rupee: "M6 5h12M6 9h12M6 5c6 0 8 2.5 8 5s-2 4-6 4H6l8 7",
    cloud: "M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6-1.5A3.5 3.5 0 0 0 7 18Z",
    database: "M12 4c4.4 0 8 1.1 8 2.5S16.4 9 12 9 4 7.9 4 6.5 7.6 4 12 4ZM4 6.5V12c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5V6.5M4 12v5.5c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5V12",
    box: "M12 3 3 8l9 5 9-5-9-5Zm-9 5v8l9 5 9-5V8M12 13v8",
    chart: "M4 19V5M4 19h16M8 15v-4M12 15V7M16 15v-6",
    bell: "M6 16h12l-1.2-2.2A6 6 0 0 1 12 4a6 6 0 0 1 5.2 9.8L16 16M10 16a2 2 0 0 0 4 0",
    gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM12 3.5v2M12 18.5v2M4.8 7.2l1.5 1.5M17.7 15.3l1.5 1.5M3.5 12h2M18.5 12h2M4.8 16.8l1.5-1.5M17.7 8.7l1.5-1.5",
    doc: "M7 3h7l5 5v13H7ZM14 3v5h5M9 12h6M9 16h6",
    headset: "M4 12a8 8 0 0 1 16 0M4 12v5a2 2 0 0 0 2 2h1v-7H4Zm16 0v5a2 2 0 0 1-2 2h-1v-7h3ZM10 19a2 2 0 0 0 4 0",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4 4",
    sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
    moon: "M16 13.5A7 7 0 0 1 10.5 4 7 7 0 1 0 16 13.5Z",
  };
  return (
    <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
