"""Speech and LLM providers for calls. Change a provider here; agent.py stays the same."""
import os

from livekit.plugins import anthropic, openai, sarvam, smallestai

from app.config import LLM_PROVIDER, MISTRAL_MODEL, MISTRAL_URL, MODEL, SPEECH_PROVIDER

LOCALE = {"en": "en-IN", "hi": "hi-IN"}


def build_stt(lang: str):
    if SPEECH_PROVIDER == "sarvam":
        # codemix keeps the English words that Hindi speakers mix in
        return sarvam.STT(language=LOCALE[lang], mode="codemix" if lang == "hi" else "transcribe")
    return smallestai.STT(language=lang)


def build_llm():
    if LLM_PROVIDER == "mistral":
        return openai.LLM(model=MISTRAL_MODEL, base_url=MISTRAL_URL, api_key=os.environ["MISTRAL_API_KEY"])
    return anthropic.LLM(model=MODEL, effort="low", max_tokens=1000)


def build_tts(lang: str):
    if SPEECH_PROVIDER == "sarvam":
        return sarvam.TTS(target_language_code=LOCALE[lang], model="bulbul:v3", speaker="shubh")
    return smallestai.TTS(language=lang, model="lightning_v3.1_pro", voice_id="ahan")
