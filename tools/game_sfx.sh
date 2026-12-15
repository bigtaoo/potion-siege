#!/usr/bin/env bash
# Builds the game's 30 one-shot effects (public/sfx/<id>.mp3, SFX_FILES in src/audio/audioFiles.ts)
# from Kenney's CC0 packs (https://kenney.nl/assets): Interface Sounds, Impact Sounds, UI Audio,
# RPG Audio, Music Jingles, Sci-Fi Sounds and Digital Audio, unzipped under $1. Each effect is a
# mix of layers; tools/audio_files.sh then levels it (mono, 44.1 kHz, peak -3 dB, MP3 64 kbps).
#   bash tools/game_sfx.sh path/to/kenney [ids...]   (only those effects when ids are given)
# A layer is "file|delay ms|volume|filters": filters run on the clip before the delay, e.g.
# "atrim=0:0.3,asetpts=PTS-STARTPTS,afade=t=out:st=0.2:d=0.1". Needs ffmpeg and python.
# Where each effect comes from: ref/design/sound-list.md, "来源".
set -euo pipefail
K=${1:?folder with the unzipped Kenney packs}
shift
ONLY=" $* "
HERE=$(cd "$(dirname "$0")" && pwd)
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT

f() { # the one clip of that name in the packs (preview copies left out)
  local hits
  hits=$(find "$K" -name "$1" -not -path '*review*')
  if [ "$(printf '%s\n' "$hits" | grep -c .)" != 1 ]; then echo "no single clip named $1" >&2; exit 1; fi
  printf '%s' "$hits"
}

mk() { # id, layers...
  local id=$1 i=0 graph='' mix='' args=() file delay vol filt
  shift
  if [ "$ONLY" != "  " ] && [[ "$ONLY" != *" $id "* ]]; then return 0; fi
  for layer in "$@"; do
    IFS='|' read -r file delay vol filt <<< "$layer"
    args+=(-i "$(f "$file")")
    graph+="[$i]aformat=channel_layouts=mono:sample_rates=44100${filt:+,$filt},adelay=delays=$delay:all=1,volume=$vol[l$i];"
    mix+="[l$i]"
    i=$((i + 1))
  done
  graph+="${mix}amix=inputs=$i:duration=longest:normalize=0,silenceremove=start_periods=1:start_threshold=-50dB,afade=t=in:d=0.003,volume=0.4[o]"
  ffmpeg -v error -y "${args[@]}" -filter_complex "$graph" -map "[o]" -c:a pcm_s16le "$T/$id.wav"
  bash "$HERE/audio_files.sh" sfx "$id" "$T/$id.wav"
}

cut() { echo "atrim=$1:$2,asetpts=PTS-STARTPTS,afade=t=out:st=$(python -c "print(max(0, $2 - $1 - $3))"):d=$3"; }

# --- interface and rewards
mk tap 'click1.ogg|0|1|'
mk levelup 'jingles_PIZZI04.ogg|0|1|' 'glass_004.ogg|150|0.5|'
mk crystal 'glass_004.ogg|0|1|' 'impactGlass_light_002.ogg|120|0.5|'
mk chest 'metalLatch.ogg|0|0.7|' 'creak3.ogg|60|1|' 'jingles_PIZZI16.ogg|350|0.8|' 'glass_004.ogg|400|0.4|'
mk chestOpen 'metalLatch.ogg|0|0.8|' 'creak2.ogg|200|1|' 'jingles_PIZZI02.ogg|850|0.7|' 'glass_004.ogg|900|0.5|'
mk upgrade 'impactMetal_heavy_001.ogg|0|1|lowpass=f=5000' 'impactMetal_heavy_003.ogg|220|1|lowpass=f=5000' 'jingles_PIZZI10.ogg|400|0.7|'
mk unlock 'metalClick.ogg|0|1|' 'metalLatch.ogg|250|0.8|' 'jingles_PIZZI10.ogg|420|0.9|' 'glass_004.ogg|500|0.35|'
mk star 'jingles_PIZZI16.ogg|0|1|' 'impactGlass_light_000.ogg|0|0.4|' 'glass_004.ogg|150|0.4|'

