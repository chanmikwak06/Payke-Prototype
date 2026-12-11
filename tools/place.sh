#!/bin/bash
# tools/place.sh <Category> <slug> <role: front|campaign|usage> <original file> <source url> [framed front png]
# Copies the original into the Week 13 product folder (never overwrites), records the source in docs/photo-sources.csv,
# and for the front installs the framed PNG as assets/products/<slug>.png.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LIB="/Users/chanmikwak/Library/Mobile Documents/com~apple~CloudDocs/ARTCENTER_FALL_2026/CD5_FALL_2026/WEEK13/CD5/Week 13/Payke 40 Product Collection"
cat_="$1" slug="$2" role="$3" orig="$4" url="$5" framed="$6"
dir="$LIB/$cat_/$slug"; mkdir -p "$dir/originals"
ext="${orig##*.}"; [ "$ext" = img ] && ext=png
[ "$role" = front ] && name=01_Primary; [ "$role" = campaign ] && name=02_Campaign; [ "$role" = usage ] && name=03_Model
cp -n "$orig" "$dir/originals/${name}_original.$ext"
[ "$role" = front ] && ext=png
if [ "$role" = front ]; then cp -n "$framed" "$dir/01_Primary.png"; cp "$framed" "$ROOT/assets/products/$slug.png"
else cp -n "$orig" "$dir/$name.$ext"; fi
dims=$(sips -g pixelWidth -g pixelHeight "$orig" | tail -2 | awk '{print $2}' | paste -sd x -)
csv="$ROOT/docs/photo-sources.csv"; [ -f "$csv" ] || echo "slug,category,role,file,original_px,source_url,accessed,rights" > "$csv"
echo "$slug,$cat_,$role,$name.$ext,$dims,$url,$(date +%F),Not cleared: maker/retailer image for prototype review only" >> "$csv"
echo "placed $slug $role ($dims)"
