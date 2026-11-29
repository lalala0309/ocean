
import { Link } from "react-router-dom";
import {
    ChevronRight,
    ClipboardList,
    Handshake,
} from "lucide-react";

import Logo from "../../../assets/images/logo.png";
import {
    HELP_LINKS,
} from "../../../config/helpLinks";
// =====================================================
// ROUTES
// =====================================================

const ROUTES = {
    home: "/",

    support: HELP_LINKS.home,

    complaint: "/user/profile?section=complaint",

    providerRegister: "/provider/register",

    terms: HELP_LINKS.terms,

    privacy: HELP_LINKS.privacy,

    regulations: HELP_LINKS.regulations,
};
// =====================================================
// SUPPORT LINKS
// =====================================================

const supportLinks = [
    {
        label: "Trung tâm hỗ trợ",
        to: HELP_LINKS.home,
    },
    {
        label: "Câu hỏi thường gặp",
        to: HELP_LINKS.faq,
    },
    {
        label: "Hướng dẫn đặt dịch vụ",
        to: HELP_LINKS.booking,
    },
    {
        label: "Chính sách hủy và hoàn tiền",
        to: HELP_LINKS.cancellationRefund,
    },
    {
        label: "Giải quyết khiếu nại",
        to: HELP_LINKS.complaints,
    },
];
// =====================================================
// CONTACT LINKS
// =====================================================

const contactLinks = [
    {
        label: "Gửi và theo dõi khiếu nại",
        description:
            "Tiếp nhận và theo dõi phản hồi về dịch vụ",
        to: ROUTES.complaint,
        icon: ClipboardList,
    },
    {
        label: "Trở thành nhà cung cấp",
        description:
            "Đăng ký hợp tác cung cấp dịch vụ cùng Ocean",
        to: ROUTES.providerRegister,
        icon: Handshake,
    },
];

// =====================================================
// SOCIAL LINKS - DEMO
// =====================================================

const socialLinks = [
    {
        name: "Facebook",
        href: "https://www.facebook.com/",
    },
    {
        name: "Instagram",
        href: "https://www.instagram.com/",
    },
    {
        name: "TikTok",
        href: "https://www.tiktok.com/",
    },
];

// =====================================================
// POLICIES
// =====================================================
const policies = [
    {
        label: "Điều khoản sử dụng",
        to: HELP_LINKS.terms,
    },
    {
        label: "Chính sách bảo mật",
        to: HELP_LINKS.privacy,
    },
    {
        label: "Quy chế hoạt động",
        to: HELP_LINKS.regulations,
    },
];
// =====================================================
// SOCIAL ICONS
// =====================================================

function SocialIcon({ name }) {
    if (name === "Facebook") {
        return (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
            >
                <path d="M17.525 8H14V6c0-1.03.084-1.682 1.563-1.682H17.5V.14C17.166.094 16.056 0 14.745 0 12.008 0 10.133 1.67 10.133 4.74V8H7v4.668h3.133V24H14V12.668h3.15L17.525 8z" />
            </svg>
        );
    }

    if (name === "Instagram") {
        return (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect
                    x="2"
                    y="2"
                    width="20"
                    height="20"
                    rx="5"
                />

                <circle
                    cx="12"
                    cy="12"
                    r="4"
                />

                <circle
                    cx="17.5"
                    cy="6.5"
                    r="1"
                    fill="currentColor"
                    stroke="none"
                />
            </svg>
        );
    }

    if (name === "TikTok") {
        return (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
            >
                <path d="M16.6 1.5c.3 2.7 1.9 4.2 4.4 4.4v3.8c-1.9 0-3.6-.6-4.9-1.7v8.1c0 4.2-3 6.9-6.8 6.9-3.7 0-6.5-2.8-6.5-6.4 0-3.9 3-6.8 6.9-6.8.5 0 1 .1 1.5.2v3.9c-.5-.2-.9-.3-1.4-.3-1.7 0-2.9 1.2-2.9 2.9 0 1.6 1.2 2.8 2.8 2.8 1.7 0 2.9-1.1 2.9-3V1.5h4z" />
            </svg>
        );
    }

    return null;
}

// =====================================================
// FOOTER
// =====================================================

