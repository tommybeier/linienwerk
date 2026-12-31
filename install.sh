#!/usr/bin/env bash
# Installiert das neueste Linienwerk-Paket (.deb) auf Ubuntu und Debian.
# Anderes Repository: LINIENWERK_REPO=name/linienwerk
set -euo pipefail

main() {
  local repo="${LINIENWERK_REPO:-tommybeier/linienwerk}" arch json url dir
  fail() { echo "Linienwerk: $*" >&2; exit 1; }

  command -v apt-get >/dev/null || fail "Dieses Skript braucht apt (Ubuntu, Debian, Mint …)."
  command -v curl >/dev/null || fail "Bitte zuerst curl installieren: sudo apt install curl"
  arch="$(dpkg --print-architecture)"

  json="$(curl -fsSL --retry 4 "https://api.github.com/repos/$repo/releases/latest")" \
    || fail "GitHub ist gerade nicht erreichbar oder $repo hat kein Release. Bitte später noch einmal versuchen."
  url="$(grep -oE "https://github\.com/[^\"]+_${arch}\.deb" <<<"$json" | head -n 1)" \
    || fail "Im neuesten Release von $repo gibt es kein .deb-Paket für $arch."

  dir="$(mktemp -d)"
  trap "rm -rf '$dir'" EXIT
  chmod 755 "$dir" # apt liest das Paket als eigener Benutzer
  echo "Lade $url"
  curl -fL --retry 4 --progress-bar -o "$dir/linienwerk.deb" "$url"
  dpkg-deb --info "$dir/linienwerk.deb" >/dev/null || fail "Das Paket ist beschädigt."

  if [ "$(id -u)" -eq 0 ]; then apt-get install -y "$dir/linienwerk.deb"
  else sudo apt-get install -y "$dir/linienwerk.deb"; fi
  echo "Fertig. Linienwerk steht jetzt im Anwendungsmenü."
}
main "$@" # erst hier starten, damit ein abgebrochener Download nichts ausführt
