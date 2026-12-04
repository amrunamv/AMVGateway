#!/usr/bin/env sh
set -eu

CLI_URL="https://ai.amvsd.id/amv"

if [ -w /usr/local/bin ]; then
  BIN_DIR="/usr/local/bin"
else
  BIN_DIR="$HOME/.local/bin"
  mkdir -p "$BIN_DIR"
fi

echo "=========================================="
echo "  AMVGateway CLI Installer (ai.amvsd.id)"
echo "=========================================="

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 diperlukan untuk menjalankan amv CLI."
  exit 1
fi

curl -fsSL "$CLI_URL" -o "$BIN_DIR/amv"
chmod +x "$BIN_DIR/amv"

echo "✓ Terinstall di $BIN_DIR/amv"
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *) echo "Tambahkan ke PATH: export PATH=\"$BIN_DIR:\$PATH\"" ;;
esac

echo ""
echo "Jalankan mode interaktif : amv"
echo "Jalankan mode TUI        : amv --tui"
echo "Jalankan mode cepat      : amv \"pertanyaan anda\""
