export type GenerationResponse = {
  data: Interval[];
};

export type Energy = {
  fuel: string;
  perc: number;
};

export type Interval = {
  from: string;
  to: string;
  generationmix: Energy[];
};

export type Day = {
  date: string;
  average_generation_mix: Energy[];
  average_clean_share: number | null;
  available_intervals: number;
  is_data_complete: boolean;
};
