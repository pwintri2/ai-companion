<p align="center">
  <img src="assets/ai-companion-hero.png" alt="AI Companion — a friendly virtual character in a glowing digital workspace" width="100%">
</p>

<h1 align="center">AI Companion ✨</h1>

<p align="center">
  A cheerful desktop companion with an expressive Live2D avatar, voice and text interaction,
  and your choice of local or cloud AI.
</p>

<p align="center">
  <a href="https://philip-wintrip.nl/WintripSuite"><strong>Visit WintripSuite →</strong></a>
  ·
  <a href="https://github.com/pwintri2/ai-companion">View on GitHub</a>
</p>

<p align="center">
  <img alt="Python 3.10+" src="https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white">
  <img alt="Live2D Cubism 4" src="https://img.shields.io/badge/Live2D-Cubism%204-FF6685">
  <img alt="Flask" src="https://img.shields.io/badge/Flask-local%20backend-000000?logo=flask&logoColor=white">
  <img alt="Desktop app" src="https://img.shields.io/badge/Desktop-pywebview-6C63FF">
</p>

## Meet your companion

AI Companion brings the Live2D Haru character to your desktop in a native
pywebview window. Type a message, hold the microphone button to talk, ask the
avatar to perform an action, or connect an AI backend for open-ended
conversations.

It can wave, jump, dance, change expression, follow your cursor, tell a joke,
and occasionally send a tiny heart your way. 💜

### Highlights

- Expressive Live2D animation with idle motion, physics, blinking, cursor/touch
  tracking, facial expressions, and approximate lip-sync
- Voice input through the Web Speech API and spoken replies through
  text-to-speech
- Built-in actions including waving, jumping, dancing, looking around, and
  changing expression
- Local AI through [Ollama](https://ollama.com), plus OpenAI, Anthropic,
  Gemini, and OpenAI-compatible endpoints
- Demo mode that works without an API key
- Optional photo background or simple 2D photo companion
- Resizable desktop window with an always-on-top option

## Quick start

### macOS and Linux

~~~bash
git clone https://github.com/pwintri2/ai-companion.git
cd ai-companion
./run.sh
~~~

The launcher creates a virtual environment when needed, installs the Python
dependencies, and opens the companion.

### Windows

A Windows launcher is included:

~~~bat
git clone https://github.com/pwintri2/ai-companion.git
cd ai-companion
run.bat
~~~

### Linux system packages

On Ubuntu, Pop!_OS, or Debian, pywebview may need WebKit and GTK:

~~~bash
sudo apt update
sudo apt install -y \
  python3-venv python3-gi python3-gi-cairo \
  gir1.2-gtk-3.0 gir1.2-webkit2-4.1 \
  libwebkit2gtk-4.1-0
~~~

## Connect an AI

Open **Settings** inside the app and select a backend.

### Ollama — local and private

1. [Install Ollama](https://ollama.com/download).
2. Pull a model, for example:

   ~~~bash
   ollama pull llama3.2:3b
   ~~~

3. Select **Ollama (local)** and enter:

   - URL: <code>http://localhost:11434</code>
   - Model: <code>llama3.2:3b</code>

### Cloud providers

Select **OpenAI**, **Anthropic Claude**, or **Google Gemini**, then enter your
API key and a model ID supported by that provider.

For another compatible service, select **OpenAI-compatible** and enter its root
URL (before <code>/v1</code>), API key, and model ID.

> AI Companion does not persist API keys to disk. Messages and keys are passed
> through the local Flask backend to the provider you select.

## Things you can say

| Command | Action |
|---|---|
| <code>wave</code>, <code>hello</code> | Waves and smiles |
| <code>jump</code> | Jumps |
| <code>dance</code> | Plays a short dance |
| <code>look left/right/up/down</code> | Changes gaze direction |
| <code>smile</code>, <code>be happy</code> | Shows a happy expression |
| <code>be sad</code> | Shows a sad expression |
| <code>surprised</code>, <code>wow</code> | Shows surprise |
| <code>angry</code> | Shows an angry expression |
| <code>sleepy</code> | Looks sleepy |
| <code>time</code> | Tells the current time |
| <code>date</code> | Tells today's date |
| <code>joke</code> | Tells a random joke |

Anything else is sent to the selected chat backend.

## Controls

- **Hold 🎤** to speak when the embedded browser supports Web Speech
- Use the **text box** to type a command or chat message
- Open **Settings** to choose a backend, model, voice, photo, or always-on-top
  mode
- Move your cursor or touch the window to guide the avatar's gaze

## Photo companion

Upload a PNG, JPG, JPEG, WebP, or GIF in **Settings** and use it as a faded
background or a simple 2D companion behind the Live2D avatar.

Uploaded photos stay on your computer under <code>static/photos/</code>. That
folder is ignored by Git so personal photos are not accidentally committed.

## Use another Live2D avatar

The current model is configured in <code>static/app.js</code>:

~~~js
const MODEL_PATH = 'live2d/Haru/Haru.model3.json';
~~~

Replace <code>static/live2d/Haru/</code> with your Cubism 4 model and update
<code>MODEL_PATH</code>. For the existing interactions, the model should
ideally provide mouth, eye, idle-motion, physics, and expression parameters.

## Project structure

~~~text
ai-companion/
├── app.py                       # Flask backend and pywebview shell
├── requirements.txt
├── run.sh                       # macOS/Linux launcher
├── run.bat                      # Windows launcher
├── assets/
│   └── ai-companion-hero.png    # README artwork
├── docs/
│   └── index.html               # Static landing page
└── static/
    ├── index.html               # App interface
    ├── style.css
    ├── app.js                   # Avatar, voice, chat, and commands
    ├── lib/                     # Vendored browser libraries
    └── live2d/Haru/             # Live2D sample model
~~~

## Live2D licensing

Live2D Cubism Core and the Haru sample model are distributed under their
respective Live2D terms. See
[LICENSE-Live2D.md](LICENSE-Live2D.md) and
[NOTICE-Live2D.md](NOTICE-Live2D.md) before redistributing the included
Live2D materials.

---

<p align="center">
  Part of <a href="https://philip-wintrip.nl/WintripSuite">WintripSuite</a> 💜
</p>
