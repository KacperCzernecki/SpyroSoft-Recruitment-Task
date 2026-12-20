import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import EnergyMix from "./EnergyMix";
import { getEnergyMix } from "../services/energyService";
import type { EnergyDay } from "../types/energy";

vi.mock("../services/energyService", () => ({
  getEnergyMix: vi.fn(),
}));

const mockedGetEnergyMix = vi.mocked(getEnergyMix);

const energyDays: EnergyDay[] = [
  {
    date: "2026-12-20",
    average_clean_share: 65.5,
    average_generation_mix: [
      { fuel: "wind", perc: 40 },
      { fuel: "gas", perc: 35 },
      { fuel: "nuclear", perc: 25 },
    ],
    available_intervals: 48,
    is_data_complete: true,
  },
  {
    date: "2026-12-21",
    average_clean_share: 82.3,
    average_generation_mix: [
      { fuel: "wind", perc: 55 },
      { fuel: "solar", perc: 27.3 },
      { fuel: "gas", perc: 17.7 },
    ],
    available_intervals: 48,
    is_data_complete: true,
  },
  {
    date: "2026-12-22",
    average_clean_share: 70.1,
    average_generation_mix: [
      { fuel: "hydro", perc: 30 },
      { fuel: "gas", perc: 29.9 },
      { fuel: "nuclear", perc: 40.1 },
    ],
    available_intervals: 36,
    is_data_complete: false,
  },
];

describe("EnergyMix", () => {
  const onReferenceDateChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetEnergyMix.mockResolvedValue(energyDays);
  });

  it("should display loading state", () => {
    mockedGetEnergyMix.mockReturnValue(new Promise(() => {}));

    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    expect(screen.getByText("Loading energy data...")).toBeInTheDocument();
  });

  it("should display energy data for three days", async () => {
    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    expect(await screen.findByText("65.5%")).toBeInTheDocument();
    expect(screen.getByText("82.3%")).toBeInTheDocument();
    expect(screen.getByText("70.1%")).toBeInTheDocument();

    expect(screen.getByText("Selected day")).toBeInTheDocument();
    expect(screen.getByText("Next day")).toBeInTheDocument();
    expect(screen.getByText("Day after next")).toBeInTheDocument();
  });

  it("should mark the day with the highest clean energy share", async () => {
    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    expect(await screen.findByText("Cleanest")).toBeInTheDocument();
  });

  it("should display incomplete data information", async () => {
    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    expect(
      await screen.findByText("Incomplete data for this day"),
    ).toBeInTheDocument();

    expect(screen.getByText("36/48 intervals available")).toBeInTheDocument();
  });

  it("should call onReferenceDateChange when the date changes", () => {
    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    fireEvent.change(screen.getByLabelText("Select reference date"), {
      target: { value: "2026-12-21" },
    });

    expect(onReferenceDateChange).toHaveBeenCalledWith("2026-12-21");
  });

  it("should display an error when energy data cannot be loaded", async () => {
    mockedGetEnergyMix.mockRejectedValue(new Error("Network error"));

    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    expect(
      await screen.findByText("Unable to load energy data. Please try again."),
    ).toBeInTheDocument();
  });

  it("should display a message when no energy data is available", async () => {
    mockedGetEnergyMix.mockResolvedValue([]);

    render(
      <EnergyMix
        referenceDate="2026-12-20"
        onReferenceDateChange={onReferenceDateChange}
      />,
    );

    expect(
      await screen.findByText(
        "No energy data available for the selected dates.",
      ),
    ).toBeInTheDocument();
  });
});
