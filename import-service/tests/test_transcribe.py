import struct
import wave

from app.transcribe import load_wav


def test_load_wav_gives_float32_in_range(tmp_path):
    p = tmp_path / "ton.wav"
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        w.writeframes(struct.pack("<3h", 0, 16384, -32768))
    a = load_wav(str(p))
    assert a.dtype.name == "float32"
    assert list(a) == [0.0, 0.5, -1.0]
