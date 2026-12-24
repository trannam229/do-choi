#!/bin/bash
# clip/mux.sh $TAKE out.mp4   film pictures + music.wav + sfx.wav, levelled to -14.5 LUFS, true peak under -1.5 dB
set -e; T=$1; O=$2; G="[0]volume=1[m];[1]acompressor=threshold=-16dB:ratio=3:attack=4:release=90,volume=-1dB[s];[m][s]amix=inputs=2:normalize=0"
I=$(ffmpeg -hide_banner -nostats -i $T/music.wav -ss 0.025 -i $T/sfx.wav -filter_complex "$G,ebur128=framelog=quiet" -f null - 2>&1 | grep 'I:' | tail -1 | awk '{print $2}')
ffmpeg -v error -y -i $T/music.wav -ss 0.025 -i $T/sfx.wav -filter_complex "$G,volume=$(echo "-13.9 - ($I)" | bc)dB,aresample=192000,alimiter=limit=-2dB:attack=3:release=60:level=0,aresample=48000" -c:a pcm_s24le $T/mix.wav
ffmpeg -v error -y -framerate 30 -i $T/film/%04d.jpg -i $T/mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 20 -threads 6 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$O"
ffmpeg -hide_banner -nostats -i "$O" -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E 'I:|LRA:|Peak:'; ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames -of compact "$O"
