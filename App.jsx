import { useState, useRef, useEffect, useCallback } from "react";

const API_URL = "http://localhost:5000/api/chat";


function NeuralCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animId, nodes = [];
    const resize = () => {
      const r = canvas.parentElement.getBoundingClientRect();
      canvas.width = r.width; canvas.height = r.height;
      nodes = Array.from({ length: 55 }, () => ({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
        r: Math.random() * 1.5 + .4, pulse: Math.random() * Math.PI * 2,
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      nodes.forEach(n => {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
        n.pulse += .016;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(124,255,103,${.3 + Math.sin(n.pulse) * .2})`;
        ctx.fill();
      });
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 140) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = `rgba(124,255,103,${(1 - d / 140) * .1})`;
            ctx.lineWidth = .5; ctx.stroke();
          }
        }
      animId = requestAnimationFrame(draw);
    };
    resize(); draw();
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(animId); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, opacity: .3, pointerEvents: "none", zIndex: 0 }} />;
}


function StreamingBubble({ text }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDisplayed(""); setDone(false);
    let i = 0;
    const tick = () => { if (i < text.length) { setDisplayed(text.slice(0, ++i)); setTimeout(tick, 16 + Math.random() * 18); } else setDone(true); };
    const t = setTimeout(tick, 60);
    return () => clearTimeout(t);
  }, [text]);
  return <span>{displayed}{!done && <span style={{ display: "inline-block", width: 2, height: 13, background: "#7cff67", marginLeft: 2, verticalAlign: "middle", animation: "cursorBlink .7s steps(1) infinite" }} />}</span>;
}


function HistoryItem({ session, isActive, onClick, onDelete }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        cursor: "pointer",
        background: isActive
          ? "rgba(124,255,103,.1)"
          : hovered ? "rgba(255,255,255,.045)" : "rgba(255,255,255,.02)",
        border: isActive
          ? "1px solid rgba(124,255,103,.25)"
          : "1px solid rgba(255,255,255,.06)",
        transition: ".18s",
        position: "relative",
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 12.5,
            color: isActive ? "#7cff67" : "rgba(255,255,255,.78)",
            fontWeight: 500,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginBottom: 4,
          }}>
            {session.title}
          </div>
          <div style={{
            fontSize: 11,
            color: "rgba(255,255,255,.32)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            lineHeight: 1.4,
          }}>
            {session.preview}
          </div>
        </div>
        {hovered && (
          <button
            onClick={e => { e.stopPropagation(); onDelete(session.id); }}
            style={{
              width: 20, height: 20, borderRadius: 6, border: "1px solid rgba(255,255,255,.1)",
              background: "rgba(255,80,80,.15)", color: "rgba(255,100,100,.7)", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              transition: ".15s",
            }}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
      <div style={{
        fontSize: 10, color: "rgba(255,255,255,.2)", marginTop: 6,
        fontFamily: "'JetBrains Mono',monospace",
        display: "flex", alignItems: "center", gap: 6,
      }}>
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
        {session.time} · {session.msgCount} msg{session.msgCount !== 1 ? "s" : ""}
      </div>
    </div>
  );
}


function LeftSidebar({ sessions, activeId, onSelect, onDelete, onNew, memories, onDeleteMemory, onAddMemory }) {
  const [tab, setTab] = useState("history"); // "history" | "memory"
  const [search, setSearch] = useState("");
  const [newMem, setNewMem] = useState("");

  const filteredSessions = sessions.filter(s =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.preview.toLowerCase().includes(search.toLowerCase())
  );

  const filteredMemories = memories.filter(m =>
    m.text.toLowerCase().includes(search.toLowerCase()) ||
    m.tag.toLowerCase().includes(search.toLowerCase())
  );

  const tagColors = {
    context: { bg: "rgba(124,255,103,.1)", border: "rgba(124,255,103,.3)", color: "#7cff67" },
    preference: { bg: "rgba(120,80,255,.15)", border: "rgba(120,80,255,.35)", color: "#a388ff" },
    fact: { bg: "rgba(0,180,255,.1)", border: "rgba(0,180,255,.3)", color: "#5dd8ff" },
    note: { bg: "rgba(255,180,0,.1)", border: "rgba(255,180,0,.3)", color: "#ffd060" },
  };

  const getTag = (text) => {
    const t = text.toLowerCase();
    if (t.includes("like") || t.includes("prefer") || t.includes("love")) return "preference";
    if (t.includes("i am") || t.includes("my name") || t.includes("i work")) return "fact";
    if (t.includes("note") || t.includes("remember")) return "note";
    return "context";
  };

  const handleAddMem = () => {
    if (!newMem.trim()) return;
    onAddMemory({ id: Date.now(), text: newMem.trim(), tag: getTag(newMem), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    setNewMem("");
  };

  return (
    <div style={{
      width: 260, height: "100%",
      borderRight: "1px solid rgba(255,255,255,.07)",
      background: "rgba(3,4,12,.75)",
      backdropFilter: "blur(24px)",
      display: "flex", flexDirection: "column",
      overflow: "hidden", flexShrink: 0,
    }}>
      {/* Sidebar top */}
      <div style={{ padding: "16px 14px 10px", borderBottom: "1px solid rgba(255,255,255,.06)" }}>
        {/* Logo row */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#7cff67", boxShadow: "0 0 8px #7cff67", animation: "blinkStatus 3s ease-in-out infinite", flexShrink: 0 }} />
          <span style={{ fontSize: 11, letterSpacing: 6, fontWeight: 700, color: "#7cff67", textTransform: "uppercase", fontFamily: "'JetBrains Mono',monospace" }}>Kitana</span>
        </div>

        {/* New chat button */}
        <button
          onClick={onNew}
          style={{
            width: "100%", padding: "8px 12px", borderRadius: 10,
            border: "1px solid rgba(124,255,103,.3)",
            background: "rgba(124,255,103,.08)",
            color: "#7cff67", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 8,
            fontSize: 12.5, fontFamily: "'Inter',sans-serif", fontWeight: 500,
            transition: ".18s",
            marginBottom: 10,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(124,255,103,.15)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(124,255,103,.08)"; }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Chat
        </button>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,.04)", borderRadius: 9, padding: 3, border: "1px solid rgba(255,255,255,.06)" }}>
          {["history", "memory"].map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); setSearch(""); }}
              style={{
                flex: 1, padding: "5px 0", borderRadius: 7, border: "none",
                background: tab === t ? "rgba(124,255,103,.15)" : "transparent",
                color: tab === t ? "#7cff67" : "rgba(255,255,255,.4)",
                fontSize: 11, fontFamily: "'JetBrains Mono',monospace",
                textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 600,
                cursor: "pointer", transition: ".18s",
                borderColor: tab === t ? "rgba(124,255,103,.2)" : "transparent",
              }}
            >
              {t === "history" ? "Chats" : "Memory"}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div style={{ padding: "10px 14px 8px" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.07)",
          borderRadius: 9, padding: "7px 10px",
        }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={tab === "history" ? "Search chats…" : "Search memories…"}
            style={{
              flex: 1, background: "transparent", border: "none", outline: "none",
              color: "rgba(255,255,255,.75)", fontSize: 12, fontFamily: "'Inter',sans-serif",
            }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ background: "none", border: "none", color: "rgba(255,255,255,.3)", cursor: "pointer", padding: 0, fontSize: 14, lineHeight: 1 }}>×</button>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "4px 10px 12px", display: "flex", flexDirection: "column", gap: 5 }}>

        {tab === "history" && (
          <>
            {filteredSessions.length === 0 ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", gap: 8 }}>
                <div style={{ fontSize: 22 }}>💬</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,.3)", textAlign: "center", lineHeight: 1.6 }}>
                  {search ? "No chats found" : "No previous chats.\nStart a conversation!"}
                </div>
              </div>
            ) : (
              <>
                {!search && (
                  <div style={{ fontSize: 9.5, color: "rgba(255,255,255,.25)", fontFamily: "'JetBrains Mono',monospace", letterSpacing: 1.5, textTransform: "uppercase", padding: "4px 4px 6px" }}>
                    Recent
                  </div>
                )}
                {filteredSessions.map(session => (
                  <HistoryItem
                    key={session.id}
                    session={session}
                    isActive={session.id === activeId}
                    onClick={() => onSelect(session.id)}
                    onDelete={onDelete}
                  />
                ))}
              </>
            )}
          </>
        )}

        {tab === "memory" && (
          <>
            {filteredMemories.length === 0 ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", gap: 8 }}>
                <div style={{ fontSize: 22 }}>🧠</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,.3)", textAlign: "center", lineHeight: 1.6 }}>
                  {search ? "No matches found" : "No memories yet.\nAdd something below."}
                </div>
              </div>
            ) : (
              filteredMemories.map(mem => {
                const tc = tagColors[mem.tag] || tagColors.context;
                return (
                  <div key={mem.id} style={{
                    padding: "10px 12px", borderRadius: 10,
                    background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.07)",
                    flexShrink: 0,
                  }} className="mem-card">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 9.5, fontFamily: "'JetBrains Mono',monospace", padding: "2px 8px", borderRadius: 20, letterSpacing: 1, textTransform: "uppercase", fontWeight: 600, background: tc.bg, border: `1px solid ${tc.border}`, color: tc.color }}>{mem.tag}</span>
                      <button onClick={() => onDeleteMemory(mem.id)} style={{ width: 20, height: 20, borderRadius: 6, border: "1px solid rgba(255,255,255,.1)", background: "transparent", color: "rgba(255,255,255,.3)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                      </button>
                    </div>
                    <div style={{ fontSize: 12.5, color: "rgba(255,255,255,.75)", lineHeight: 1.6, wordBreak: "break-word" }}>{mem.text}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,.2)", marginTop: 6, fontFamily: "'JetBrains Mono',monospace" }}>{mem.time}</div>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>

      {/* Add memory footer (only in memory tab) */}
      {tab === "memory" && (
        <div style={{ padding: "10px 10px 14px", borderTop: "1px solid rgba(255,255,255,.06)" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 10, padding: "8px 10px" }} className="add-mem-wrap">
            <textarea
              value={newMem}
              onChange={e => { setNewMem(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 80) + "px"; }}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAddMem(); } }}
              placeholder="Add a memory…"
              rows={1}
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "rgba(255,255,255,.8)", fontSize: 12, fontFamily: "'Inter',sans-serif", resize: "none", minHeight: 20, maxHeight: 80, lineHeight: 1.5, padding: 0 }}
            />
            <button onClick={handleAddMem} style={{ width: 26, height: 26, borderRadius: 8, border: "1px solid rgba(124,255,103,.28)", background: "rgba(124,255,103,.1)", color: "#7cff67", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
            </button>
          </div>
          <div style={{ fontSize: 9.5, color: "rgba(255,255,255,.18)", marginTop: 5, fontFamily: "'JetBrains Mono',monospace", textAlign: "center" }}>Enter to save · Shift+Enter for newline</div>
        </div>
      )}

      {/* Sessions count footer (only in history tab) */}
      {tab === "history" && (
        <div style={{ padding: "10px 14px 14px", borderTop: "1px solid rgba(255,255,255,.06)", display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,.25)", fontFamily: "'JetBrains Mono',monospace" }}>
            {sessions.length} conversation{sessions.length !== 1 ? "s" : ""} saved
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ onSuggest }) {
  const suggestions = [
    "Explain OLS regression in simple terms",
    "Debug my Python pandas code",
    "Help me design a dark UI layout",
    "What is Analytics Engineering?",
  ];
  const s = {
    empty: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, padding: "40px 20px" },
    emptyIconWrap: { position: "relative", display: "flex", alignItems: "center", justifyContent: "center" },
    emptyIcon: { width: 60, height: 60, borderRadius: 18, background: "rgba(124,255,103,.12)", border: "1px solid rgba(124,255,103,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, position: "relative", zIndex: 1 },
    ring: { position: "absolute", borderRadius: "50%", border: "1px solid rgba(124,255,103,.15)", animation: "ripple 3s ease-out infinite" },
    emptyTitle: { fontSize: 20, fontWeight: 500, color: "rgba(255,255,255,.92)", letterSpacing: -.2 },
    emptySub: { fontSize: 13.5, color: "rgba(255,255,255,.4)", textAlign: "center", maxWidth: 340, lineHeight: 1.7 },
    suggestions: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, width: "100%", maxWidth: 520, marginTop: 6 },
    sug: { padding: "12px 16px", borderRadius: 14, border: "1px solid rgba(255,255,255,.1)", background: "rgba(255,255,255,.045)", backdropFilter: "blur(16px)", color: "rgba(255,255,255,.7)", fontSize: 12.5, fontFamily: "'Inter',sans-serif", cursor: "pointer", textAlign: "left", transition: ".2s", lineHeight: 1.55 },
  };
  return (
    <div style={s.empty}>
      <div style={s.emptyIconWrap}>
        {[90, 120, 150].map((size, i) => <div key={i} style={{ ...s.ring, width: size, height: size, animationDelay: `${i * .5}s` }} />)}
        <div style={s.emptyIcon}>⚡</div>
      </div>
      <div style={s.emptyTitle}>Good to see you, Kiana</div>
      <div style={s.emptySub}>Ask me anything — code, data, design, or whatever's on your mind.</div>
      <div style={s.suggestions}>
        {suggestions.map(sg => (
          <button key={sg} style={s.sug} onClick={() => onSuggest(sg)}
            onMouseEnter={e => Object.assign(e.currentTarget.style, { borderColor: "rgba(124,255,103,.4)", background: "rgba(124,255,103,.08)", color: "#7cff67", transform: "translateY(-1px)" })}
            onMouseLeave={e => Object.assign(e.currentTarget.style, { borderColor: "rgba(255,255,255,.1)", background: "rgba(255,255,255,.045)", color: "rgba(255,255,255,.7)", transform: "none" })}>
            {sg}
          </button>
        ))}
      </div>
    </div>
  );
}

let sessionCounter = 3;

const INITIAL_SESSIONS = [
  { id: 1, title: "Cancer incidence dashboard", preview: "Can you help me with NCI SEER data visualizations?", time: "09:14", msgCount: 8 },
  { id: 2, title: "OLS regression explained", preview: "What is ordinary least squares and when should I use it?", time: "Yesterday", msgCount: 5 },
  { id: 3, title: "Pandas DataFrame debugging", preview: "I'm getting a KeyError on my merge operation…", time: "Mon", msgCount: 12 },
];

export default function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [emotion, setEmotion] = useState("neutral");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [memories, setMemories] = useState([
    { id: 1, text: "Kiana is a data analyst with ML background", tag: "fact", time: "09:00" },
    { id: 2, text: "Prefers concise, technical explanations", tag: "preference", time: "09:01" },
    { id: 3, text: "Working on cancer incidence dashboard (NCI/SEER data)", tag: "context", time: "09:02" },
  ]);

  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const chatRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  const saveCurrentSession = useCallback((msgs) => {
    if (msgs.length === 0) return;
    const firstUser = msgs.find(m => m.type === "user");
    if (!firstUser) return;
    const title = firstUser.text.length > 40 ? firstUser.text.slice(0, 38) + "…" : firstUser.text;
    const preview = msgs[msgs.length - 1].text.slice(0, 60) + (msgs[msgs.length - 1].text.length > 60 ? "…" : "");
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    if (activeSessionId) {
      setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, title, preview, time, msgCount: msgs.length } : s));
    }
  }, [activeSessionId]);

  const handleNewChat = () => {
    saveCurrentSession(messages);
    sessionCounter++;
    const newId = sessionCounter;
    setMessages([]);
    setActiveSessionId(newId);
  };

  const handleSelectSession = (id) => {
    saveCurrentSession(messages);
    setActiveSessionId(id);
    setMessages([]);
  };

  const handleDeleteSession = (id) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSessionId === id) { setMessages([]); setActiveSessionId(null); }
  };

  const sendMessage = useCallback(async (textFromVoice = null) => {
    const text = textFromVoice || input;
    if (!text.trim() || loading) return;

    // Create a new session if there isn't one
    let sessId = activeSessionId;
    if (!sessId) {
      sessionCounter++;
      sessId = sessionCounter;
      const newSession = {
        id: sessId,
        title: text.length > 40 ? text.slice(0, 38) + "…" : text,
        preview: "…",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        msgCount: 1,
      };
      setSessions(prev => [newSession, ...prev]);
      setActiveSessionId(sessId);
    }

    const newMsg = { text, type: "user" };
    setMessages(prev => {
      const updated = [...prev, newMsg];
      setSessions(s => s.map(sess => sess.id === sessId ? { ...sess, title: text.length > 40 ? text.slice(0, 38) + "…" : text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), msgCount: updated.length } : sess));
      return updated;
    });
    setInput("");
    if (textareaRef.current) { textareaRef.current.style.height = "auto"; }
    setLoading(true);

    try {
      const res = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text }) });
      const data = await res.json();
      const aiText = data.message || "No response";
      setMessages(prev => {
        const updated = [...prev, { text: aiText, type: "ai" }];
        setSessions(s => s.map(sess => sess.id === sessId ? { ...sess, preview: aiText.slice(0, 60), msgCount: updated.length } : sess));
        return updated;
      });
      speak(aiText);
    } catch {
      setMessages(prev => [...prev, { text: "Backend error — check your local server.", type: "ai" }]);
    }
    setLoading(false);
  }, [input, loading, activeSessionId]);

  const detectEmotion = (text) => {
    const t = text.toLowerCase();
    if (t.includes("hate") || t.includes("angry") || t.includes("stupid")) return setEmotion("angry");
    if (t.includes("sad") || t.includes("tired")) return setEmotion("sad");
    if (t.includes("love") || t.includes("good") || t.includes("great")) return setEmotion("happy");
    if (t.includes("help") || t.includes("urgent")) return setEmotion("stress");
    setEmotion("neutral");
  };

  const speak = (text) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    const voices = synthRef.current.getVoices();
    const maleVoice = voices.find(v => v.name.toLowerCase().includes("david") || v.name.toLowerCase().includes("mark") || v.name.toLowerCase().includes("microsoft"));
    const tone = { rate: .85, pitch: 1, volume: 1, voice: maleVoice || voices[0] };
    if (emotion === "angry") { tone.rate = .75; tone.pitch = .8; }
    if (emotion === "sad") { tone.rate = .8; tone.pitch = .9; }
    if (emotion === "happy") { tone.rate = .95; tone.pitch = 1.1; }
    if (emotion === "stress") { tone.rate = 1; tone.pitch = 1.2; }
    const chunks = text.replace(/\./g, ".|").replace(/,/g, ",|").split("|");
    let i = 0;
    const utter = new SpeechSynthesisUtterance();
    const speakChunk = () => {
      if (i >= chunks.length) return;
      let chunk = chunks[i].trim().replace("important", "IMPORTANT").replace("error", "ERROR").replace("success", "SUCCESS");
      utter.text = chunk; utter.voice = tone.voice; utter.rate = tone.rate; utter.pitch = tone.pitch; utter.volume = tone.volume;
      utter.onend = () => { i++; setTimeout(speakChunk, 150); };
      synthRef.current.speak(utter);
    };
    speakChunk();
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert("Speech recognition not supported");
    const recognition = new SR();
    recognition.lang = "en-US"; recognition.interimResults = true;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (e) => {
      let transcript = "";
      for (let i = e.resultIndex; i < e.results.length; i++) transcript += e.results[i][0].transcript;
      detectEmotion(transcript);
      if (e.results[e.results.length - 1].isFinal) sendMessage(transcript);
    };
    recognitionRef.current = recognition; recognition.start();
  };
  const stopVoice = () => { recognitionRef.current?.stop(); setListening(false); };

  const emotionColors = { neutral: "#7cff67", happy: "#ffd700", sad: "#88aaff", angry: "#ff6b6b", stress: "#ff9f43" };
  const getTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <style>{CSS}</style>
      <div style={s.root}>
        {/* Ambient bg */}
        <div style={s.ambient}>
          <div style={{ ...s.orb, ...s.o1 }} /><div style={{ ...s.orb, ...s.o2 }} /><div style={{ ...s.orb, ...s.o3 }} />
          <div style={s.grid} />
        </div>
        <NeuralCanvas />
        <div style={s.scanline} />

        {/* Layout */}
        <div style={s.layout}>

          {/* ── SIDEBAR ── */}
          <div style={{ ...s.sidebarWrap, width: sidebarOpen ? 260 : 0, minWidth: sidebarOpen ? 260 : 0 }}>
            {sidebarOpen && (
              <LeftSidebar
                sessions={sessions}
                activeId={activeSessionId}
                onSelect={handleSelectSession}
                onDelete={handleDeleteSession}
                onNew={handleNewChat}
                memories={memories}
                onDeleteMemory={id => setMemories(prev => prev.filter(m => m.id !== id))}
                onAddMemory={mem => setMemories(prev => [mem, ...prev])}
              />
            )}
          </div>

          {/* ── MAIN CHAT ── */}
          <div style={s.main}>
            {/* Header */}
            <div style={s.hdr}>
              <div style={s.logoWrap}>
                <button style={s.iconBtn} onClick={() => setSidebarOpen(o => !o)} title="Toggle sidebar">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" /><line x1="9" y1="3" x2="9" y2="21" />
                  </svg>
                </button>
                <div style={s.logoPulse} />
                <span style={s.logo}>Kitana</span>
                {activeSessionId && sessions.find(s => s.id === activeSessionId) && (
                  <span style={{ fontSize: 12, color: "rgba(255,255,255,.3)", fontFamily: "'Inter',sans-serif", marginLeft: 4, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    / {sessions.find(s => s.id === activeSessionId)?.title}
                  </span>
                )}
              </div>

              <div style={s.modelPill}>
                <div style={s.modelDot} />
                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11.5 }}>neural-v2.1</span>
              </div>

              <div style={s.hdrActions}>
                <div style={{ padding: "4px 10px", borderRadius: 20, border: `1px solid ${emotionColors[emotion]}`, fontSize: 10.5, fontFamily: "'JetBrains Mono',monospace", textTransform: "uppercase", letterSpacing: 2, color: emotionColors[emotion], transition: "color .3s,border-color .3s" }}>{emotion}</div>
                <button style={{ ...s.iconBtn, ...(listening ? s.iconBtnActive : {}) }} onClick={listening ? stopVoice : startVoice} title={listening ? "Stop" : "Voice"}>
                  {listening
                    ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                    : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 1a3 3 0 0 1 3 3v8a3 3 0 0 1-6 0V4a3 3 0 0 1 3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></svg>
                  }
                </button>
                <button style={s.iconBtn} onClick={() => { setMessages([]); setActiveSessionId(null); }} title="Clear chat">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4Z" /></svg>
                </button>
              </div>
            </div>

            {/* Chat */}
            <div ref={chatRef} style={s.chat}>
              {messages.length === 0 && !loading && (
                <EmptyState onSuggest={t => { setInput(t); sendMessage(t); }} />
              )}
              {messages.map((msg, i) => (
                <div key={i} style={{ ...s.msgRow, ...(msg.type === "user" ? s.msgRowUser : {}) }}>
                  <div style={{ ...s.avatar, ...(msg.type === "ai" ? s.avAi : s.avUser) }}>
                    {msg.type === "ai" ? "KT" : "K"}
                  </div>
                  <div style={s.bubbleCol}>
                    <div style={{ ...s.bubble, ...(msg.type === "ai" ? s.bubbleAi : s.bubbleUser) }}>
                      {msg.type === "ai" ? <StreamingBubble key={msg.text + i} text={msg.text} /> : msg.text}
                    </div>
                    <div style={{ ...s.ts, ...(msg.type === "user" ? { textAlign: "right" } : {}) }}>{getTime()}</div>
                  </div>
                </div>
              ))}
              {loading && (
                <div style={s.msgRow}>
                  <div style={{ ...s.avatar, ...s.avAi }}>KT</div>
                  <div style={s.typingBubble}>
                    {[0, .18, .36].map((d, i) => <div key={i} style={{ ...s.dot, animationDelay: `${d}s` }} />)}
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div style={s.inputArea}>
              <div style={s.inputWrap} className="input-wrap">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => { setInput(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"; }}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder="Message Kitana…"
                  rows={1}
                  style={s.textarea}
                />
                <button onClick={() => sendMessage()} disabled={loading}
                  style={{ ...s.sendBtn, ...(loading ? { opacity: .25, cursor: "not-allowed" } : {}) }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </div>
              <div style={s.disclaimer}>Kitana can make mistakes — verify important info</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const s = {
  root: { width: "100vw", height: "100vh", background: "#05060f", position: "relative", display: "flex", flexDirection: "column", overflow: "hidden" },
  ambient: { position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" },
  orb: { position: "absolute", borderRadius: "50%", filter: "blur(140px)" },
  o1: { width: 700, height: 700, background: "rgba(124,255,103,.08)", top: -300, left: -200, animation: "drift1 20s ease-in-out infinite" },
  o2: { width: 700, height: 700, background: "rgba(80,50,255,.09)", bottom: -300, right: -200, animation: "drift2 25s ease-in-out infinite" },
  o3: { width: 300, height: 300, background: "rgba(124,255,103,.05)", top: "40%", left: "55%", transform: "translate(-50%,-50%)", animation: "pulse3 10s ease-in-out infinite" },
  grid: { position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.015) 1px,transparent 1px)", backgroundSize: "52px 52px", maskImage: "radial-gradient(ellipse 90% 90% at 50% 50%, black 30%, transparent 100%)" },
  scanline: { position: "absolute", left: 0, right: 0, height: 2, background: "linear-gradient(transparent,rgba(124,255,103,.035),transparent)", pointerEvents: "none", zIndex: 3, opacity: .5, animation: "scanline 10s linear infinite" },
  layout: { position: "relative", zIndex: 1, display: "flex", flex: 1, overflow: "hidden", height: "100%" },
  sidebarWrap: { transition: "width .3s cubic-bezier(.4,0,.2,1), min-width .3s cubic-bezier(.4,0,.2,1)", overflow: "hidden", flexShrink: 0 },
  main: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 },
  hdr: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 22px", borderBottom: "1px solid rgba(255,255,255,.07)", background: "rgba(5,6,15,.6)", backdropFilter: "blur(24px)", flexShrink: 0 },
  logoWrap: { display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 },
  logoPulse: { width: 8, height: 8, borderRadius: "50%", background: "#7cff67", boxShadow: "0 0 10px #7cff67,0 0 20px rgba(124,255,103,.4)", animation: "heartbeat 2.4s ease-in-out infinite", flexShrink: 0 },
  logo: { fontSize: 12, letterSpacing: 8, fontWeight: 600, color: "#7cff67", textTransform: "uppercase", flexShrink: 0 },
  modelPill: { display: "flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 20, border: "1px solid rgba(255,255,255,.08)", background: "rgba(255,255,255,.05)", backdropFilter: "blur(12px)", color: "rgba(255,255,255,.4)", flexShrink: 0 },
  modelDot: { width: 5, height: 5, borderRadius: "50%", background: "#7cff67", animation: "blinkStatus 3s ease-in-out infinite" },
  hdrActions: { display: "flex", alignItems: "center", gap: 8, flexShrink: 0 },
  iconBtn: { width: 34, height: 34, borderRadius: 10, border: "1px solid rgba(255,255,255,.08)", background: "rgba(255,255,255,.05)", backdropFilter: "blur(12px)", color: "rgba(255,255,255,.45)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: ".2s" },
  iconBtnActive: { borderColor: "rgba(255,100,100,.5)", color: "#ff6b6b", background: "rgba(255,100,100,.1)", boxShadow: "0 0 14px rgba(255,100,100,.2)", animation: "listenPulse 1.2s ease-in-out infinite" },
  chat: { flex: 1, overflowY: "auto", padding: "28px 32px", display: "flex", flexDirection: "column", gap: 18, scrollBehavior: "smooth", position: "relative", zIndex: 1 },
  msgRow: { display: "flex", gap: 12, animation: "fadein .28s cubic-bezier(.2,.8,.4,1)" },
  msgRowUser: { flexDirection: "row-reverse" },
  avatar: { width: 32, height: 32, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600, marginTop: 2, fontFamily: "'JetBrains Mono',monospace" },
  avAi: { background: "rgba(124,255,103,.12)", border: "1px solid rgba(124,255,103,.25)", color: "#7cff67", boxShadow: "0 0 14px rgba(124,255,103,.15)" },
  avUser: { background: "rgba(120,80,255,.18)", border: "1px solid rgba(120,80,255,.35)", color: "#a388ff" },
  bubbleCol: { display: "flex", flexDirection: "column", maxWidth: "72%" },
  bubble: { padding: "13px 17px", borderRadius: 18, fontSize: 14, lineHeight: 1.72, wordBreak: "break-word" },
  bubbleAi: { background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.09)", color: "rgba(255,255,255,.88)", borderTopLeftRadius: 4, backdropFilter: "blur(12px)" },
  bubbleUser: { background: "rgba(120,80,255,.18)", border: "1px solid rgba(120,80,255,.28)", color: "rgba(255,255,255,.92)", borderTopRightRadius: 4, backdropFilter: "blur(10px)" },
  ts: { fontSize: 10, color: "rgba(255,255,255,.2)", marginTop: 5, padding: "0 5px", fontFamily: "'JetBrains Mono',monospace" },
  typingBubble: { padding: "15px 18px", background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 18, borderTopLeftRadius: 4, display: "flex", gap: 5, alignItems: "center", backdropFilter: "blur(12px)" },
  dot: { width: 5, height: 5, borderRadius: "50%", background: "rgba(124,255,103,.7)", animation: "dotpulse 1.4s ease-in-out infinite" },
  inputArea: { position: "relative", zIndex: 2, padding: "14px 24px 18px", borderTop: "1px solid rgba(255,255,255,.07)", background: "rgba(0,0,0,.3)", backdropFilter: "blur(24px)", flexShrink: 0 },
  inputWrap: { display: "flex", alignItems: "flex-end", gap: 11, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 16, padding: "11px 14px", transition: ".25s", backdropFilter: "blur(16px)" },
  textarea: { flex: 1, background: "transparent", border: "none", outline: "none", color: "rgba(255,255,255,.88)", fontSize: 14, fontFamily: "'Inter',sans-serif", resize: "none", maxHeight: 120, minHeight: 22, lineHeight: 1.6, padding: 0 },
  sendBtn: { width: 36, height: 36, borderRadius: 10, border: "1px solid rgba(124,255,103,.28)", background: "rgba(124,255,103,.1)", color: "#7cff67", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: ".2s" },
  disclaimer: { fontSize: 10.5, color: "rgba(255,255,255,.2)", textAlign: "center", marginTop: 9, fontFamily: "'JetBrains Mono',monospace" },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
  *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
  html, body { width:100%; height:100%; overflow:hidden; background:#01020a; font-family:'Inter',sans-serif; }
  #root { width:100%; height:100%; }

  @keyframes drift1 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(40px,25px) scale(1.05)} }
  @keyframes drift2 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-40px,-25px) scale(1.08)} }
  @keyframes pulse3 { 0%,100%{opacity:.4;transform:translate(-50%,-50%) scale(1)} 50%{opacity:.7;transform:translate(-50%,-50%) scale(1.3)} }
  @keyframes scanline { 0%{top:-5%} 100%{top:105%} }
  @keyframes heartbeat {
    0%,100%{transform:scale(1);box-shadow:0 0 10px #7cff67,0 0 20px rgba(124,255,103,.4)}
    30%{transform:scale(1.35);box-shadow:0 0 14px #7cff67,0 0 30px rgba(124,255,103,.6)}
    60%{transform:scale(1);box-shadow:0 0 8px #7cff67,0 0 16px rgba(124,255,103,.3)}
    80%{transform:scale(1.15);box-shadow:0 0 12px #7cff67,0 0 24px rgba(124,255,103,.5)}
  }
  @keyframes blinkStatus { 0%,85%,100%{opacity:1} 90%{opacity:.2} }
  @keyframes listenPulse { 0%,100%{box-shadow:0 0 8px rgba(255,100,100,.3)} 50%{box-shadow:0 0 20px rgba(255,100,100,.6)} }
  @keyframes fadein { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
  @keyframes ripple { 0%{opacity:.6;transform:scale(.85)} 100%{opacity:0;transform:scale(1)} }
  @keyframes dotpulse { 0%,60%,100%{transform:scale(.8);opacity:.3} 30%{transform:scale(1.2);opacity:1} }
  @keyframes cursorBlink { 0%,100%{opacity:1} 50%{opacity:0} }

  .input-wrap:focus-within {
    border-color: rgba(124,255,103,.3) !important;
    background: rgba(124,255,103,.025) !important;
    box-shadow: 0 0 0 1px rgba(124,255,103,.08), 0 0 24px rgba(124,255,103,.06);
  }
  .add-mem-wrap:focus-within {
    border-color: rgba(124,255,103,.25) !important;
    background: rgba(124,255,103,.02) !important;
  }
  .mem-card:hover { background: rgba(255,255,255,.055) !important; border-color: rgba(255,255,255,.12) !important; }
  textarea::placeholder, input::placeholder { color: rgba(255,255,255,.2); }
  ::-webkit-scrollbar { width: 3px; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,.08); border-radius: 4px; }
`;

