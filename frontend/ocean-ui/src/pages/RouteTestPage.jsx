import { useState } from "react";
import DirectionMap from "../components/map/DirectionMap";

export default function RouteTestPage() {
    const [form, setForm] = useState({
        startLat: "9.67663662600452",
        startLon: "105.8631939945425",
        endLat: "9.7326",
        endLon: "106.0058",
    });

    const [startPoint, setStartPoint] = useState({
        lat: 9.67663662600452,
        lon: 105.8631939945425,
        label: "Điểm đầu",
    });

    const [endPoint, setEndPoint] = useState({
        lat: 9.7326,
        lon: 106.0058,
        label: "Điểm cuối",
    });

    const handleChange = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleShowRoute = () => {
        const startLat = Number(form.startLat);
        const startLon = Number(form.startLon);
        const endLat = Number(form.endLat);
        const endLon = Number(form.endLon);

        if (
            Number.isNaN(startLat) ||
            Number.isNaN(startLon) ||
            Number.isNaN(endLat) ||
            Number.isNaN(endLon)
        ) {
            alert("Tọa độ không hợp lệ");
            return;
        }

        setStartPoint({
            lat: startLat,
            lon: startLon,
            label: "Điểm đầu",
        });

        setEndPoint({
            lat: endLat,
            lon: endLon,
            label: "Điểm cuối",
        });
    };

    return (
        <div className="space-y-6 p-6">
            <div className="rounded-3xl border border-[#CBD9E6] bg-white p-5 shadow-sm">
                <h2 className="text-xl font-bold text-[#2F416D]">
                    Test nạp điểm chỉ đường
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                    Nhập tọa độ điểm đầu và điểm cuối, sau đó bản đồ sẽ vẽ đường đi.
                </p>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl bg-[#F5EFEB] p-4">
                        <h3 className="mb-3 font-bold text-[#2F416D]">Điểm đầu</h3>

                        <input
                            value={form.startLat}
                            onChange={(e) => handleChange("startLat", e.target.value)}
                            placeholder="Latitude điểm đầu"
                            className="mb-3 w-full rounded-xl border border-[#CBD9E6] bg-white px-3 py-2 text-sm outline-none"
                        />

                        <input
                            value={form.startLon}
                            onChange={(e) => handleChange("startLon", e.target.value)}
                            placeholder="Longitude điểm đầu"
                            className="w-full rounded-xl border border-[#CBD9E6] bg-white px-3 py-2 text-sm outline-none"
                        />
                    </div>

                    <div className="rounded-2xl bg-[#F5EFEB] p-4">
                        <h3 className="mb-3 font-bold text-[#2F416D]">Điểm cuối</h3>

                        <input
                            value={form.endLat}
                            onChange={(e) => handleChange("endLat", e.target.value)}
                            placeholder="Latitude điểm cuối"
                            className="mb-3 w-full rounded-xl border border-[#CBD9E6] bg-white px-3 py-2 text-sm outline-none"
                        />

                        <input
                            value={form.endLon}
                            onChange={(e) => handleChange("endLon", e.target.value)}
                            placeholder="Longitude điểm cuối"
                            className="w-full rounded-xl border border-[#CBD9E6] bg-white px-3 py-2 text-sm outline-none"
                        />
                    </div>
                </div>

                <button
                    onClick={handleShowRoute}
                    className="mt-5 rounded-2xl bg-[#2F416D] px-5 py-2.5 text-sm font-bold text-white"
                >
                    Hiển thị đường đi
                </button>
            </div>

            <DirectionMap
                startPoint={startPoint}
                endPoint={endPoint}
                height="560px"
            />
        </div>
    );
}