# --- field: summon, merge, casts
mk summon 'impactGlass_light_001.ogg|0|1|' "slime_000.ogg|50|0.5|$(cut 0 0.45 0.15)"
mk merge "slime_001.ogg|0|1|$(cut 0 0.75 0.25)" 'drop_002.ogg|100|0.6|'
mk blast 'explosionCrunch_000.ogg|0|1|' 'impactGlass_heavy_001.ogg|50|0.6|' "lowFrequency_explosion_001.ogg|0|0.6|$(cut 0 0.9 0.3)"
mk kill 'impactMetal_light_003.ogg|0|1|' 'impactTin_medium_000.ogg|100|0.7|' 'chips-collide-2.ogg|60|0.35|atrim=0:0.35,asetpts=PTS-STARTPTS'
mk wallHit "impactSoft_heavy_000.ogg|0|1|$(cut 0 0.3 0.1)" "impactMining_001.ogg|0|0.5|$(cut 0 0.3 0.1),lowpass=f=2500"

# --- field: each potion's hit (the most frequent sounds in a battle: short, never shrill)
mk hitArcane "laserSmall_001.ogg|0|1|$(cut 0 0.18 0.06),lowpass=f=6000"
mk hitFire "thrusterFire_001.ogg|0|1|atrim=0.5:0.85,asetpts=PTS-STARTPTS,lowpass=f=3000,afade=t=in:d=0.04,afade=t=out:st=0.15:d=0.2"
mk hitIce 'impactGlass_heavy_000.ogg|0|1|' 'impactGlass_light_004.ogg|30|0.5|'
mk hitLightning "laserRetro_003.ogg|0|1|$(cut 0 0.22 0.08)" 'glitch_002.ogg|20|0.6|'
mk hitPoison "slime_000.ogg|0|1|$(cut 0 0.35 0.12)" "thrusterFire_000.ogg|0|0.3|atrim=0.5:0.8,asetpts=PTS-STARTPTS,highpass=f=2500,afade=t=in:d=0.03,afade=t=out:st=0.15:d=0.15"
mk hitWind 'cloth2.ogg|0|1|' "thrusterFire_003.ogg|0|0.35|atrim=1.0:1.45,asetpts=PTS-STARTPTS,bandpass=f=900:w=800,afade=t=in:d=0.1,afade=t=out:st=0.2:d=0.25"
mk hitLight 'glass_001.ogg|0|1|' "laserSmall_002.ogg|0|0.25|$(cut 0 0.3 0.15),highpass=f=2000"
mk hitMetal "impactMetal_heavy_001.ogg|0|1|lowpass=f=2500" "slime_000.ogg|0|0.4|$(cut 0 0.3 0.1)"
mk hitVine "drawKnife1.ogg|0|0.6|$(cut 0 0.25 0.08)" 'impactWood_light_000.ogg|40|1|'
mk hitResin 'impactGlass_light_003.ogg|0|1|' 'drop_003.ogg|60|0.8|'
mk hitComet "phaserDown2.ogg|0|0.35|lowpass=f=3000" "impactPunch_heavy_002.ogg|220|1|$(cut 0 0.3 0.1)"
mk hitKiss "jingles_PIZZI16.ogg|0|0.6|$(cut 0 0.32 0.1)" 'pluck_002.ogg|0|1|'

# --- waves and endings
mk wave 'jingles_HIT03.ogg|0|1|' "impactBell_heavy_002.ogg|100|0.5|$(cut 0 0.7 0.3)"
mk horde "impactPunch_heavy_000.ogg|0|1|lowpass=f=500,$(cut 0 0.4 0.15)" "impactPunch_heavy_000.ogg|280|1|lowpass=f=500,$(cut 0 0.4 0.15)" \
  "impactPunch_heavy_000.ogg|560|1|lowpass=f=500,$(cut 0 0.4 0.15)" 'jingles_HIT11.ogg|750|1|asetrate=44100*0.85,aresample=44100'
mk boss 'jingles_HIT04.ogg|0|1|asetrate=44100*0.7,aresample=44100' \
  "impactBell_heavy_001.ogg|0|0.7|asetrate=44100*0.6,aresample=44100,$(cut 0 2.2 0.8)" 'metalClick.ogg|400|0.4|' 'metalClick.ogg|800|0.4|'
mk win 'jingles_HIT15.ogg|0|1|' "impactBell_heavy_000.ogg|900|0.5|$(cut 0 1.4 0.6)"
mk lose 'jingles_PIZZI01.ogg|0|1|asetrate=44100*0.75,aresample=44100' "impactBell_heavy_003.ogg|1100|0.4|asetrate=44100*0.8,aresample=44100"
