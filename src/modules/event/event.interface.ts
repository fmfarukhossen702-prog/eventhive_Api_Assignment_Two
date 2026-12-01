export interface TypeCreatedEvent {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export interface CreatedEventRecord extends TypeCreatedEvent {
  available_seats: number;
  organizer_id: number;
}


export interface UpdateEventType {

    title ?: string,
    description ?: string,
    category ?: string,
    date ?: string,
    location ?: string,
    total_seats ?: number,
    price ?: number
}