import Logo from "../../../assets/images/logo.png";

export default function Footer() {
    return (
        <footer className="border-t border-[#CBD9E6]/30 py-12 text-center text-xs md:text-sm text-slate-500 bg-[#F5EFEB]/30">
            <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">

                {/* Logo */}
                <div className="flex items-center gap-2 text-lg font-bold text-[#2F416D]">
                    <img
                        src={Logo}
                        alt="logo"
                        className="w-10 h-10 object-contain brightness-0 saturate-100"
                        style={{
                            filter:
                                "brightness(0) saturate(100%) invert(22%) sepia(16%) saturate(1187%) hue-rotate(185deg) brightness(92%) contrast(89%)"
                        }}
                    />
                    <span>Ocean</span>
                </div>

                {/* Copyright */}
                <div>
                    © 2026 Ocean. Tất cả quyền được bảo lưu.
                </div>

                {/* Links */}
                <div className="flex gap-4 text-slate-400">
                    <a href="#" className="hover:text-[#2F416D] transition-colors">
                        Điều khoản
                    </a>

                    <a href="#" className="hover:text-[#2F416D] transition-colors">
                        Bảo mật
                    </a>
                </div>
            </div>
        </footer>
    );
}