import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChatbotApi } from "../../api/ChatbotApi";

import GuestServiceCard from "./cards/GuestServiceCard";
import GuestProviderCard from "./cards/GuestProviderCard";
import BookingCard from "./cards/BookingCard";
import BookingStatusCard from "./cards/BookingStatusCard";
import BookingDetailCard from "./cards/BookingDetailCard";
import MapProviderCard from "./cards/MapProviderCard";

import BookingStepCard from "./cards/BookingStepCard";
import PackageCard from "./cards/PackageCard";
import LocationRequestCard from "./cards/LocationRequestCard";
import PaymentMethodCard from "./cards/PaymentMethodCard";
import BookingConfirmCard from "./cards/BookingConfirmCard";
import ProviderRegisterButtonCard from "./cards/ProviderRegisterButtonCard";

export default function AiChatWidget({ mode = "guest" }) {
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const SESSION_STORAGE_KEY = "ocean_ai_chat_session_id";

  const [sessionId, setSessionId] = useState(() => {
    return sessionStorage.getItem(SESSION_STORAGE_KEY);
  });

  const sessionIdRef = useRef(
    sessionStorage.getItem(SESSION_STORAGE_KEY)
  );

  const initialDraft = {
    provider: null,
    package: null,
    location: null,
    paymentMethod: null,
  };

  const [bookingDraft, setBookingDraft] = useState(initialDraft);
  const bookingDraftRef = useRef(initialDraft);

  const updateBookingDraft = (updater) => {
    const next =
      typeof updater === "function"
        ? updater(bookingDraftRef.current)
        : updater;

    bookingDraftRef.current = next;
    setBookingDraft(next);
    return next;
  };

  const resetBookingDraft = () => {
    updateBookingDraft({
      provider: null,
      package: null,
      location: null,
      paymentMethod: null,
    });
  };

  const [messages, setMessages] = useState([
    {
      role: "ASSISTANT",
      content:
        "Xin chào, mình là trợ lý AI của Ocean. Mình có thể giúp bạn tìm dịch vụ, nhà cung cấp và đặt gói dịch vụ.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const idleTimerRef = useRef(null);
  const bottomRef = useRef(null);

  const [displayedText, setDisplayedText] = useState("");
  const [textIndex, setTextIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const sendingRef = useRef(false);

  const phrases = ["Bạn cần giúp gì?", "Trợ lý Ocean luôn sẵn sàng!"];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const closeChat = () => {
    setOpen(false);
  };

  const addUserMessage = (content) => {
    setMessages((prev) => [
      ...prev,
      {
        role: "USER",
        content,
      },
    ]);
  };

  const addAssistantMessage = (msg) => {
    console.log(
      "CHATBOT RESPONSE:",
      msg
    );

    console.log(
      "CHATBOT DATA ACTION:",
      msg?.data?.action
    );

    console.log(
      "CHATBOT DATA ITEMS:",
      msg?.data?.items
    );

    setMessages((prev) => [
      ...prev,
      {
        role: "ASSISTANT",
        content:
          msg.reply ||
          msg.content ||
          "Mình đã xử lý yêu cầu của bạn.",
        intent: msg.intent,
        type: msg.type,
        step: msg.step,
        data: msg.data,
      },
    ]);
  };

  const getStoredUser = () => {
    try {
      const user =
        localStorage.getItem("user") ||
        localStorage.getItem("currentUser") ||
        localStorage.getItem("authUser");

      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  };

  const resetIdleTimer = () => {
    if (open) return;

    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }

    setShowTooltip(false);

    idleTimerRef.current = setTimeout(() => {
      setShowTooltip(true);
    }, 10000);
  };

  useEffect(() => {
    window.addEventListener("mousemove", resetIdleTimer);
    resetIdleTimer();

    return () => {
      window.removeEventListener("mousemove", resetIdleTimer);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [open]);

  useEffect(() => {
    if (!showTooltip || open) {
      setDisplayedText("");
      setCharIndex(0);
      setIsDeleting(false);
      return;
    }

    const currentPhrase = phrases[textIndex];
    let typingSpeed = isDeleting ? 30 : 75;

    if (!isDeleting && charIndex === currentPhrase.length) {
      typingSpeed = 3000;
      setIsDeleting(true);
    } else if (isDeleting && charIndex === 0) {
      setIsDeleting(false);
      setTextIndex((prev) => (prev + 1) % phrases.length);
      typingSpeed = 400;
    }

    const timer = setTimeout(() => {
      setDisplayedText(
        currentPhrase.substring(0, charIndex + (isDeleting ? -1 : 1))
      );
      setCharIndex((prev) => prev + (isDeleting ? -1 : 1));
    }, typingSpeed);

    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, textIndex, showTooltip, open]);

  const needLocationFromText = (text) => {
    return /gần tôi|quanh đây|gần đây|bán kính|km|vị trí/i.test(text);
  };

  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 30000,
        }
      );
    });
  };

  const updateSessionId = (newSessionId) => {
    if (!newSessionId) return;

    sessionIdRef.current = newSessionId;
    setSessionId(newSessionId);
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      newSessionId
    );
  };

  const sendToChatbot = async (body) => {
    const data = await ChatbotApi.sendMessage({
      ...body,
      sessionId: sessionIdRef.current,
    });

    if (data?.sessionId) {
      updateSessionId(data.sessionId);
    }

    addAssistantMessage(data);

    return data;
  };

  const handleViewBookingDetail = (booking) => {
    const bookingId = booking?.bookingId || booking?.id;
    if (!bookingId) return;

    closeChat();
    navigate(`/user/booking-detail/${bookingId}`);
  };

  const handleTrackBooking = (booking) => {
    const bookingId = booking?.bookingId || booking?.id;
    if (!bookingId) return;

    closeChat();
    navigate(`/user/booking-detail/${bookingId}?openTracking=true`);
  };

  const normalizeBookingStatusData = (data) => {
    if (!data) return null;
    if (data.bookingId || data.id) return data;
    if (data.booking) return data.booking;
    if (data.data) return data.data;
    return data;
  };

  const getProviderId = (provider) => {
    return provider?.profileId || provider?.providerId || provider?.id;
  };

  const getProviderName = (provider) => {
    return provider?.shopName || provider?.providerName || provider?.name;
  };

  const getPackageId = (pkg) => {
    return pkg?.packageId || pkg?.id;
  };

  const getPackageName = (pkg) => {
    return pkg?.packageName || pkg?.name;
  };

  const getPackagePrice = (pkg) => {
    return pkg?.price || pkg?.basePrice || pkg?.totalPrice || 0;
  };

  const handleSelectProviderForBooking = async (provider) => {
    const providerId = getProviderId(provider);

    if (!providerId) {
      addAssistantMessage({
        content: "Không lấy được thông tin cửa hàng này.",
      });
      return;
    }

    addUserMessage(`Tôi chọn ${getProviderName(provider) || "cửa hàng này"}`);

    const nextDraft = updateBookingDraft((prev) => ({
      ...prev,
      provider,
    }));

    if (Array.isArray(provider.packages) && provider.packages.length > 0) {
      addAssistantMessage({
        reply:
          "Đây là các gói dịch vụ của cửa hàng. Bạn chọn một gói muốn đặt nhé.",
        intent: "SHOW_PROVIDER_PACKAGES",
        type: "PACKAGE_LIST",
        step: "SELECT_PACKAGE",
        data: provider.packages,
      });
      return;
    }

    setLoading(true);

    try {
      await sendToChatbot({
        message: "Tôi chọn cửa hàng này",
        action: "SELECT_PROVIDER",
        payload: {
          providerId,
          providerName: getProviderName(provider),
        },
      });
    } catch (error) {
      console.error("SELECT_PROVIDER ERROR:", error);
      addAssistantMessage({
        content: "Xin lỗi, mình chưa lấy được danh sách gói dịch vụ.",
      });
    } finally {
      setLoading(false);
    }

    return nextDraft;
  };

  const handleSelectPackageForBooking = async (pkg) => {
    addUserMessage(`Tôi chọn gói ${getPackageName(pkg) || "này"}`);

    const provider = bookingDraftRef.current.provider;
    const price = getPackagePrice(pkg);

    const nextDraft = updateBookingDraft((prev) => ({
      ...prev,
      package: pkg,
    }));

    setLoading(true);

    try {
      await sendToChatbot({
        message: "Tôi chọn gói này",
        action: "SELECT_PACKAGE",
        payload: {
          providerId: getProviderId(provider),
          serviceId: pkg.serviceId,
          packageId: getPackageId(pkg),
          serviceName: pkg.serviceName || "",
          packageName: getPackageName(pkg),
          basePrice: price,
          extraFee: 0,
          totalPrice: price,
          serviceCategoryName:
            provider?.serviceCategoryName || pkg.serviceCategoryName || "",
          durationMinutes: pkg.durationMinutes || 0,
        },
      });
    } catch (error) {
      console.error("SELECT_PACKAGE ERROR:", error);
      addAssistantMessage({
        content: "Xin lỗi, mình chưa xử lý được gói dịch vụ này.",
      });
    } finally {
      setLoading(false);
    }

    return nextDraft;
  };

  const handleSendLocationForBooking = async () => {
    setLoading(true);

    try {
      const location = await getCurrentLocation();

      if (!location) {
        addAssistantMessage({
          content:
            "Bạn cần cho phép truy cập vị trí để mình tiếp tục đặt dịch vụ nhé.",
        });
        return;
      }

      addUserMessage("Tôi đã gửi vị trí hiện tại");

      const nextDraft = updateBookingDraft((prev) => ({
        ...prev,
        location,
      }));

      await sendToChatbot({
        message: "Tôi đã gửi vị trí hiện tại",
        action: "SEND_LOCATION",
        latitude: location.latitude,
        longitude: location.longitude,
        payload: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
      });

      return nextDraft;
    } catch (error) {
      console.error("SEND_LOCATION ERROR:", error);
      addAssistantMessage({
        content: "Xin lỗi, mình chưa lấy được vị trí hiện tại.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPaymentMethod = async (paymentMethod) => {
    addUserMessage("Tôi chọn thanh toán khi làm xong");

    const nextDraft = updateBookingDraft((prev) => ({
      ...prev,
      paymentMethod,
    }));

    setLoading(true);

    try {
      await sendToChatbot({
        message: "Tôi chọn thanh toán khi làm xong",
        action: "SELECT_PAYMENT_METHOD",
        payload: {
          paymentMethod,
        },
      });
    } catch (error) {
      console.error("SELECT_PAYMENT_METHOD ERROR:", error);
      addAssistantMessage({
        content: "Xin lỗi, mình chưa chọn được phương thức thanh toán.",
      });
    } finally {
      setLoading(false);
    }

    return nextDraft;
  };

  const handleConfirmCreateBooking = async () => {
    const user = getStoredUser();

    const draft = bookingDraftRef.current;
    const provider = draft.provider;
    const pkg = draft.package;
    const location = draft.location;
    const paymentMethod = draft.paymentMethod;

    if (!provider || !pkg || !location || !paymentMethod) {
      console.log("BOOKING DRAFT MISSING:", draft);

      addAssistantMessage({
        content:
          "Thông tin đặt dịch vụ chưa đủ. Bạn vui lòng chọn cửa hàng, gói dịch vụ, gửi vị trí và chọn thanh toán trước nhé.",
      });
      return;
    }

    addUserMessage("Tôi xác nhận đặt dịch vụ");

    const price = getPackagePrice(pkg);

    const payload = {
      customerName: user?.fullName || user?.name || user?.customerName || "",
      customerPhone:
        user?.phone || user?.phoneNumber || user?.customerPhone || "",

      providerId: getProviderId(provider),
      serviceId: pkg.serviceId,
      packageId: getPackageId(pkg),

      serviceName: pkg.serviceName || pkg.serviceNameVi || pkg.name || "",
      packageName: getPackageName(pkg),

      latitude: location.latitude,
      longitude: location.longitude,

      note: "",
      basePrice: price,
      extraFee: 0,
      totalPrice: price,

      paymentMethod,
      serviceCategoryName:
        provider.serviceCategoryName || pkg.serviceCategoryName || "",
      durationMinutes: pkg.durationMinutes || 0,
    };

    setLoading(true);

    try {
      await sendToChatbot({
        message: "Tôi xác nhận đặt dịch vụ",
        action: "CONFIRM_CREATE_BOOKING",
        payload,
      });

      resetBookingDraft();
    } catch (error) {
      console.error("CONFIRM_CREATE_BOOKING ERROR:", error);
      addAssistantMessage({
        content:
          "Xin lỗi, hiện tại mình chưa tạo được đơn đặt dịch vụ. Bạn kiểm tra lại đăng nhập hoặc thử lại sau nhé.",
      });
    } finally {
      setLoading(false);
    }
  };

  const renderMapProviderResult = (data) => {
    const items = Array.isArray(data) ? data : data?.items || [];

    if (!items.length) {
      return (
        <div className="mt-3 rounded-xl border border-[#CBD9E6] bg-[#F8FBFD] p-3 text-xs text-[#2F416D]">
          Chưa tìm thấy nhà cung cấp phù hợp trong khu vực này.
        </div>
      );
    }

    return (
      <div className="mt-2 space-y-2">
        {items.slice(0, 4).map((item, index) => (
          <div key={item.providerId || item.profileId || item.id || index}>
            <MapProviderCard item={item} onCloseChat={closeChat} />

            <button
              type="button"
              onClick={() => handleSelectProviderForBooking(item)}
              className="mt-2 w-full rounded-xl bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#22345a]"
            >
              Xem gói dịch vụ
            </button>
          </div>
        ))}

        {items.length > 4 && (
          <div className="mt-2 text-[11px] text-[#587C8D]">
            Còn {items.length - 4} nhà cung cấp khác.
          </div>
        )}
      </div>
    );
  };

  const renderData = (msg) => {
    const data = msg.data;

    const isBookingActionStep = [
      "PACKAGE_LIST",
      "LOCATION_REQUEST",
      "PAYMENT_METHOD",
      "BOOKING_CONFIRM",
      "BOOKING_CARD",
    ].includes(msg.type);

    const shouldShowBookingStep =
      msg.step && isBookingActionStep && data?.action !== "SUGGEST_EXPAND_RADIUS";

    if (shouldShowBookingStep) {
      return (
        <div className="mt-3">
          <BookingStepCard currentStep={msg.step} />
          {renderDataContent(msg)}
        </div>
      );
    }

    return renderDataContent(msg);
  };

  const renderDataContent = (msg) => {
    const data = msg.data;

    if (data?.action === "SUGGEST_EXPAND_RADIUS") {
      return (
        <div className="mt-3 rounded-xl border border-[#CBD9E6] bg-[#F8FBFD] p-3 text-xs text-[#2F416D]">
          <button
            type="button"
            onClick={async () => {
              addUserMessage(`Tìm trong bán kính ${data.suggestedRadius}km`);
              setLoading(true);

              try {
                await sendToChatbot({
                  message: `Tìm dịch vụ ${
                    data.retryArgs?.keyword || ""
                  } trong bán kính ${data.suggestedRadius}km`,
                  latitude: data.retryArgs?.latitude,
                  longitude: data.retryArgs?.longitude,
                });
              } finally {
                setLoading(false);
              }
            }}
            className="mt-3 w-full rounded-xl bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#22345a]"
          >
            Mở rộng lên {data.suggestedRadius}km
          </button>
        </div>
      );
    }

    if (data?.action === "CONSULTING_ASK_MORE") {
      return null;
    }

    if (data?.action === "CONSULTING_SHOW_PACKAGES") {
      console.log(
        "RENDER CONSULTING_SHOW_PACKAGES:",
        data
      );
      const items = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.items?.items)
          ? data.items.items
          : Array.isArray(data?.items?.data)
            ? data.items.data
            : [];

              console.log(
                "PACKAGE ITEMS TO RENDER:",
                items
              );

      if (items.length === 0) {
        return (
          <div className="mt-3 rounded-xl border border-[#CBD9E6] bg-[#F8FBFD] p-3 text-xs text-[#2F416D]">
            Hiện dịch vụ này chưa có gói khả dụng.
          </div>
        );
      }

      return (
        <div className="mt-3 space-y-2">
          {items.slice(0, 6).map((item, index) => (
            <PackageCard
              key={
                item.packageId ||
                item.id ||
                `${data.serviceId || "service"}-${index}`
              }
              item={item}
              onSelect={handleSelectPackageForBooking}
            />
          ))}

          {items.length > 6 && (
            <div className="text-[11px] text-[#587C8D]">
              Còn {items.length - 6} gói dịch vụ khác.
            </div>
          )}
        </div>
      );
    }

    if (
      data?.action ===
      "CONSULTING_SHOW_PROVIDERS"
    ) {
      const items = Array.isArray(data.items)
        ? data.items
        : data.items?.items || data.items?.data || [];

      return (
        <div className="mt-2 space-y-2">
          {items.slice(0, 4).map((item, index) => (
            <div key={item.providerId || item.profileId || item.id || index}>
              <GuestProviderCard item={item} onCloseChat={closeChat} />

              <button
                type="button"
                onClick={() => handleSelectProviderForBooking(item)}
                className="mt-2 w-full rounded-xl bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#22345a]"
              >
                Xem gói dịch vụ
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (data?.action === "SHOW_NAVIGATION_BUTTON") {
      return (
        <ProviderRegisterButtonCard
          data={data}
          onNavigate={(path) => {
            setOpen(false);
            navigate(path);
          }}
        />
      );
    }

    if (msg.type === "LOCATION_REQUEST") {
      return (
        <div className="mt-3">
          <LocationRequestCard onSendLocation={handleSendLocationForBooking} />
        </div>
      );
    }

    if (msg.type === "PAYMENT_METHOD") {
      return (
        <div className="mt-3">
          <PaymentMethodCard onSelect={handleSelectPaymentMethod} />
        </div>
      );
    }

    if (msg.type === "BOOKING_CONFIRM") {
      return (
        <div className="mt-3">
          <BookingConfirmCard
            data={bookingDraft}
            onConfirm={handleConfirmCreateBooking}
            onCancel={() => {
              resetBookingDraft();

              addAssistantMessage({
                content:
                  "Được rồi, bạn có thể chọn lại cửa hàng hoặc gói dịch vụ nhé.",
              });
            }}
          />
        </div>
      );
    }

    if (data?.action === "OPEN_TRACKING_MAP") {
      return (
        <div className="mt-3">
          <button
            type="button"
            onClick={() =>
              handleTrackBooking({
                bookingId: data.bookingId,
              })
            }
            className="flex w-full items-center justify-center rounded-xl bg-[#2F416D] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#22345a]"
          >
            📍 Theo dõi vị trí nhân viên
          </button>
        </div>
      );
    }

    if (msg.intent === "GET_MY_BOOKINGS" && Array.isArray(data)) {
      return (
        <div className="mt-2 space-y-2">
          {data.slice(0, 4).map((booking, index) => (
            <BookingCard
              key={booking.bookingId || booking.id || index}
              booking={booking}
              onViewDetail={handleViewBookingDetail}
              onTrack={handleTrackBooking}
            />
          ))}
        </div>
      );
    }

    if (msg.intent === "GET_BOOKING_DETAIL") {
      return (
        <BookingDetailCard
          booking={normalizeBookingStatusData(data)}
          onTrack={handleTrackBooking}
        />
      );
    }

    if (msg.intent === "GET_BOOKING_STATUS") {
      return (
        <BookingStatusCard
          booking={normalizeBookingStatusData(data)}
          onTrack={handleTrackBooking}
        />
      );
    }

    if (msg.type === "BOOKING_CARD") {
      return (
        <div className="mt-3">
          <BookingCard
            booking={normalizeBookingStatusData(data)}
            onViewDetail={handleViewBookingDetail}
            onTrack={handleTrackBooking}
          />
        </div>
      );
    }

    if (msg.type === "PACKAGE_LIST") {
      const items = Array.isArray(data) ? data : data?.items || data?.data || [];

      return (
        <div className="mt-2 space-y-2">
          {items.slice(0, 6).map((item, index) => (
            <PackageCard
              key={item.packageId || item.id || index}
              item={item}
              onSelect={handleSelectPackageForBooking}
            />
          ))}
        </div>
      );
    }

    if (msg.type === "PROVIDER_LIST" || msg.intent === "SEARCH_PROVIDERS") {
      if (Array.isArray(data)) {
        const isMapProviderResult =
          data.length > 0 &&
          (data[0].distanceKm !== undefined || data[0].minPrice !== undefined);

        if (isMapProviderResult) {
          return renderMapProviderResult(data);
        }

        return (
          <div className="mt-2 space-y-2">
            {data.slice(0, 4).map((item, index) => (
              <div key={item.providerId || item.profileId || item.id || index}>
                <GuestProviderCard item={item} onCloseChat={closeChat} />

                <button
                  type="button"
                  onClick={() => handleSelectProviderForBooking(item)}
                  className="mt-2 w-full rounded-xl bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#22345a]"
                >
                  Xem gói dịch vụ
                </button>
              </div>
            ))}
          </div>
        );
      }

      if (data?.type === "PROVIDER_SEARCH_RESULT") {
        return renderMapProviderResult(data);
      }
    }

    if (Array.isArray(data)) {
      return (
        <div className="mt-2 space-y-2">
          {data.slice(0, 4).map((item, index) => (
            <GuestServiceCard
              key={item.packageId || item.serviceId || item.id || index}
              item={item}
              onCloseChat={closeChat}
            />
          ))}
        </div>
      );
    }

      if (typeof data === "object" && data !== null) {
        if (
          data.answer &&
          data.answer !== msg.content
        ) {
          return (
            <div className="mt-3 rounded-xl border border-[#CBD9E6] bg-[#F8FBFD] p-3 text-xs text-[#2F416D]">
              <div className="whitespace-pre-line leading-relaxed">
                {data.answer}
              </div>
            </div>
          );
        }
        return null;
      }
    return null;
  };

  const handleSend = async () => {
    const text = input.trim();

    if (
      !text ||
      loading ||
      sendingRef.current
    ) {
      return;
    }

    sendingRef.current = true;

    addUserMessage(text);
    setInput("");
    setLoading(true);

    try {
      let location = null;

      if (needLocationFromText(text)) {
        location = await getCurrentLocation();

        if (!location) {
          addAssistantMessage({
            content:
              "Bạn cần cho phép truy cập vị trí để mình tìm nhà cung cấp gần bạn nhé.",
          });
          return;
        }
      }

      await sendToChatbot({
        message: text,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });

    } catch (error) {
      console.error(
        "CHATBOT ERROR:",
        error
      );

      addAssistantMessage({
        content:
          "Xin lỗi, hiện tại mình chưa xử lý được yêu cầu này.",
      });

    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {!open && (
        <div className="fixed bottom-16 right-6 z-50 flex flex-col items-end select-none">
          {showTooltip && (
            <div className="relative mb-3 min-w-[150px] whitespace-nowrap rounded-xl border border-white/40 bg-white/80 px-4 py-2 text-center text-xs font-bold text-[#2F416D] shadow-[0_8px_25px_rgba(47,65,109,0.15)] backdrop-blur-md transition-all duration-300">
              <span className="animate-pulse border-r-2 border-[#2F416D] pr-0.5">
                {displayedText}
              </span>
              <div className="absolute bottom-[-5px] right-14 h-2.5 w-2.5 rotate-45 border-b border-r border-white/40 bg-white/80"></div>
            </div>
          )}

          <div className="relative flex h-32 w-32 items-center justify-center">
            <span className="absolute h-24 w-24 animate-ping rounded-full bg-cyan-400/20"></span>

            <div className="absolute h-24 w-24 rounded-full border border-cyan-400/30 bg-[#2F416D]/5 shadow-[inset_0_0_15px_rgba(34,211,238,0.3)]"></div>

            <button
              onClick={() => {
                setOpen(true);
                setShowTooltip(false);
                if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
              }}
              className="group relative z-10 flex h-18 w-18 items-center justify-center rounded-full border border-white/10 bg-gradient-to-b from-[#3b548c] to-[#18233c] text-white shadow-[0_10px_35px_rgba(47,65,109,0.45)] transition-all duration-300 hover:scale-105 active:scale-95"
            >
              🐳
            </button>

            <div className="absolute left-2 top-2 z-20 h-10 w-10 animate-bounce drop-shadow-[0_4px_10px_rgba(34,211,238,0.25)]">
              🐳
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed bottom-6 right-6 z-50 flex h-[580px] w-[380px] flex-col overflow-hidden rounded-2xl border border-[#CBD9E6] bg-white shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between bg-[#2F416D] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-lg">
                🐳
              </div>

              <div>
                <div className="text-[15px] font-semibold tracking-wide">
                  Ocean AI
                </div>
                <div className="text-[11px] font-medium text-[#CBD9E6] opacity-90">
                  {mode === "guest"
                    ? "Trợ lý khách vãng lai"
                    : "Trợ lý khách hàng"}
                </div>
              </div>
            </div>

            <button
              onClick={closeChat}
              className="rounded-full p-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[#F5EFEB] p-4">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${
                  msg.role === "USER" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 text-sm shadow-sm ${
                    msg.role === "USER"
                      ? "rounded-2xl rounded-tr-none bg-[#587C8D] text-white"
                      : "rounded-2xl rounded-tl-none border border-[#CBD9E6]/40 bg-white text-[#2F416D]"
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed">
                    {msg.content}
                  </div>

                  {msg.role === "ASSISTANT" && renderData(msg)}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-none border border-[#CBD9E6]/30 bg-white px-3.5 py-2.5 text-sm text-gray-400 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s]"></span>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s]"></span>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400"></span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="border-t border-[#CBD9E6]/50 bg-white p-3.5">
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập câu hỏi của bạn tại đây..."
                className="flex-1 rounded-xl border border-[#CBD9E6] bg-[#F5EFEB]/20 px-3.5 py-2.5 text-sm text-[#2F416D] outline-none"
              />

              <button
                onClick={handleSend}
                disabled={loading}
                className="flex h-10 items-center justify-center rounded-xl bg-[#2F416D] px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                Gửi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}