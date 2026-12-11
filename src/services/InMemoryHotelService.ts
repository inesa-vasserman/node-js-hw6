import type {HotelService, ServiceResult} from "./HotelService.js";
import type {
    Guest,
    GuestInput,
    Reservation,
    ReservationInput,
    ReservationStatus,
    Room,
    RoomInput
} from "../model/hotel.js";
import {appEvents} from "../events.js";

const STATUS_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
    booked: ["checked-in", "cancelled"],
    "checked-in": ["checked-out"],
    "checked-out": [],
    cancelled: []
}

export class InMemoryHotelService implements HotelService {
    private readonly rooms: Room[] = [];
    private readonly guests: Guest[] = [];
    private readonly reservations: Reservation[] = [];

    private nextRoomId = 1;
    private nextGuestId = 1;
    private nextReservationId = 1;

    changeReservationStatus(id: number, status: ReservationStatus): ServiceResult<Reservation> {
        const reservation = this.reservations.find(r => r.id === id);
        if (!reservation) {
            return {ok: false, reason: "not-found"}
        }
        if (!STATUS_TRANSITIONS[reservation.status].includes(status)) {
            return {ok: false, reason: "invalid-transition"};
        }
        const previousStatus = reservation.status;
        reservation.status = status;
        appEvents.emit("reservation:status-changed", {...reservation, previousStatus});

        return {ok: true, value: {...reservation}};
    }

    createGuest(input: GuestInput): ServiceResult<Guest> {
        const email = input.email.trim().toLowerCase();
        if (this.guests.some(guest => guest.email === email)) {
            return {ok: false, reason: "conflict"};
        }
        const guest: Guest = {
            id: this.nextGuestId++,
            fullName: input.fullName,
            email,
            phoneNumber: input.phoneNumber.trim(),
        }
        this.guests.push(guest);
        appEvents.emit("guest:created", {...guest});
        return {ok: true, value: {...guest}};
    }

    createReservation(input: ReservationInput): ServiceResult<Reservation> {
        const room = this.getRoomById(input.roomId);
        const guest = this.getGuestById(input.guestId);
        if (!guest || !room) {
            return {ok: false, reason: "not-found"};
        }
        if (input.guestCount > room.capacity)
            return {ok: false, reason: "conflict"};
        if (this.hasRoomConflict(input.roomId, input.checkIn, input.checkOut)) {
            return {ok: false, reason: "conflict"};
        }
        const reservation: Reservation = {
            id: this.nextReservationId++,
            roomId: input.roomId,
            guestId: input.guestId,
            guestCount: input.guestCount,
            checkIn: input.checkIn,
            checkOut: input.checkOut,
            status: "booked"
        }
        this.reservations.push(reservation);
        appEvents.emit("reservation:created", {...reservation});
        return {ok: true, value: {...reservation}};

    }

    createRoom(input: RoomInput): ServiceResult<Room> {
        if (this.rooms.some(room => room.number === input.number)) {
            return {ok: false, reason: "conflict"};
        }
        //check input
        const room: Room = {
            id: this.nextRoomId++,
            number: input.number,
            type: input.type,
            capacity: input.capacity,
            pricePerNight: input.pricePerNight,
        }
        this.rooms.push(room);
        appEvents.emit("room:created", {...room});
        return {ok: true, value: {...room}};
    }

    deleteGuest(id: number): ServiceResult<Guest> {
        const index = this.guests.findIndex(guest => guest.id === id);
        if (index < 0)
            return {ok: false, reason: "not-found"};
        if (this.reservations.some(reservation => reservation.id === id))
            return {ok: false, reason: "referenced"};
        const [guest] = this.guests.splice(index, 1);
        if (!guest)
            return {ok: false, reason: "not-found"};
        appEvents.emit("guest:deleted", {...guest});
        return {ok: true, value: {...guest}};
    }

    deleteReservation(id: number): ServiceResult<Reservation> {
        const index = this.reservations.findIndex(reservation => reservation.id === id);
        if (index < 0)
            return {ok: false, reason: "not-found"};
        const reservation = this.reservations[index];
        if (!reservation)
            return {ok: false, reason: "not-found"};

        if (reservation.status !== "booked")
            return {ok: false, reason: "invalid-transition"};

        const [deletedReservation] = this.reservations.splice(index, 1);
        if (!deletedReservation)
            return {ok: false, reason: "not-found"};


        appEvents.emit("reservation:deleted", {...deletedReservation});
        return {ok: true, value: {...deletedReservation}};

    }

