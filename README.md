# AI Companion

![AI Companion Banner](assets/banner.svg)

A cross-platform AI companion with a **fluent Live2D anime avatar** that responds to voice and text commands.

Runs on **macOS** and **Pop!_OS Linux** (and other Linux distributions) as a desktop app using Python + pywebview.

![stack](https://img.shields.io/badge/stack-Python%20%7C%20Flask%20%7C%20Live2D%20Cubism%204%20%7C%20PixiJS%20%7C%20Web%20Speech%20API-blue)

## What it does

- Displays a real **Live2D Cubism 4** anime character (Haru sample model) with:
  - Full-body view
  - Idle motion loop
  - Physics-driven hair and clothing
  - Mouse/camera tracking
  - Eye blinking
  - Facial expressions (listening, thinking, speaking, idle)
  - Lip-sync to spoken replies
- **Does what you say** — built-in commands for avatar actions:
  - `wave`, `hello`
  - `jump`
  - `dance`
  - `look left/right/up/down`
  - `smile`, `be happy`, `be sad`, `surprised`, `angry`, `sleepy`
  - `time`, `date`, `joke`
- Listens to voice commands via the Web Speech API.
- Speaks replies via browser text-to-speech.
- Connects to **Ollama (local)** or cloud AI with an API key:
  - OpenAI
  - Anthropic Claude
  - Google Gemini
  - Any OpenAI-compatible endpoint
- Optional **photo background / 2D companion** upload.
- Runs in a native desktop window.

## Quick start

```bash
cd ai-companion
./run.sh
```

On first run this creates a Python virtual environment, installs dependencies, and opens the companion window.

## Requirements

- Python 3.10+
- (Optional) [Ollama](https://ollama.com) for local AI, **or** an API key for OpenAI/Anthropic/Gemini

### macOS

No extra steps are needed beyond Python 3.

### Pop!_OS / Ubuntu / Debian

Install the system WebKit/GTK libraries that pywebview needs:

```bash
sudo apt update
sudo apt install -y python3-venv python3-gi python3-gi-cairo gir1.2-gtk-3.0 gir1.2-webkit2-4.1 libwebkit2gtk-4.1-0
```

Then run:

```bash
./run.sh
```

## Using a real AI

Open the companion's **Settings** panel.

### Ollama (local, free)

1. Install Ollama: https://ollama.com/download
2. Pull a model:

   ```bash
   ollama pull llama3.2:3b
   ```

3. In Settings choose **Ollama (local)** and make sure the URL is `http://localhost:11434`.

### OpenAI / Anthropic / Gemini

1. Choose the provider in Settings.
2. Paste your API key.
3. Pick a model, e.g.:
   - OpenAI: `gpt-4o-mini`
   - Anthropic: `claude-3-haiku-20240307`
   - Gemini: `gemini-1.5-flash`

### OpenAI-compatible endpoint

Choose **OpenAI-compatible** and enter your custom base URL + API key. Useful for local servers like LM Studio, vLLM, or text-generation-webui.

## Built-in commands

Type or say any of these directly:

| Command | What happens |
|---------|--------------|
| `wave`, `hello` | Character waves and smiles |
| `jump` | Character jumps |
| `dance` | Character dances |
| `look left/right/up/down` | Eyes/head look that way |
| `smile`, `be happy` | Happy expression |
| `be sad` | Sad expression |
| `surprised`, `wow` | Surprised expression |
| `angry` | Angry expression |
| `sleepy` | Sleepy eyes and expression |
| `time` | Tells the current time |
| `date` | Tells today's date |
| `joke` | Tells a joke |

Anything that isn't a command is sent to the chosen AI for a chat reply.

## Controls

- **🎤 button** — hold to speak (uses your default microphone).
- **Text box + Send** — type commands or chat messages.
- **Settings** — change AI backend, API key, model, voice, always-on-top, and upload a photo.

## Project layout

```
ai-companion/
├── app.py                  Flask backend + pywebview desktop shell
├── requirements.txt        Python dependencies
├── run.sh                  macOS/Linux launcher
├── run.bat                 Windows launcher
├── LICENSE-Live2D.md       Live2D SDK license
├── NOTICE-Live2D.md        Live2D attribution notice
├── static/
│   ├── index.html          app shell
│   ├── style.css           UI styling
│   ├── app.js              Pixi/Live2D avatar, speech, chat, commands
│   ├── lib/                PixiJS + Live2D display adapter (vendored)
│   ├── live2d/Haru/        Live2D sample model
│   └── photos/             Uploaded companion photos
└── README.md
```

## Swapping the Live2D avatar

The avatar is loaded in `static/app.js`:

```js
const MODEL_PATH = 'live2d/Haru/Haru.model3.json';
```

Replace the `static/live2d/Haru/` folder with your own Cubism 4 model and update `MODEL_PATH`. Make sure your model has:

- `ParamMouthOpenY` for lip-sync
- `ParamEyeLOpen` / `ParamEyeROpen` for blinking
- `Idle` motion group for the idle loop
- Optional expressions named in `*.model3.json`

Then adjust the expression names in `setStatus()` if needed.

## Avatar from your photos

You can upload any photo in Settings and use it as:

- **Background** — a faded backdrop behind the Live2D avatar.
- **2D companion** — a simple photo character behind the avatar.

**Important:** creating a real animated Live2D model from your photos is not automatic. It requires either:

- Manual rigging in [Live2D Cubism Editor](https://www.live2d.com/download/cubism/)
- A specialized AI service that converts photos to Live2D/VRM

If you want a photo-based 3D avatar instead, you could swap the frontend to use a VRM/Three.js setup and map a stylized generated portrait onto a simple face mesh.

## Notes

- Lip-sync is approximate because browser text-to-speech does not expose a live audio envelope. For higher fidelity you could integrate a native audio pipeline (e.g. Rhubarb Lip Sync).
- Voice recognition depends on the browser engine's Web Speech API support. Text input always works as a fallback.
- API keys are sent from the frontend to the local backend, then to the provider's API. They are never stored on disk.

## Publishing to GitHub

This repo is ready to push. Replace `YOUR_GITHUB_USERNAME` with your GitHub username:

```bash
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/ai-companion.git
git branch -M main
git push -u origin main
```

## Website / landing page

A static landing page is included in `docs/index.html`. To host it at `https://philip-wintrip.nl/WintripSuite`:

1. Push this repo to GitHub.
2. Enable **GitHub Pages** in the repo settings and set the source to the `docs/` folder.
3. In your DNS/hosting control panel for `philip-wintrip.nl`, create a CNAME or redirect from `/WintripSuite` to the GitHub Pages URL.

> Note: the AI Companion itself is a **desktop app**; the website is a promotional landing page. The app must be downloaded and run locally on macOS or Pop!_OS.

## Licenses

- Companion code: MIT
- Live2D Cubism SDK and the Haru sample model: see [LICENSE-Live2D.md](LICENSE-Live2D.md) and [NOTICE-Live2D.md](NOTICE-Live2D.md) (Live2D Proprietary License / Free Material License)
