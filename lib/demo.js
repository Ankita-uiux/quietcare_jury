"use client";
// Pre-read demo prescriptions. If an uploaded photo matches one of these files, the app uses the saved reading
// instantly instead of calling the AI. Anything else still goes to the AI.

const m = (id, name, nameMr, generic, slots, food, days, purpose, purposeMr, extra = {}) => ({
  id, name, nameMr, generic, strength: "", form: "tablet",
  slots: { morning: 0, afternoon: 0, night: 0, bedtime: 0, ...slots }, food, days, sos: false, sosNote: "",
  purpose, purposeMr, rawText: "", img: 0, box: null, unclear: null, confirmed: false, source: "ai", stock: null, look: "", lookMr: "", ...extra,
});

export const DEMO_RX = {
  "rx-e": {
    doctor: "Dr. Vishal Nikam", clinic: "VSN Orthoplus Clinic", date: "29 Mar 2025", patient: "Shobha Patil", rotation: 270,
    meds: [
      m("e1", "Thiox MR", "थायॉक्स एमआर", "thiocolchicoside + aceclofenac", { night: 1 }, "after", 10, "Muscle pain", "स्नायूंच्या दुखण्यासाठी"),
      m("e2", "Fixdal-SP", "फिक्सडल एसपी", "aceclofenac + paracetamol + serratiopeptidase", { morning: 1 }, "after", 10, "Pain and swelling", "दुखणे आणि सूजेसाठी"),
      m("e3", "Tramazide DP", "ट्रामाझाइड", "tramadol + paracetamol", { afternoon: 1 }, "after", 10, "Strong pain", "जास्त दुखण्यासाठी",
        { box: [130, 607, 420, 622], unclear: { field: "Name", question: "Which medicine is line 3?", options: ["Tramazide DP", "Tramazac DP", "Something else"], weRead: "We read “Tramazide DP”; the middle letters are joined." } }),
      m("e4", "Razberg-D", "रॅझबर्ग-डी", "rabeprazole + domperidone", { morning: 1 }, "before", 10, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
      m("e5", "Pregaba MNT", "प्रेगाबा", "pregabalin + methylcobalamin + nortriptyline", { night: 1 }, "before", 20, "Nerve pain", "नसांच्या दुखण्यासाठी", { sosNote: "" }),
    ],
  },
  "rx-a": {
    doctor: "Dr. Pankaj H. Patil", clinic: "Heart & Bone Clinic", date: "14 Aug 2024", patient: "Mrs. Shobha Patil", rotation: 0,
    meds: [
      m("a1", "Dolowin Plus", "डोलोविन प्लस", "aceclofenac + paracetamol + thiocolchicoside", { morning: 1, night: 1 }, "after", 7, "Pain and swelling", "दुखणे आणि सूजेसाठी",
        { box: [555, 360, 625, 760], unclear: { field: "Dose", question: "How often is Dolowin Plus?", options: ["1 after breakfast, 1 after dinner", "1 after lunch only", "1 after breakfast only"], weRead: "Written “0—1—0” or “1—0—1”; the first mark is faint." } }),
      m("a2", "Rab-D", "रॅब-डी", "rabeprazole + domperidone", { morning: 1 }, "before", 7, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
      m("a3", "Shelcal 500", "शेलकॅल", "calcium + vitamin D3", { morning: 1, night: 1 }, "after", 15, "Bone strength", "हाडांसाठी"),
    ],
  },
  "rx-b": {
    doctor: "Dr. Pankaj H. Patil", clinic: "Heart & Bone Clinic", date: "17 Jul 2024", patient: "Shobha Patil", rotation: 0,
    meds: [
      m("b2", "Dolowin Plus", "डोलोविन प्लस", "paracetamol + ibuprofen", { morning: 1, night: 1 }, "after", 3, "Pain and swelling", "दुखणे आणि सूजेसाठी"),
      m("b3", "Rab-D", "रॅब-डी", "rabeprazole + domperidone", { morning: 1 }, "before", 3, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
    ],
  },
  "rx-b2": {
    doctor: "Dr. Pankaj H. Patil", clinic: "Heart & Bone Clinic", date: "24 Jul 2024 (follow-up)", patient: "Shobha Patil", rotation: 0,
    meds: [
      m("c1", "Shelcal 500", "शेलकॅल", "calcium + vitamin D3", { morning: 1, night: 1 }, "after", 30, "Bone strength", "हाडांसाठी",
        { box: [745, 300, 800, 760], unclear: { field: "Duration", question: "How long is Shelcal?", options: ["1 month", "15 days", "Ask the doctor"], weRead: "We read “1 month”; the bracket overlaps the word." } }),
    ],
  },
  "rx-c": {
    doctor: "Dr. Ashutosh Mungi", clinic: "Nashikroad Multi Speciality Hospital", date: "20 Oct 2021", patient: "Ankita Patil", rotation: 90,
    meds: [
      m("d1", "Vertin 24", "व्हर्टिन", "betahistine 24 mg", { morning: 1, night: 1 }, "after", 10, "Giddiness, dizziness", "चक्कर येण्यासाठी"),
      m("d2", "Arachitol Nano 60K", "अरॅकिटॉल", "vitamin D3", {}, "after", 42, "Vitamin D", "व्हिटॅमिन डी साठी", { form: "syrup", sos: true, sosNote: "Once a week, every Tuesday · 6 doses" }),
      m("d3", "Dolonex DT", "डोलोनेक्स", "piroxicam", { morning: 1, night: 1 }, "after", 5, "Pain", "दुखण्यासाठी"),
      m("d4", "Pantop-D SR", "पॅनटॉप", "pantoprazole + domperidone", { morning: 1 }, "before", 5, "Acidity, protects the stomach", "पोटासाठी, ॲसिडिटीसाठी"),
      m("d6", "Vitamin tablet (name unclear)", "जीवनसत्त्वाची गोळी", "", { morning: 1 }, "after", 30, "Ask the doctor", "डॉक्टरांनी दिलेले औषध",
        { box: [120, 550, 800, 605], unclear: { field: "Name", question: "What is the tablet after Arachitol?", options: ["Vitcofol", "Becosules", "Something else"], weRead: "Written “(T) Vti… 1-0-0 × 1 month”; the name is unclear." } }),
    ],
  },
};

// strips in each medicines photo: name -> tablets left, look, box (0-1000)
export const DEMO_MEDS = {
  "meds-a": [
    { matches: "Dolowin Plus", tabletsLeft: 10, look: "pink-and-white box, white tablet", lookMr: "गुलाबी-पांढरा डबा, पांढरी गोळी", box: [102, 48, 310, 652] },
    { matches: "Rab-D", tabletsLeft: 10, look: "silver strip, capsule", lookMr: "चांदीचे पाकीट, कॅप्सूल", box: [322, 382, 578, 885] },
    { matches: "Shelcal 500", tabletsLeft: 15, look: "blue-and-white box, white tablet", lookMr: "निळा-पांढरा डबा, पांढरी गोळी", box: [588, 96, 888, 538] },
  ],
  "meds-b": [
    { matches: "Dolowin Plus", tabletsLeft: 10, look: "pink-and-white box, white tablet", lookMr: "गुलाबी-पांढरा डबा, पांढरी गोळी", box: [231, 193, 468, 807] },
    { matches: "Rab-D", tabletsLeft: 10, look: "silver strip, capsule", lookMr: "चांदीचे पाकीट, कॅप्सूल", box: [459, 202, 866, 798] },
  ],
  "meds-b2": [
    { matches: "Shelcal 500", tabletsLeft: 45, look: "blue-and-white box and bottle", lookMr: "निळा-पांढरा डबा आणि बाटली", box: [192, 105, 582, 678] },
  ],
  "meds-c": [
    { matches: "Vertin 24", tabletsLeft: 15, look: "white-and-purple box, small white tablet", lookMr: "पांढरा-जांभळा डबा, छोटी पांढरी गोळी", box: [78, 46, 334, 504] },
    { matches: "Arachitol Nano 60K", tabletsLeft: 4, look: "blue-and-yellow box", lookMr: "निळा-पिवळा डबा", box: [121, 531, 379, 935] },
    { matches: "Dolonex DT", tabletsLeft: 15, look: "orange-and-white box, white tablet", lookMr: "केशरी-पांढरा डबा, पांढरी गोळी", box: [579, 59, 809, 508] },
    { matches: "Pantop-D SR", tabletsLeft: 15, look: "gold strip, capsule", lookMr: "सोनेरी पाकीट, कॅप्सूल", box: [405, 524, 619, 909] },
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
    return best && best.d <= 80 ? best.k : null; // 256 bits; small distance = same photo
  } catch { return null; }
}

// Build the same answer shape as /api/read-photos from matched demo photos
export function demoResult(keys) {
  const rxKeys = keys.filter((k) => k && DEMO_RX[k]);
  if (!rxKeys.length) return null;
  const rx = DEMO_RX[rxKeys[rxKeys.length - 1]]; // latest page wins
  const rxIndex = keys.lastIndexOf(rxKeys[rxKeys.length - 1]);
  // If the medicines photo wasn't recognised (e.g. compressed by WhatsApp), assume it's the pair of this prescription.
  const PAIR = { "rx-a": "meds-a", "rx-b": "meds-b", "rx-b2": "meds-b2", "rx-c": "meds-c" };
  let stripIdx = keys.findIndex((k) => k && DEMO_MEDS[k]);
  if (stripIdx < 0 && PAIR[rxKeys[rxKeys.length - 1]] && keys.length > 1) {
    stripIdx = keys.findIndex((k, i) => i !== rxIndex && !DEMO_RX[k]);
    if (stripIdx >= 0) keys[stripIdx] = PAIR[rxKeys[rxKeys.length - 1]];
  }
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
