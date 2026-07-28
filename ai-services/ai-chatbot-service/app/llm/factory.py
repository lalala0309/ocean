from app.config import *

from app.llm.router import LlmRouter

from app.llm.gemini_provider import GeminiProvider

from app.llm.qwen_provider import QwenProvider


def build_llm_router():

    providers = []

    for item in LLM_PROVIDER_ORDER:

        if item == "gemini":

            providers.append(

                GeminiProvider(

                    GEMINI_API_KEY,

                    GEMINI_MODEL,

                )

            )

        elif item == "qwen":

            providers.append(

                QwenProvider(

                    QWEN_API_KEY,

                    QWEN_BASE_URL,

                    QWEN_MODEL,

                )

            )

    return LlmRouter(
        providers
    )


llm_router = build_llm_router()