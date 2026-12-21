import base64
import io
import os

from PIL import Image

from app.image import to_data_url


def test_large_image_is_shrunk():
    img = Image.frombytes("RGB", (3000, 2000), os.urandom(3000 * 2000 * 3))  # Rauschen: schlecht komprimierbar
    buf = io.BytesIO()
    img.save(buf, "PNG")
    url = to_data_url(buf.getvalue())
    assert url and url.startswith("data:image/jpeg;base64,")
    raw = base64.b64decode(url.split(",", 1)[1])
    assert len(raw) <= 150_000
    assert max(Image.open(io.BytesIO(raw)).size) <= 900


def test_not_an_image():
    assert to_data_url(b"<html>") is None
