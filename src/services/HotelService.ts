import type {
    Guest,
    GuestInput,
    Reservation,
    ReservationInput,
    ReservationStatus,
    Room,
    RoomInput
} from "../model/hotel.js";


export type ServiceResult<T> =
    | { ok: true; value: T }
    | { ok: false; reason: ServiceFailureReason }


export type ServiceFailureReason =
    | "not-found"
    | "conflict"
    | "invalid-transition"
    | "referenced"


export interface HotelService {
    //room
    getRooms(): Room[];

    getRoomById(id: number): Room | null;

    createRoom(input: RoomInput): ServiceResult<Room>;

    updateRoom(id: number, input: RoomInput): ServiceResult<Room>;

    deleteRoom(id: number): ServiceResult<Room>;

    //guest

    getGuests(): Guest[];

    getGuestById(id: number): Guest | null;

    createGuest(input: GuestInput): ServiceResult<Guest>;

    updateGuest(id: number, input: GuestInput): ServiceResult<Guest>;

    deleteGuest(id: number): ServiceResult<Guest>;

    //reservation

    getReservations(): Reservation[];

    getReservationById(id: number): Reservation | null;

    createReservation(input: ReservationInput): ServiceResult<Reservation>;

    updateReservation(id: number, input: ReservationInput): ServiceResult<Reservation>;

    changeReservationStatus(id: number, status: ReservationStatus): ServiceResult<Reservation>;

    deleteReservation(id: number): ServiceResult<Reservation>;

    getAvailableRooms(checkedIn: string, checkedOut: string): Room[];
}