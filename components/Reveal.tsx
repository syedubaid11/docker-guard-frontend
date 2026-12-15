"use client";

import { useEffect, useRef, useState } from "react";

export default function Reveal({
  children,
  delay = 0,
  className = "",
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const elRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function setRef(node: HTMLElement | null) {
    elRef.current = node;
  }

  const style = { transitionDelay: visible ? `${delay}ms` : "0ms" };
  const cls = `transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
    visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
  } ${className}`;

  if (as === "li") {
    return (
      <li ref={setRef} style={style} className={cls}>
        {children}
      </li>
    );
  }

  return (
    <div ref={setRef} style={style} className={cls}>
      {children}
    </div>
  );
}
