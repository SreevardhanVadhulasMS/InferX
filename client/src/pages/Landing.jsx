import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./Landing.css";

/* ─────────────────────────────────────────
   SCROLL REVEAL HOOK
───────────────────────────────────────── */
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("visible");
        }),
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* ─────────────────────────────────────────
   ANIMATED COUNTER
───────────────────────────────────────── */
function Counter({ target, suffix = "", duration = 1800, delay = 0 }) {
  const [val, setVal] = useState(0);
  const ran = useRef(false);
  const ref = useRef(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !ran.current) {
          ran.current = true;
          setTimeout(() => {
            let s = 0;
            const step = target / (duration / 16);
            const t = setInterval(() => {
              s = Math.min(s + step, target);
              setVal(Math.round(s));
              if (s >= target) clearInterval(t);
            }, 16);
          }, delay);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className="stat-num">
      {val}{suffix}
    </span>
  );
}

/* ─────────────────────────────────────────
   COST BAR ROW
───────────────────────────────────────── */
function CostBar({ label, sublabel, tokens, maxTokens, cost, latency, variant, tag }) {
  const ref = useRef(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setActive(true); },
      { threshold: 0.3 }
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  const pct = tokens === 0 ? 0 : (tokens / maxTokens) * 100;

  return (
    <div ref={ref} className={`cw-row cw-row--${variant}`}>
      <div className="cw-row-top">
        <div className="cw-row-text">
          <span className="cw-row-label">{label}</span>
          <span className="cw-row-sub">{sublabel}</span>
        </div>
        <span className={`cost-tag cost-tag--${variant}`}>{tag}</span>
      </div>
      <div className="cost-track">
        <div
          className={`cost-bar cost-bar--${variant}`}
          style={{ width: active ? `${Math.max(pct, tokens === 0 ? 0 : 3)}%` : "0%" }}
        />
      </div>
      <div className="cw-row-meta">
        <span className="cw-tokens">{tokens.toLocaleString()} tokens</span>
        <div className="cw-meta-right">
          <span className="cw-cost">{cost}</span>
          <span className="cw-sep">·</span>
          <span className="cw-latency">{latency}</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   MAIN
───────────────────────────────────────── */
export default function Landing() {
  const [dark, setDark] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  useReveal();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const pipeline = [
    {
      num: "01", accent: "blue",
      title: "Exact Cache",
      desc: "Identical prompts hit Redis in under 3ms. No embedding lookup, no model call — pure instant retrieval.",
      tech: "Redis · TTL Eviction · ~3ms",
    },
    {
      num: "02", accent: "violet",
      title: "Semantic Cache",
      desc: "Meaning-based vector lookup via Qdrant. Different phrasing, same intent — one cache entry serves both.",
      tech: "Qdrant · sentence-transformers · cosine 0.92",
    },
    {
      num: "03", accent: "cyan",
      title: "Prompt Compression",
      desc: "LLMLingua strips up to 65% of redundant tokens before the prompt ever reaches the model.",
      tech: "LLMLingua · FastAPI · Python",
    },
    {
      num: "04", accent: "green",
      title: "Smart Routing",
      desc: "A classifier scores prompt complexity and dispatches between Llama 3 8B for factual queries and Llama 3 70B for deep reasoning.",
      tech: "Ollama · Llama 3 · Complexity Classifier",
    },
  ];

  const features = [
    {
      accent: "blue",
      title: "Slash Token Costs",
      desc: "Semantic caching eliminates 40–65% of Llama calls on average. Compression cuts the remaining token count by another 65%. Your resource usage drops without changing how you prompt.",
    },
    {
      accent: "violet",
      title: "800× Faster on Cache",
      desc: "Cache hits return in ~3ms versus 2–3 seconds for a live Llama call. Users experience near-instant replies on repeated or semantically similar prompts.",
    },
    {
      accent: "cyan",
      title: "Fully Local, Zero Cost",
      desc: "Runs entirely on Llama 3 via Ollama — no external API, no cost per token, no data leaving your machine. You own the full stack.",
    },
    {
      accent: "green",
      title: "Simple Web Interface",
      desc: "Type your prompt, get your response. The optimization pipeline runs invisibly in the background — caching, compressing, routing — with token savings shown in real time.",
    },
    {
      accent: "blue",
      title: "Real-Time Analytics",
      desc: "Token savings, cache hit rates, latency percentiles and per-query breakdown — all visible in a live dashboard as you use the platform.",
    },
   {
  accent: "violet",
  title: "Built to Scale With You",
  desc: "Start with a single Llama model locally. The architecture is designed so you can add models, tune caching thresholds, and extend the pipeline without rebuilding anything.",
},
  ];

  return (
    <div className="landing">

      {/* ── BACKGROUND ── */}
      <div className="bg-layer" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="grid-overlay" />
        <div className="noise-overlay" />
      </div>

      {/* ── NAV ── */}
      <nav className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
        <span className="nav-logo">InferX</span>
        <div className="nav-right">
          <button
            className="theme-btn"
            onClick={() => setDark((d) => !d)}
            aria-label="Toggle theme"
          >
            {dark ? "◑" : "◐"}
          </button>
          <Link to="/register" className="btn-solid">Use Now</Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="hero">
        <div className="hero-badge">
          <span className="badge-dot" />
          Open-Source · Local LLM Web Platform
        </div>

        <h1 className="hero-title">
          <span className="title-plain">Inference</span>
          <span className="title-grad">optimized.</span>
        </h1>

        <p className="hero-sub">
          Cut LLM token costs by up to 65% with semantic caching, prompt compression,
          and intelligent routing — all running locally on Llama via Ollama,
          straight from your browser.
        </p>

        <div className="hero-actions">
          <Link to="/register" className="btn-solid btn-lg">Start Now →</Link>
          
        </div>

        <div className="stats-row">
          <div className="stat">
            <Counter target={65} suffix="%" duration={1800} delay={0} />
            <span className="stat-label">Avg Token Reduction</span>
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <Counter target={3} suffix="ms" duration={1200} delay={100} />
            <span className="stat-label">Cache Latency</span>
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <Counter target={800} suffix="×" duration={1800} delay={200} />
            <span className="stat-label">Faster When Cached</span>
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <Counter target={0} suffix="$" duration={1000} delay={300} />
            <span className="stat-label">Cost Per Token</span>
          </div>
        </div>

        <div className="scroll-cue" aria-hidden="true">
          <span className="scroll-label">scroll</span>
          <div className="scroll-line" />
        </div>
      </section>

      {/* ── PROBLEM ── */}
      <section className="section" id="why">
        <div className="container two-col">

          <div className="col-text">
            <p className="section-tag reveal">// 001 — The Problem</p>
            <h2 className="section-title reveal rd1">
              Every token costs compute.<br />Most are wasted.
            </h2>
            <p className="section-body reveal rd2">
              Users rephrase the same questions. Your system sends repetitive context.
              Llama processes every token regardless. InferX intercepts every request
              before it hits the model and eliminates the waste at each layer.
            </p>
          </div>

          <div className="col-visual reveal rd2">
            <div className="comparison-widget">

              <div className="cw-header">
                <span className="cw-label">Prompt: "Explain transformer architecture in detail"</span>
                <span className="cw-badge">~2,800 tokens</span>
              </div>

              <div className="cw-rows">
                <CostBar
                  label="No optimization — direct Llama call"
                  sublabel="Full prompt processed on every request"
                  tokens={2800}
                  maxTokens={2800}
                  cost="high compute"
                  latency="2.4s"
                  variant="bad"
                  tag="BASELINE"
                />
                <CostBar
                  label="Semantic cache hit"
                  sublabel="Similar prompt was answered before — zero Llama call"
                  tokens={0}
                  maxTokens={2800}
                  cost="zero compute"
                  latency="3ms"
                  variant="best"
                  tag="CACHED"
                />
                <CostBar
                  label="LLMLingua compression + Llama 3 routing"
                  sublabel="Novel prompt, compressed and sent to Llama 3 via Ollama"
                  tokens={980}
                  maxTokens={2800}
                  cost="65% less compute"
                  latency="0.9s"
                  variant="good"
                  tag="OPTIMIZED"
                />
              </div>

              <div className="cw-summary">
                <div className="cw-saving">
                  <span className="cw-saving-num">65%</span>
                  <span className="cw-saving-label">avg token reduction</span>
                </div>
                <div className="cw-saving">
                  <span className="cw-saving-num">$0</span>
                  <span className="cw-saving-label">cost on cache hit</span>
                </div>
                <div className="cw-saving">
                  <span className="cw-saving-num">800×</span>
                  <span className="cw-saving-label">faster when cached</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ── PIPELINE ── */}
      <section className="section section--raised" id="pipeline">
        <div className="container">
          <div className="section-head">
            <p className="section-tag reveal">// 002 — How It Works</p>
            <h2 className="section-title reveal rd1">Four layers.<br />Zero wasted tokens.</h2>
            <p className="section-body section-body--center reveal rd2">
              Every prompt runs through an intelligent pipeline before touching Llama.
            </p>
          </div>
          <div className="pipeline-grid">
            {pipeline.map((s, i) => (
              <div key={i} className={`pipeline-card reveal rd${i + 1}`}>
                <span className="pipeline-num">{s.num} —</span>
                <div className={`pipeline-accent pipeline-accent--${s.accent}`} />
                <h3 className="pipeline-title">{s.title}</h3>
                <p className="pipeline-desc">{s.desc}</p>
                <span className="pipeline-tech">{s.tech}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <p className="section-tag reveal">// 003 — Features</p>
            <h2 className="section-title reveal rd1">Built for builders<br />who hate waste.</h2>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={i} className={`feature-card reveal rd${(i % 3) + 1}`}>
                <div className={`feature-accent feature-accent--${f.accent}`} />
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TERMINAL ── */}
      <section className="section section--raised" id="docs">
        <div className="container">
          <div className="section-head">
            <p className="section-tag reveal">// 004 — Under The Hood</p>
            <h2 className="section-title reveal rd1">One prompt.<br />Four optimizations.</h2>
          </div>
          <div className="terminal reveal rd2">
            <div className="terminal-bar">
              <span className="t-dot t-dot--red" />
              <span className="t-dot t-dot--yellow" />
              <span className="t-dot t-dot--green" />
              <span className="t-filename">inferx / ai-engine / pipeline.py</span>
            </div>
            <div className="terminal-body">
              <div className="tl tc"># InferX — web prompt → four-stage pipeline → Llama response</div>
              <div className="tl">&nbsp;</div>
              <div className="tl"><span className="tk">async def</span> <span className="tb">infer</span>(prompt: str) <span className="tk">-&gt;</span> str:</div>
              <div className="tl">&nbsp;</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tc"># 01 — exact match cache (Redis ~3ms)</span></div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tk">if</span> hit := <span className="tk">await</span> redis.get(prompt):</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="tk">return</span> hit</div>
              <div className="tl">&nbsp;</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tc"># 02 — semantic similarity (Qdrant cosine 0.92)</span></div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;vec = encoder.encode(prompt)</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tk">if</span> match := qdrant.search(vec, threshold=<span className="tg">0.92</span>):</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="tk">return</span> match.response</div>
              <div className="tl">&nbsp;</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tc"># 03 — compress prompt — avg 65% token reduction</span></div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;compressed = llmlingua.compress(prompt, ratio=<span className="tg">0.35</span>)</div>
              <div className="tl">&nbsp;</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tc"># 04 — route between llama-3-8b and llama-3-70b by complexity</span></div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;model = router.select(compressed)</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;response = <span className="tk">await</span> ollama.generate(model, compressed)</div>
              <div className="tl">&nbsp;</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;qdrant.upsert(vec, response)</div>
              <div className="tl">&nbsp;&nbsp;&nbsp;&nbsp;<span className="tk">return</span> <span className="tb">response</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="section cta-section">
        <div className="cta-glow" aria-hidden="true" />
        <div className="container cta-inner">
          <p className="section-tag reveal">// 005 — Get Started</p>
          <h2 className="cta-title reveal rd1">
            Stop burning tokens.<br />
            <span className="title-grad">Start building smarter.</span>
          </h2>
          <p className="cta-sub reveal rd2">
            Open source. Runs locally. No API keys, no cloud, no cost per token.
          </p>
          <div className="hero-actions reveal rd3">
            <Link to="/register" className="btn-solid btn-lg">Get Started →</Link>
           
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <span className="nav-logo">InferX</span>
        <span className="footer-copy">© 2025 InferX</span>
      </footer>

    </div>
  );
}