"""Local voice preparation. Models and complete episode audio stay outside the repo.

Install numpy/scipy/onnxruntime/faster-whisper in a temporary Python environment.
UVR MDX-Net Voc FT: https://github.com/TRvlvr/model_repo/releases/tag/all_public_uvr_models
Model trained by UVR developers Anjok07 and aufr33; MDX-Net architecture by KUIELab.
Run: python tools/prepare-duel-voices.py WORK_DIR separate|transcribe [original|vocals|final]
Encode: python tools/prepare-duel-voices.py WORK_DIR encode FFMPEG_EXE
The work directory contains *-review.wav (44.1 kHz stereo), plus the ONNX model.
"""
import json
import sys
import subprocess
import hashlib
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

work = Path(sys.argv[1])
kinds = ['raise', 'buddy', 'call', 'attack', 'impact']

def read(path):
    rate, samples = wavfile.read(path)
    if samples.dtype.kind == 'i':
        samples = samples.astype(np.float32) / (2 ** (samples.dtype.itemsize * 8 - 1))
    return rate, samples

if sys.argv[2] == 'separate':
    import onnxruntime as ort
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(work / 'UVR-MDX-NET-Voc_FT.onnx'), options,
                                   providers=['CPUExecutionProvider'])
    fft, hop, bins, frames = 7680, 1024, 3072, 256
    window = signal.windows.hann(fft, sym=False)
    weight = np.maximum(np.hanning(frames), .001).astype(np.float32)
    for kind in kinds:
        dest = work / f'{kind}-vocals.wav'
        if dest.exists():
            print(f'{kind}: existing separation', flush=True)
            continue
        rate, mix = read(work / f'{kind}-review.wav')
        assert rate == 44100 and mix.ndim == 2 and mix.shape[1] == 2
        _, _, spectrum = signal.stft(mix.T, fs=rate, window=window, nperseg=fft,
                                     noverlap=fft-hop, boundary='zeros', padded=True)
        spectrum *= window.sum()
        length = spectrum.shape[-1]
        total = np.zeros_like(spectrum)
        denominator = np.zeros(length, dtype=np.float32)
        for start in range(0, length, frames // 2):
            count = min(frames, length - start)
            part = np.zeros((2, bins, frames), dtype=np.complex64)
            part[:, :, :count] = spectrum[:, :bins, start:start+count]
            batch = np.stack([part.real, part.imag], axis=1).reshape(1, 4, bins, frames)
            predicted = session.run(None, {session.get_inputs()[0].name: batch})[0]
            predicted = predicted.reshape(2, 2, bins, frames)
            vocal = predicted[:, 0] + 1j * predicted[:, 1]
            total[:, :bins, start:start+count] += vocal[:, :, :count] * weight[:count]
            denominator[start:start+count] += weight[:count]
        total /= denominator[None, None, :]
        _, separated = signal.istft(total / window.sum(), fs=rate, window=window,
                                     nperseg=fft, noverlap=fft-hop, boundary=True)
        separated = separated.T[:len(mix)] * 1.021
        wavfile.write(dest, rate, separated.astype(np.float32))
        print(f'{kind}: separated {len(mix)/rate:.1f}s; peak {np.max(np.abs(separated)):.3f}', flush=True)
elif sys.argv[2] == 'transcribe':
    from faster_whisper import WhisperModel
    model = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=4,
                         download_root=str(work / 'whisper-models'))
    source = sys.argv[3] if len(sys.argv) > 3 else 'vocals'
    records = {}
    for kind in kinds:
        file = work / f'{kind}-{"review" if source == "original" else "vocals"}.wav'
        if source == 'final':
            repo = Path(__file__).resolve().parent.parent
            metadata = json.loads((repo / 'tools/research/duel-voice-sources.json').read_text(encoding='utf8'))
            encoded = repo / 'dist/assets/audio' / metadata['clips'][kind]['file']
            ffmpeg = work / 'node_modules/ffmpeg-static/ffmpeg.exe'
            decoded = subprocess.run([str(ffmpeg), '-loglevel', 'error', '-i', str(encoded),
                                      '-ar', '16000', '-ac', '1', '-f', 'f32le', 'pipe:1'],
                                     stdout=subprocess.PIPE, check=True).stdout
            samples = np.frombuffer(decoded, dtype=np.float32)
        else:
            if not file.exists():
                continue
            rate, samples = read(file)
            samples = signal.resample_poly(samples.mean(axis=1), 160, 441).astype(np.float32)
        segments, _ = model.transcribe(samples, language='en', word_timestamps=True,
                                      beam_size=5, condition_on_previous_text=False)
        words = [dict(start=round(w.start, 3), end=round(w.end, 3), word=w.word,
                      probability=round(w.probability, 3))
                 for segment in segments for w in (segment.words or [])]
        records[kind] = words
        print(json.dumps({kind: words}), flush=True)
    (work / f'transcript-{source}.json').write_text(json.dumps(records, indent=2), encoding='utf8')
elif sys.argv[2] == 'encode':
    # Pass the ffmpeg executable as the next argument. Only the short final calls ship.
    repo = Path(__file__).resolve().parent.parent
    provenance_file = repo / 'tools/research/duel-voice-sources.json'
    provenance = json.loads(provenance_file.read_text(encoding='utf8'))
    provenance['processing']['modelSha256'] = hashlib.sha256((work / 'UVR-MDX-NET-Voc_FT.onnx').read_bytes()).hexdigest()
    destination = repo / 'dist/assets/audio'
    destination.mkdir(parents=True, exist_ok=True)
    for kind, clip in provenance['clips'].items():
        duration = round(clip['end'] - clip['start'], 3)
        trim = round(clip['start'] - clip['reviewOffset'], 3)
        filters = (f'highpass=f=90,lowpass=f=9000,loudnorm=I=-18:TP=-2:LRA=7,'
                   f'afade=t=in:d=0.006,afade=t=out:st={duration-.012}:d=0.012,'
                   'adelay=50:all=1,apad=pad_dur=0.1')
        output = destination / clip['file']
        subprocess.run([sys.argv[3], '-hide_banner', '-loglevel', 'error', '-y',
                        '-ss', str(trim), '-t', str(duration), '-i', str(work / f'{kind}-vocals.wav'),
                        '-af', filters, '-ar', '44100', '-ac', '1',
                        '-codec:a', 'libmp3lame', '-b:a', '96k', str(output)], check=True)
        clip['sha256'] = hashlib.sha256(output.read_bytes()).hexdigest()
        clip['bytes'] = output.stat().st_size
        print(f'{kind}: {clip["bytes"]} bytes', flush=True)
    provenance_file.write_text(json.dumps(provenance, indent=2)+'\n', encoding='utf8')
else:
    raise SystemExit('Use separate, transcribe, or encode')
