"use client";

import { useEffect, useState, type RefObject } from "react";

const supported = () => typeof IntersectionObserver !== "undefined";

/**
 * True while the element is on screen or within `rootMargin` of it. Used to
 * pause animations nobody can see. Without IntersectionObserver it stays true.
 */
export function useInView(ref: RefObject<Element | null>, rootMargin = "200px") {
  const [inView, setInView] = useState(() => !supported());

  useEffect(() => {
    const element = ref.current;
    if (!element || !supported()) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
