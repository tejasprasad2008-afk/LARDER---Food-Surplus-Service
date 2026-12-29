"""Synthesises the beat and effects from the timeline, then mixes them under the voice."""
import json, math, pathlib, random, struct, subprocess, wave

root = pathlib.Path(__file__).parent
tl = json.loads((root / 'timeline.json').read_text())
beat = {b['id']: b for b in tl['beats']}
RATE = 48000
N = int(tl['duration'] * RATE)
mix = [0.0] * N
rnd = random.Random(7)


def put(at, dur, gain, fn):
    start = int(at * RATE)
    for i in range(int(dur * RATE)):
        j = start + i
        if 0 <= j < N:
            mix[j] += gain * fn(i / RATE)


def env(t, dur, attack=0.004):
    return min(1, t / attack) * max(0, 1 - t / dur) ** 2


def tone(at, freq, dur, gain, bend=0.0, square=False):
    def f(t):
        s = math.sin(2 * math.pi * (freq * t + bend * t * t / 2))
        if square:
            s = 0.6 if s > 0 else -0.6
        return s * env(t, dur)
    put(at, dur, gain, f)


def noise(at, dur, gain, smooth=0.5, swell=False):
    state = [0.0]

    def f(t):
        state[0] += (rnd.uniform(-1, 1) - state[0]) * smooth
        shape = math.sin(math.pi * t / dur) ** 2 if swell else env(t, dur)
        return state[0] * shape
    put(at, dur, gain, f)


def kick(at, g=0.5):
    put(at, 0.22, g, lambda t: math.sin(2 * math.pi * (48 * t + 90 * (1 - math.exp(-30 * t)) / 30)) * env(t, 0.22))


def boom(at, g=0.5):
    kick(at, g)
    noise(at, 0.3, g * 0.5, 0.12)


# Bouncy loop in A minor at 112 bpm. It stops dead for the record scratch.
step = 60 / 112 / 2
bass = [110, 110, 0, 165, 131, 0, 98, 147]
lead = [440, 0, 523, 659, 0, 587, 523, 0]
silent_from, silent_to = beat['scratch']['start'] - 0.05, beat['app']['start']
for k in range(int(tl['duration'] / step)):
    t = k * step
    if silent_from <= t < silent_to:
        continue
    if k % 4 == 0:
        kick(t, 0.32)
    if k % 4 == 2:
        noise(t, 0.12, 0.2, 0.55)
    noise(t, 0.035, 0.09 if k % 2 else 0.05, 0.95)
    if bass[k % 8]:
        tone(t, bass[k % 8], step * 0.9, 0.11, square=True)
    if lead[k % 8] and (k // 16) % 2 == 1:
        tone(t, lead[k % 8], step * 1.4, 0.06)

for when, power in json.loads((root / 'out' / 'hits.json').read_text()):
    boom(when, 0.45 * power)
for b in tl['beats'][1:]:
    if b['id'] != 'scratch':
        noise(b['start'] - 0.22, 0.44, 0.22, 0.35, swell=True)

s = beat['scratch']['start']
for i, (f, bend) in enumerate([(900, -3800), (300, 3200), (800, -3000)]):
    tone(s + i * 0.11, f, 0.11, 0.22, bend, square=True)
    noise(s + i * 0.11, 0.11, 0.2, 0.7)

a = beat['app']['start']
for go in (1.0, 1.75):
    noise(a + go, 0.3, 0.25, 0.6, swell=True)
for i, f in enumerate([523, 659, 784, 1047]):
    tone(a + 3.0 + i * 0.09, f, 0.5, 0.14)
w = beat['wallet']
for i, f in enumerate([330, 311, 262]):
    tone(w['start'] + w['len'] - 1.0 + i * 0.18, f, 0.3, 0.14, -60)
p = beat['price']['start']
tone(p + 0.55, 200, 0.7, 0.07, 1100)
noise(p + 1.2, 0.14, 0.45, 0.9)
for i, f in enumerate([988, 1319]):
    tone(p + 1.33 + i * 0.08, f, 0.45, 0.16)
for i, when in enumerate((0.1, 0.95, 1.8)):
    tone(beat['steps']['start'] + when, 440 * (1 + i * 0.25), 0.16, 0.2, 900)
tone(beat['steps']['start'] + 2.3, 1175, 0.4, 0.14)
for i, f in enumerate([1568, 2093]):
    tone(beat['pay']['start'] + 1.25 + i * 0.07, f, 0.35, 0.13)
e = beat['end']['start']
for i, f in enumerate([523, 659, 784, 1047, 1319]):
    tone(e + 1.6 + i * 0.07, f, 0.9, 0.09)

peak = max(abs(x) for x in mix) or 1
with wave.open(str(root / 'out' / 'music.wav'), 'wb') as out:
    out.setparams((1, 2, RATE, 0, 'NONE', ''))
    out.writeframes(b''.join(struct.pack('<h', int(x / peak * 0.8 * 32767)) for x in mix))

# Voice clips at their beat times, music ducked underneath, mastered to -14 LUFS.
inputs, chains = ['-i', str(root / 'out' / 'music.wav')], []
for i, b in enumerate(tl['beats'], 1):
    inputs += ['-i', str(root / b['clip'])]
    chains.append(f"[{i}]adelay={int((b['start'] + 0.04) * 1000)}:all=1[v{i}]")
n = len(tl['beats'])
graph = ';'.join(chains) + ';' + ''.join(f'[v{i}]' for i in range(1, n + 1)) + (
    f"amix=inputs={n}:normalize=0,apad,atrim=0:{tl['duration']},asplit[voice][key];"
    "[0]volume=0.6[m];[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=260[duck];"
    "[voice]volume=1.5[vv];[vv][duck]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', graph, str(root / 'out' / 'mix.wav')], check=True)
