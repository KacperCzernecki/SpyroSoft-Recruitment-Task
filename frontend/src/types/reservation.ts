export type Reservation = {
  id: string;
  charger_id: string;
  client_id: string;
  start_time: string;
  end_time: string;
};

export type CreateReservationPayload = {
  charger_id: string;
  start_time: string;
  end_time: string;
};
export type ReservationFormProps = {
  onReservationCreated: () => void;
};
