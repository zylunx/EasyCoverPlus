'use client';
import { useEffect, useState } from 'react';

const eventName = 'studio-notice';
export function notify(message: string) {
  window.dispatchEvent(new CustomEvent(eventName, { detail: message }));
}
export default function Notice() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    let timer: number;
    const receive = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(''), 3600);
    };
    window.addEventListener(eventName, receive);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(eventName, receive);
    };
  }, []);
  return (
    <div className="studio-notice" role="status" aria-live="polite">
      {message}
    </div>
  );
}
