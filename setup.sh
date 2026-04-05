#!/bin/bash
set -e

echo "================================"
echo "  Lecture Transcribe - Setup"
echo "================================"
echo ""

# Check for required tools
check_tool() {
  if ! command -v "$1" &> /dev/null; then
    echo "ERROR: $1 is not installed."
    echo "  $2"
    exit 1
  else
    echo "  [OK] $1 found"
  fi
}

echo "Checking dependencies..."
check_tool "node" "Install Node.js 20+ from https://nodejs.org"
check_tool "npm" "Comes with Node.js"
check_tool "python3.12" "Install Python 3.12: brew install python@3.12"
check_tool "ffmpeg" "Install ffmpeg: brew install ffmpeg"
check_tool "yt-dlp" "Install yt-dlp: brew install yt-dlp"

# Check for Claude CLI
if command -v claude &> /dev/null; then
  echo "  [OK] claude CLI found"
elif [ -f "$HOME/.claude/local/claude" ]; then
  echo "  [OK] claude CLI found at ~/.claude/local/claude"
else
  echo "  [WARN] claude CLI not found. Install from https://claude.ai/download"
  echo "         Translation features will not work without it."
fi

echo ""

# Check for Whisper
echo "Checking Whisper..."
if python3.12 -c "import whisper" 2>/dev/null; then
  echo "  [OK] Whisper is installed"
else
  echo "  Installing Whisper..."
  pip3.12 install --user openai-whisper
fi

echo ""

# Install npm dependencies
echo "Installing npm packages..."
npm install

echo ""

# Download Whisper models
echo "Downloading Whisper models (this may take a while)..."
python3.12 -c "
import whisper
models = ['base', 'small']
for m in models:
    print(f'  Downloading {m}...')
    whisper.load_model(m)
    print(f'  [OK] {m}')
print('  Tip: Run with large-v3 for best quality (downloads on first use, ~3GB)')
"

echo ""

# Download Quran data if missing
if [ ! -f "data/quran-muhsin-khan.json" ]; then
  echo "Downloading Quran data (Muhsin Khan translation)..."
  npx tsx scripts/fetch-quran-data.ts
else
  echo "Quran data already present."
fi

echo ""
echo "================================"
echo "  Setup complete!"
echo "================================"
echo ""
echo "To start the app:"
echo "  Terminal 1: npm run dev:server"
echo "  Terminal 2: npm run dev"
echo ""
echo "Then open http://localhost:3000"
echo ""
