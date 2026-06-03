import { useState } from "react";
import { Search, ChevronDown } from "lucide-react";

export default function SearchBar() {

    const [radius, setRadius] = useState("0");
    const [serviceType, setServiceType] = useState("all");
    const [priceRange, setPriceRange] = useState("all");

    return (
        <header className="w-full  sticky top-0 z-50 shadow-lg select-none">

            <div className="fixed top-[64px] left-0 right-0 z-40 bg-teal py-2.5 border-t shadow-md px-20">
                <div className="max-w-8xl mx-auto flex items-center gap-2 px-6 xl:px-20">

                    {/* Search */}
                    <div className="relative flex-[2] min-w-0">
                        <input
                            type="text"
                            placeholder="Tìm kiếm dịch vụ, điểm đến..."
                            className="w-full bg-navy/25 border border-white/20 rounded-xl py-2 pl-4 pr-10 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-navy/35 transition-all"
                        />
                        <Search className="absolute right-3.5 top-2.5 text-white/60 w-4 h-4 pointer-events-none" />
                    </div>

                    {/* Radius */}
                    <div className="relative flex-1 min-w-0">
                        <select
                            value={radius}
                            onChange={(e) => setRadius(e.target.value)}
                            className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold"
                        >
                            <option value="0">Tất cả khu vực</option>
                            <option value="1">Trong vòng 1 km</option>
                            <option value="3">Trong vòng 3 km</option>
                        </select>

                        <ChevronDown
                            size={12}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none"
                        />
                    </div>

                    {/* Service */}
                    <div className="relative flex-1 min-w-0">
                        <select
                            value={serviceType}
                            onChange={(e) => setServiceType(e.target.value)}
                            className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold"
                        >
                            <option value="all">Tất cả dịch vụ</option>
                            <option value="hotel">Khách sạn</option>
                        </select>

                        <ChevronDown
                            size={12}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none"
                        />
                    </div>

                    {/* Price */}
                    <div className="relative flex-1 min-w-0">
                        <select
                            value={priceRange}
                            onChange={(e) => setPriceRange(e.target.value)}
                            className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold"
                        >
                            <option value="all">Mọi mức giá</option>
                        </select>

                        <ChevronDown
                            size={12}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none"
                        />
                    </div>

                    <button className="flex-shrink-0 px-4 py-2 text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl">
                        Áp dụng
                    </button>

                </div>
            </div>

        </ header>
    );
}