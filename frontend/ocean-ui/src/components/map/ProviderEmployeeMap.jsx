import {
    DISPLAY_TIME_ZONE,
    parseApiDateTime,
} from "../../utils/dateTime";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useEffect } from "react";

import {
    MapContainer,
    Marker,
    Popup,
    TileLayer,
    useMap,
} from "react-leaflet";

import { API_BASE_URL } from "../../api/apiClient";

const DEFAULT_CENTER = [
    9.999082,
    106.207173,
];

function getAvatarUrl(avatarUrl) {
    if (!avatarUrl) {
        return null;
    }

    if (
        avatarUrl.startsWith("http://")
        || avatarUrl.startsWith("https://")
    ) {
        return avatarUrl;
    }

    const baseUrl = API_BASE_URL.replace(/\/$/, "");

    return `${baseUrl}${avatarUrl.startsWith("/")
        ? ""
        : "/"
        }${avatarUrl}`;
}

function getInitials(name) {
    if (!name) {
        return "NV";
    }

    const parts = name
        .trim()
        .split(/\s+/);

    if (parts.length === 1) {
        return parts[0]
            .slice(0, 2)
            .toUpperCase();
    }

    return (
        parts[parts.length - 2][0]
        + parts[parts.length - 1][0]
    ).toUpperCase();
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


function calculateDistanceMeters(
    latitude1,
    longitude1,
    latitude2,
    longitude2
) {
    const earthRadius = 6371000;

    const toRadians = (value) =>
        value * Math.PI / 180;

    const lat1 = toRadians(latitude1);
    const lat2 = toRadians(latitude2);

    const latDiff =
        toRadians(latitude2 - latitude1);

    const lngDiff =
        toRadians(longitude2 - longitude1);

    const a =
        Math.sin(latDiff / 2) ** 2
        + Math.cos(lat1)
        * Math.cos(lat2)
        * Math.sin(lngDiff / 2) ** 2;

    return (
        earthRadius
        * 2
        * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        )
    );
}


function buildVisualOffsets(
    employees,
    thresholdMeters = 8,
    stepPixels = 16
) {
    const groups = [];
    const offsets = new Map();

    employees.forEach((employee) => {
        const latitude =
            Number(employee.latitude);

        const longitude =
            Number(employee.longitude);

        if (
            !Number.isFinite(latitude)
            || !Number.isFinite(longitude)
        ) {
            return;
        }

        let group = groups.find(
            (currentGroup) => {
                const reference =
                    currentGroup[0];

                return (
                    calculateDistanceMeters(
                        latitude,
                        longitude,
                        Number(reference.latitude),
                        Number(reference.longitude)
                    )
                    <= thresholdMeters
                );
            }
        );

        if (!group) {
            group = [];
            groups.push(group);
        }

        group.push(employee);
    });

    groups.forEach((group) => {
        if (group.length === 1) {
            offsets.set(
                group[0].userId,
                0
            );

            return;
        }

        const centerIndex =
            (group.length - 1) / 2;

        group.forEach(
            (employee, index) => {
                offsets.set(
                    employee.userId,
                    (
                        index
                        - centerIndex
                    ) * stepPixels
                );
            }
        );
    });

    return offsets;
}


function createEmployeeIcon(employee, offsetX = 0, selected = false) {
    const avatarUrl =
        getAvatarUrl(employee.avatarUrl);

    const initials =
        escapeHtml(
            getInitials(employee.displayName)
        );

    const avatarContent = avatarUrl
        ? `
            <img
                src="${escapeHtml(avatarUrl)}"
                alt=""
                style="
                    width:38px;
                    height:38px;
                    border-radius:9999px;
                    object-fit:cover;
                    display:block;
                "
            />
        `
        : `
            <div
                style="
                    width:38px;
                    height:38px;
                    border-radius:9999px;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    background:#44598A;
                    color:white;
                    font-size:11px;
                    font-weight:800;
                "
            >
                ${initials}
            </div>
        `;

    const statusColor =
        employee.trackingStatus === "IN_PROGRESS"
            ? "#8B5CF6"
            : employee.isLive
                ? "#10B981"
                : "#F59E0B";

    return L.divIcon({
        className: "",
        html: `
            <div
                style="
                    position:relative;
                    width:46px;
                    height:52px;
                    transform:translateX(${offsetX}px);
                "
            >
                <div
                    style="
                        width:44px;
                        height:44px;
                        padding:3px;
                        border-radius:9999px;
                        background:white;
                        border:${selected ? "4px solid #44598A" : `3px solid ${statusColor}`};
                        box-shadow:
                            0 4px 12px
                            rgba(15,23,42,.25);
                        box-sizing:border-box;
                    "
                >
                    ${avatarContent}
                </div>

                <div
                    style="
                        position:absolute;
                        bottom:1px;
                        left:18px;
                        width:10px;
                        height:10px;
                        background:${statusColor};
                        border:2px solid white;
                        border-radius:9999px;
                    "
                ></div>
            </div>
        `,
        iconSize: [46, 52],
        iconAnchor: [23, 45],
        popupAnchor: [0, -44],
    });
}

