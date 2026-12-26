#!/bin/sh
# 소개영상 4번에서 랜딩에 쓰는 구간만 잘라 media/ 에 만든다
cd "$(dirname "$0")" || exit 1
V="../honhaeng-motion/261223_혼행_소개영상_홍지영_4.mp4"
loop(){ # 이름 시작 길이
  ffmpeg -y -v error -ss "$2" -t "$3" -i "$V" -an -vf scale=1280:-2 -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart "media/$1.mp4"
}
still(){ ffmpeg -y -v error -ss "$2" -i "$V" -frames:v 1 -vf "$3" -q:v 4 "media/$1.jpg"; }
loop hero 16 14
loop meal 33.4 3.6
loop seat 37.2 3.8
loop night 41.4 4.4
ffmpeg -y -v error -ss 30 -t 19.6 -i "$V" -vf scale=1280:-2 -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart media/full.mp4
still hero 19.8 scale=1280:-2
still meal 36.6 scale=1280:-2
still seat 40.6 scale=1280:-2
still night 45.4 scale=1280:-2
still full 31.8 scale=1280:-2
still q1 20.4 "crop=960:860:930:56,scale=640:-2"
still q2 22.4 "crop=960:860:930:56,scale=640:-2"
still q3 25.0 "crop=960:860:330:56,scale=640:-2"
# 휴대폰용: 영상 오른쪽의 카드, 일정표, 지도만 크게 자른다
for c in "meal 33.4 3.6 36.6" "seat 37.2 3.8 40.6" "night 41.4 4.4 45.4"; do
  set -- $c
  ffmpeg -y -v error -ss "$2" -t "$3" -i "$V" -an -vf "crop=960:880:890:150,scale=720:-2" -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart "media/$1-m.mp4"
  still "$1-m" "$4" "crop=960:880:890:150,scale=720:-2"
done
