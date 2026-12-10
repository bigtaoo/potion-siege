#!/usr/bin/env bash
# The reaction clips of S18's batch 2 (amber, comet, charm: ref/design/s18-units-batch2.md), mixed
# from clips already in public/sfx/ (cut from Kenney's CC0 packs by tools/reaction_sfx.sh), so no
# pack is needed. Same finish as there: mono, 44.1 kHz, peak at -3 dB, MP3 64 kbps. Needs ffmpeg
# and python. Run from the repo root:  bash tools/reaction_sfx_b2.sh [names...]
set -euo pipefail
cd "$(dirname "$0")/.."
ONLY=" $* "
O=public/sfx
T=$(mktemp -d)
s() { echo "$O/rx_$1.mp3"; }
# a clip played `r` times faster (higher), back at 44.1 kHz
up() { echo "asetrate=44100*$1,aresample=44100"; }
mk() { # name, filter graph, ffmpeg inputs
  name=$1; shift; filt=$1; shift
  if [ "$ONLY" != "  " ] && [[ "$ONLY" != *" $name "* ]]; then return 0; fi
  ffmpeg -v error -y "$@" -filter_complex "$filt,aformat=channel_layouts=mono:sample_rates=44100[o]" -map "[o]" -f wav "$T/$name.wav"
  peak=$(ffmpeg -i "$T/$name.wav" -af volumedetect -f null - 2>&1 | grep max_volume | grep -oE '\-?[0-9.]+ dB' | cut -d' ' -f1)
  g=$(python -c "print(-3-($peak))")
  ffmpeg -v error -y -i "$T/$name.wav" -af "volume=${g}dB" -c:a libmp3lame -b:a 64k "$O/rx_$name.mp3"
  echo "rx_$name peak=$peak gain=$g $(wc -c < "$O/rx_$name.mp3")B"
}
# amber + lightning: a dry crackle that jumps on
mk static "[0]atrim=0:0.5,asetpts=N/SR/TB,highpass=f=900,afade=t=out:st=0.3:d=0.2[o0];[1]atrim=0:0.4,asetpts=N/SR/TB,highpass=f=1500,adelay=70,volume=0.5[o1];[o0][o1]amix=inputs=2:duration=longest:normalize=0" -i "$(s superconduct)" -i "$(s overload)"
# amber + light: a bright bell, gold
mk gild "[0]atrim=0:0.6,asetpts=N/SR/TB,$(up 1.26),afade=t=out:st=0.35:d=0.25[o0];[1]atrim=0:0.4,asetpts=N/SR/TB,$(up 1.5),adelay=40,volume=0.35[o1];[o0][o1]amix=inputs=2:duration=longest:normalize=0" -i "$(s resonance)" -i "$(s prism)"
# comet + fire: a burning drop and two after it
mk meteor "[0]atrim=0:0.55,asetpts=N/SR/TB,lowpass=f=2400,afade=t=out:st=0.3:d=0.25[o0];[1]atrim=0:0.4,asetpts=N/SR/TB,adelay=110,volume=0.55[o1];[1]atrim=0:0.4,asetpts=N/SR/TB,$(up 1.12),adelay=220,volume=0.45[o2];[o0][o1][o2]amix=inputs=3:duration=longest:normalize=0" -i "$(s combustion)" -i "$(s magma)"
# comet + light: three chimes rising, star to star
mk constellation "[0]atrim=0:0.4,asetpts=N/SR/TB,afade=t=out:st=0.2:d=0.2[o0];[0]atrim=0:0.4,asetpts=N/SR/TB,$(up 1.19),adelay=90,volume=0.8[o1];[0]atrim=0:0.45,asetpts=N/SR/TB,$(up 1.5),adelay=180,volume=0.7[o2];[o0][o1][o2]amix=inputs=3:duration=longest:normalize=0" -i "$(s prism)"
# charm + umbra: glass breaking over a low dark swell
mk heartbreak "[0]atrim=0:0.5,asetpts=N/SR/TB,afade=t=out:st=0.3:d=0.2[o0];[1]atrim=0:0.6,asetpts=N/SR/TB,$(up 0.8),lowpass=f=1200,volume=0.6[o1];[o0][o1]amix=inputs=2:duration=longest:normalize=0" -i "$(s flashFreeze)" -i "$(s eclipse)"
# charm + wind: a swirl and a lifted chime
mk waltz "[0]atrim=0:0.6,asetpts=N/SR/TB,highpass=f=600,afade=t=in:d=0.08,afade=t=out:st=0.35:d=0.25,volume=0.7[o0];[1]atrim=0:0.4,asetpts=N/SR/TB,$(up 1.33),adelay=150,volume=0.6[o1];[o0][o1]amix=inputs=2:duration=longest:normalize=0" -i "$(s sandstorm)" -i "$(s prism)"
rm -rf "$T"
