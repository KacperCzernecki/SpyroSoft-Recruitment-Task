export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-6 py-4">
        <a
          href="#main"
          className="text-xl font-bold tracking-tight text-green-900"
        >
          UK EV Charging Planner
        </a>
        <p className="text-sm text-gray-500">Smarter EV charging in the UK</p>
      </div>
    </header>
  );
}
