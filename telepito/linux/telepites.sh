#!/bin/sh
# A TVC-tár felvétele az alkalmazások közé. A mappa ott marad, ahol van, ezért előbb tedd a végleges helyére.
set -e
HELY=$(cd "$(dirname "$0")" && pwd)
ADAT=${XDG_DATA_HOME:-$HOME/.local/share}
mkdir -p "$ADAT/applications" "$ADAT/icons/hicolor/512x512/apps"
cp "$HELY/tvctar.png" "$ADAT/icons/hicolor/512x512/apps/tvc-tar.png"
cat > "$ADAT/applications/tvc-tar.desktop" <<VEGE
[Desktop Entry]
Type=Application
Name=TVC-tár
Comment=Videoton TV-Computer programok katalógusa, emulátorokkal
Exec="$HELY/TVC-tar" %U
Icon=tvc-tar
Terminal=false
Categories=Game;Emulator;
StartupWMClass=tvc-tar
VEGE
# A Chromium homokozójához vagy a rendszer engedélye, vagy egy rendszergazdai jogú segédprogram kell (pl. az Ubuntu 24.04 tiltja az elsőt).
if ! unshare -Ur true 2>/dev/null && [ "$(stat -c '%u %a' "$HELY/chrome-sandbox")" != "0 4755" ]; then
  echo "Egy segédprogramhoz (chrome-sandbox) rendszergazdai jogot kell adni, ehhez a jelszavadat kéri:"
  sudo chown root:root "$HELY/chrome-sandbox"
  sudo chmod 4755 "$HELY/chrome-sandbox"
fi
echo "Kész. A TVC-tár az alkalmazások között van, vagy innen indítható: $HELY/TVC-tar"
