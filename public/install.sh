#!/usr/bin/env sh
set -eu

REPO_URL="https://github.com/amrunamv/AMVGateway.git"
INSTALL_DIR="${AMV_GATEWAY_DIR:-AMVGateway}"

echo "=========================================="
echo "  AMVGateway Installer (ai.amvsd.id)"
echo "  Developer: Amrun Khakim (https://amvsd.id)"
echo "=========================================="
echo ""

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is required. Please install git first."
  exit 1
fi

if ! command -v cargo >/dev/null 2>&1; then
  echo "Rust/Cargo not found. Installing rustup..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
  # shellcheck disable=SC1091
  [ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"
fi

if ! command -v laravel >/dev/null 2>&1; then
  echo "Laravel CLI not found. Installing..."
  curl -fsSL https://laravel.com/install.sh | sh
  export PATH="$HOME/.laravel/bin:$PATH"
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js & npm (v22+) are required to build the dashboard."
  exit 1
fi

if [ -d "$INSTALL_DIR" ]; then
  echo "Directory '$INSTALL_DIR' already exists. Pulling latest changes..."
  git -C "$INSTALL_DIR" pull --ff-only
else
  echo "Cloning AMVGateway into '$INSTALL_DIR'..."
  git clone "$REPO_URL" "$INSTALL_DIR"
fi

cd "$INSTALL_DIR"

if [ ! -f .env ]; then
  cp .env.example .env
  APP_SECRET="$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')"
  sed -i "s|^APP_KEY=.*|APP_KEY=base64:${APP_SECRET}|" .env
fi

echo "Installing frontend dependencies & building assets..."
npm install
npm run build

echo "Running SQLite database migrations..."
laravel migrate

echo ""
echo "AMVGateway is ready!"
echo "Start the gateway with:"
echo "  cd $INSTALL_DIR && npm run dev"
echo ""
echo "Docs:    https://ai.amvsd.id/docs"
echo "Repo:    $REPO_URL"
