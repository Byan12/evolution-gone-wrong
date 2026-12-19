from pathlib import Path
import subprocess, imageio_ffmpeg as ff, re, sys
exe=ff.get_ffmpeg_exe()
for key in sys.argv[1:]:
 p='.dev/'+key
 f=Path(p+'.offset')
 out='shots/'+key+'.mp4'
 subprocess.run([exe,'-y','-loglevel','error','-framerate','24','-f','mjpeg','-i',p+'.mjpg','-ss',f.read_text() if f.exists() else '0','-i',p+'.webm','-map','0:v','-map','1:a','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','veryfast','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True)
 res=subprocess.run([exe,'-hide_banner','-nostats','-i',out,'-af','volumedetect','-f','null','-'],capture_output=True,text=True,check=True)
 print(key)
 for line in res.stderr.splitlines():
  if re.search("Duration|Video: h264|Audio: aac|mean_volume|max_volume|n_samples",line):print(line)
 assert 'Audio: aac' in res.stderr and float(re.search(r'mean_volume: ([-.0-9]+)',res.stderr).group(1))>-70
