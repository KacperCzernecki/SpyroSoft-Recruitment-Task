import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ReservationForm from "./ReservationForm";
import { getChargers } from "../services/chargerService";
import { createReservation } from "../services/reservationService";
import type { Charger } from "../types/charger";

vi.mock("../services/chargerService", () => ({
  getChargers: vi.fn(),
}));

vi.mock("../services/reservationService", () => ({
  createReservation: vi.fn(),
}));

const mockedGetChargers = vi.mocked(getChargers);
const mockedCreateReservation = vi.mocked(createReservation);

const chargers: Charger[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "CHARGER A",
    location: "LONDON/GREENWICH",
    power_kw: 7.4,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "CHARGER B",
    location: "LONDON/BRENT",
    power_kw: 6.7,
  },
];

describe("ReservationForm", () => {
  const onReservationCreated = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetChargers.mockResolvedValue(chargers);
  });

  it("should render the reservation form", async () => {
    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    expect(
      screen.getByRole("heading", { name: "Create Reservation" }),
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Reservation date (UK time)"),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("combobox", {
          name: /charging station/i,
        }),
      ).toHaveValue(chargers[0].id);
    });
  });

  it("should display available charging stations", async () => {
    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    expect(
      await screen.findByRole("option", {
        name: /CHARGER A/,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("option", { name: /CHARGER B/ }),
    ).toBeInTheDocument();
  });

  it("should display an error when charging stations cannot be loaded", async () => {
    mockedGetChargers.mockRejectedValue(new Error("Network error"));

    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load charging stations. Please try again.",
    );
  });

  it("should display a message when no charging stations are available", async () => {
    mockedGetChargers.mockResolvedValue([]);

    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    expect(
      await screen.findByText("No charging stations are currently available."),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Reserve charging station",
      }),
    ).toBeDisabled();
  });

  it("should reject a reservation that does not last whole hours", async () => {
    const user = userEvent.setup();

    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    await screen.findByRole("option", { name: /CHARGER A/ });

    await user.selectOptions(screen.getByLabelText("End time"), "11:30");

    await user.click(
      screen.getByRole("button", {
        name: "Reserve charging station",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Reservation must last between 1 and 6 whole hours.",
    );

    expect(mockedCreateReservation).not.toHaveBeenCalled();
  });

  it("should create a reservation and call the callback", async () => {
    const user = userEvent.setup();
    mockedCreateReservation.mockResolvedValue({
      id: "reservation-1",
      charger_id: chargers[0].id,
      client_id: "client-1",
      start_time: "2026-12-21T10:00:00.000Z",
      end_time: "2026-12-21T13:00:00.000Z",
    });

    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    await screen.findByRole("option", { name: /CHARGER A/ });

    await user.click(
      screen.getByRole("button", {
        name: "Reserve charging station",
      }),
    );

    await waitFor(() => {
      expect(mockedCreateReservation).toHaveBeenCalledOnce();
    });

    expect(mockedCreateReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        charger_id: chargers[0].id,
        start_time: expect.any(String),
        end_time: expect.any(String),
      }),
    );

    expect(onReservationCreated).toHaveBeenCalledOnce();

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Reservation created successfully!",
    );
  });

  it("should display an error when the charger is already reserved", async () => {
    const user = userEvent.setup();

    mockedCreateReservation.mockRejectedValue(
      new Error("This charger is already reserved during the selected time."),
    );

    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    await screen.findByRole("option", { name: /CHARGER A/ });

    await user.click(
      screen.getByRole("button", {
        name: "Reserve charging station",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This charger is already reserved during the selected time.",
    );

    expect(onReservationCreated).not.toHaveBeenCalled();
  });

  it("should allow changing the selected charging station", async () => {
    const user = userEvent.setup();

    render(<ReservationForm onReservationCreated={onReservationCreated} />);

    await screen.findByRole("option", { name: /CHARGER A/ });

    const chargerSelect = screen.getByRole("combobox", {
      name: /charging station/i,
    });

    await user.selectOptions(chargerSelect, chargers[1].id);

    expect(chargerSelect).toHaveValue(chargers[1].id);
  });
});
