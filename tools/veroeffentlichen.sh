#!/bin/sh
# Lädt den Inhalt von dist/ in den Branch gh-pages, aus dem GitHub Pages das Spiel ausliefert. Aufruf: npm run veroeffentlichen
set -e
cd "$(dirname "$0")/.."
ort=$(mktemp -d)/seite
git worktree prune
trap 'git worktree remove --force "$ort" 2>/dev/null || true' EXIT
if git fetch -q origin gh-pages 2>/dev/null; then git worktree add -q -B gh-pages "$ort" origin/gh-pages; elif git rev-parse -q --verify gh-pages >/dev/null; then git worktree add -q "$ort" gh-pages; else git worktree add -q --orphan -b gh-pages "$ort"; fi
find "$ort" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$ort"/
touch "$ort/.nojekyll"
git -C "$ort" add -A
if git -C "$ort" diff --cached --quiet; then echo "Keine Änderung, nichts hochzuladen."; else git -C "$ort" commit -q -m "${1:-Neue Version des Spiels}"; git -C "$ort" push -q origin gh-pages; echo "Hochgeladen. In ein bis zwei Minuten online."; fi
