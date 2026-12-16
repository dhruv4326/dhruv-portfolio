"""Calls the agent like a visitor and speaks one question. Needs the API and agent running; uses paid services.
Run from backend/: python -m scripts.test_call [en|hi]"""
import asyncio
import sys
import time

import aiohttp
from livekit import rtc
from livekit.plugins import sarvam

import app.config  # noqa: F401  loads .env

QUESTION = {"en": "Can you tell me about the Abstractly project?", "hi": "Abstractly project के बारे में बताइए।"}


async def main(lang: str):
    start = time.monotonic()
    log = lambda *a: print(f"{time.monotonic() - start:5.1f}s", *a, flush=True)
    async with aiohttp.ClientSession() as http:
        async with http.post(f"http://127.0.0.1:8010/api/call/token?lang={lang}") as response:
            join = await response.json()
        room = rtc.Room()
        tasks = set()

        async def read(reader, identity):
            text = await reader.read_all()
            if reader.info.attributes.get("lk.transcription_final") != "false":
                log("YOU  " if identity == room.local_participant.identity else "AGENT", text)

        def on_text(reader, identity):
            tasks.add(asyncio.create_task(read(reader, identity)))

        room.register_text_stream_handler("lk.transcription", on_text)
        room.on("data_received", lambda packet: log("UI   ", packet.data.decode()))
        room.on("participant_attributes_changed", lambda changed, _p: log("state", changed.get("lk.agent.state", "")))
        await room.connect(join["url"], join["token"])

        tts = sarvam.TTS(target_language_code=f"{lang}-IN", model="bulbul:v3", speaker="priya", http_session=http)
        speech = await tts.synthesize(QUESTION[lang]).collect()
        source = rtc.AudioSource(speech.sample_rate, speech.num_channels)
        track = rtc.LocalAudioTrack.create_audio_track("mic", source)
        await room.local_participant.publish_track(track, rtc.TrackPublishOptions(source=rtc.TrackSource.SOURCE_MICROPHONE))

        samples = speech.sample_rate // 100
        silence = bytes(samples * 2)

        async def play(data: bytes):
            for i in range(0, len(data), samples * 2):
                chunk = data[i : i + samples * 2].ljust(samples * 2, b"\0")
                await source.capture_frame(rtc.AudioFrame(chunk, speech.sample_rate, 1, samples))

        await play(silence * 800)  # let the greeting finish
        log("... speaking the question")
        await play(speech.data.tobytes())
        await play(silence * 1500)
        await room.disconnect()


asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "en"))
