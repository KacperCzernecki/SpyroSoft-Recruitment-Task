export type Reservation = {
  id: string;
  charger_id: string;
  client_id: string;
  start_time: string;
  end_time: string;
};

export type CreateReservationInput = {
  charger_id: string;
  start_time: string;
  end_time: string;
};
