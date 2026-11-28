"use client";
// Pre-read demo prescriptions. If an uploaded photo matches one of these files, the app uses the saved reading
// instantly instead of calling the AI. Anything else still goes to the AI.

const m = (id, name, nameMr, generic, slots, food, days, purpose, purposeMr, extra = {}) => ({
  id, name, nameMr, generic, strength: "", form: "tablet",
  slots: { morning: 0, afternoon: 0, night: 0, bedtime: 0, ...slots }, food, days, sos: false, sosNote: "",
  purpose, purposeMr, rawText: "", img: 0, box: null, unclear: null, confirmed: false, source: "ai", stock: null, look: "", lookMr: "", ...extra,
});

export const DEMO_RX = {
  "rx-a": {
    doctor: "Dr. Pankaj H. Patil", clinic: "Heart & Bone Clinic", date: "14 Aug 2024", patient: "Mrs. Shobha Patil", rotation: 0,
    meds: [
      m("a1", "Dolowin Plus", "डोलोविन प्लस", "aceclofenac + paracetamol + thiocolchicoside", { morning: 1, night: 1 }, "after", 7, "Pain and swelling", "दुखणे आणि सूजेसाठी",
        { box: [555, 360, 625, 760], unclear: { field: "Dose", question: "How often is Dolowin Plus?", options: ["1 after breakfast, 1 after dinner", "1 after lunch only", "1 after breakfast only"], weRead: "Written “0—1—0” or “1—0—1”; the first mark is faint." } }),
      m("a2", "Rapp-D", "रॅप-डी", "rabeprazole + domperidone", { morning: 1 }, "before", 7, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
      m("a3", "Skelcal-D", "स्केलकॅल-डी", "calcium + vitamin D3", { morning: 1, night: 1 }, "after", 15, "Bone strength", "हाडांसाठी"),
      m("a4", "Ocis", "ओसिस", "", { morning: 1, night: 1 }, "after", 15, "Ask the doctor", "डॉक्टरांनी दिलेले औषध"),
    ],
  },
  "rx-b": {
    doctor: "Dr. Pankaj H. Patil", clinic: "Heart & Bone Clinic", date: "17 Jul 2024", patient: "Shobha Patil", rotation: 0,
    meds: [
      m("b1", "Trigfast", "ट्रिगफास्ट", "thiocolchicoside + aceclofenac", { morning: 1, night: 1 }, "after", 3, "Muscle pain", "स्नायूंच्या दुखण्यासाठी"),
      m("b2", "Dolowin Plus", "डोलोविन प्लस", "paracetamol + ibuprofen", { morning: 1, night: 1 }, "after", 3, "Pain and swelling", "दुखणे आणि सूजेसाठी"),
      m("b3", "Rapp-D", "रॅप-डी", "rabeprazole + domperidone", { morning: 1 }, "before", 3, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
    ],
  },
  "rx-b2": {
    doctor: "Dr. Pankaj H. Patil", clinic: "Heart & Bone Clinic", date: "24 Jul 2024 (follow-up)", patient: "Shobha Patil", rotation: 0,
    meds: [
      m("c1", "Skelcal-D", "स्केलकॅल-डी", "calcium + vitamin D3", { morning: 1, night: 1 }, "after", 30, "Bone strength", "हाडांसाठी"),
      m("c2", "Ocis", "ओसिस", "", { morning: 1, night: 1 }, "after", 30, "Ask the doctor", "डॉक्टरांनी दिलेले औषध",
        { box: [800, 300, 850, 760], unclear: { field: "Name", question: "Which medicine is this line?", options: ["Ocis", "Osis", "Something else"], weRead: "We read “Ocis”; the letters are joined." } }),
      m("c3", "Aclonex", "अक्लोनेक्स", "aceclofenac", {}, "after", 30, "Pain, only if needed", "दुखत असेल तरच", { sos: true, sosNote: "Only if pain, 1 tablet" }),
    ],
  },
  "rx-c": {
    doctor: "Dr. Ashutosh Mungi", clinic: "Nashikroad Multi Speciality Hospital", date: "20 Oct 2021", patient: "Ankita Patil", rotation: 90,
    meds: [
      m("d1", "Vertin 24", "व्हर्टिन", "betahistine 24 mg", { morning: 1, night: 1 }, "after", 10, "Giddiness, dizziness", "चक्कर येण्यासाठी"),
      m("d2", "Arachitol 60,000 IU", "अरॅकिटॉल", "vitamin D3", {}, "after", 42, "Vitamin D", "व्हिटॅमिन डी साठी", { form: "syrup", sos: true, sosNote: "Once a week, every Tuesday · 6 doses" }),
      m("d3", "Dolonex DT", "डोलोनेक्स", "piroxicam", { morning: 1, night: 1 }, "after", 5, "Pain", "दुखण्यासाठी"),
      m("d4", "Pantop-DSR", "पॅनटॉप", "pantoprazole + domperidone", { morning: 1 }, "before", 5, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
      m("d5", "Neurokind injection", "न्यूरोकाइंड", "methylcobalamin", {}, "after", 5, "Nerves, vitamin B12", "नसांसाठी", { form: "injection", sos: true, sosNote: "Injection given by nurse · 5 doses" }),
      m("d6", "Vitamin tablet (name unclear)", "जीवनसत्त्वाची गोळी", "", { morning: 1 }, "after", 30, "Ask the doctor", "डॉक्टरांनी दिलेले औषध",
        { box: [120, 550, 800, 605], unclear: { field: "Name", question: "What is the tablet after Arachitol?", options: ["Vitcofol", "Becosules", "Something else"], weRead: "Written “(T) Vti… 1-0-0 × 1 month”; the name is unclear." } }),
    ],
  },
};

// strips in each medicines photo: name -> tablets left, look, box (0-1000)
export const DEMO_MEDS = {
  "meds-a": [
    { matches: "Dolowin Plus", tabletsLeft: 10, look: "silver strip, long white tablet", lookMr: "चांदीचे पाकीट, लांब पांढरी गोळी", box: [80, 120, 500, 460] },
    { matches: "Rapp-D", tabletsLeft: 9, look: "pink capsule", lookMr: "गुलाबी कॅप्सूल", box: [95, 560, 490, 890] },
    { matches: "Skelcal-D", tabletsLeft: 14, look: "white box, long white tablet", lookMr: "पांढरा डबा, लांब पांढरी गोळी", box: [560, 40, 910, 580] },
    { matches: "Ocis", tabletsLeft: 8, look: "orange strip, round orange tablet", lookMr: "केशरी पाकीट, गोल केशरी गोळी", box: [515, 610, 925, 950] },
  ],
  "meds-b": [
    { matches: "Trigfast", tabletsLeft: 8, look: "yellow strip, yellow tablet", lookMr: "पिवळे पाकीट, पिवळी गोळी", box: [225, 35, 495, 525] },
    { matches: "Dolowin Plus", tabletsLeft: 10, look: "silver strip, white tablet", lookMr: "चांदीचे पाकीट, पांढरी गोळी", box: [275, 545, 560, 975] },
    { matches: "Rapp-D", tabletsLeft: 8, look: "pink capsule", lookMr: "गुलाबी कॅप्सूल", box: [570, 240, 855, 750] },
  ],
  "meds-c": [
    { matches: "Vertin 24", tabletsLeft: 10, look: "silver strip, small white round", lookMr: "चांदीचे पाकीट, छोटी पांढरी गोळी", box: [130, 55, 470, 340] },
    { matches: "Arachitol 60,000 IU", tabletsLeft: 6, look: "small brown bottle", lookMr: "छोटी तपकिरी बाटली", box: [140, 430, 430, 580] },
    { matches: "Dolonex DT", tabletsLeft: 12, look: "silver strip, small yellow round", lookMr: "चांदीचे पाकीट, छोटी पिवळी गोळी", box: [515, 50, 900, 335] },
    { matches: "Pantop-DSR", tabletsLeft: 10, look: "red-and-white capsule", lookMr: "लाल-पांढरी कॅप्सूल", box: [520, 365, 950, 690] },
    { matches: "Neurokind injection", tabletsLeft: 1, look: "white box", lookMr: "पांढरा डबा", box: [520, 715, 890, 980] },
  ],
  "meds-d": [
    { printedName: "Glycomet", tabletsLeft: 20 }, { printedName: "Telma 40", tabletsLeft: 15 }, { printedName: "Lipvas 20", tabletsLeft: 10 },
    { printedName: "Dolo-500", tabletsLeft: 30 }, { printedName: "Ecosprin 75", tabletsLeft: 14 }, { printedName: "Pan 40", tabletsLeft: 15 },
  ],
};

// ---- tiny image fingerprint (difference hash) ----
async function hashOf(src) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const c = document.createElement("canvas"); c.width = 17; c.height = 16;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0, 17, 16);
  const d = g.getImageData(0, 0, 17, 16).data; const bits = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = (y * 17 + x) * 4, b = a + 4; bits.push(d[a] + d[a + 1] + d[a + 2] > d[b] + d[b + 1] + d[b + 2] ? 1 : 0); }
  return bits;
}
let refs = null;
async function references() {
  if (refs) return refs;
  const keys = [...Object.keys(DEMO_RX), ...Object.keys(DEMO_MEDS)];
  refs = await Promise.all(keys.map(async (k) => ({ k, h: await hashOf(`/demo/${k}.jpg`) })));
  return refs;
}
export async function identify(previewSrc) {
  try {
    const h = await hashOf(previewSrc);
    const best = (await references()).map((r) => ({ k: r.k, d: r.h.reduce((n, b, i) => n + (b !== h[i]), 0) })).sort((a, b) => a.d - b.d)[0];
    return best && best.d <= 64 ? best.k : null; // 256 bits; small distance = same photo
  } catch { return null; }
}

