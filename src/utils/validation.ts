
import type {
    GuestInput,
    RoomInput,
    ReservationInput,
    ReservationStatus
} from "../model/hotel.js";

export function isRecord(
    value: unknown
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export function hasOnlyKeys(
    value: Record<string, unknown>,
    allowedKeys: string[]
): boolean {
    const keys = Object.keys(value);
    return keys.every(item => allowedKeys.includes(item));
}

export function isRoomInput(
    value: unknown
): value is RoomInput {
    if (!isRecord(value)) {
        return false;
    }

    if (!hasOnlyKeys(value, [
        "number",
        "type",
        "capacity",
        "pricePerNight"
    ])) {
        return false;
    }

    if (
        typeof value.number !== "number" ||
        !Number.isSafeInteger(value.number) ||
        value.number <= 0
    ) {
        return false;
    }

    if (
        value.type !== "single" &&
        value.type !== "double" &&
        value.type !== "suite"
    ) {
        return false;
    }

    if (
        typeof value.capacity !== "number" ||
        !Number.isSafeInteger(value.capacity) ||
        value.capacity <= 0
    ) {
        return false;
    }

    if (
        typeof value.pricePerNight !== "number" ||
        !Number.isFinite(value.pricePerNight) ||
        value.pricePerNight <= 0
    ) {
        return false;
    }

    return true;
}

export function isGuestInput(
    value: unknown
): value is GuestInput {
    if (!isRecord(value)) {
        return false;
    }

    if (!hasOnlyKeys(value, [
        "fullName",
        "email",
        "phoneNumber"
    ])) {
        return false;
    }

    if (
        typeof value.fullName !== "string" ||
        value.fullName.trim() === ""
    ) {
        return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        typeof value.email !== "string" ||
        !emailRegex.test(value.email.trim())
    ) {
        return false;
    }

    const phoneRegex = /^\+?[0-9\s()-]{7,20}$/;

    if (
        typeof value.phoneNumber !== "string" ||
        !phoneRegex.test(value.phoneNumber.trim())
    ) {
        return false;
    }

    const digits = value.phoneNumber.replace(/\D/g, "");

    if (digits.length < 7 || digits.length > 15) {
        return false;
    }

    return true;
}

export function isReservationInput(
    value: unknown
): value is ReservationInput {
    if (!isRecord(value)) {
        return false;
    }

    if (!hasOnlyKeys(value, [
        "roomId",
        "guestId",
        "guestCount",
        "checkIn",
        "checkOut"
    ])) {
        return false;
    }

    if (
        typeof value.roomId !== "number" ||
        !Number.isSafeInteger(value.roomId) ||
        value.roomId <= 0
    ) {
        return false;
    }

    if (
        typeof value.guestId !== "number" ||
        !Number.isSafeInteger(value.guestId) ||
        value.guestId <= 0
    ) {
        return false;
    }

    if (
        typeof value.guestCount !== "number" ||
        !Number.isSafeInteger(value.guestCount) ||
        value.guestCount <= 0
    ) {
        return false;
    }

    if (
        !isDateOnly(value.checkIn) ||
        !isDateOnly(value.checkOut)
    ) {
        return false;
    }

    if (value.checkIn >= value.checkOut) {
        return false;
    }

    return true;
}

export function isDateOnly(
    value: unknown
): value is string {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

    if (typeof value !== "string") {
        return false;
    }

    if (!dateRegex.test(value)) {
        return false;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    const dateToCheck = date.toISOString().slice(0, 10);

    return dateToCheck === value;
}

export function isReservationStatusBody(
    value: unknown
): value is { status: ReservationStatus } {
    if (!isRecord(value)) {
        return false;
    }

    if (!hasOnlyKeys(value, ["status"])) {
        return false;
    }

    return (
        value.status === "booked" ||
        value.status === "checked-in" ||
        value.status === "checked-out" ||
        value.status === "cancelled"
    );
}

export function parseAvailabilityRange(
    params: URLSearchParams
): { checkIn: string; checkOut: string } | null {
    const checkIn = params.get("checkIn");
    const checkOut = params.get("checkOut");

    if (!isDateOnly(checkIn) || !isDateOnly(checkOut)) {
        return null;
    }

    if (checkIn >= checkOut) {
        return null;
    }

    return {
        checkIn,
        checkOut
    };
}

export function parsePositiveId(
    value: string | null
): number | null {
    if (value === null || !/^[0-9]+$/.test(value)) {
        return null;
    }

    const numberId = Number(value);

    if (!Number.isSafeInteger(numberId) || numberId <= 0) {
        return null;
    }

    return numberId;
}
