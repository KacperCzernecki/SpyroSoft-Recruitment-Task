export type EnergySource = {
  fuel: string;
  perc: number;
};

export type EnergyDay = {
  date: string;
  average_generation_mix: EnergySource[];
  average_clean_share: number | null;
  available_intervals: number;
  is_data_complete: boolean;
};

export type EnergyMixProps = {
  referenceDate: string;
  onReferenceDateChange: (date: string) => void;
};
