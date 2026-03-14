import { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";   // ← added Link
import axios from "axios";
import "./Playground.css";

const API = import.meta.env.VITE_API_URL;

/* ── Estimate what a raw unoptimized call would look like ── */
function getRawEstimate(data) {
  const tokensRaw  = data.tokens_in_original;
  const latencyRaw = Math.round(tokensRaw * 1.8 + 400);
  return {
    tokens:  tokensRaw,
    latency: latencyRaw,
    model:   "llama3:70b",
    cache:   "none",
    label:   "Direct Llama call",
  };
}

function getRealStats(data) {
  if (data.cache_hit) {
    return {
      tokens:  0,
      latency: data.latency_ms,
      model:   "—",
      cache:   data.cache_type === "exact" ? "Exact Cache" : "Semantic Cache",
      label:   data.cache_type === "exact" ? "Exact cache hit" : "Semantic cache hit",
    };
  }
  return {
    tokens:  data.tokens_in_compressed,
    latency: data.latency_ms,
    model:   data.model_used,
    cache:   "miss",
    label:   "Compressed + routed",
  };
}

export default function Playground() {
  const navigate    = useNavigate();
  const [user, setUser]         = useState(null);
  const [prompt, setPrompt]     = useState("");
  const [response, setResponse] = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [history, setHistory]   = useState([]);
  const [copied, setCopied]     = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    const params    = new URLSearchParams(window.location.search);
    const token     = params.get("token");
    const userParam = params.get("user");
    if (token) {
      localStorage.setItem("inferx_token", token);
      if (userParam) localStorage.setItem("inferx_user", decodeURIComponent(userParam));
      window.history.replaceState({}, "", "/app");
    }
    const stored = localStorage.getItem("inferx_user");
    if (stored) { try { setUser(JSON.parse(stored)); } catch {} }
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [prompt]);

  const handleLogout = () => {
    localStorage.removeItem("inferx_token");
    localStorage.removeItem("inferx_user");
    navigate("/");
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError("");
    setResponse(null);
    const token = localStorage.getItem("inferx_token");
    try {
      const { data } = await axios.post(
        `${API}/api/infer`,
        { prompt: prompt.trim() },
        { headers: { Authorization: `Bearer ${token}` }, timeout: 180000 }
      );
      setResponse(data);
      setHistory(h => [{ prompt: prompt.trim(), ...data }, ...h].slice(0, 20));
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Is the AI engine running?");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(response.response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadHistory = (item) => {
    setPrompt(item.prompt);
    setResponse(item);
    setError("");
  };

  /* ── derived comparison data ── */
  const raw  = response ? getRawEstimate(response) : null;
  const real = response ? getRealStats(response)   : null;

  const speedup = raw && real
    ? real.latency > 0 ? (raw.latency / real.latency).toFixed(1) : "∞"
    : null;

  const tokensSaved = raw && real ? raw.tokens - real.tokens : 0;
  const pctSaved    = raw ? Math.round((tokensSaved / Math.max(raw.tokens, 1)) * 100) : 0;

  return (
    <div className="pg">

      {/* BG */}
      <div className="pg-bg" aria-hidden="true">
        <div className="pg-orb pg-orb-1" />
        <div className="pg-orb pg-orb-2" />
        <div className="pg-grid" />
      </div>

      {/* NAV */}
      <nav className="pg-nav">
        <span className="pg-logo">InferX</span>
        <span className="pg-nav-tag">// Playground</span>
        <div className="pg-nav-right">
          {/* ── Dashboard link ── */}
          <Link to="/dashboard" className="pg-dash-link">Dashboard →</Link>
          {user && <span className="pg-user">{user.name || user.email}</span>}
          <button className="pg-logout" onClick={handleLogout}>Sign out</button>
        </div>
      </nav>

      <div className="pg-layout">

        {/* ── SIDEBAR ── */}
        <aside className="pg-sidebar">
          <p className="pg-sidebar-title">Recent</p>
          {history.length === 0
            ? <p className="pg-sidebar-empty">No prompts yet.</p>
            : history.map((h, i) => (
              <button key={i} className="pg-hist-item" onClick={() => loadHistory(h)}>
                <span className="pg-hist-prompt">
                  {h.prompt.slice(0, 55)}{h.prompt.length > 55 ? "…" : ""}
                </span>
                <span className={`pg-hist-badge ${h.cache_hit ? "badge--hit" : "badge--miss"}`}>
                  {h.cache_hit ? h.cache_type : "llama"}
                </span>
              </button>
            ))
          }
        </aside>

        {/* ── MAIN ── */}
        <main className="pg-main">

          {/* prompt box */}
          <div className="pg-prompt-wrap">
            <textarea
              ref={textareaRef}
              className="pg-textarea"
              placeholder="Ask Llama anything… (Ctrl+Enter to submit)"
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={handleKey}
              rows={4}
              disabled={loading}
            />
            <div className="pg-prompt-footer">
              <span className="pg-hint">Ctrl + Enter to send</span>
              <button
                className="pg-submit"
                onClick={handleSubmit}
                disabled={loading || !prompt.trim()}
              >
                {loading ? <><span className="pg-spinner" /> Thinking…</> : "Run →"}
              </button>
            </div>
          </div>

          {/* error */}
          {error && <div className="pg-error">{error}</div>}

          {/* ── COMPARISON + RESPONSE ── */}
          {response && raw && real && (
            <div className="pg-response-wrap">

              {/* ── SIDE BY SIDE COMPARISON ── */}
              <div className="cmp-wrap">
                <div className="cmp-header">
                  <span className="cmp-header-label">Performance Comparison</span>
                  <div className="cmp-summary-pills">
                    <span className="cmp-pill cmp-pill--green">
                      {tokensSaved.toLocaleString()} tokens saved
                    </span>
                    <span className="cmp-pill cmp-pill--blue">
                      {speedup}× faster
                    </span>
                    <span className="cmp-pill cmp-pill--violet">
                      {pctSaved}% less compute
                    </span>
                  </div>
                </div>

                <div className="cmp-grid">

                  {/* WITHOUT */}
                  <div className="cmp-col cmp-col--bad">
                    <div className="cmp-col-header">
                      <span className="cmp-col-icon">✗</span>
                      <span className="cmp-col-title">Without InferX</span>
                      <span className="cmp-col-sub">Raw Llama call</span>
                    </div>
                    <div className="cmp-rows">
                      <div className="cmp-row">
                        <span className="cmp-row-label">Tokens sent</span>
                        <span className="cmp-row-val cmp-row-val--bad">{raw.tokens.toLocaleString()}</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Est. latency</span>
                        <span className="cmp-row-val cmp-row-val--bad">~{raw.latency.toLocaleString()}ms</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Model</span>
                        <span className="cmp-row-val cmp-row-val--bad">{raw.model}</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Cache</span>
                        <span className="cmp-row-val cmp-row-val--bad">none</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Compression</span>
                        <span className="cmp-row-val cmp-row-val--bad">none</span>
                      </div>
                    </div>
                    <div className="cmp-bar-wrap">
                      <div className="cmp-bar-track">
                        <div className="cmp-bar cmp-bar--bad" style={{ width: "100%" }} />
                      </div>
                      <span className="cmp-bar-label">100% of tokens used</span>
                    </div>
                  </div>

                  {/* VS divider */}
                  <div className="cmp-vs">
                    <div className="cmp-vs-line" />
                    <span className="cmp-vs-text">VS</span>
                    <div className="cmp-vs-line" />
                  </div>

                  {/* WITH */}
                  <div className="cmp-col cmp-col--good">
                    <div className="cmp-col-header">
                      <span className="cmp-col-icon">✓</span>
                      <span className="cmp-col-title">With InferX</span>
                      <span className="cmp-col-sub">{real.label}</span>
                    </div>
                    <div className="cmp-rows">
                      <div className="cmp-row">
                        <span className="cmp-row-label">Tokens sent</span>
                        <span className="cmp-row-val cmp-row-val--good">{real.tokens.toLocaleString()}</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Actual latency</span>
                        <span className="cmp-row-val cmp-row-val--good">{real.latency.toLocaleString()}ms</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Model</span>
                        <span className="cmp-row-val cmp-row-val--good">{real.model}</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Cache</span>
                        <span className="cmp-row-val cmp-row-val--good">{real.cache}</span>
                      </div>
                      <div className="cmp-row">
                        <span className="cmp-row-label">Compression</span>
                        <span className="cmp-row-val cmp-row-val--good">
                          {response.cache_hit
                            ? "skipped (cached)"
                            : `${Math.round((1 - response.compression_ratio) * 100)}% reduction`
                          }
                        </span>
                      </div>
                    </div>
                    <div className="cmp-bar-wrap">
                      <div className="cmp-bar-track">
                        <div className="cmp-bar cmp-bar--bg" />
                        <div className="cmp-bar cmp-bar--good" style={{ width: `${100 - pctSaved}%` }} />
                      </div>
                      <span className="cmp-bar-label cmp-bar-label--good">
                        {100 - pctSaved}% of tokens used · {pctSaved}% eliminated
                      </span>
                    </div>
                  </div>

                </div>

                {/* bottom summary */}
                <div className="cmp-footer">
                  <span className="cmp-footer-stat">
                    <span className="cmp-footer-num">{speedup}×</span>
                    <span className="cmp-footer-desc">faster response</span>
                  </span>
                  <div className="cmp-footer-div" />
                  <span className="cmp-footer-stat">
                    <span className="cmp-footer-num">{tokensSaved.toLocaleString()}</span>
                    <span className="cmp-footer-desc">tokens eliminated</span>
                  </span>
                  <div className="cmp-footer-div" />
                  <span className="cmp-footer-stat">
                    <span className="cmp-footer-num">{pctSaved}%</span>
                    <span className="cmp-footer-desc">compute saved</span>
                  </span>
                  <div className="cmp-footer-div" />
                  <span className="cmp-footer-stat">
                    <span className="cmp-footer-num">
                      {response.cache_hit ? "0" : response.tokens_in_compressed.toLocaleString()}
                    </span>
                    <span className="cmp-footer-desc">tokens actually sent</span>
                  </span>
                </div>
              </div>

              {/* ── RESPONSE TEXT ── */}
              <div className="pg-response-card">
                <div className="pg-response-header">
                  <span className="pg-response-label">Response</span>
                  <button className="pg-copy" onClick={handleCopy}>
                    {copied ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <p className="pg-response-text">{response.response}</p>
              </div>

            </div>
          )}

          {/* empty state */}
          {!response && !loading && !error && (
            <div className="pg-empty">
              <p className="pg-empty-tag">// 4-stage pipeline active</p>
              <p className="pg-empty-text">
                Every prompt shows a live comparison — what it costs raw vs what InferX actually spent.
              </p>
              <div className="pg-pipeline-steps">
                {[
                  { num: "01", name: "Exact Cache",   sub: "Redis" },
                  { num: "02", name: "Semantic Cache", sub: "Qdrant" },
                  { num: "03", name: "LLMLingua",      sub: "Compress" },
                  { num: "04", name: "Llama Router",   sub: "Ollama" },
                ].map((s, i) => (
                  <div key={i} className="pg-step">
                    <span className="pg-step-num">{s.num}</span>
                    <span className="pg-step-name">{s.name}</span>
                    <span className="pg-step-sub">{s.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}