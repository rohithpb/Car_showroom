import React from 'react';
import { Link } from 'react-router-dom';
import { X, GitCompareArrows, ArrowUpRight } from 'lucide-react';
import { useShowroom } from '../context/ShowroomContext';
import { formatPrice } from '../data/cars';
import { ResolvedImage } from './MediaAsset';

export function CompareModal() {
  const { vehicles, compareIds, isCompareOpen, setIsCompareOpen, toggleCompareCar } =
    useShowroom();

  if (!isCompareOpen) return null;

  const selectedCars = vehicles.filter((v) => compareIds.includes(v.id));

  const specRows = [
    { label: 'Price', render: (c) => formatPrice(c.price) },
    { label: 'Status', render: (c) => c.status },
    { label: 'Category', render: (c) => c.filterCategory },
    { label: 'Model Year', render: (c) => c.year || '—' },
    { label: 'Engine', render: (c) => c.engine || '—' },
    { label: 'Horsepower', render: (c) => (c.horsepower ? `${c.horsepower} HP` : '—') },
    { label: 'Peak Torque', render: (c) => (c.torqueNm ? `${c.torqueNm} Nm` : '—') },
    { label: '0–100 km/h', render: (c) => (c.accelerationSec ? `${c.accelerationSec}s` : '—') },
    { label: 'Top Speed', render: (c) => (c.topSpeedKmh ? `${c.topSpeedKmh} km/h` : '—') },
    { label: 'Transmission', render: (c) => c.transmission || '—' },
    { label: 'Drivetrain', render: (c) => c.drivetrain || '—' },
    { label: 'Fuel Type', render: (c) => c.fuelType || '—' },
    { label: 'Mileage', render: (c) => c.mileage || '—' },
    { label: 'Exterior Color', render: (c) => c.exteriorColor || '—' },
    { label: 'Interior Trim', render: (c) => c.interiorTrim || '—' },
  ];

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => setIsCompareOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl rounded-2xl bg-[#090c13] border border-white/15 shadow-[0_25px_80px_rgba(0,0,0,0.95)] overflow-hidden my-6"
      >
        <div className="px-6 py-4 bg-[#0d111b] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <GitCompareArrows className="w-5 h-5 text-[#00e5ff]" />
            <h2 className="text-lg sm:text-xl font-display font-black italic uppercase tracking-wider text-white">
              Side-By-Side Telemetry Comparison
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCompareOpen(false)}
            className="p-2 rounded border border-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-x-auto">
          {selectedCars.length < 2 ? (
            <div className="py-12 text-center text-sm font-mono text-gray-400">
              Select at least 2 vehicles from the inventory grid to compare specs.
            </div>
          ) : (
            <table className="w-full border-collapse min-w-[680px]">
              <thead>
                <tr>
                  <th className="w-44 text-left align-bottom pb-4 pr-4 text-xs font-display font-bold uppercase tracking-widest text-gray-500">
                    Specification
                  </th>
                  {selectedCars.map((car) => (
                    <th key={car.id} className="pb-4 px-3 text-left align-top">
                      <div className="rounded-xl bg-[#050608] border border-white/10 overflow-hidden">
                        <div className="relative aspect-[16/10] bg-black">
                          <ResolvedImage
                            src={car.image}
                            alt={car.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => toggleCompareCar(car.id)}
                            className="absolute top-2 right-2 p-1 rounded bg-black/80 text-gray-300 hover:text-white cursor-pointer"
                            title="Remove from comparison"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-3">
                          <div className="text-[10px] font-mono text-gray-400">
                            {car.year} • {car.stockNumber}
                          </div>
                          <div className="text-base font-display font-black italic uppercase tracking-wider text-white">
                            {car.make} {car.model}
                          </div>
                          <Link
                            to={`/cars/${car.id}`}
                            onClick={() => setIsCompareOpen(false)}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-display font-bold uppercase tracking-wider text-[#ff1379] hover:underline"
                          >
                            View Vehicle <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {specRows.map((row) => (
                  <tr key={row.label} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 text-xs font-display font-bold uppercase tracking-wider text-gray-400">
                      {row.label}
                    </td>
                    {selectedCars.map((car) => (
                      <td
                        key={`${car.id}-${row.label}`}
                        className={`py-3 px-3 font-mono text-xs ${
                          row.label === 'Price' || row.label === 'Horsepower'
                            ? 'text-[#00e5ff] font-bold'
                            : 'text-gray-200'
                        }`}
                      >
                        {row.render(car)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
