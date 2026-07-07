import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChatbotApi } from "../../api/ChatbotApi";
import GuestServiceCard from "./cards/GuestServiceCard";
import GuestProviderCard from "./cards/GuestProviderCard";
import BookingCard from "./cards/BookingCard";
import BookingStatusCard from "./cards/BookingStatusCard";
import BookingDetailCard from "./cards/BookingDetailCard";
import MapProviderCard from "./cards/MapProviderCard";

export default function AiChatWidget({ mode = "guest" }) {
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: "ASSISTANT",
      content:
        "Xin chào, mình là trợ lý AI của Ocean. Mình có thể giúp bạn tìm dịch vụ, nhà cung cấp và hướng dẫn đặt lịch.",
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

  const phrases = ["Bạn cần giúp gì?", "Trợ lý Ocean luôn sẵn sàng!"];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const closeChat = () => {
    setOpen(false);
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

  const formatMoney = (value) => {
    if (value === null || value === undefined || value === "") return null;
    return Number(value).toLocaleString("vi-VN") + "đ";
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
        <div className="rounded-xl border border-[#CBD9E6] bg-[#F8FBFD] p-2 text-[11px] text-[#2F416D]">
          Kết quả gần bạn
        </div>

        {items.slice(0, 4).map((item, index) => (
          <MapProviderCard
            key={item.providerId || item.profileId || item.id || index}
            item={item}
            onCloseChat={closeChat}
          />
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

    if (!data) return null;

    if (data.action === "OPEN_TRACKING_MAP") {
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

          {data.length > 4 && (
            <div className="mt-2 text-[11px] text-[#587C8D]">
              Còn {data.length - 4} lịch đặt khác.
            </div>
          )}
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

    if (msg.intent === "SEARCH_PROVIDERS") {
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
              <GuestProviderCard
                key={item.providerId || item.profileId || item.id || index}
                item={item}
                onCloseChat={closeChat}
              />
            ))}

            {data.length > 4 && (
              <div className="mt-2 text-[11px] text-[#587C8D]">
                Còn {data.length - 4} nhà cung cấp khác.
              </div>
            )}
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

          {data.length > 4 && (
            <div className="mt-2 text-[11px] text-[#587C8D]">
              Còn {data.length - 4} dịch vụ khác.
            </div>
          )}
        </div>
      );
    }

    if (typeof data === "object") {
      if (data.message || data.answer) {
        return (
          <div className="mt-3 rounded-xl border border-[#CBD9E6] bg-[#F8FBFD] p-3 text-xs text-[#2F416D]">
            <div className="whitespace-pre-line leading-relaxed">
              {data.message || data.answer}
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
    if (!text || loading) return;

    setMessages((prev) => [
      ...prev,
      {
        role: "USER",
        content: text,
      },
    ]);

    setInput("");
    setLoading(true);

    try {
      let location = null;

      if (needLocationFromText(text)) {
        location = await getCurrentLocation();

        if (!location) {
          setMessages((prev) => [
            ...prev,
            {
              role: "ASSISTANT",
              content:
                "Bạn cần cho phép truy cập vị trí để mình tìm nhà cung cấp gần bạn nhé.",
            },
          ]);
          return;
        }
      }

      const data = await ChatbotApi.sendMessage({
        sessionId,
        message: text,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });

      if (data.sessionId) {
        setSessionId(data.sessionId);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "ASSISTANT",
          content: data.reply || "Mình đã xử lý yêu cầu của bạn.",
          intent: data.intent,
          data: data.data,
        },
      ]);
    } catch (error) {
      console.error("CHATBOT ERROR:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "ASSISTANT",
          content: "Xin lỗi, hiện tại mình chưa xử lý được yêu cầu này.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  return (
    <>
      {!open && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end select-none">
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
                  <div className="leading-relaxed">{msg.content}</div>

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