// Build the same answer shape as /api/read-photos from matched demo photos
export function demoResult(keys) {
  const rxKeys = keys.filter((k) => k && DEMO_RX[k]);
  if (!rxKeys.length) return null;
  const rx = DEMO_RX[rxKeys[rxKeys.length - 1]]; // latest page wins
  const rxIndex = keys.lastIndexOf(rxKeys[rxKeys.length - 1]);
  const stripIdx = keys.findIndex((k) => k && DEMO_MEDS[k]);
  const strips = stripIdx >= 0 ? DEMO_MEDS[keys[stripIdx]] : [];
  const meds = rx.meds.map((md) => {
    const hit = strips.find((s) => s.matches === md.name);
    return { ...md, id: md.id + "_" + Math.random().toString(36).slice(2, 5), img: rxIndex,
      ...(hit ? { stock: hit.tabletsLeft, look: hit.look, lookMr: hit.lookMr, printedName: hit.matches, stripImg: stripIdx, stripBox: hit.box } : {}) };
  });
  return {
    model: "pre-read", doctor: rx.doctor, clinic: rx.clinic, date: rx.date, patient: rx.patient, meds,
    photos: keys.map((k, i) => ({ index: i, kind: DEMO_RX[k] ? "prescription" : DEMO_MEDS[k] ? "medicines" : "other", rotation: DEMO_RX[k]?.rotation || 0 })),
    extras: strips.filter((s) => !s.matches || !rx.meds.some((x) => x.name === s.matches)).map((s) => s.printedName || s.matches),
  };
}
