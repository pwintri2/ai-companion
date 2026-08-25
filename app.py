#!/usr/bin/env python3
"""
AI Companion - cross-platform desktop wrapper.

Serves the web frontend from ./static and proxies chat requests to a
local Ollama instance, OpenAI/Anthropic APIs, or demo replies.
"""

import json
import os
import random
import threading
import urllib.request
from pathlib import Path

import webview
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

APP_DIR = Path(__file__).resolve().parent
STATIC_DIR = APP_DIR / "static"
PHOTOS_DIR = STATIC_DIR / "photos"
PHOTOS_DIR.mkdir(exist_ok=True)

app = Flask(__name__, static_folder=str(STATIC_DIR))
CORS(app)

# A tiny in-memory conversation history per session.
history = [
    {
        "role": "system",
        "content": (
            "You are a cheerful, helpful AI companion. Keep replies short, "
            "warm and conversational — one or two sentences when possible. "
            "If the user gives a command like 'wave', 'jump', 'dance', 'look left', "
            "'smile', or 'be sad', acknowledge it briefly and act playful."
        ),
    }
]

DEMO_REPLIES = [
    "I'm here! What would you like to do today?",
    "Got it. Let me know if you want music, a timer, or just to chat.",
    "That sounds fun! Tell me more.",
    "I'm listening. How can I help?",
    "Sure thing! If I had arms I'd help, but for now I can cheer you on.",
    "Interesting! Want me to remember that?",
    "Aww, you're sweet. What else is on your mind?",
]


def http_post_json(url: str, headers: dict, payload: dict, timeout: int = 60) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json", **headers},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def ollama_chat(message: str, base_url: str, model: str) -> str:
    url = f"{base_url.rstrip('/')}/api/chat"
    payload = {
        "model": model,
        "messages": history + [{"role": "user", "content": message}],
        "stream": False,
    }
    data = http_post_json(url, {}, payload)
    return data["message"]["content"].strip()


def openai_chat(message: str, api_key: str, base_url: str, model: str) -> str:
    url = f"{base_url.rstrip('/')}/v1/chat/completions"
    payload = {
        "model": model,
        "messages": history + [{"role": "user", "content": message}],
        "temperature": 0.8,
        "max_tokens": 256,
    }
    data = http_post_json(url, {"Authorization": f"Bearer {api_key}"}, payload)
    return data["choices"][0]["message"]["content"].strip()


def anthropic_chat(message: str, api_key: str, model: str) -> str:
    url = "https://api.anthropic.com/v1/messages"
    payload = {
        "model": model,
        "max_tokens": 256,
        "messages": history[1:] + [{"role": "user", "content": message}],
        "system": history[0]["content"],
    }
    data = http_post_json(url, {"x-api-key": api_key, "anthropic-version": "2023-06-01"}, payload)
    return data["content"][0]["text"].strip()


def gemini_chat(message: str, api_key: str, model: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [
            {"role": "user", "parts": [{"text": history[0]["content"]}]},
            {"role": "user", "parts": [{"text": message}]},
        ],
        "generationConfig": {"temperature": 0.8, "maxOutputTokens": 256},
    }
    data = http_post_json(url, {}, payload)
    return data["candidates"][0]["content"]["parts"][0]["text"].strip()


@app.route("/")
def index():
    return send_from_directory(STATIC_DIR, "index.html")


@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(STATIC_DIR, path)


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(force=True)
    message = data.get("message", "").strip()
    backend = data.get("backend", "demo")
    api_key = data.get("apiKey", "").strip()
    base_url = data.get("baseUrl", "http://localhost:11434").rstrip("/")
    model = data.get("model", "llama3.2:3b").strip()

    if not message:
        return jsonify({"reply": "I didn't catch that. Could you say it again?"})

    history.append({"role": "user", "content": message})

    try:
        if backend == "ollama":
            reply = ollama_chat(message, base_url, model)
        elif backend == "openai":
            if not api_key:
                reply = "Please enter your OpenAI API key in Settings."
            else:
                reply = openai_chat(message, api_key, "https://api.openai.com", model or "gpt-4o-mini")
        elif backend == "anthropic":
            if not api_key:
                reply = "Please enter your Anthropic API key in Settings."
            else:
                reply = anthropic_chat(message, api_key, model or "claude-3-haiku-20240307")
        elif backend == "gemini":
            if not api_key:
                reply = "Please enter your Google Gemini API key in Settings."
            else:
                reply = gemini_chat(message, api_key, model or "gemini-1.5-flash")
        elif backend == "openai-compatible":
            if not api_key:
                reply = "Please enter your API key and custom base URL in Settings."
            else:
                reply = openai_chat(message, api_key, base_url, model)
        else:
            reply = random.choice(DEMO_REPLIES)
    except Exception as exc:
        reply = f"Sorry, I ran into an error: {exc}"

    history.append({"role": "assistant", "content": reply})
    return jsonify({"reply": reply})


@app.route("/upload-photo", methods=["POST"])
def upload_photo():
    if "photo" not in request.files:
        return jsonify({"error": "No photo uploaded"}), 400
    file = request.files["photo"]
    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    ext = Path(file.filename).suffix.lower() or ".png"
    if ext not in (".png", ".jpg", ".jpeg", ".webp", ".gif"):
        return jsonify({"error": "Unsupported image format"}), 400

    save_path = PHOTOS_DIR / f"avatar{ext}"
    file.save(save_path)
    return jsonify({"url": f"/photos/avatar{ext}?t={os.path.getmtime(save_path)}"})


class Api:
    """Exposes native functions to the frontend via window.pywebview.api."""

    def setAlwaysOnTop(self, value: bool):
        window = webview.active_window()
        if window:
            window.on_top = value


def start_server(host: str = "127.0.0.1", port: int = 0):
    """Start Flask on a free port and return the chosen port."""
    import socket

    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.bind((host, 0))
    port = sock.getsockname()[1]
    sock.close()

    def run():
        app.run(host=host, port=port, threaded=True, use_reloader=False)

    threading.Thread(target=run, daemon=True).start()
    return port


def main():
    port = start_server()
    api = Api()

    width = 480
    height = 720
    x = max(20, 120)
    y = max(20, 80)

    global window
    window = webview.create_window(
        "AI Companion",
        f"http://127.0.0.1:{port}/",
        width=width,
        height=height,
        x=x,
        y=y,
        resizable=True,
        on_top=False,
    )
    webview.start(http_server=False, debug=os.environ.get("DEBUG") == "1")


if __name__ == "__main__":
    main()
