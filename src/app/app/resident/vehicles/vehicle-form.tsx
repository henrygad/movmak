"use client";

import { useActionState } from "react";
import { saveResidentVehicle, type VehicleActionState } from "./actions";

const initialState: VehicleActionState = { error: null, message: null };

export function VehicleForm({
  vehicle,
}: {
  vehicle?: {
    vehicle_id: string;
    plate_display: string;
    make: string;
    model: string;
    color: string;
    vehicle_type: string;
  };
}) {
  const [state, action, pending] = useActionState(saveResidentVehicle, initialState);
  return (
    <form action={action} className={vehicle ? "mt-4 border-t border-slate-200 pt-4" : "card mt-6"}>
      {vehicle ? <input type="hidden" name="vehicleId" value={vehicle.vehicle_id} /> : null}
      {!vehicle ? <><p className="eyebrow">Vehicle registration</p><h2 className="section-heading mt-2">Add a vehicle</h2><p className="copy">Security must physically verify it before the status changes to Verified.</p></> : null}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Plate number<input className="field font-normal uppercase" name="plate" defaultValue={vehicle?.plate_display} maxLength={24} required /></label>
        <label className="text-sm font-semibold">Vehicle type<select className="field font-normal capitalize" name="vehicleType" defaultValue={vehicle?.vehicle_type ?? "car"}><option value="car">Car</option><option value="suv">SUV</option><option value="van">Van</option><option value="bus">Bus</option><option value="motorcycle">Motorcycle</option><option value="tricycle">Tricycle</option><option value="truck">Truck</option><option value="other">Other</option></select></label>
        <label className="text-sm font-semibold">Make<input className="field font-normal" name="make" defaultValue={vehicle?.make} placeholder="Toyota" maxLength={60} required /></label>
        <label className="text-sm font-semibold">Model<input className="field font-normal" name="model" defaultValue={vehicle?.model} placeholder="Camry" maxLength={60} required /></label>
        <label className="text-sm font-semibold sm:col-span-2">Colour<input className="field font-normal" name="color" defaultValue={vehicle?.color} placeholder="Black" maxLength={40} required /></label>
      </div>
      {state.error ? <p className="alert-error mt-4">{state.error}</p> : null}
      {state.message ? <p className="alert-success mt-4">{state.message}</p> : null}
      <button className="button-primary mt-5" disabled={pending}>{pending ? "Saving..." : vehicle ? "Save changes" : "Submit vehicle"}</button>
    </form>
  );
}
