from app.video import VideoText, _duration_filter, _error_text, _pick_subtitle, vtt_to_text


def test_vtt_to_text_dedupes():
    vtt = """WEBVTT
Kind: captions
Language: de

00:00:00.000 --> 00:00:02.000
Heute machen wir <c>Gulasch</c>

00:00:02.000 --> 00:00:04.000
Heute machen wir Gulasch

00:00:04.000 --> 00:00:06.000
mit 1 kg Rindfleisch
"""
    assert vtt_to_text(vtt) == "Heute machen wir Gulasch mit 1 kg Rindfleisch"


def test_pick_subtitle_prefers_german():
    info = {"subtitles": {"en": [{"ext": "vtt", "url": "en"}], "de": [{"ext": "json3", "url": "x"}, {"ext": "vtt", "url": "de"}]}}
    assert _pick_subtitle(info) == "de"
    assert _pick_subtitle({"automatic_captions": {"en": [{"ext": "vtt", "url": "auto"}]}}) == "auto"
    assert _pick_subtitle({}) is None


def test_error_texts_german():
    assert "privat" in _error_text(Exception("This video is private"))
    assert "privat" in _error_text(Exception("login required, use --cookies"))
    assert "nicht (mehr) verfügbar" in _error_text(Exception("Video unavailable"))
    assert _error_text(Exception("boom")) == "Das Video ließ sich nicht abrufen."


def test_combined_text():
    t = VideoText(title="Reel", description="Zutaten …", subtitles="gesagt", thumbnail=None, duration=None)
    assert "Gesprochener Text" in t.combined() and t.combined().startswith("Reel")


def test_duration_filter_accepts_short_and_unknown_rejects_long():
    f = _duration_filter(30)
    assert f({"id": "a", "duration": 90}, incomplete=False) is None
    assert f({"id": "b"}, incomplete=False) is None  # Länge unbekannt → trotzdem laden
    assert f({"id": "c", "duration": 3600}, incomplete=False) is not None