function getTrackingLabel(status) {
    switch (status) {
        case "ON_THE_WAY":
            return "Đang di chuyển đến khách";

        case "ARRIVAL_CONFIRMING":
            return "Đang chờ xác nhận đến nơi";

        case "ARRIVED":
            return "Đã đến vị trí khách";

        case "IN_PROGRESS":
            return "Đang phục vụ khách";

        default:
            return "Đang có vị trí";
    }
}

// Hiển thị giờ GPS theo giờ Việt Nam, giữ định dạng có giây.
function formatUpdatedAt(updatedAt) {
    const date = parseApiDateTime(updatedAt);

    return date
        ? date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE })
        : "-";
}

function FitEmployeeBounds({
    employees,
    selectedUserId,
}) {
    const map = useMap();

    useEffect(() => {
        const selectedEmployee =
            employees.find(
                (employee) =>
                    employee.userId === selectedUserId
                    && employee.hasLocation
                    && employee.latitude != null
                    && employee.longitude != null
            );

        // Nếu Provider bấm chọn một nhân viên
        // thì zoom thẳng tới vị trí nhân viên đó.
        if (selectedEmployee) {
            map.flyTo(
                [
                    Number(
                        selectedEmployee.latitude
                    ),
                    Number(
                        selectedEmployee.longitude
                    ),
                ],
                17,
                {
                    duration: 0.8,
                }
            );

            return;
        }

        const positions = employees
            .filter(
                (employee) =>
                    employee.hasLocation
                    && employee.latitude != null
                    && employee.longitude != null
            )
            .map(
                (employee) => [
                    Number(employee.latitude),
                    Number(employee.longitude),
                ]
            )
            .filter(
                ([latitude, longitude]) =>
                    Number.isFinite(latitude)
                    && Number.isFinite(longitude)
            );

        if (positions.length === 0) {
            return;
        }

        if (positions.length === 1) {
            map.flyTo(
                positions[0],
                16,
                {
                    duration: 0.8,
                }
            );

            return;
        }

        map.fitBounds(
            L.latLngBounds(positions),
            {
                padding: [70, 70],
                maxZoom: 16,
            }
        );

    }, [
        employees,
        selectedUserId,
        map,
    ]);

    return null;
}

export default function ProviderEmployeeMap({
    employees = [],
    selectedUserId = null,
}) {
    const employeesWithLocation =
        employees.filter(
            (employee) =>
                employee.hasLocation
                && employee.latitude != null
                && employee.longitude != null
        );

    const visualOffsets =
        buildVisualOffsets(
            employeesWithLocation
        );

    return (
        <div className="relative h-full min-h-[520px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <MapContainer
                center={DEFAULT_CENTER}
                zoom={13}
                attributionControl={false}
                className="h-full w-full"
            >
                <FitEmployeeBounds
                    employees={
                        employeesWithLocation
                    }
                    selectedUserId={
                        selectedUserId
                    }
                />

                <TileLayer
                    attribution="&copy; OpenStreetMap contributors"
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {employeesWithLocation.map(
                    (employee) => (
                        <Marker
                            key={employee.userId}
                            position={[
                                Number(
                                    employee.latitude
                                ),
                                Number(
                                    employee.longitude
                                ),
                            ]}
                            icon={createEmployeeIcon(
                                employee,
                                visualOffsets.get(
                                    employee.userId
                                ) || 0,
                                employee.userId
                                === selectedUserId
                            )}
                            zIndexOffset={
                                employee.userId
                                    === selectedUserId
                                    ? 1000
                                    : 0
                            }
                        >
                            <Popup>
                                <div className="min-w-[210px] p-1">
                                    <p className="text-sm font-bold text-slate-800">
                                        {
                                            employee.displayName
                                        }
                                    </p>

                                    <p className="mt-1 text-xs font-semibold text-[#44598A]">
                                        {getTrackingLabel(
                                            employee.trackingStatus
                                        )}
                                    </p>

                                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                                        <p>
                                            Đơn hàng:{" "}
                                            {employee.bookingId
                                                ? `#${employee.bookingId}`
                                                : "-"}
                                        </p>

                                        <p>
                                            GPS:{" "}
                                            <span
                                                className={
                                                    employee.isLive
                                                        ? "font-semibold text-emerald-600"
                                                        : "font-semibold text-amber-600"
                                                }
                                            >
                                                {employee.isLive
                                                    ? "Realtime"
                                                    : "Vị trí gần nhất"}
                                            </span>
                                        </p>

                                        <p>
                                            Cập nhật:{" "}
                                            {formatUpdatedAt(
                                                employee.updatedAt
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    )
                )}
            </MapContainer>

            {employeesWithLocation.length === 0 && (
                <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center">
                    <div className="rounded-xl border border-slate-200 bg-white/95 px-5 py-3 text-sm font-medium text-slate-500 shadow-sm">
                        Chưa có nhân viên nào đang chia sẻ vị trí.
                    </div>
                </div>
            )}
        </div>
    );
}
