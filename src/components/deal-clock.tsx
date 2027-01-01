"use client";
import { useState, useEffect } from "react";
export default function Clock({ ends }: { ends: string }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const tick = () =>
      setSeconds(
        Math.max(0, Math.floor((Date.parse(ends) - Date.now()) / 1000)),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [ends]);
  if (seconds === null) return null;
  return (
    <p>
      {seconds === 0
        ? "Offer ended"
        : `Ends in ${Math.floor(seconds / 3600)}h ${Math.floor(seconds / 60) % 60}m ${seconds % 60}s`}
    </p>
  );
}
