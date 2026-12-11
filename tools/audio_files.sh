#!/usr/bin/env bash
# Turns chosen recordings into the game's sound files (src/audio/audioFiles.ts):
#   bash tools/audio_files.sh sfx  <id> <in> [from to]   → public/sfx/<id>.mp3
#   bash tools/audio_files.sh loop <id> <in> [from to]   → public/music/<id>.mp3
# <id> is an SfxId (sfxMeta.ts) or a TrackId (tracks.ts); from/to cut a part of <in> in seconds.
# An effect: mono, 44.1 kHz, peak at -3 dB (FILE_PEAK), MP3 64 kbps, as tools/reaction_sfx.sh.
# A loop: the part from..to must loop seamlessly. It is written with LOOP_PAD seconds of its own
# end before it and of its own start after it (mono, 44.1 kHz, peak -3 dB, MP3 48 kbps), and its
# length is printed: add "<id>: <length>" to MUSIC_FILES and the id to SFX_FILES for an effect.
# Needs ffmpeg, ffprobe and python. OUT=<folder> writes there instead of public/.
set -euo pipefail
MODE=${1:?sfx or loop}
ID=${2:?sound id}
IN=${3:?input file}
FROM=${4:-0}
TO=${5:-}
PAD=0.5
ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT=${OUT:-$ROOT/public}
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT

cut="atrim=start=$FROM${TO:+:end=$TO},asetpts=N/SR/TB,aformat=channel_layouts=mono:sample_rates=44100"
ffmpeg -v error -y -i "$IN" -af "$cut" -c:a pcm_s16le "$T/cut.wav"
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$T/cut.wav")

if [ "$MODE" = loop ]; then
  head=$(python -c "print(max(0.0, $len - $PAD))")
  ffmpeg -v error -y -i "$T/cut.wav" -filter_complex \
    "[0]asplit=3[a][b][c];[a]atrim=start=$head,asetpts=N/SR/TB[h];[c]atrim=end=$PAD,asetpts=N/SR/TB[t];[h][b][t]concat=n=3:v=0:a=1[o]" \
    -map "[o]" -c:a pcm_s16le "$T/src.wav"
  dir=$OUT/music rate=48k
elif [ "$MODE" = sfx ]; then
  cp "$T/cut.wav" "$T/src.wav"
  dir=$OUT/sfx rate=64k
else
  echo "mode must be sfx or loop" >&2
  exit 1
fi

peak=$(ffmpeg -i "$T/src.wav" -af volumedetect -f null - 2>&1 | grep max_volume | grep -oE '\-?[0-9.]+ dB' | cut -d' ' -f1)
gain=$(python -c "print(-3-($peak))")
mkdir -p "$dir"
ffmpeg -v error -y -i "$T/src.wav" -af "volume=${gain}dB" -c:a libmp3lame -b:a "$rate" "$dir/$ID.mp3"
size=$(wc -c < "$dir/$ID.mp3")
if [ "$MODE" = loop ]; then
  echo "$ID: loop $(python -c "print(round($len, 4))") s, peak $peak dB, gain $gain dB, ${size} B → MUSIC_FILES { $ID: $(python -c "print(round($len, 4))") }"
else
  echo "$ID: $(python -c "print(round($len, 3))") s, peak $peak dB, gain $gain dB, ${size} B → SFX_FILES '$ID'"
fi
