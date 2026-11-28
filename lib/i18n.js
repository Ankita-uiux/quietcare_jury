"use client";
import { useStore } from "./store";
// Caregiver app language. Keys are the English text.
const D = {
  mr: {
    "Add photos": "फोटो जोडा", "The prescription, and the medicines you bought. Any order.": "प्रिस्क्रिप्शन आणि आणलेली औषधे. कोणत्याही क्रमाने.", "Prescription": "प्रिस्क्रिप्शन", "Every page": "प्रत्येक पान", "Medicines you bought": "आणलेली औषधे", "Strips flat, names up · optional": "पाकिटे सरळ, नावे वर · ऐच्छिक", "Both fit in one photo? That works too.": "दोन्ही एकाच फोटोत? तेही चालेल.", "Take photos": "फोटो काढा", "Add another": "आणखी जोडा", "Camera": "कॅमेरा", "Gallery": "गॅलरी", "Read": "वाचा", "photo": "फोटो", "photos": "फोटो", "Reading your photos": "फोटो वाचत आहे",
    "Welcome to Quietcare": "क्वायटकेअरमध्ये स्वागत", "Turn your parent’s prescription and available medicines into a clear routine.": "आई-बाबांचे प्रिस्क्रिप्शन आणि घरची औषधे यांचा सोपा दिनक्रम बनवा.",
    "Add a prescription": "प्रिस्क्रिप्शन जोडा", "I already have an account": "माझे खाते आधीच आहे",
    "Photo of the prescription": "प्रिस्क्रिप्शनचा फोटो", "Fit the whole page. Good light, no shadow.": "पूर्ण पान दिसू द्या. चांगला उजेड, सावली नको.",
    "Take photo": "फोटो काढा", "Choose from gallery": "गॅलरीतून निवडा", "Read prescription": "प्रिस्क्रिप्शन वाचा", "Reading the prescription": "प्रिस्क्रिप्शन वाचत आहे",
    "Photo of the medicines": "औषधांचा फोटो", "All strips flat, names facing up.": "सर्व पाकिटे सरळ, नावे वर दिसतील अशी.", "I’ll do this later": "नंतर करेन",
    "Counts look right": "मोजणी बरोबर आहे", "Continue": "पुढे", "Continue anyway": "तरीही पुढे",
    "About your parent": "आई-बाबांविषयी", "What do you call them?": "तुम्ही त्यांना काय म्हणता?", "Language of the call": "फोनची भाषा", "Their phone number": "त्यांचा फोन नंबर", "When do they usually eat?": "ते साधारण कधी जेवतात?",
    "Make the pouches": "पिशव्या तयार करा", "Print the label sheet": "लेबल शीट प्रिंट करा", "Stick a label on each pouch": "प्रत्येक पिशवीवर लेबल लावा", "Put the strips in": "पाकिटे आत ठेवा", "Start packing": "भरायला सुरू करा", "Do it later": "नंतर करा",
    "Calls start today": "फोन आजपासून सुरू", "Start calls": "फोन सुरू करा", "Change meal times": "जेवणाच्या वेळा बदला",
    "All taken today": "आज सर्व घेतले", "All taken so far today": "आतापर्यंत सर्व घेतले", "Calls are on today": "आज फोन सुरू आहेत", "Needs attention": "लक्ष द्या",
    "Coming up": "पुढे", "Add prescription": "प्रिस्क्रिप्शन जोडा", "This week": "हा आठवडा", "For the doctor visit": "डॉक्टरांच्या भेटीसाठी",
  },
  hi: {
    "Add photos": "फ़ोटो जोड़ें", "The prescription, and the medicines you bought. Any order.": "पर्चा और ख़रीदी हुई दवाएँ। किसी भी क्रम में।", "Prescription": "पर्चा", "Every page": "हर पन्ना", "Medicines you bought": "ख़रीदी हुई दवाएँ", "Strips flat, names up · optional": "पत्तियाँ सीधी, नाम ऊपर · वैकल्पिक", "Both fit in one photo? That works too.": "दोनों एक फ़ोटो में? वह भी चलेगा।", "Take photos": "फ़ोटो लें", "Add another": "और जोड़ें", "Camera": "कैमरा", "Gallery": "गैलरी", "Read": "पढ़ें", "photo": "फ़ोटो", "photos": "फ़ोटो", "Reading your photos": "फ़ोटो पढ़ रहे हैं",
    "Welcome to Quietcare": "क्वायटकेयर में स्वागत है", "Turn your parent’s prescription and available medicines into a clear routine.": "माता-पिता के पर्चे और घर की दवाओं से एक आसान दिनचर्या बनाइए।",
    "Add a prescription": "पर्चा जोड़ें", "I already have an account": "मेरा खाता पहले से है",
    "Photo of the prescription": "पर्चे की फ़ोटो", "Fit the whole page. Good light, no shadow.": "पूरा पन्ना दिखे। अच्छी रोशनी, छाया नहीं।",
    "Take photo": "फ़ोटो लें", "Choose from gallery": "गैलरी से चुनें", "Read prescription": "पर्चा पढ़ें", "Reading the prescription": "पर्चा पढ़ रहे हैं",
    "Photo of the medicines": "दवाओं की फ़ोटो", "All strips flat, names facing up.": "सारी पत्तियाँ सीधी, नाम ऊपर।", "I’ll do this later": "बाद में करूँगी",
    "Counts look right": "गिनती सही है", "Continue": "आगे", "Continue anyway": "फिर भी आगे",
    "About your parent": "माता-पिता के बारे में", "What do you call them?": "आप उन्हें क्या कहते हैं?", "Language of the call": "कॉल की भाषा", "Their phone number": "उनका फ़ोन नंबर", "When do they usually eat?": "वे आमतौर पर कब खाते हैं?",
    "Make the pouches": "थैलियाँ तैयार करें", "Print the label sheet": "लेबल शीट प्रिंट करें", "Stick a label on each pouch": "हर थैली पर लेबल लगाएँ", "Put the strips in": "पत्तियाँ अंदर रखें", "Start packing": "भरना शुरू करें", "Do it later": "बाद में करें",
    "Calls start today": "कॉल आज से शुरू", "Start calls": "कॉल शुरू करें", "Change meal times": "खाने का समय बदलें",
    "All taken today": "आज सब ले लीं", "All taken so far today": "अब तक सब ले लीं", "Calls are on today": "आज कॉल चालू हैं", "Needs attention": "ध्यान दें",
    "Coming up": "आगे", "Add prescription": "पर्चा जोड़ें", "This week": "यह हफ़्ता", "For the doctor visit": "डॉक्टर के लिए",
  },
};
export function useT() {
  const [s] = useStore();
  return (t) => (s.appLang && D[s.appLang]?.[t]) || t;
}
export const LANG_LABEL = { en: "English", mr: "मराठी", hi: "हिंदी" };
