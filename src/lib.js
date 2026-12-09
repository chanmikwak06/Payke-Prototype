// No-build React: htm gives JSX-like templates without a compiler (same setup as the Metrolink prototype).
import React from 'react';
import htm from 'htm';

export const html = htm.bind(React.createElement);
export const { useState, useEffect, useRef, useContext, createContext, useCallback, useMemo, useLayoutEffect, Fragment } = React;

export const asset = path => (!path ? '' : /^(https?:|data:)/.test(path) ? path : new URL('./assets/' + path, document.baseURI).href);  // live products carry absolute image URLs
export const cx = (...parts) => parts.filter(Boolean).join(' ');
export const yen = n => `¥${Math.round(n).toLocaleString('en-US')}`;
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Simple local persistence; every read/write is guarded (private mode, blocked storage).
export const persist = {
  get(key, fallback) { try { const v = localStorage.getItem('payke.' + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('payke.' + key, JSON.stringify(value)); } catch { /* storage unavailable */ } },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith('payke.')).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ } },
};

// Relative day label for Recent and History lists.
export function dayLabel(ts) {
  const d = new Date(ts), now = new Date();
  const days = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
export const clock = ts => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
