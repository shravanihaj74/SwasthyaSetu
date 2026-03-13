import { useState, useEffect, useRef, useCallback } from "react";

/**
 * AI Symptom Checker Component
 * Integrated into SwasthyaSetu Patient Dashboard.
 */

const LANGUAGES = [
  { code: "english", label: "English", flag: "🇬🇧" },
  { code: "hindi", label: "हिंदी", flag: "🇮🇳" },
  { code: "marathi", label: "मराठी", flag: "🟠" },
];

const QUICK_SYMPTOMS = [
  { label: "Fever", icon: "🌡️" },
  { label: "Headache", icon: "🤕" },
  { label: "Cough", icon: "😮💨" },
  { label: "Chest Pain", icon: "💔" },
  { label: "Stomach Pain", icon: "🤢" },
  { label: "Vomiting", icon: "🤮" },
  { label: "Weakness", icon: "😓" },
  { label: "Breathlessness", icon: "😤" },
  { label: "Diarrhea", icon: "🚽" },
  { label: "Body Ache", icon: "🦴" },
];

const API_BASE = "http://localhost:5000/api/ai";

function getAgeGroup(age) {
  const a = parseInt(age);
  if (a <= 2) return "infant";
  if (a <= 12) return "child";
  if (a <= 17) return "teen";
  if (a <= 59) return "adult";
  return "senior";
}

function feverDoctorLine(age, lang) {
  const g = getAgeGroup(age);
  const lines = {
    infant: { english: "Infant under 2 — see a doctor TODAY.", hindi: "2 साल से छोटे बच्चे को — आज ही डॉक्टर को दिखाएं।", marathi: "2 वर्षांखालील बाळाला — आजच डॉक्टरांना दाखवा।" },
    child: { english: "Fever above 103°F or child seems very weak.", hindi: "103°F से ज़्यादा या बच्चा बहुत कमज़ोर लगे।", marathi: "103°F पेक्षा जास्त किंवा मूल खूप अशक्त वाटत असल्यास।" },
    teen: { english: "Fever above 103°F or with rash/vomiting.", hindi: "103°F से ज़्यादा या दाने/उल्टी भी हो।", marathi: "103°F पेक्षा जास्त किंवा पुरळ/उलटी असल्यास।" },
    adult: { english: "Fever above 103°F or with difficulty breathing.", hindi: "103°F से ज़्यादा या सांस लेने में तकलीफ़ हो।", marathi: "103°F पेक्षा जास्त किंवा श्वास घेण्यास त्रास होत असल्यास।" },
    senior: { english: "Fever above 101°F — seniors should see a doctor sooner.", hindi: "101°F से ज़्यादा — बुज़ुर्गों को जल्दी डॉक्टर मिलना चाहिए।", marathi: "101°F पेक्षा जास्त — वृद्धांनी लवकर डॉक्टरांना भेटावे।" },
  };
  return lines[g][lang] || lines[g]["english"];
}

const OFFLINE_CACHE = {
  fever: (age, lang) => {
    const doctorLine = feverDoctorLine(age, lang);
    const base = {
      english: `**Possible Conditions:**\nCommon cold or viral infection.\n\n**Home Care Advice:**\n• Drink plenty of water and rest\n• Take paracetamol if above 101°F\n\n**Urgency:** LOW\nMost fevers resolve in 2–3 days with rest.\n\n**When to See Doctor:**\n`,
      hindi: `**संभावित कारण:**\nसर्दी-जुकाम या वायरल बुखार।\n\n**घरेलू उपाय:**\n• खूब पानी पिएं और आराम करें\n• 101°F से ज़्यादा हो तो पैरासिटामोल लें\n\n**तात्कालिकता:** LOW\nज़्यादातर बुखार 2–3 दिन में ठीक होता है।\n\n**डॉक्टर कब मिलें:**\n`,
      marathi: `**संभाव्य कारणे:**\nसर्दी किंवा विषाणूजन्य संसर्ग।\n\n**घरगुती उपाय:**\n• भरपूर पाणी प्या आणि विश्रांती घ्या\n• 101°F पेक्षा जास्त असल्यास पॅरासिटामोल घ्या\n\n**तातडीपणा:** LOW\nताप 2–3 दिवसांत बरा होतो।\n\n**डॉक्टरांना कधी भेटावे:**\n`,
    };
    return (base[lang] || base["english"]) + doctorLine;
  },
  headache: (_age, lang) => ({
    english: `**Possible Conditions:**\nTension headache or dehydration.\n\n**Home Care Advice:**\n• Drink 2–3 glasses of water\n• Rest in a quiet room\n\n**Urgency:** LOW\nMost headaches improve with rest and water.`,
    hindi: `**संभावित कारण:**\nतनाव या पानी की कमी से सिरदर्द।\n\n**घरेलू उपाय:**\n• तुरंत 2–3 गिलास पानी पिएं\n• अंधेरे कमरे में आराम करें\n\n**तात्कालिकता:** LOW\nआराम और पानी से ज़्यादातर सिरदर्द ठीक होता है।`,
    marathi: `**संभाव्य कारणे:**\nताण किंवा पाण्याची कमतरता।\n\n**घरगुती उपाय:**\n• लगेच 2–3 ग्लास पाणी प्या\n• अंधाऱ्या खोलीत विश्रांती घ्या\n\n**तातडीपणा:** LOW\nविश्रांती आणि पाण्याने डोकेदुखी बरी होते।`,
  }[lang] || `**Possible Conditions:**\nTension headache or dehydration.`),
};

