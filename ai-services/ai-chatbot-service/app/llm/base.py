from abc import ABC
from abc import abstractmethod


class LlmProvider(ABC):

    name: str

    @abstractmethod
    def generate_text(
        self,
        prompt: str,
    ) -> str:
        """
        Sinh nội dung text.

        Không parse JSON.

        Không validate.

        Chỉ trả text.
        """
        pass