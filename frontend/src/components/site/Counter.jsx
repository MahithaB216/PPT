import React, { useEffect, useRef, useState } from "react";

export default function Counter({ value = 0, suffix = "+", duration = 1600, className = "" }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const triggeredRef = useRef(false);
  const inViewRef = useRef(false);

  // Animate when value changes AND the element is in view (or has ever been in view).
  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;

    const animate = () => {
      const start = performance.now();
      const startVal = 0;
      const tick = (now) => {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(Math.floor(startVal + eased * (value - startVal)));
        if (t < 1) requestAnimationFrame(tick);
        else setDisplay(value);
      };
      requestAnimationFrame(tick);
    };

    // If already triggered (visible), re-animate when value updates.
    if (triggeredRef.current && value > 0) {
      animate();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            inViewRef.current = true;
            if (!triggeredRef.current && value > 0) {
              triggeredRef.current = true;
              animate();
            }
          }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(el);

    // Fallback: if config arrives after the element is already in view but observer hasn't fired yet
    const fallback = setTimeout(() => {
      if (!triggeredRef.current && value > 0) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          triggeredRef.current = true;
          animate();
        }
      }
    }, 300);

    return () => {
      observer.disconnect();
      clearTimeout(fallback);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className}>
      {display.toLocaleString()}{suffix}
    </span>
  );
}
