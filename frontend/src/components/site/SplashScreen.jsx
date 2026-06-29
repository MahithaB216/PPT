import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

const LOGO = "https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg";

// 12 authentic NGO themed images covering: community, volunteers, education,
// child welfare, healthcare, environment, women empowerment, rural development,
// disaster relief, smiling beneficiaries.
const IMAGES = [
  "https://images.unsplash.com/photo-1707721690544-781fe6ede937?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1489942986787-cded4ecf962e?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1766224242779-063be965105c?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1583933716020-3e95d36b7eb1?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=900&q=70",
];

export default function SplashScreen({ onEnter }) {
  const [exiting, setExiting] = useState(false);

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => onEnter && onEnter(), 850);
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Praja Pragati Trust"
      data-testid="splash-screen"
      className={`splash-root ${exiting ? "splash-exit" : ""}`}
    >
      <div className="splash-collage" aria-hidden="true">
        {IMAGES.map((src, i) => (
          <div key={i} className={`splash-tile tile-${i}`} style={{ animationDelay: `${i * 90}ms` }}>
            <img src={src} alt="" loading="eager" />
          </div>
        ))}
      </div>

      <div className="splash-overlay" aria-hidden="true" />
      <div className="splash-grain" aria-hidden="true" />

      <div className="splash-content">
        <div className="splash-logo-wrap">
          <span className="splash-logo-glow" aria-hidden="true" />
          <img src={LOGO} alt="Praja Pragati Trust" className="splash-logo" />
        </div>

        <div className="splash-eyebrow">Praja Pragati Trust · Est. 2014</div>
        <h1 className="splash-title">
          Together We Create<br /><em>a Better Tomorrow</em>
        </h1>
        <p className="splash-sub">
          A decade of empowering the poorest of the poor across India — through healthcare,
          education, environment and livelihood.
        </p>

        <button
          type="button"
          onClick={handleEnter}
          data-testid="enter-site-btn"
          className="splash-cta"
          autoFocus
        >
          <span>Enter Site</span>
          <ArrowRight className="splash-cta-icon" />
        </button>

        <div className="splash-hint">Press <kbd>Enter</kbd> to continue</div>
      </div>

      <style>{`
        .splash-root {
          position: fixed; inset: 0; z-index: 100;
          background: #0e1a14;
          overflow: hidden;
          opacity: 1;
          transition: opacity 800ms cubic-bezier(0.22, 1, 0.36, 1),
                      transform 800ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .splash-exit {
          opacity: 0;
          transform: scale(1.03);
          pointer-events: none;
        }

        /* ---------- Collage ---------- */
        .splash-collage {
          position: absolute; inset: 0;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          grid-template-rows: repeat(3, 1fr);
          gap: 6px;
        }
        .splash-tile {
          position: relative; overflow: hidden;
          opacity: 0;
          transform: scale(1.05);
          animation: tileIn 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .splash-tile img {
          width: 100%; height: 100%; object-fit: cover;
          display: block;
          animation: kenBurns 22s ease-in-out infinite alternate;
          filter: brightness(0.85) saturate(1.05);
        }
        .splash-tile::after {
          content: ""; position: absolute; inset: 0;
          background: linear-gradient(135deg, rgba(14,26,20,0.20), rgba(14,26,20,0.55));
        }

        /* asymmetric ken burns directions */
        .tile-1 img,.tile-4 img,.tile-7 img,.tile-10 img { animation-direction: alternate-reverse; }
        .tile-2 img,.tile-5 img,.tile-8 img,.tile-11 img { animation-duration: 26s; }
        .tile-3 img,.tile-6 img,.tile-9 img { animation-duration: 20s; }

        @keyframes tileIn {
          0% { opacity: 0; transform: scale(1.08); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes kenBurns {
          0% { transform: scale(1.05) translate(0, 0); }
          50% { transform: scale(1.18) translate(-1.5%, -1%); }
          100% { transform: scale(1.10) translate(1.2%, 1.5%); }
        }

        /* darker vignette to make center content pop */
        .splash-overlay {
          position: absolute; inset: 0;
          background:
            radial-gradient(60% 50% at 50% 50%, rgba(0,0,0,0.20) 0%, rgba(0,0,0,0.55) 60%, rgba(14,26,20,0.85) 100%),
            linear-gradient(180deg, rgba(14,26,20,0.30) 0%, rgba(14,26,20,0.10) 30%, rgba(14,26,20,0.50) 100%);
          backdrop-filter: blur(1.5px);
          -webkit-backdrop-filter: blur(1.5px);
        }
        .splash-grain {
          position: absolute; inset: 0; pointer-events: none; opacity: 0.08;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E");
        }

        /* ---------- Center content ---------- */
        .splash-content {
          position: relative;
          z-index: 2;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 48px 24px;
          color: #f7f5f0;
        }

        .splash-logo-wrap {
          position: relative;
          width: 168px; height: 168px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          opacity: 0;
          transform: scale(0.6);
          animation: logoIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.25s forwards;
        }
        .splash-logo {
          width: 100%; height: 100%; border-radius: 50%;
          object-fit: cover;
          box-shadow: 0 20px 60px -10px rgba(0,0,0,0.55), 0 0 0 6px rgba(247,245,240,0.10), 0 0 0 1px rgba(247,245,240,0.25);
          position: relative; z-index: 2;
        }
        .splash-logo-glow {
          position: absolute; inset: -18%;
          border-radius: 50%;
          background: radial-gradient(closest-side, rgba(217, 160, 91, 0.55), rgba(217, 160, 91, 0));
          animation: glowPulse 3.5s ease-in-out infinite;
          z-index: 1;
        }
        @keyframes logoIn {
          0% { opacity: 0; transform: scale(0.6); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes glowPulse {
          0%,100% { opacity: 0.45; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(1.08); }
        }

        .splash-eyebrow {
          margin-top: 28px;
          font-size: 11px;
          letter-spacing: 0.4em;
          text-transform: uppercase;
          color: rgba(247,245,240,0.7);
          opacity: 0;
          animation: fadeUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.9s forwards;
        }

        .splash-title {
          font-family: 'Fraunces', Georgia, serif;
          font-weight: 400;
          font-size: clamp(2.2rem, 5.5vw, 4.4rem);
          line-height: 1.05;
          letter-spacing: -0.01em;
          margin: 22px 0 0 0;
          opacity: 0;
          animation: fadeUp 1.1s cubic-bezier(0.16, 1, 0.3, 1) 1.05s forwards;
        }
        .splash-title em {
          font-style: italic;
          color: #d9a05b;
        }

        .splash-sub {
          margin: 22px auto 0;
          max-width: 580px;
          font-size: 15px;
          line-height: 1.65;
          color: rgba(247,245,240,0.80);
          opacity: 0;
          animation: fadeUp 1.1s cubic-bezier(0.16, 1, 0.3, 1) 1.3s forwards;
        }

        .splash-cta {
          margin-top: 40px;
          display: inline-flex; align-items: center; gap: 12px;
          padding: 16px 34px;
          border-radius: 999px;
          background: #f7f5f0;
          color: #133621;
          font-family: 'Manrope', sans-serif;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          border: none;
          cursor: pointer;
          box-shadow: 0 12px 40px -10px rgba(0,0,0,0.55);
          opacity: 0;
          transform: translateY(12px);
          transition: transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease, color 0.3s ease;
          animation: ctaIn 1.0s cubic-bezier(0.16, 1, 0.3, 1) 1.55s forwards;
          position: relative;
          overflow: hidden;
        }
        .splash-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 46px -8px rgba(0,0,0,0.55), 0 0 0 1px rgba(217,160,91,0.6);
          background: #ffffff;
        }
        .splash-cta:active { transform: translateY(0); }
        .splash-cta:focus-visible {
          outline: 2px solid #d9a05b; outline-offset: 4px;
        }
        .splash-cta-icon {
          width: 16px; height: 16px;
          transition: transform 0.3s ease;
        }
        .splash-cta:hover .splash-cta-icon { transform: translateX(4px); }

        .splash-hint {
          margin-top: 22px;
          font-size: 11px;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: rgba(247,245,240,0.55);
          opacity: 0;
          animation: fadeUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) 1.9s forwards;
        }
        .splash-hint kbd {
          font-family: 'Manrope', sans-serif;
          background: rgba(247,245,240,0.10);
          border: 1px solid rgba(247,245,240,0.20);
          padding: 2px 7px;
          border-radius: 4px;
          font-size: 10px;
          margin: 0 2px;
        }

        @keyframes fadeUp {
          0% { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes ctaIn {
          0% { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        /* ---------- Responsive ---------- */
        @media (max-width: 1024px) {
          .splash-collage { grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(4, 1fr); }
          .tile-11 { display: none; }
        }
        @media (max-width: 640px) {
          .splash-collage { grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(5, 1fr); }
          .tile-10, .tile-11 { display: none; }
          .splash-logo-wrap { width: 124px; height: 124px; }
          .splash-eyebrow { margin-top: 18px; letter-spacing: 0.3em; }
          .splash-cta { padding: 14px 28px; font-size: 12px; }
        }

        /* ---------- Reduced motion ---------- */
        @media (prefers-reduced-motion: reduce) {
          .splash-tile, .splash-tile img, .splash-logo-glow,
          .splash-logo-wrap, .splash-eyebrow, .splash-title,
          .splash-sub, .splash-cta, .splash-hint {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}
