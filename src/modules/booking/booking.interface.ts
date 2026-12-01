export interface BookEventTicketsInput {
  event_id: number;
  tickets_booked: number;
}

export interface CreateBookingRecord extends BookEventTicketsInput {
  attendee_id: number;
}
