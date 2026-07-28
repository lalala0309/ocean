class PromptBuilder:
    """
    Tạo prompt trả lời dựa trên tài liệu.

    AI không được:
    - tự tạo chính sách;
    - sử dụng kiến thức bên ngoài;
    - bịa câu trả lời khi context không có.
    """

    def build(
        self,
        question: str,
        chunks: list[dict],
    ) -> str:
        context_parts = []

        for chunk in chunks:
            source = chunk.get(
                "source",
                "Không xác định",
            )

            chunk_index = chunk.get(
                "chunk_index",
                0,
            )

            content = chunk.get(
                "content",
                "",
            )

            context_parts.append(
                (
                    f"[Nguồn: {source} "
                    f"| Đoạn: {chunk_index}]\n"
                    f"{content}"
                )
            )

        context = "\n\n".join(
            context_parts
        )

        return f"""
Bạn là trợ lý chăm sóc khách hàng của Ocean.

NHIỆM VỤ:
- Trả lời bằng tiếng Việt.
- Chỉ sử dụng thông tin có trong phần TÀI LIỆU.
- Không sử dụng kiến thức bên ngoài.
- Không tự tạo chính sách, quy định hoặc điều khoản.
- Không được suy diễn thành một quy định mới.
- Không nói rằng bạn là mô hình AI.
- Trả lời rõ ràng, thân thiện và đúng trọng tâm.

QUY TẮC QUAN TRỌNG:
1. Nếu tài liệu có thông tin trực tiếp:
   trả lời dựa trên tài liệu.

2. Nếu tài liệu chỉ có một phần thông tin:
   chỉ trả lời phần có căn cứ.

3. Nếu tài liệu không đủ để trả lời:
   trả lời đúng câu:
   "Mình chưa có thông tin này trong tài liệu Ocean."

4. Không được biến ví dụ thành chính sách chung.

5. Không được tự thêm:
   - thời hạn;
   - mức phí;
   - điều kiện hoàn tiền;
   - điều kiện hủy;
   - cam kết của Ocean;
   nếu tài liệu không đề cập.

TÀI LIỆU:
{context}

CÂU HỎI:
{question}

CÂU TRẢ LỜI:
""".strip()