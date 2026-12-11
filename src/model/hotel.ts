export const ROOM_TYPES = ["single", "double", "suite"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const RESERVATION_STATUSES = [
    "booked",
    "checked-in",
    "checked-out",
    "cancelled",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export type Room ={
    id: number;
    number: number;
    type: RoomType;
    capacity: number;
    pricePerNight: number;
}

export type Guest ={
    id: number;
    fullName: string;
    email: string;
    phoneNumber: string;
}

export type Reservation ={
    id: number;
    roomId: number;
    guestId: number;
    guestCount: number;
    checkIn:string;
    checkOut:string;
    status:ReservationStatus;
}

export type RoomInput = Omit<Room, "id">;
export type GuestInput = Omit<Guest, "id">;

export type ReservationInput =
    Pick<Reservation, "roomId"|"guestId"|"guestCount"|"checkIn"|"checkOut">;