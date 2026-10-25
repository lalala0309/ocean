import {
    useEffect,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import {
    acceptCallSession,
    cancelCallSession,
    endCallSession,
    rejectCallSession,
    type CallSession,
} from "../api/CallApi";

import {
    connectCallSocket,
    subscribeCallEvents,
    type CallSocketEvent,
} from "../api/CallSocket";

type CallState = {
    outgoingCall: CallSession | null;
    incomingCall: CallSession | null;
    activeCall: CallSession | null;
    callError: string;
};

const INITIAL_STATE: CallState = {
    outgoingCall: null,
    incomingCall: null,
    activeCall: null,
    callError: "",
};

let state: CallState = INITIAL_STATE;

const observers = new Set<() => void>();

let stopSocketEvents: (() => void) | null = null;

function setCallState(
    update: Partial<CallState>,
): void {
    state = {
        ...state,
        ...update,
    };

    observers.forEach((listener) => {
        listener();
    });
}

function subscribe(
    listener: () => void,
): () => void {
    observers.add(listener);

    return () => {
        observers.delete(listener);
    };
}

function getSnapshot(): CallState {
    return state;
}

function normalizeCall(
    value: unknown,
): CallSession | null {
    if (
        !value ||
        typeof value !== "object"
    ) {
        return null;
    }

    const raw = value as Partial<CallSession>;

    if (
        !raw.callSessionId ||
        !raw.bookingId
    ) {
        return null;
    }

    return raw as CallSession;
}

function handleCallEvent(
    event: CallSocketEvent,
): void {
    const name = String(
        event.eventType ||
        event.type ||
        "",
    ).toUpperCase();

    const session = normalizeCall(
        event.data ||
        event.payload ||
        event.session ||
        event.call ||
        event,
    );

    if (!session) {
        return;
    }

    if (
        name === "CALL_INCOMING" ||
        name === "INCOMING_CALL"
    ) {
        setCallState({
            incomingCall: session,
            callError: "",
        });

        return;
    }

    if (
        name === "CALL_ACCEPTED" ||
        session.status === "ACCEPTED"
    ) {
        setCallState({
            activeCall: session,
            outgoingCall: null,
            incomingCall: null,
        });

        return;
    }

    const finishedEvents = [
        "CALL_ENDED",
        "CALL_REJECTED",
        "CALL_CANCELLED",
        "CALL_MISSED",
    ];

    const finishedStatuses = [
        "ENDED",
        "REJECTED",
        "CANCELLED",
        "MISSED",
    ];

    const isFinished =
        finishedEvents.includes(name) ||
        finishedStatuses.includes(
            String(session.status),
        );

    if (isFinished) {
        const belongsToCurrentCall = [
            state.activeCall,
            state.incomingCall,
            state.outgoingCall,
        ].some(
            (call) =>
                call?.callSessionId ===
                session.callSessionId,
        );

        if (belongsToCurrentCall) {
            setCallState({
                activeCall: null,
                incomingCall: null,
                outgoingCall: null,
            });
        }
    }
}

function ensureSocketListening(): void {
    if (!stopSocketEvents) {
        stopSocketEvents = subscribeCallEvents(
            handleCallEvent,
        );
    }
}

function registerOutgoingCall(
    session: CallSession,
): void {
    setCallState({
        outgoingCall: session,
        incomingCall: null,
        callError: "",
    });
}

function clearCall(): void {
    setCallState({
        outgoingCall: null,
        incomingCall: null,
        activeCall: null,
        callError: "",
    });
}

async function acceptCall(): Promise<void> {
    if (!state.incomingCall) {
        return;
    }

    const session = await acceptCallSession(
        state.incomingCall.callSessionId,
    );

    setCallState({
        activeCall: session,
        incomingCall: null,
        outgoingCall: null,
    });
}

async function rejectCall(): Promise<void> {
    if (!state.incomingCall) {
        return;
    }

    await rejectCallSession(
        state.incomingCall.callSessionId,
    );

    setCallState({
        incomingCall: null,
    });
}

async function cancelCall(): Promise<void> {
    if (!state.outgoingCall) {
        return;
    }

    await cancelCallSession(
        state.outgoingCall.callSessionId,
    );

    setCallState({
        outgoingCall: null,
    });
}

async function endCall(): Promise<void> {
    if (!state.activeCall) {
        return;
    }

    await endCallSession(
        state.activeCall.callSessionId,
    );

    setCallState({
        activeCall: null,
    });
}

export function useCall() {
    const snapshot = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getSnapshot,
    );

    useEffect(() => {
        ensureSocketListening();
    }, []);

    return {
        ...snapshot,
        registerOutgoingCall,
        clearCall,
        acceptCall,
        rejectCall,
        cancelCall,
        endCall,
    };
}

export function CallProvider({
    children,
}: {
    children: ReactNode;
}) {
    useEffect(() => {
        ensureSocketListening();

        void connectCallSocket().catch((error) => {
            console.warn(
                "[CALL] Không thể kết nối Call Socket:",
                error,
            );
        });
    }, []);

    return <>{children}</>;
}

export default CallProvider;
