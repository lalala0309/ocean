import React, { useEffect, useState } from "react";
import { ArrowLeft, Clock, CheckCircle2, XCircle } from "lucide-react";
import ApprovalDetail from "../../components/layouts/admin/ApprovalDetail";
import {
  getPendingProviderRequests,
  approveProviderRequest,
  rejectProviderRequest,
} from "../../api/ProviderApi";
import { getServiceCategories } from "../../api/ServiceApi";

const ProviderApproval = () => {
  const [statusTab, setStatusTab] = useState("Chờ xét duyệt");
  const [viewId, setViewId] = useState(null);
  const [requests, setRequests] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  const TABS = ["Chờ xét duyệt"];

  const getServiceCategoryName = (id) => {
    const found = serviceCategories.find(
      (item) => Number(item.categoryId) === Number(id)
    );

    return found ? found.name : `Mã lĩnh vực: ${id}`;
  };

  const mapRequest = (item) => ({
    id: item.requestId,
    fullName: `Owner ID: ${item.ownerAuthId}`,
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    providerName: item.shopName,
    shopPhone: item.shopPhone || "",
    providerType:
      item.providerType === "INDIVIDUAL" ? "individual" : "collective",
    serviceCategoryId: item.serviceCategoryId,
    serviceCategoryName: getServiceCategoryName(item.serviceCategoryId),
    date: item.createdAt || "",
    status: "Chờ xét duyệt",
  });

  const loadData = async () => {
    try {
      setLoading(true);

      const [categories, pendingRequests] = await Promise.all([
        getServiceCategories(),
        getPendingProviderRequests(),
      ]);

      setServiceCategories(categories);

      const mapped = pendingRequests.map((item) => {
        const foundCategory = categories.find(
          (cat) => Number(cat.categoryId) === Number(item.serviceCategoryId)
        );

        return {
          id: item.requestId,
          fullName: `Owner ID: ${item.ownerAuthId}`,
          email: "",
          phone: "",
          dateOfBirth: "",
          gender: "",
          providerName: item.shopName,
          shopPhone: item.shopPhone || "",
          providerType:
            item.providerType === "INDIVIDUAL" ? "individual" : "collective",
          serviceCategoryId: item.serviceCategoryId,
          serviceCategoryName: foundCategory
            ? foundCategory.name
            : `Mã lĩnh vực: ${item.serviceCategoryId}`,
          date: item.createdAt || "",
          status: "Chờ xét duyệt",
        };
      });

      setRequests(mapped);
    } catch (error) {
      console.error("Load provider requests error:", error);
      alert("Không thể tải danh sách hồ sơ chờ duyệt");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = requests.filter((r) => r.status === statusTab);
  const viewing = viewId ? requests.find((r) => r.id === viewId) : null;

  const handleApprove = async (id) => {
    try {
      await approveProviderRequest(id);
      await loadData();
      setViewId(null);
      alert("Đã phê duyệt hồ sơ");
    } catch (error) {
      console.error("Approve provider request error:", error);
      alert("Phê duyệt hồ sơ thất bại");
    }
  };

  const handleReject = async (id) => {
    try {
      await rejectProviderRequest(id);
      await loadData();
      setViewId(null);
      alert("Đã từ chối hồ sơ");
    } catch (error) {
      console.error("Reject provider request error:", error);
      alert("Từ chối hồ sơ thất bại");
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case "Chờ xét duyệt":
        return (
          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
            <Clock size={11} /> Chờ xét duyệt
          </span>
        );
      case "Đã phê duyệt":
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
            <CheckCircle2 size={11} /> Đã duyệt
          </span>
        );
      case "Đã từ chối":
        return (
          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
            <XCircle size={11} /> Đã từ chối
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full bg-white text-navy antialiased font-sans p-4 relative">
      <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          {viewing && (
            <button
              onClick={() => setViewId(null)}
              className="p-1 hover:bg-sky/20 text-teal rounded-lg border border-sky/40 cursor-pointer transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={2.5} />
            </button>
          )}

          <div>
            <h1 className="text-sm font-bold text-navy tracking-tight">
              {viewing ? "Thẩm định hồ sơ đối tác" : "Quản lý duyệt đối tác"}
            </h1>
            <p className="text-[10px] text-teal/80 mt-0.5">
              {viewing
                ? "Kiểm tra thông tin đăng ký vận hành thương hiệu"
                : "Danh sách hồ sơ nhà cung cấp đang chờ admin duyệt"}
            </p>
          </div>
        </div>
      </div>

      {!viewing && (
        <>
          <div className="bg-beige/20 border border-sky/30 p-2 rounded-xl mb-4 flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => {
              const count = requests.filter((r) => r.status === tab).length;
              const isSelected = statusTab === tab;

              return (
                <button
                  key={tab}
                  onClick={() => setStatusTab(tab)}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-[#4A677A] text-white border-[#4A677A] shadow-xs"
                      : "bg-white text-teal/70 hover:text-navy border-sky/20"
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse table-layout-fixed">
                <thead>
                  <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                    <th className="py-2.5 px-4 w-[10%]">Mã hồ sơ</th>
                    <th className="py-2.5 px-3 w-[25%]">Chủ sở hữu</th>
                    <th className="py-2.5 px-3 w-[30%]">
                      Tên thương hiệu đăng ký
                    </th>
                    <th className="py-2.5 px-3 w-[20%]">
                      Lĩnh vực
                    </th>
                    <th className="py-2.5 px-4 w-[15%] text-right">
                      Trạng thái
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-sky/10 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-teal/50 font-medium">
                        Đang tải danh sách hồ sơ...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-teal/50 font-medium">
                        Không có hồ sơ đăng ký nào đang chờ duyệt.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setViewId(item.id)}
                        className="hover:bg-sky/5 text-navy/80 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">
                          HS{item.id}
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="font-bold text-navy text-[12px] truncate">
                            {item.fullName}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 font-medium text-navy/80">
                          {item.providerName}
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="bg-sky/20 text-navy font-semibold px-2 py-0.5 rounded text-[10px]">
                            {item.serviceCategoryName}
                          </span>
                        </td>

                        <td className="py-2.5 px-4 text-right">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded tracking-wide uppercase">
                            Chờ thẩm định
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {viewing && (
        <ApprovalDetail
          request={viewing}
          onBack={() => setViewId(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          renderStatusBadge={renderStatusBadge}
        />
      )}
    </div>
  );
};

export default ProviderApproval;