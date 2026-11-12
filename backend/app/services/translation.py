"""Development translation stand-in.

The returned text is labelled as a mock and keeps the original wording.
This does not call a translation provider.
"""


def mock_translate(original_text: str, language: str) -> str:
    return f"[mock translation from {language}] {original_text}"