const SYMPTOM_ALIASES = {
  fever: ["fever", "बुखार", "bukhar", "ताप", "jwara", "taap"],
  headache: ["headache", "सिरदर्द", "sir dard", "डोकेदुखी", "dokedukhi"],
};

const URGENCY_CONFIG = {
  LOW: { color: "#16a34a", bg: "#f0fdf4", border: "#86efac", icon: "✅", bar: "#22c55e", label: { english: "Low — Home Care OK", hindi: "कम — घर पर ठीक होगा", marathi: "कमी — घरी ठीक होईल" } },
  MEDIUM: { color: "#d97706", bg: "#fffbeb", border: "#fcd34d", icon: "⚠️", bar: "#f59e0b", label: { english: "Medium — Visit Doctor Soon", hindi: "मध्यम — जल्द डॉक्टर मिलें", marathi: "मध्यम — लवकर डॉक्टरकडे जा" } },
  HIGH: { color: "#dc2626", bg: "#fef2f2", border: "#fca5a5", icon: "🚨", bar: "#ef4444", label: { english: "HIGH — See Doctor NOW!", hindi: "ज़रूरी — तुरंत डॉक्टर!", marathi: "तातडीचे — आत्ताच डॉक्टरकडे जा!" } },
};

export default function SymptomChecker({ onClose }) {
  const [lang, setLang] = useState("english");
  const [age, setAge] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [chatMode, setChatMode] = useState(false);
  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const toggleSymptom = (s) => setSelected(prev => prev.some(x => x.label === s.label) ? prev.filter(x => x.label !== s.label) : [...prev, s]);

  useEffect(() => {
    if (selected.length) setSymptoms(selected.map(s => s.label).join(", "));
  }, [selected]);

  const analyze = async () => {
    console.log("Analyze clicked. Symptoms:", symptoms, "Age:", age);
    if (!age) {
      setError("Please enter your Age.");
      return;
    }
    if (!symptoms.trim()) {
      setError("Please describe your symptoms or select one above.");
      return;
    }
    setLoading(true); setResult(null); setError(null);

    const lower = symptoms.toLowerCase();
    const match = Object.entries(SYMPTOM_ALIASES).find(([, aliases]) => aliases.some(a => lower.includes(a)));
    
    if (match && OFFLINE_CACHE[match[0]]) {
      await new Promise(r => setTimeout(r, 600));
      const cachedText = OFFLINE_CACHE[match[0]](age, lang);
      const urgency = cachedText.toUpperCase().includes("HIGH") ? "HIGH" : cachedText.toUpperCase().includes("MEDIUM") ? "MEDIUM" : "LOW";
      setResult({ text: cachedText, urgency, symptoms, age, lang, time: new Date(), fromCache: true });
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms, age, lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");
      const text = data.result;
      const urgency = text.toUpperCase().includes("HIGH") ? "HIGH" : text.toUpperCase().includes("MEDIUM") ? "MEDIUM" : "LOW";
      setResult({ text, urgency, symptoms, age, lang, time: new Date(), fromCache: false });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatMsgs(prev => [...prev, { role: "user", text: msg }]);
    setChatLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms, age, lang, history: chatMsgs.map(m => m.text).join("\n"), userMessage: msg }),
      });
      const data = await res.json();
      setChatMsgs(prev => [...prev, { role: "assistant", text: data.result || "Please see a doctor." }]);
    } catch {
      setChatMsgs(prev => [...prev, { role: "assistant", text: "Error connecting to AI." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const cfg = result ? URGENCY_CONFIG[result.urgency] : null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(7, 21, 32, 0.95)', padding: '20px', overflowY: 'auto' }}>
      <div style={{ maxWidth: '500px', margin: '0 auto', background: '#0e2d40', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)', padding: '24px', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>✕</button>
        
        <h2 style={{ color: '#fff', fontSize: '22px', fontWeight: 800, marginBottom: '20px' }}>🤖 AI Health Assistant</h2>

        {!result ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '20px' }}>
              {LANGUAGES.map(l => (
                <button key={l.code} onClick={() => setLang(l.code)} style={{ padding: '8px', borderRadius: '10px', background: lang === l.code ? '#10b981' : '#1e3a5f', color: '#fff', border: 'none', fontSize: '13px', cursor: 'pointer' }}>{l.flag} {l.label}</button>
              ))}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ color: '#94a3b8', fontSize: '12px', display: 'block', marginBottom: '8px' }}>AGE</label>
              <input type="number" value={age} onChange={e => setAge(e.target.value)} placeholder="Years" style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#1e3a5f', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }} />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ color: '#94a3b8', fontSize: '12px', display: 'block', marginBottom: '8px' }}>QUICK SYMPTOMS</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {QUICK_SYMPTOMS.map(s => (
                  <button key={s.label} onClick={() => toggleSymptom(s)} style={{ padding: '6px 12px', borderRadius: '20px', background: selected.some(x => x.label === s.label) ? '#10b981' : '#1e3a5f', border: 'none', color: '#fff', fontSize: '12px', cursor: 'pointer' }}>{s.icon} {s.label}</button>
                ))}
              </div>
            </div>

            <textarea value={symptoms} onChange={e => setSymptoms(e.target.value)} placeholder="Describe symptoms..." rows={3} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#1e3a5f', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '20px' }} />

            <button 
              onClick={analyze} 
              style={{ 
                width: '100%', 
                padding: '14px', 
                borderRadius: '12px', 
                background: loading ? '#334155' : '#10b981', 
                color: '#fff', 
                border: 'none', 
                fontWeight: 800, 
                cursor: loading ? 'wait' : 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {loading ? 'Analyzing...' : '🩺 Analyze Symptoms'}
            </button>
          </>
        ) : (
          <div>
            <div style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: '15px', padding: '16px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: cfg.color, fontWeight: 900, marginBottom: '8px' }}>{cfg.icon} {cfg.label[result.lang]}</div>
              <div style={{ whiteSpace: 'pre-wrap', color: '#1e293b', fontSize: '14px', lineHeight: 1.6 }}>{result.text.replace(/\*\*/g, '')}</div>
            </div>

            <button onClick={() => setChatMode(!chatMode)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#3b82f6', color: '#fff', border: 'none', marginBottom: '10px', fontWeight: 700 }}>💬 Ask Follow-up Question</button>
            <button onClick={() => setResult(null)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#475569', color: '#fff', border: 'none', fontWeight: 700 }}>← Back</button>

            {chatMode && (
              <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '12px' }}>
                  {chatMsgs.map((m, i) => (
                    <div key={i} style={{ marginBottom: '8px', padding: '8px 12px', borderRadius: '10px', background: m.role === 'user' ? '#10b981' : '#1e3a5f', color: '#fff', alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start' }}>{m.text}</div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type here..." style={{ flex: 1, padding: '10px', borderRadius: '8px', background: '#1e3a5f', color: '#fff', border: 'none' }} />
                  <button onClick={sendChat} style={{ padding: '10px 20px', borderRadius: '8px', background: '#10b981', color: '#fff', border: 'none' }}>Send</button>
                </div>
              </div>
            )}
          </div>
        )}

        {error && <div style={{ color: '#ef4444', marginTop: '12px', textAlign: 'center' }}>⚠️ {error}</div>}
      </div>
    </div>
  );
}
