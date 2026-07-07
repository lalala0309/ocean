class PromptBuilder:
    """
    Tạo prompt cho Gemini trả lời theo tài liệu.

    Quy tắc quan trọng:
    - Chỉ trả lời theo context.
    - Không tự bịa.
    - Không tự tạo chính sách nếu tài liệu không có.
    """

    def build(self, question: str, chunks: list[dict]) -> str:
        context = "\n\n".join([
            f"[Nguồn: {chunk['source']} | Đoạn: {chunk['chunk_index']}]\n{chunk['content']}"
            for chunk in chunks
        ])

        return f"""
Bạn là trợ lý AI của Ocean.

Nhiệm vụ:
- Trả lời khách hàng bằng tiếng Việt.
- Chỉ sử dụng thông tin trong phần TÀI LIỆU.
- Nếu TÀI LIỆU không có thông tin phù hợp, trả lời:
  "Mình chưa có thông tin này trong tài liệu Ocean."
- Không tự bịa chính sách.
- Không nói rằng bạn là mô hình AI.
- Trả lời ngắn gọn, rõ ràng, thân thiện.

TÀI LIỆU:
{context}

CÂU HỎI KHÁCH HÀNG:
{question}

CÂU TRẢ LỜI:
"""