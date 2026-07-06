import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import * as ProviderApi from "../../api/ProviderApi";
import { getServiceCategories } from "../../api/ServiceApi";
import ApprovalDetail from "../../components/layouts/admin/ApprovalDetail";

const ProviderApproval = () => {
  const [searchParams] = useSearchParams();
  const [viewingDetail, setViewingDetail] = useState(null);
  const [statusTab, setStatusTab] = useState("Chờ xét duyệt");
  const [requests, setRequests] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);

  const TABS = ["Chờ xét duyệt", "Đã phê duyệt", "Đã từ chối"];

  const mapStatus = (status) => {
    if (status === "APPROVED") return "Đã phê duyệt";
    if (status === "REJECTED") return "Đã từ chối";
    return "Chờ xét duyệt";
  };

  const formatDateOnly = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("vi-VN");
  };

  const formatTimeOnly = (value) => {
    if (!value) return "";
    return new Date(value).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const buildViewModel = (detail, categories) => {
    const foundCategory = categories.find(
      (cat) => Number(cat.categoryId) === Number(detail.serviceCategoryId)
    );

    return {
      id: detail.requestId,
      fullName: detail.fullName || `Owner ID: ${detail.ownerAuthId}`,
      email: detail.email || "",
      phone: detail.phone || "",
      dateOfBirth: detail.dateOfBirth || "",
      gender: detail.gender || "",
      providerName: detail.shopName || "",
      shopPhone: detail.shopPhone || "",
      providerType:
        detail.providerType === "INDIVIDUAL" ? "individual" : "collective",

      serviceCategoryId: detail.serviceCategoryId,
      serviceCategoryName: foundCategory
        ? foundCategory.name
        : `Mã lĩnh vực: ${detail.serviceCategoryId}`,

      createdAt: detail.createdAt || "",
      reviewedAt: detail.reviewedAt || "",
      date: detail.createdAt || "",
      status: mapStatus(detail.status),
      rejectReason: detail.rejectReason || "",

      // ===== CCCD =====
      identityNumber: detail.identityNumber || "",
      identityFrontUrl: detail.identityFrontUrl || "",
      identityBackUrl: detail.identityBackUrl || "",

      // ===== Cá nhân =====
      experienceYears: detail.experienceYears,
      experienceDescription: detail.experienceDescription || "",
      certificateUrl: detail.certificateUrl || "",

      // ===== Tổ chức =====
      businessLicenseUrl: detail.businessLicenseUrl || "",
      taxCode: detail.taxCode || "",
    };
  };

  const getRequestDetailSafe = async (item) => {
    if (ProviderApi.getProviderRequestDetail) {
      return ProviderApi.getProviderRequestDetail(item.requestId);
    }

    return item;
  };

  const loadData = async () => {
    try {
      setLoading(true);

      const categories = await getServiceCategories();

      let rawRequests = [];

      if (ProviderApi.getAllProviderRequests) {
        rawRequests = await ProviderApi.getAllProviderRequests();
      } else if (ProviderApi.getPendingProviderRequests) {
        rawRequests = await ProviderApi.getPendingProviderRequests();
      } else {
        throw new Error("ProviderApi chưa có hàm lấy danh sách hồ sơ");
      }

      setServiceCategories(categories);

      const mapped = await Promise.all(
        rawRequests.map(async (item) => {
          const detail = await getRequestDetailSafe(item);
          return buildViewModel(detail, categories);
        })
      );

      setRequests(mapped);

      const requestIdFromUrl = searchParams.get("requestId");
      if (requestIdFromUrl) {
        const found = mapped.find(
          (item) => Number(item.id) === Number(requestIdFromUrl)
        );
        if (found) setViewingDetail(found);
      }
    } catch (error) {
      console.error("Load provider requests error:", error);
      alert("Không thể tải danh sách hồ sơ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetail = async (id) => {
    try {
      if (ProviderApi.getProviderRequestDetail) {
        const detail = await ProviderApi.getProviderRequestDetail(id);
        setViewingDetail(buildViewModel(detail, serviceCategories));
      } else {
        const found = requests.find((item) => Number(item.id) === Number(id));
        setViewingDetail(found || null);
      }
    } catch (error) {
      console.error("Load provider request detail error:", error);
      alert("Không thể tải chi tiết hồ sơ");
    }
  };

  const handleBackToList = () => {
    setViewingDetail(null);
  };

  const handleApprove = async (id) => {
    if (approvingId || rejectingId) return;

    try {
      setApprovingId(id);

      await ProviderApi.approveProviderRequest(id);

      alert("Đã phê duyệt hồ sơ");

      handleBackToList();
      await loadData();
    } catch (error) {
      console.error("Approve provider request error:", error);
      alert(error.response?.data?.message || "Phê duyệt hồ sơ thất bại");
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (id) => {
    if (approvingId || rejectingId) return;

    const reason = prompt("Nhập lý do từ chối hồ sơ:");

    if (!reason || reason.trim() === "") {
      alert("Vui lòng nhập lý do từ chối");
      return;
    }

    try {
      setRejectingId(id);

      await ProviderApi.rejectProviderRequest(id, reason.trim());

      alert("Đã từ chối hồ sơ");

      handleBackToList();
      await loadData();
    } catch (error) {
      console.error("Reject provider request error:", error);
      alert(error.response?.data?.message || "Từ chối hồ sơ thất bại");
    } finally {
      setRejectingId(null);
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case "Chờ xét duyệt":
        return (
          <span className="inline-flex items-center justify-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap">
            <Clock size={11} /> Chờ duyệt
          </span>
        );
      case "Đã phê duyệt":
        return (
          <span className="inline-flex items-center justify-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap">
            <CheckCircle2 size={11} /> Đã duyệt
          </span>
        );
      case "Đã từ chối":
        return (
          <span className="inline-flex items-center justify-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap">
            <XCircle size={11} /> Từ chối
          </span>
        );
      default:
        return null;
    }
  };

  const filtered = requests.filter((r) => r.status === statusTab);
  const viewing = viewingDetail;

  return (
    <div className="w-full bg-white text-navy antialiased font-sans p-4 relative">
      <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
        <div>
          <h1 className="text-sm font-bold text-navy tracking-tight">
            {viewing ? "Thẩm định hồ sơ đối tác" : "Quản lý duyệt đối tác"}
          </h1>
          <p className="text-[10px] text-teal/80 mt-0.5">
            {viewing
              ? "Kiểm tra thông tin đăng ký vận hành thương hiệu"
              : "Danh sách hồ sơ nhà cung cấp"}
          </p>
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
              <table className="w-full min-w-[1050px] text-left border-collapse table-fixed">
                <thead>
                  <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                    <th className="w-[8%] py-3 px-4 text-center">Mã hồ sơ</th>
                    <th className="w-[17%] py-3 px-3">Chủ sở hữu</th>
                    <th className="w-[20%] py-3 px-3">Tên thương hiệu</th>
                    <th className="w-[15%] py-3 px-3 text-center">Lĩnh vực</th>
                    <th className="w-[15%] py-3 px-3 text-center">Thời gian gửi</th>
                    <th className="w-[15%] py-3 px-3 text-center">Thời gian xử lý</th>
                    <th className="w-[10%] py-3 px-4 text-center">Trạng thái</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-sky/10 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-teal/50 font-medium">
                        Đang tải danh sách hồ sơ...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-teal/50 font-medium">
                        Không có hồ sơ nào trong trạng thái này.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => openDetail(item.id)}
                        className="hover:bg-sky/5 text-navy/80 transition-all cursor-pointer group"
                      >
                        <td className="py-3 px-4 text-center font-mono text-teal/70 font-semibold">
                          HS{item.id}
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-bold text-navy text-[12px] truncate">
                            {item.fullName}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-semibold text-navy group-hover:text-teal transition-colors truncate">
                            {item.providerName}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex max-w-full bg-sky/20 text-navy font-semibold px-2 py-0.5 rounded text-[10px] truncate">
                            {item.serviceCategoryName}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-center text-[11px] text-navy/70">
                          {item.createdAt ? (
                            <div className="leading-4">
                              <div className="font-semibold text-navy/80">
                                {formatDateOnly(item.createdAt)}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {formatTimeOnly(item.createdAt)}
                              </div>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="py-3 px-3 text-center text-[11px] text-navy/70">
                          {item.reviewedAt ? (
                            <div className="leading-4">
                              <div className="font-semibold text-navy/80">
                                {formatDateOnly(item.reviewedAt)}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {formatTimeOnly(item.reviewedAt)}
                              </div>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="py-3 px-4 text-center">
                          {renderStatusBadge(item.status)}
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
          onBack={handleBackToList}
          onApprove={handleApprove}
          onReject={handleReject}
          renderStatusBadge={renderStatusBadge}
          approvingId={approvingId}
          rejectingId={rejectingId}
        />
      )}
    </div>
  );
};

export default ProviderApproval;