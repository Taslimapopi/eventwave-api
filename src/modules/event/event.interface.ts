export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
}

export interface EventWithOrganizerRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}
