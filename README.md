# Lecture Transcribe

Arabic lecture transcription, translation, and video generation tool.

![Pipeline](https://img.shields.io/badge/Pipeline-Whisper%20-->%20Claude%20-->%20video-1f4e79?style=flat-square)
![Languages](https://img.shields.io/badge/Languages-Arabic%20-->%20English-0057B8?style=flat-square)
![Built with](https://img.shields.io/badge/Built%20with-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
[![Licence](https://img.shields.io/badge/Licence-MIT-green?style=flat-square)](LICENSE)

Paste a YouTube URL or drop an audio file, get timestamped Arabic transcription with English translation, edit the results, and export as text or subtitle video.

![Main UI](docs/screenshots/main-ui.png)

![Transcription in progress](docs/screenshots/transcription.png)

![Arabic Keyboard](docs/screenshots/keyboard.png)

![Preferences](docs/screenshots/preferences.png)

## Features

- **Transcription** - Whisper-powered Arabic transcription with word-level timestamps
- **Live streaming** - Segments appear in real-time as Whisper processes
- **Claude cleanup** - Automatic correction of transcription errors, insertion of Islamic honorifics, optional harakat/tashkeel
- **Translation** - English and 12+ languages via Claude, with Muhsin Khan for Quranic ayat
- **Dual-column editor** - Arabic (RTL) and English side-by-side, click to sync with audio
- **Arabic keyboard** - Floating, draggable on-screen keyboard with letters, harakat, and Islamic honorifics
- **Timeline editor** - Waveform visualisation, split/merge segments, playback controls
- **Video export** - Generate subtitle videos with Arabic + English text, multiple resolutions and fonts
- **Smart caching** - YouTube audio and transcription results cached locally
- **Preferences** - Transliteration style, custom word overrides, dark/light theme

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.12
- ffmpeg
- yt-dlp
- [Claude CLI](https://claude.ai/download) (for cleanup and translation)

### Setup

```bash
git clone https://github.com/omariosc/lecture-transcribe.git
cd lecture-transcribe
./setup.sh
```

The setup script checks dependencies, installs npm packages, installs Whisper, and downloads Quran reference data.

### Run

Open two terminals:

```bash
# Terminal 1 - Backend
npm run dev:server

# Terminal 2 - Frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

1. **Paste a YouTube URL** or **drop an audio/video file** (mp3, mp4, wav, m4a, ogg, webm, flac)
2. Choose Whisper model (large-v3 for best quality, small/base for speed)
3. Click **Transcribe** - watch segments appear live
4. Claude cleans up the Arabic and translates to English
5. **Click any segment** to jump to that point in the audio
6. **Edit** Arabic or English text inline (pencil icon on hover)
7. Use the **Arabic Keyboard** for harakat and honorifics
8. **Split/Merge** segments in the Timeline Editor
9. **Export** as TXT, SRT, or JSON
10. **Generate Video** with customisable fonts, resolution, and background

## Whisper Models

| Model | Size | Speed | Quality |
|-------|------|-------|---------|
| base | 139 MB | Fastest | Draft |
| small | 461 MB | Fast | Good |
| medium | 1.4 GB | Moderate | Better |
| large-v3-turbo | 1.5 GB | Fast | Near-best |
| large-v3 | 2.9 GB | Slow | Best |

Models download automatically on first use.

## Translation Languages

**Direct translation:** English, French, Turkish, Urdu, Persian, Spanish, Malay, Indonesian, Bengali, German, Dutch, Portuguese

**Via English intermediate:** Somali, Swahili (automatic two-step for better accuracy)

Quranic ayat are automatically detected and use the Muhsin Khan translation.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Lucide icons
- **Backend:** Express, TypeScript, WebSocket
- **Transcription:** OpenAI Whisper (via python3.12)
- **AI:** Claude CLI (cleanup, harakat, translation)
- **Video:** ffmpeg (text overlay, multiple resolutions)
- **Audio:** yt-dlp (YouTube), HTML5 Audio

## Project Structure

```
server/               Backend
  services/           Whisper, Claude, YouTube, video generation, Quran lookup
  routes/             Upload, export, video API endpoints
  websocket/          Real-time transcription pipeline
src/                  Frontend
  components/         React components (TopBar, TranscriptArea, Timeline, etc.)
  hooks/              useWebSocket, useTranscript, usePreferences, useAudioPlayback
  lib/                Theme, preferences (localStorage)
data/
  quran-muhsin-khan.json   Bundled Muhsin Khan translation
  fonts/                   Arabic + English fonts for video generation
```

## License

MIT
