import {
    UploadCloud,
    Plus,
    RotateCcw,
    Pencil,
    Trash2,
    RefreshCcw,
    Home,
    Wrench,
    Lock,
} from "lucide-react";

const packages = [
    {
        id: "01",
        image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=200",
        name: "Vệ sinh căn hộ cơ bản",
        service: "Chăm sóc nhà cửa",
        price: "350.000đ",
        status: "Đang hoạt động",
        icon: Home,
    },
    {
        id: "02",
        image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=200",
        name: "Tổng vệ sinh sau xây dựng",
        service: "Chăm sóc nhà cửa",
        price: "850.000đ",
        status: "Đang hoạt động",
        icon: Home,
    },
    {
        id: "03",
        image: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=200",
        name: "Vệ sinh máy lạnh",
        service: "Chăm sóc nhà cửa",
        price: "180.000đ",
        status: "Tạm dừng",
        icon: Home,
    },
    {
        id: "04",
        image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=200",
        name: "Sửa điện nước tại nhà",
        service: "Sửa chữa gia đình",
        price: "250.000đ",
        status: "Đang hoạt động",
        icon: Wrench,
    },
    {
        id: "05",
        image: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=200",
        name: "Lắp đặt thiết bị gia đình",
        service: "Sửa chữa gia đình",
        price: "300.000đ",
        status: "Đang hoạt động",
        icon: Wrench,
    },
    {
        id: "06",
        image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=200",
        name: "Sơn gel cơ bản",
        service: "Làm nail",
        price: "120.000đ",
        status: "Đã khóa",
        icon: Lock,
    },
];

