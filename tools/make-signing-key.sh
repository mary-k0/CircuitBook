#!/usr/bin/env bash
# Makes the key that signs your APK. Run it once, in Git Bash, and back up the folder it creates.
set -euo pipefail
OUT="${1:-$HOME/CircuitBook-key}"
[ -e "$OUT/circuitbook.p12" ] && { echo "A key already exists in $OUT. Keep using it."; exit 1; }
mkdir -p "$OUT"; cd "$OUT"
openssl rand -hex 24 | tr -d '\r\n' > password.txt
MSYS2_ARG_CONV_EXCL='*' openssl req -x509 -newkey rsa:3072 -sha256 -days 12000 -nodes -subj "/CN=CircuitBook" -keyout key.pem -out cert.pem 2>/dev/null
openssl pkcs12 -export -inkey key.pem -in cert.pem -name circuitbook -out circuitbook.p12 -passout file:password.txt
base64 -w0 circuitbook.p12 > signing-key.txt
openssl x509 -in cert.pem -noout -fingerprint -sha1 | cut -d= -f2 > sha1.txt
rm key.pem cert.pem
echo "Done. Files are in $OUT:"
echo "  signing-key.txt  -> GitHub secret SIGNING_KEY"
echo "  password.txt     -> GitHub secret SIGNING_PASSWORD"
echo "  sha1.txt         -> Google Cloud, for Drive sign-in"
echo "Never share or upload these files anywhere else."
