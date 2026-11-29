"use client";
// Translates the whole caregiver UI by swapping English text on screen (EN / मराठी / हिंदी).
import { useEffect } from "react";
import { tr } from "@/lib/dict";

const ORIG = new WeakMap(); // text node -> original English
const ATTR = ["placeholder", "aria-label"];

function lang() { try { return JSON.parse(localStorage.getItem("quietcare.v1") || "{}").appLang || "en"; } catch { return "en"; } }
function skip(el) { return !el || el.closest?.("[data-notr], script, style, textarea") ; }

function doNode(n, l) {
  if (n.nodeType === 3) {
    if (skip(n.parentElement)) return;
    let orig = ORIG.get(n);
    const cur = n.nodeValue;
    if (orig == null || (cur !== orig.shown)) { orig = { en: cur, shown: cur }; }
    const raw = orig.en, t = raw.trim();
    if (!t || !/[A-Za-z]/.test(t)) return;
    const out = l === "en" ? null : tr(t, l);
    const next = out ? raw.replace(t, out) : raw;
    orig.shown = next; ORIG.set(n, orig);
    if (n.nodeValue !== next) n.nodeValue = next;
  } else if (n.nodeType === 1) {
    if (skip(n)) return;
    for (const a of ATTR) {
      if (!n.hasAttribute(a)) continue;
      const key = "data-en-" + a;
      const cur = n.getAttribute(a);
      if (!n.hasAttribute(key) || n.getAttribute("data-shown-" + a) !== cur) n.setAttribute(key, cur);
      const en = n.getAttribute(key);
      const next = (l !== "en" && tr(en, l)) || en;
      n.setAttribute("data-shown-" + a, next);
      if (cur !== next) n.setAttribute(a, next);
    }
    n.childNodes.forEach((c) => doNode(c, l));
  }
}

export default function AutoTranslate() {
  useEffect(() => {
    let l = lang(), busy = false;
    const run = (root = document.body) => { busy = true; doNode(root, l); document.documentElement.lang = l === "en" ? "en" : l; busy = false; };
    const mo = new MutationObserver((ms) => {
      if (busy) return;
      busy = true;
      for (const m of ms) {
        if (m.type === "characterData") doNode(m.target, l);
        else if (m.type === "attributes") doNode(m.target, l);
        else m.addedNodes.forEach((n) => doNode(n, l));
      }
      busy = false;
    });
    run();
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    const onUpd = () => { const nl = lang(); if (nl !== l) { l = nl; run(); } };
    window.addEventListener("quietcare:update", onUpd); window.addEventListener("storage", onUpd);
    return () => { mo.disconnect(); window.removeEventListener("quietcare:update", onUpd); window.removeEventListener("storage", onUpd); };
  }, []);
  return null;
}