export default function ServicePackages() {
    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-[26px] font-bold text-navy">
                    Quản lý gói dịch vụ
                </h1>
                <p className="text-[15px] text-teal mt-1">
                    Thêm, sửa, xóa và quản lý các gói dịch vụ bạn cung cấp.
                </p>
            </div>

            <section className="bg-white border border-sky rounded-[26px] p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-sky/50 flex items-center justify-center">
                        <Plus size={18} className="text-navy" />
                    </div>
                    <h2 className="text-[18px] font-bold text-navy">
                        Thêm gói dịch vụ mới
                    </h2>
                </div>

                <div className="grid grid-cols-12 gap-5">
                    <div className="col-span-2">
                        <label className="text-[13px] font-semibold text-navy">
                            Ảnh đại diện
                        </label>

                        <div className="mt-2 h-[118px] rounded-2xl border border-dashed border-sky bg-white flex flex-col items-center justify-center text-center">
                            <UploadCloud size={30} className="text-teal" />
                            <p className="text-sm font-bold text-navy mt-2">Tải ảnh lên</p>
                            <p className="text-xs text-teal mt-1">PNG, JPG tối đa 2MB</p>
                        </div>
                    </div>

                    <div className="col-span-10 grid grid-cols-4 gap-4">
                        <div>
                            <label className="text-[13px] font-semibold text-navy">
                                Tên gói dịch vụ <span className="text-red-500">*</span>
                            </label>
                            <input
                                placeholder="Nhập tên gói dịch vụ"
                                className="mt-2 w-full h-10 px-4 rounded-xl border border-sky outline-none text-sm focus:border-navy"
                            />
                        </div>

                        <div>
                            <label className="text-[13px] font-semibold text-navy">
                                Dịch vụ <span className="text-red-500">*</span>
                            </label>
                            <select className="mt-2 w-full h-10 px-4 rounded-xl border border-sky outline-none text-sm text-teal focus:border-navy">
                                <option>Chọn dịch vụ</option>
                                <option>Chăm sóc nhà cửa</option>
                                <option>Sửa chữa gia đình</option>
                                <option>Làm nail</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-[13px] font-semibold text-navy">
                                Giá (VNĐ) <span className="text-red-500">*</span>
                            </label>
                            <input
                                placeholder="Nhập giá"
                                className="mt-2 w-full h-10 px-4 rounded-xl border border-sky outline-none text-sm focus:border-navy"
                            />
                        </div>

                        <div>
                            <label className="text-[13px] font-semibold text-navy">
                                Trạng thái <span className="text-red-500">*</span>
                            </label>
                            <select className="mt-2 w-full h-10 px-4 rounded-xl border border-sky outline-none text-sm text-navy focus:border-navy">
                                <option>Đang hoạt động</option>
                                <option>Tạm dừng</option>
                                <option>Đã khóa</option>
                            </select>
                        </div>

                        <div className="col-span-4">
                            <label className="text-[13px] font-semibold text-navy">
                                Mô tả gói dịch vụ
                            </label>
                            <textarea
                                rows="3"
                                maxLength="255"
                                placeholder="Nhập mô tả chi tiết về gói dịch vụ..."
                                className="mt-2 w-full px-4 py-3 rounded-xl border border-sky outline-none text-sm resize-none focus:border-navy"
                            />

                            <div className="flex justify-end gap-3 mt-3">
                                <button className="flex items-center gap-2 px-4 h-9 rounded-xl border border-sky text-navy text-sm font-semibold hover:bg-beige transition">
                                    <RotateCcw size={16} />
                                    Nhập lại
                                </button>

                                <button className="flex items-center gap-2 px-4 h-9 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-teal transition">
                                    <Plus size={16} />
                                    Thêm gói dịch vụ
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-white border border-sky rounded-[26px] shadow-sm overflow-hidden">

                <div className="overflow-x-auto">
                    <table className="w-full text-[13px]">
                        <thead className="bg-[#EEF5FB] text-[#2F4156]">
                            <tr className="h-[54px] border-b border-sky">
                                <th className="px-5 text-center font-bold">STT</th>
                                <th className="px-5 text-center font-bold">Ảnh</th>
                                <th className="px-5 text-center font-bold">Tên gói dịch vụ</th>
                                <th className="px-5 text-center font-bold">Dịch vụ</th>
                                <th className="px-5 text-center font-bold">Giá</th>
                                <th className="px-5 text-center font-bold">Trạng thái</th>
                                <th className="px-5 text-center font-bold">Thao tác</th>
                            </tr>
                        </thead>

                        <tbody>
                            {packages.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <tr
                                        key={item.id}
                                        className="h-[72px] border-b border-sky/70 hover:bg-[#F8FBFD] transition"
                                    >
                                        <td className="px-5 text-center text-navy font-medium">
                                            {item.id}
                                        </td>

                                        <td className="px-5">
                                            <div className="flex justify-center">
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="w-[64px] h-[42px] rounded-lg object-cover"
                                                />
                                            </div>
                                        </td>

                                        <td className="px-5 text-left font-bold text-navy">
                                            {item.name}
                                        </td>

                                        <td className="px-5">
                                            <div className="flex items-center justify-center gap-2 text-navy">
                                                <span className="w-7 h-7 rounded-lg bg-sky/50 flex items-center justify-center">
                                                    <Icon size={15} />
                                                </span>
                                                <span>{item.service}</span>
                                            </div>
                                        </td>

                                        <td className="px-5 text-center font-semibold text-navy">
                                            {item.price}
                                        </td>

                                        <td className="px-5 text-center">
                                            <span
                                                className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold ${
                                                    item.status === "Đang hoạt động"
                                                        ? "bg-green-50 text-green-600"
                                                        : item.status === "Tạm dừng"
                                                        ? "bg-orange-50 text-orange-500"
                                                        : "bg-red-50 text-red-500"
                                                }`}
                                            >
                                                {item.status}
                                            </span>
                                        </td>

                                        <td className="px-5">
                                            <div className="flex items-center justify-center gap-3">
                                                <button className="flex items-center gap-2 px-4 h-9 rounded-xl border border-sky text-navy font-bold hover:bg-beige transition">
                                                    <Pencil size={15} />
                                                    Sửa
                                                </button>

                                                <button className="flex items-center gap-2 px-4 h-9 rounded-xl border border-red-100 text-red-500 font-bold hover:bg-red-50 transition">
                                                    <Trash2 size={15} />
                                                    Xóa
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="p-4 flex items-center justify-between text-sm text-navy">
                    <div className="flex items-center gap-2">
                        <button className="w-9 h-9 rounded-xl bg-beige text-teal">‹</button>
                        <button className="w-9 h-9 rounded-xl bg-navy text-white font-bold">1</button>
                        <button className="w-9 h-9 rounded-xl bg-beige text-teal">›</button>
                    </div>
                </div>
            </section>
        </div>
    );
}