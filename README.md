# ⚛️ Quantum Flux — Station Omega v5

A real quantum computing simulator game built with pure HTML/CSS/JS.  
**No dependencies. No build step. Works offline.**

🔗 **[Play Live on GitHub Pages](https://YOUR-USERNAME.github.io/quantum-flux)**

---

## 🎮 What is this?

Quantum Flux is an educational game where you stabilize a failing space station by applying quantum gates to solve 9 increasingly complex missions. The physics is **real** — complex-number state vectors, proper T₁/T₂ noise models, actual Bell states, and the real Deutsch-Jozsa algorithm.

### Features
| Feature | Description |
|---|---|
| 🧮 Real physics | Complex-number amplitudes, Bloch sphere geometry |
| ☢️ T₁/T₂ Noise | Physical amplitude damping + dephasing Kraus operators |
| 🔔 Bell States | True quantum entanglement via CNOT and CZ gates |
| ⚡ Deutsch-Jozsa | Real randomized oracle — exponential quantum speedup |
| 💎 Density Matrix | Live ρ = \|ψ⟩⟨ψ\| with purity Tr(ρ²) display |
| 🧪 Sandbox | Free-form qubit lab with Qiskit export |
| 📊 Leaderboard | Local high scores with star ratings |
| 📖 Codex | Full gate reference with matrices + analogies |

---

## 🗂️ Project Structure

```
quantum-flux/
├── index.html          # Shell HTML, nav, all screens
├── css/
│   └── styles.css      # All styles (~360 lines)
├── js/
│   ├── engine.js       # Complex math, gates, noise models, scoring
│   ├── levels.js       # GATES metadata + LEVELS array (9 missions)
│   ├── leaderboard.js  # localStorage, daily challenge, GS state, leaderboard render
│   ├── ui.js           # All rendering: Bloch, circuit, campaign, play, overlays
│   ├── sandbox.js      # Free-play sandbox with undo + Qiskit export
│   └── main.js         # Starfield, animation loop, init
├── assets/
│   └── favicon.svg
└── README.md
```

### Script Load Order (Dependency Chain)
```html
<script src="js/engine.js"></script>    <!-- C, MATS, physics fns -->
<script src="js/levels.js"></script>    <!-- GATES, LEVELS -->
<script src="js/leaderboard.js"></script>  <!-- GS state, localStorage -->
<script src="js/ui.js"></script>        <!-- All rendering fns -->
<script src="js/sandbox.js"></script>   <!-- Sandbox fns -->
<script src="js/main.js"></script>      <!-- Init + animation loop -->
```

---

## 🚀 Deploy to GitHub Pages

### Step 1 — Init Git

```bash
cd quantum-flux
git init
git add .
git commit -m "feat: Quantum Flux v5 — initial deployment"
```

### Step 2 — Create GitHub Repo

Go to [github.com/new](https://github.com/new) and create a repo named `quantum-flux` (public, no README).

### Step 3 — Push

```bash
git remote add origin https://github.com/YOUR-USERNAME/quantum-flux.git
git branch -M main
git push -u origin main
```

### Step 4 — Enable GitHub Pages

1. Go to your repo → **Settings** → **Pages**
2. Under **Source**, select **Deploy from a branch**
3. Branch: `main` | Folder: `/ (root)`
4. Click **Save**
5. Wait ~60 seconds → your game is live at:
   `https://YOUR-USERNAME.github.io/quantum-flux`

### Step 5 — Update README link

Replace `YOUR-USERNAME` in the README live link with your actual GitHub username.

---

## 🔄 Continuous Deployment

Every `git push` to `main` automatically redeploys. No CI needed. To update:

```bash
# Make changes, then:
git add .
git commit -m "fix: describe your change"
git push
```

---

## 🧪 Local Development

Since it's pure static files, any simple server works:

```bash
# Python (built-in):
python3 -m http.server 8000
# then open http://localhost:8000

# Node.js:
npx serve .

# VS Code: Live Server extension → right-click index.html → Open with Live Server
```

> ⚠️ **Don't** just double-click `index.html` — browser security blocks font loading from `file://`. Use a local server.

---

## ⚛️ Physics Reference

### Quantum Gates Implemented
| Gate | Matrix | Effect |
|---|---|---|
| X | [[0,1],[1,0]] | Bit flip \|0⟩↔\|1⟩ |
| Y | [[0,−i],[i,0]] | Bit + phase flip |
| Z | [[1,0],[0,−1]] | Phase flip |
| H | 1/√2 [[1,1],[1,−1]] | Superposition |
| S | [[1,0],[0,i]] | 90° phase rotation |
| T | [[1,0],[0,e^iπ/4]] | 45° phase rotation |
| CNOT | 4×4 | Entanglement (bit) |
| CZ | diag(1,1,1,−1) | Entanglement (phase) |

### Noise Models (Level 5)
- **T₁ amplitude damping**: Kraus operators K₀, K₁ model relaxation toward \|0⟩
- **T₂ dephasing**: Random phase kicks model transverse decoherence
- Both increase over time — `noiseLevel += 0.004` per 500ms tick

### Deutsch-Jozsa (Boss Level)
- Oracle randomly assigned: constant (identity) or balanced (Z gate)
- Correct circuit: H → U_f → H → measure
- Output \|0⟩ = constant oracle; \|1⟩ = balanced oracle
- Demonstrates provable exponential quantum speedup (1 query vs 2 classical)

---

## 📄 License

MIT — use freely, fork it, teach with it, build on it.