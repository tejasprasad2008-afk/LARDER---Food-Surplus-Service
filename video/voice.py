"""Voices each line and derives beat times from the clips.
Lines use a neural edge-tts voice, which sends their text to Microsoft. Lines marked
"robot" use the local macOS voice. A recording saved as vo/<id>.wav beats both."""
import json, pathlib, subprocess

root = pathlib.Path(__file__).parent
vo = root / 'vo'
beats, t = [], 0.0
NEURAL = 'en-US-AvaMultilingualNeural'
TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'


def neural(line):
    clip = vo / f"{line['id']}.neural.wav"
    mp3 = vo / f"{line['id']}.mp3"
    for _ in range(3):  # the service sometimes drops and leaves an empty file
        run = subprocess.run(['edge-tts', '--voice', NEURAL, '--rate=+10%', '--text', line['text'], '--write-media', str(mp3)])
        if run.returncode == 0 and mp3.stat().st_size:
            break
    else:
        raise SystemExit(f"edge-tts failed for {line['id']}")
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(mp3), '-af', TRIM, '-ar', '48000', '-ac', '1', str(clip)], check=True)
    mp3.unlink()
    return clip


for line in json.loads((root / 'script.json').read_text()):
    clip = vo / f"{line['id']}.wav"
    if not clip.exists() and not line.get('robot'):
        clip = neural(line)
    elif not clip.exists():
        aiff = vo / f"{line['id']}.aiff"
        subprocess.run(['say', '-v', 'Samantha', '-r', '205', '-o', str(aiff), line['text']], check=True)
        clip = vo / f"{line['id']}.tts.wav"
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(aiff), '-ar', '48000', '-ac', '1', str(clip)], check=True)
        aiff.unlink()
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(clip)]))
    length = round(max(line['min'], dur + 0.45), 2)
    beats.append({**line, 'start': round(t, 2), 'len': length, 'voice': round(dur, 2), 'clip': str(clip.relative_to(root))})
    t += length
(root / 'timeline.json').write_text(json.dumps({'fps': 30, 'duration': round(t, 2), 'beats': beats}, indent=1))
for b in beats:
    print(f"{b['id']:8} {b['start']:6.2f} +{b['len']:.2f}  voice {b['voice']:.2f}")
print('total', round(t, 2))
