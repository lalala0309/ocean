from openai import OpenAI

from app.llm.base import LlmProvider
from app.llm.exceptions import LlmProviderError


class QwenProvider(
    LlmProvider
):

    name = "qwen"

    def __init__(
        self,
        api_key,
        base_url,
        model,
    ):

        self.client = OpenAI(

            api_key=api_key,

            base_url=base_url,

        )

        self.model = model

    def generate_text(
        self,
        prompt: str,
    ) -> str:

        try:

            response = self.client.chat.completions.create(

                model=self.model,

                messages=[

                    {
                        "role": "user",
                        "content": prompt,
                    }

                ],

                temperature=0.1,

            )

            return response.choices[0].message.content

        except Exception as ex:

            raise LlmProviderError(

                provider=self.name,

                message=str(ex),

            )