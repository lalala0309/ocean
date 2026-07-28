from google import genai

from app.llm.base import LlmProvider
from app.llm.exceptions import LlmProviderError


class GeminiProvider(
    LlmProvider
):

    name = "gemini"

    def __init__(
        self,
        api_key,
        model,
    ):

        self.client = genai.Client(
            api_key=api_key
        )

        self.model = model

    def generate_text(
        self,
        prompt: str,
    ) -> str:

        try:

            response = self.client.models.generate_content(

                model=self.model,

                contents=prompt,

            )

            return response.text

        except Exception as ex:

            raise LlmProviderError(

                provider=self.name,

                message=str(ex),

            )