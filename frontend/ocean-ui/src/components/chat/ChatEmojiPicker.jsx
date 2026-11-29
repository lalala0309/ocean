import { lazy, Suspense } from "react";

// FE12/FE13: chỉ tải thư viện emoji khi người dùng mở picker.
const EmojiPicker = lazy(() => import("emoji-picker-react"));

export default function ChatEmojiPicker(props) {
    return (
        <Suspense fallback={<div className="w-[min(300px,85vw)] rounded-xl bg-white p-4 text-xs text-teal shadow-lg">Đang tải biểu tượng...</div>}>
            <EmojiPicker {...props} emojiStyle="native" width="min(300px, 85vw)" height="min(370px, 55dvh)" />
        </Suspense>
    );
}
