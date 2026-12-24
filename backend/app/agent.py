"""LiveKit voice agent. Run: python -m app.agent dev"""
import asyncio
import json
from typing import Literal

from livekit.agents import AgentServer, AgentSession, JobContext, JobProcess, cli, function_tool, room_io
from livekit.plugins import anthropic, noise_cancellation, silero

from app import tools
from app.config import MAX_CALL_SECONDS
from app.noise import CallAgent
from app.prompt import build_prompt
from app.providers.voice import build_llm, build_stt, build_tts

GREETING = {
    "en": "Hi, I'm Dhruv's AI assistant. You can ask me about Dhruv's experience, projects or skills.",
    "hi": "नमस्ते, मैं ध्रुव का AI assistant हूँ। आप ध्रुव के experience, projects या skills के बारे में पूछ सकते हैं।",
}
GOODBYE = {
    "en": "We've reached the time limit for this call. You can reach Dhruv by email. Goodbye.",
    "hi": "इस call का समय पूरा हो गया है। आप ध्रुव को email कर सकते हैं। धन्यवाद।",
}
TROUBLE = {
    "en": "Sorry, I'm having trouble answering right now. Please try the text box or email.",
    "hi": "माफ़ कीजिए, अभी जवाब देने में दिक्कत हो रही है। कृपया email करें।",
}

server = AgentServer()


def prewarm(proc: JobProcess):
    # Strict about when speech starts (defaults: 0.5 and 0.05 s), so faint or distant voices and short
    # noises are not taken as the caller. Lenient about when it stops: the caller's turn ends after 1 s of
    # silence, so a pause mid-sentence does not split the question. Shorter is faster but cuts people off.
    proc.userdata["vad"] = silero.VAD.load(
        activation_threshold=0.65, deactivation_threshold=0.35, min_speech_duration=0.25, min_silence_duration=1.0
    )


server.setup_fnc = prewarm


def build_tools(send):
    @function_tool(description=tools.SHOW_PROJECT)
    async def show_project(project_id: Literal["agentiq", "support-agent", "abstractly", "shl-recommender"]) -> str:
        result, event = tools.run_tool("show_project", {"project_id": project_id})
        if event:
            await send(event)
        return result

    @function_tool(description=tools.LEAVE_MESSAGE)
    async def leave_message(name: str, contact: str, message: str) -> str:
        return tools.save_message(name, contact, message)

    return [show_project, leave_message]


def timings(metrics: dict) -> dict:
    """Milliseconds for the delay panel; only the values LiveKit measured for this message."""
    keys = {"transcription_delay": "stt", "llm_node_ttft": "llm", "tts_node_ttfb": "tts", "end_of_turn_delay": "turn"}
    return {short: round(metrics[long] * 1000) for long, short in keys.items() if long in metrics}


@server.rtc_session()
async def entrypoint(ctx: JobContext):
    await ctx.connect()
    visitor = await ctx.wait_for_participant()
    lang = "hi" if visitor.attributes.get("lang") == "hi" else "en"
    background: set[asyncio.Task] = set()

    async def send(event: dict):
        await ctx.room.local_participant.publish_data(json.dumps(event), topic="ui")

    def spawn(coroutine):
        task = asyncio.create_task(coroutine)
        background.add(task)
        task.add_done_callback(background.discard)

    session = AgentSession(
        vad=ctx.proc.userdata["vad"],
        stt=build_stt(lang),
        llm=build_llm(),
        tts=build_tts(lang),
        turn_handling={
            # Decided locally by voice activity, so behaviour is the same wherever LiveKit runs.
            "turn_detection": "vad",
            # A cough, "hmm" or a short background phrase does not stop the agent:
            # it needs 0.8 s of speech and at least 3 transcribed words.
            "interruption": {"mode": "vad", "min_duration": 0.8, "min_words": 3, "resume_false_interruption": True},
        },
    )

    @session.on("conversation_item_added")
    def on_item(event):
        measured = timings(getattr(event.item, "metrics", None) or {})
        if measured:
            spawn(send({"type": "timings", **measured}))

    @session.on("error")
    def on_error(event):
        if isinstance(event.source, anthropic.LLM) and not event.error.recoverable:
            session.say(TROUBLE[lang])

    await session.start(
        agent=CallAgent(instructions=build_prompt("voice", lang), tools=build_tools(send)),
        room=ctx.room,
        # LiveKit Cloud's background voice cancellation: removes other people talking, TV and street noise
        # from the caller's audio before voice detection and speech-to-text hear it.
        room_options=room_io.RoomOptions(
            audio_input=room_io.AudioInputOptions(noise_cancellation=noise_cancellation.BVC())
        ),
    )

    async def time_limit():
        await asyncio.sleep(MAX_CALL_SECONDS)
        await session.say(GOODBYE[lang], allow_interruptions=False)
        await ctx.delete_room()

    timer = asyncio.create_task(time_limit())

    async def stop_timer():
        timer.cancel()

    ctx.add_shutdown_callback(stop_timer)
    session.say(GREETING[lang])


if __name__ == "__main__":
    cli.run_app(server)
