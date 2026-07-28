import logging

from app.llm.exceptions import (
    LlmProviderError,
    AllLlmProvidersFailed,
)

logger = logging.getLogger(__name__)


class LlmRouter:

    def __init__(
        self,
        providers,
    ):
        self.providers = providers

    def generate_text(
        self,
        prompt: str,
    ) -> str:

        errors = []

        for provider in self.providers:

            try:

                logger.info(
                    "Using provider %s",
                    provider.name,
                )

                return provider.generate_text(
                    prompt
                )

            except LlmProviderError as ex:

                logger.warning(
                    "%s failed",
                    provider.name,
                )

                errors.append(str(ex))

        raise AllLlmProvidersFailed(
            "\n".join(errors)
        )