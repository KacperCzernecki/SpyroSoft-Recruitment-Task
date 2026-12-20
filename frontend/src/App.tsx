import { useState } from "react";
import Header from "./components/Header";
import EnergyMix from "./components/EnergyMix";
import BestChargingWindow from "./components/BestChargingWindow";
import ChargingStations from "./components/ChargingStations";
import ReservationForm from "./components/ReservationForm";
import MyReservations from "./components/MyReservations";

function getDayUTC() {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - 4);
  return date.toISOString().slice(0, 10);
}

function App() {
  const [referenceDate, setReferenceDate] = useState(getDayUTC);
  const [reservationsVersion, setReservationsVersion] = useState(0);

  return (
    <div className="min-h-screen bg-green-50">
      <Header />

      <main id="main" className="mx-auto max-w-7xl space-y-10 px-6 py-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Your charging dashboard
        </h1>

        <EnergyMix
          referenceDate={referenceDate}
          onReferenceDateChange={setReferenceDate}
        />

        <BestChargingWindow referenceDate={referenceDate} />
        <ReservationForm
          onReservationCreated={() =>
            setReservationsVersion((current) => current + 1)
          }
        />
        <ChargingStations />
        <MyReservations key={reservationsVersion} />
      </main>
    </div>
  );
}

export default App;
