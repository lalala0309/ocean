class LlmProviderError(RuntimeError):

    def __init__(
        self,
        provider: str,
        message: str,
        retryable: bool = True,
    ):
        super().__init__(message)

        self.provider = provider
        self.retryable = retryable


class AllLlmProvidersFailed(RuntimeError):
    pass