import { useState } from "react";
import {
    scanModerationImage,
    scanModerationText,
} from "../../api/ModerationApi";

const ScoreRow = ({ label, value }) => {
    const percent = Math.round((value || 0) * 100);

    return (
        <div className="space-y-1">
            <div className="flex justify-between text-xs">
                <span className="font-medium text-gray-700">{label}</span>
                <span className="font-bold">{percent}%</span>
            </div>
            <div className="w-full h-1.5 bg-gray-200 rounded-full">
                <div
                    className="h-1.5 bg-[#2F416D] rounded-full"
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
};

const DecisionBadge = ({ decision, isSafe }) => (
    <span
        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
            isSafe
                ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                : "bg-red-50 text-red-600 border-red-200"
        }`}
    >
        {decision}
    </span>
);

const emptyTextResult = {
    toxicity_score: 0,
    severe_toxicity_score: 0,
    obscene_score: 0,
    threat_score: 0,
    insult_score: 0,
    hate_speech_score: 0,
    confidence_score: 0,
    is_safe: true,
    decision: "CHƯA KIỂM DUYỆT",
};

const emptyImageResult = {
    blood_score: 0,
    dead_body_score: 0,
    weapon_score: 0,
    safe_score: 0,
    weapon_detected: false,
    violence_score: 0,
    gore_score: 0,
    adult_content_score: 0,
    confidence_score: 0,
    nudity_detected: false,
    object_detected: [],
    is_safe: true,
    horror_score: 0,
    decision: "CHƯA KIỂM DUYỆT",
};

const ModerationTest = () => {
    const [text, setText] = useState("");
    const [image, setImage] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");

    const [textResult, setTextResult] = useState(emptyTextResult);
    const [imageResult, setImageResult] = useState(emptyImageResult);

    const [loading, setLoading] = useState(false);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setImage(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleScan = async () => {
        try {
            if (!text.trim() && !image) {
                alert("Vui lòng nhập văn bản hoặc chọn ảnh");
                return;
            }

            setLoading(true);

            if (text.trim()) {
                const result = await scanModerationText(text);
                setTextResult(result);
            }

            if (image) {
                const result = await scanModerationImage(image);
                setImageResult(result);
            }
        } catch (error) {
            console.error("AI MODERATION ERROR", error);
            alert("Kiểm duyệt thất bại. Kiểm tra FastAPI đã chạy chưa.");
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setText("");
        setImage(null);
        setPreviewUrl("");
        setTextResult(emptyTextResult);
        setImageResult(emptyImageResult);
    };

    return (
        <div className="h-full bg-[#F5EFEB]">
            <div className="w-full mx-auto space-y-3">

                <div>
                    <h1 className="text-xl font-black text-[#2F416D]">
                        AI Moderation Test
                    </h1>
                    <p className="text-sm text-[#587C8D] mt-1">
                        Kiểm duyệt thử văn bản và hình ảnh bằng AI.
                    </p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3">

                    {/* BÊN TRÁI: FORM NHẬP */}
                    <div className="bg-white border border-[#CBD9E6] rounded-xl p-4 space-y-4">
                        <h2 className="text-base font-black text-[#2F416D]">
                            Nội dung kiểm duyệt
                        </h2>

                        <div>
                            <label className="block font-bold text-sm text-[#2F416D] mb-1.5">
                                Nội dung văn bản
                            </label>
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                rows={1}
                                placeholder="Nhập nội dung review cần kiểm duyệt..."
                                className="w-full border border-[#CBD9E6] rounded-lg p-3 text-sm outline-none focus:border-[#2F416D]"
                            />
                        </div>

                        <div>
                            <label className="block font-bold text-sm text-[#2F416D] mb-1.5">
                                Hình ảnh
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="text-sm"
                            />
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="Preview"
                                    className="mt-2 w-full max-h-80 object-cover rounded-lg border border-[#CBD9E6]"
                                />
                            ) : (
                                <div className="mt-2 h-24 border border-dashed border-[#CBD9E6] rounded-lg flex items-center justify-center text-xs text-gray-400">
                                    Chưa chọn hình ảnh
                                </div>
                            )}
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={handleScan}
                                disabled={loading}
                                className="px-5 py-2.5 bg-[#2F416D] text-white text-sm rounded-lg font-bold disabled:opacity-60"
                            >
                                {loading ? "Đang kiểm duyệt..." : "Kiểm duyệt"}
                            </button>
                            <button
                                onClick={handleReset}
                                className="px-5 py-2.5 bg-gray-100 text-gray-700 text-sm rounded-lg font-bold border"
                            >
                                Làm mới
                            </button>
                        </div>
                    </div>

                    {/* BÊN PHẢI: BẢNG CHẤM ĐIỂM */}
                    <div className="space-y-3">

                        {/* Văn bản */}
                        <div className="bg-white border border-[#CBD9E6] rounded-lg p-4 space-y-2">
                            <div className="flex items-center justify-between mb-1">
                                <h2 className="text-base font-black text-[#2F416D]">
                                    Bảng chấm điểm văn bản
                                </h2>
                                <DecisionBadge
                                    decision={textResult.decision}
                                    isSafe={textResult.is_safe}
                                />
                            </div>
                            <ScoreRow label="Mức độ độc hại"       value={textResult.toxicity_score} />
                            <ScoreRow label="Độc hại nghiêm trọng"  value={textResult.severe_toxicity_score} />
                            <ScoreRow label="Ngôn từ thô tục"       value={textResult.obscene_score} />
                            <ScoreRow label="Ngôn từ đe dọa"        value={textResult.threat_score} />
                            <ScoreRow label="Ngôn từ xúc phạm"      value={textResult.insult_score} />
                            <ScoreRow label="Ngôn từ thù ghét"      value={textResult.hate_speech_score} />
                            <ScoreRow label="Độ tin cậy"             value={textResult.confidence_score} />
                        </div>

                        {/* Hình ảnh */}
                        <div className="bg-white border border-[#CBD9E6] rounded-lg p-4 space-y-2">
                            <div className="flex items-center justify-between mb-1">
                                <h2 className="text-base font-black text-[#2F416D]">
                                    Bảng chấm điểm hình ảnh
                                </h2>
                                <DecisionBadge
                                    decision={imageResult.decision}
                                    isSafe={imageResult.is_safe}
                                />
                            </div>


                            <ScoreRow label="Mức độ máu me" value={imageResult.blood_score} />

                            <ScoreRow label="Mức độ ghê rợn / nội tạng" value={imageResult.gore_score} />

                            <ScoreRow label="Xác chết / thi thể" value={imageResult.dead_body_score} />

                            <ScoreRow label="Vũ khí" value={imageResult.weapon_score} />

                            <ScoreRow label="Mức độ bạo lực" value={imageResult.violence_score} />

                            <ScoreRow label="Kinh dị / ma quỷ" value={imageResult.horror_score} />

                            <ScoreRow label="Nội dung người lớn" value={imageResult.adult_content_score} />

                            <ScoreRow label="Độ an toàn" value={imageResult.safe_score} />

                            <ScoreRow label="Độ tin cậy" value={imageResult.confidence_score} />

                            <div className="text-xs text-gray-700 pt-1">
                                <b>Phát hiện ảnh nhạy cảm:</b>{" "}
                                {imageResult.nudity_detected ? "Có" : "Không"}
                            </div>

                            <div className="bg-gray-100 rounded-lg p-3">
                                <p className="font-bold text-xs mb-1">
                                    Chi tiết đối tượng AI phát hiện:
                                </p>
                                <pre className="text-xs overflow-auto max-h-28">
                                    {JSON.stringify(imageResult.object_detected, null, 2)}
                                </pre>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default ModerationTest;
