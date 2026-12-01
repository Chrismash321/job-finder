# Critique Loop (Groq) — Class Demo Outline

## Slide title
**AI That Critiques Itself: Critique & Improvement Loop on Groq**

---

### Hook
“What if the model wrote an answer, then graded it, then fixed it — live?”

### Why Groq
- Free API key: [console.groq.com](https://console.groq.com)
- Extremely fast inference → multi-step loops feel instant in class
- Runs open models (this app: GPT-OSS 120B)

### How it works
1. **Generate** — 3 parallel candidate answers (high temperature)
2. **Synthesize** — merge into one best draft
3. **Critique** — critic lists flaws / missing pieces
4. **Revise** — rewrite addressing every critique
5. **Repeat** — 1–3 rounds

### Live demo (2–3 min)
1. Open app → paste Groq API key
2. Click **Random Sample Prompt** (or ask: “Explain recursion with examples”)
3. Hit **Start Critique Loop**
4. Show Final Answer, then expand **Improvement History**
5. Point out: critiques → improved answer each round

### Closing line
> “Speed isn’t just cool — it makes multi-agent patterns practical.”
