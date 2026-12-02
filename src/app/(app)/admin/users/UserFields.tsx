"use client";

import { useState } from "react";

export interface InstituteOption {
  id: string;
  name: string; // shown as "Name (NCID)"
}

interface Props {
  institutes: InstituteOption[];
  defaults?: { name: string | null; role: "admin" | "coordinator"; instituteId: string | null };
  idPrefix: string;
}

/** Name, role and institute inputs, shared by the add form and the edit row. */
export function UserFields({ institutes, defaults, idPrefix }: Props) {
  const [role, setRole] = useState(defaults?.role ?? "coordinator");
  return (
    <>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">Name</span>
        <input name="name" defaultValue={defaults?.name ?? ""} maxLength={200} className="w-full" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">Role</span>
        {/* Not name="role": the shared theme styles that as a compact picker. */}
        <select
          name="userRole"
          value={role}
          onChange={(e) => setRole(e.target.value as "admin" | "coordinator")}
          className="w-full"
        >
          <option value="coordinator">Nodal coordinator</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      <label className="block space-y-1" htmlFor={`${idPrefix}-institute`}>
        <span className="text-sm font-semibold">
          Nodal centre{role === "admin" ? " (optional)" : ""}
        </span>
        <select
          id={`${idPrefix}-institute`}
          name="instituteId"
          defaultValue={defaults?.instituteId ?? ""}
          required={role === "coordinator"}
          className="w-full"
        >
          <option value="">{role === "admin" ? "None" : "Choose a nodal centre…"}</option>
          {institutes.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