export default function Footer() {
    return (
        <footer
            className="
                border-t border-[#2F416D]/10
                bg-[#F5EFEB]
                text-[#2F416D]
            "
        >
            <div
                className="
                    mx-auto max-w-7xl
                    px-6 py-8
                    md:py-9 lg:px-8
                "
            >
                {/* MAIN FOOTER */}

                <div
                    className="
                        grid grid-cols-1
                        gap-7
                        md:grid-cols-3
                        md:gap-10 lg:gap-14
                    "
                >
                    {/* ========================= */}
                    {/* COLUMN 1: OCEAN           */}
                    {/* ========================= */}

                    <div className="flex flex-col items-center md:items-start">

                        {/* LOGO */}

                        <Link
                            to={ROUTES.home}
                            className="flex items-center gap-2"
                        >
                            <img
                                src={Logo}
                                alt="Ocean Logo"
                                className="h-[52px] w-[52px] object-contain"
                            />

                            <span
                                className="
                                    text-[26px]
                                    font-bold
                                    tracking-tight
                                "
                            >
                                Ocean
                            </span>
                        </Link>

                        {/* DESCRIPTION */}

                        <p
                            className="
                                mt-2 max-w-xs
                                text-center
                                text-[13px]
                                leading-[21px]
                                text-[#2F416D]/75
                                md:text-left
                            "
                        >
                            Nền tảng kết nối khách hàng
                            với các dịch vụ chất lượng,
                            mang đến trải nghiệm tận tâm
                            và đáng tin cậy.
                        </p>

                        {/* FOLLOW US */}

                        <div className="mt-3">
                            <h4
                                className="
                                    text-center
                                    text-[13px]
                                    font-semibold
                                    text-[#2F416D]
                                    md:text-left
                                "
                            >
                                Theo dõi chúng tôi
                            </h4>

                            <div
                                className="
                                    mt-1.5 flex
                                    items-center
                                    justify-center
                                    gap-3
                                    md:justify-start
                                "
                            >
                                {socialLinks.map((item) => (
                                    <a
                                        key={item.name}
                                        href={item.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title={`${item.name} (Demo)`}
                                        aria-label={item.name}
                                        className="
                                            text-[#587C8D]
                                            transition-colors
                                            duration-200
                                            hover:text-[#2F416D]
                                        "
                                    >
                                        <SocialIcon name={item.name} />
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* ========================= */}
                    {/* COLUMN 2: SUPPORT         */}
                    {/* ========================= */}

                    <div>
                        <h3
                            className="
                                mb-2.5
                                text-center
                                text-[15px]
                                font-bold
                                leading-5
                                md:text-left
                            "
                        >
                            Hỗ trợ
                        </h3>

                        <ul className="space-y-1.5">
                            {supportLinks.map((item) => (
                                <li key={item.label}>
                                    <Link
                                        to={item.to}
                                        className="
                                            group flex
                                            items-center
                                            justify-center
                                            gap-1.5
                                            text-[13px]
                                            leading-[21px]
                                            text-[#2F416D]/75
                                            transition-colors
                                            duration-200
                                            hover:text-[#2F416D]
                                            md:justify-start
                                        "
                                    >
                                        <ChevronRight
                                            size={12}
                                            strokeWidth={1.8}
                                            className="
                                                shrink-0
                                                text-[#587C8D]
                                                transition-transform
                                                duration-200
                                                group-hover:translate-x-0.5
                                            "
                                        />

                                        <span>
                                            {item.label}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* ========================= */}
                    {/* COLUMN 3: CONTACT         */}
                    {/* ========================= */}

                    <div>
                        <h3
                            className="
                                mb-2.5
                                text-center
                                text-[15px]
                                font-bold
                                leading-5
                                md:text-left
                            "
                        >
                            Liên hệ & hợp tác
                        </h3>

                        <ul className="space-y-3">
                            {contactLinks.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <li key={item.label}>
                                        <Link
                                            to={item.to}
                                            className="
                                                group flex
                                                items-start
                                                gap-2
                                                text-left
                                                transition-colors
                                                duration-200
                                            "
                                        >
                                            <Icon
                                                size={16}
                                                strokeWidth={1.8}
                                                className="
                                                    mt-0.5
                                                    shrink-0
                                                    text-[#587C8D]
                                                "
                                            />

                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className="
                                                        text-[13px]
                                                        font-medium
                                                        leading-[21px]
                                                        text-[#2F416D]/80
                                                        transition-colors
                                                        group-hover:text-[#2F416D]
                                                    "
                                                >
                                                    {item.label}
                                                </p>

                                                <p
                                                    className="
                                                        mt-0.5
                                                        text-[12px]
                                                        leading-[18px]
                                                        text-[#587C8D]
                                                    "
                                                >
                                                    {item.description}
                                                </p>
                                            </div>

                                            <ChevronRight
                                                size={13}
                                                className="
                                                    mt-0.5
                                                    shrink-0
                                                    text-[#587C8D]/60
                                                    transition-transform
                                                    group-hover:translate-x-0.5
                                                "
                                            />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>

                {/* ========================= */}
                {/* BOTTOM FOOTER             */}
                {/* ========================= */}

                <div
                    className="
                        mt-6
                        border-t border-[#2F416D]/15
                        pt-4
                    "
                >
                    <div
                        className="
                            flex flex-col
                            items-center
                            justify-between
                            gap-2.5
                            md:flex-row
                        "
                    >
                        {/* COPYRIGHT */}

                        <p
                            className="
                                text-center
                                text-[12px]
                                text-[#2F416D]/60
                            "
                        >
                            © {new Date().getFullYear()} Ocean.
                            {" "}Tất cả quyền được bảo lưu.
                        </p>

                        {/* POLICIES */}

                        <div
                            className="
                                flex flex-wrap
                                items-center
                                justify-center
                                gap-2 md:gap-3
                            "
                        >
                            {policies.map((item, index) => (
                                <div
                                    key={item.label}
                                    className="
                                        flex items-center
                                        gap-2 md:gap-3
                                    "
                                >
                                    <Link
                                        to={item.to}
                                        className="
                                            text-[12px]
                                            text-[#2F416D]/65
                                            transition-colors
                                            duration-200
                                            hover:text-[#2F416D]
                                        "
                                    >
                                        {item.label}
                                    </Link>

                                    {index !== policies.length - 1 && (
                                        <span
                                            className="
                                                text-[12px]
                                                text-[#2F416D]/25
                                            "
                                        >
                                            |
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </footer>
    );
}
