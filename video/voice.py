"""Speaks each line with a local macOS voice and derives beat times from the clips.
A recording saved as vo/<id>.wav is used instead of the computer voice."""
import json, pathlib, subprocess

root = pathlib.Path(__file__).parent
vo = root / 'vo'
beats, t = [], 0.0
for line in json.loads((root / 'script.json').read_text()):
    clip = vo / f"{line['id']}.wav"
    if not clip.exists():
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
