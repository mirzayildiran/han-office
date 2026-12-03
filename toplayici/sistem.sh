#!/bin/bash
# Mac'in anlık yükü → tek satır JSON (topla-dongu.sh 5 sn'de bir çağırır).
ncpu=$(sysctl -n hw.ncpu)
toplam=$(sysctl -n hw.memsize)
sayfa=$(sysctl -n hw.pagesize)
cpu=$(ps -A -o %cpu= | awk -v n="$ncpu" '{s+=$1} END {v=s/n; if (v>100) v=100; printf "%.0f", v}')
read -r aktif kablo sikis < <(vm_stat | awk '/Pages active/{a=$3}/Pages wired/{w=$4}/occupied by compressor/{c=$5} END {gsub(/\./,"",a);gsub(/\./,"",w);gsub(/\./,"",c);print a,w,c}')
kullanilan=$(( (aktif + kablo + sikis) * sayfa ))
yuk=$(sysctl -n vm.loadavg | awk '{print $2}')
isi=$(pmset -g therm 2>/dev/null | awk -F'= ' '/CPU_Speed_Limit/{print $2}')
[ -z "$isi" ] && isi=100
ust=$(ps -Ao pcpu=,comm= -r | head -3 | awk -v n="$ncpu" '{c=$1; $1=""; sub(/^ /,""); k=split($0,p,"/"); a=p[k]; gsub(/"/,"",a); printf "%s{\"ad\":\"%s\",\"cpu\":%.0f}", (NR>1?",":""), substr(a,1,40), c}')
printf '{"cpu":%s,"ramKullanilan":%s,"ramToplam":%s,"yuk":%s,"cekirdek":%s,"hizSiniri":%s,"ust":[%s]}' "$cpu" "$kullanilan" "$toplam" "$yuk" "$ncpu" "$isi" "$ust"
