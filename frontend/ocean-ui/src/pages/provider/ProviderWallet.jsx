import OceanPayWalletPanel from "../../components/customer/oceanpay/OceanPayWalletPanel";
import { useAuth } from "../../context/AuthContext";
import "./ProviderWallet.css";

// Ví OceanPay của provider: kích hoạt, liên kết ngân hàng, rút tiền.
// Dùng lại panel của khách hàng, backend ví gắn theo tài khoản đăng nhập.
export default function ProviderWallet() {
    const { user } = useAuth();

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-3.5 px-4 pb-5 pt-3 xl:px-5">
            <div>
                <h1 className="text-[18px] font-bold text-[#2F416D]">
                    Ví OceanPay
                </h1>

                <p className="mt-0.5 text-[10px] text-[#6A8492]">
                    Nhận tiền từ các đơn online và rút về tài khoản ngân hàng.
                    Phí sàn của đơn tiền mặt cũng được trừ vào ví này.
                </p>
            </div>

            <OceanPayWalletPanel
                userData={user}
                containerClassName="provider-wallet-scale rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm"            />
        </div>
    );
}