"use client";
import { useEffect, useState, useCallback } from "react";

const KEY = "quietcare.v1";

export const emptyState = {
  appLang: "en",
  rx: null, // { doctor, clinic, date, patient, photo }
  meds: [], // see lib/medicine.js
  stripsPhoto: null,
  parent: { name: "", language: "mr", phone: "", hearing: "normal", meals: { breakfast: "", lunch: "", dinner: "", bedtime: "" } },
  pouches: { packedOn: null, packedUntil: null, skipped: false },
  numberSaved: false,
  testCall: null, // { at, result }
  callsStarted: false,
  callsPaused: false,
  log: [], // { date:'YYYY-MM-DD', slot, status:'taken'|'missed'|'later'|'not_eaten'|'help', at, by, said }
  alerts: [], // { id, at, kind, title, detail, open:true }
};

function read() {
  if (typeof window === "undefined") return emptyState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState;
    const s = JSON.parse(raw);
    return { ...emptyState, ...s, parent: { ...emptyState.parent, ...(s.parent || {}), meals: { ...emptyState.parent.meals, ...((s.parent || {}).meals || {}) } } };
  } catch {
    return emptyState;
  }
}

function write(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {
    // photos can overflow storage: drop them and retry
    const small = (u) => (u && u.startsWith('data:') ? null : u);
    const slim = { ...s, photos: (s.photos || []).map((p) => ({ ...p, src: small(p.src) })), rx: s.rx ? { ...s.rx, photo: small(s.rx.photo) } : null, stripsPhoto: small(s.stripsPhoto) };
    try { localStorage.setItem(KEY, JSON.stringify(slim)); } catch {}
  }
  window.dispatchEvent(new Event("quietcare:update"));
}

export function getState() { return read(); }
export function setState(patch) {
  const cur = read();
  const next = typeof patch === "function" ? patch(cur) : { ...cur, ...patch };
  write(next);
  return next;
}
export function resetAll() { localStorage.removeItem(KEY); window.dispatchEvent(new Event("quietcare:update")); }

export function useStore() {
  const [state, set] = useState(emptyState);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    set(read());
    setReady(true);
    const on = () => set(read());
    window.addEventListener("quietcare:update", on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener("quietcare:update", on); window.removeEventListener("storage", on); };
  }, []);
  const update = useCallback((p) => set(setState(p)), []);
  return [state, update, ready];
}

export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const today = (d = new Date()) => ymd(d);