    deleteRoom(id: number): ServiceResult<Room> {
        const index = this.rooms.findIndex(room => room.id === id);
        if (index < 0) {
            return {ok: false, reason: "not-found"};
        }
        const hasActiveReservation = this.reservations.some(reservation =>
            reservation.roomId === id &&
            (reservation.status === "booked" || reservation.status === "checked-in"));
        if (hasActiveReservation) {
            return {ok: false, reason: "referenced"};
        }
        const [room] = this.rooms.splice(index, 1);//[моя удаленная комната]
        if (!room)
            return {ok: false, reason: "not-found"};
        appEvents.emit("room:deleted", {...room});

        return {ok: true, value: {...room}};
    }

    getAvailableRooms(checkedIn: string, checkedOut: string): Room[] {
        return this.getRooms().filter(room => !this.hasRoomConflict(room.id, checkedIn, checkedOut));
    }

    getGuestById(id: number): Guest | null {
        const guest = this.guests.find((guest) => guest.id === id);
        return guest ? {...guest} : null;
    }

    getGuests(): Guest[] {
        return this.guests.map(guest => ({...guest}));
    }

    getReservationById(id: number): Reservation | null {
        const reservation = this.reservations.find(reservation => reservation.id === id);
        return reservation ? {...reservation} : null;
    }

    getReservations(): Reservation[] {
        return this.reservations.map(reservation => ({...reservation}));
    }

    getRoomById(id: number): Room | null {
        const room = this.rooms.find(room => room.id === id);
        return room ? {...room} : null;
    }

    getRooms(): Room[] {
        return this.rooms.map(room => ({...room}));
    }

    updateGuest(id: number, input: GuestInput): ServiceResult<Guest> {
        const guest = this.guests.find(guest => guest.id === id);
        if (!guest)
            return {ok: false, reason: "not-found"};
        const email = input.email.trim().toLowerCase();

        if (this.guests.some(guest => guest.id !== id && guest.email === email))
            return {ok: false, reason: "conflict"};
        guest.fullName = input.fullName.trim();
        guest.email = email;
        guest.phoneNumber = input.phoneNumber.trim();
        appEvents.emit("guest:update", {...guest});
        return {ok: true, value: {...guest}};

    }

    updateReservation(id: number, input: ReservationInput): ServiceResult<Reservation> {
        const reservation = this.reservations.find(reservation => reservation.id === id);
        if (!reservation)
            return {ok: false, reason: "not-found"};
        if (reservation.status !== "booked")
            return {ok: false, reason: "invalid-transition"};
        const room = this.getRoomById(input.roomId);
        const guest = this.getGuestById(input.guestId);
        if (!guest || !room) {
            return {ok: false, reason: "not-found"};
        }
        if (input.guestCount > room.capacity)
            return {ok: false, reason: "conflict"};

        if (this.hasRoomConflict(input.roomId, input.checkIn, input.checkOut, id)) {
            return {ok: false, reason: "conflict"};
        }
        reservation.roomId = input.roomId;
        reservation.guestId = input.guestId;
        reservation.guestCount = input.guestCount;
        reservation.checkIn = input.checkIn;
        reservation.checkOut = input.checkOut;

        appEvents.emit("reservation:update", {...reservation});
        return {ok: true, value: {...reservation}};
    }

    updateRoom(id: number, input: RoomInput): ServiceResult<Room> {
        const room = this.rooms.find(room => room.id === id);
        if (!room) {
            return {ok: false, reason: "not-found"};
        }
        if (this.rooms.some(room => room.id !== id && room.number === input.number)) {
            return {ok: false, reason: "conflict"};
        }
        const capacityConflict = this.reservations.some(
            reservation => reservation.roomId === id &&
                reservation.status !== "cancelled" &&
                reservation.status !== "checked-out" &&
                reservation.guestCount > input.capacity
        )
        if (capacityConflict) {
            return {ok: false, reason: "conflict"};
        }
        room.number = input.number;
        room.type = input.type;
        room.capacity = input.capacity;
        room.pricePerNight = input.pricePerNight;
        appEvents.emit("room:updated", {...room});
        return {ok: true, value: {...room}};
    }

    private hasRoomConflict(roomId: number,
                            checkIn: string,
                            checkOut: string,
                            excludedReservationId?: number) {
        return this.reservations.some(reservation => {
            if (reservation.id === excludedReservationId ||
                reservation.roomId !== roomId ||
                reservation.status === "cancelled" ||
                reservation.status === "checked-out") {
                return false;
            }
            return checkIn < reservation.checkOut && reservation.checkIn < checkOut;


        });
    }
}