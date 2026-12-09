"use client";

import { useState } from "react";
import { googleMapsSearch } from "@/lib/google-maps";

export default function CustomerLocationField({ initialLocation = "" }: { initialLocation?: string }) {
  const [location, setLocation] = useState(initialLocation);

  return (
    <div className="form-span-2 ops-location-field">
      <label>
        Customer suburb / area
        <input name="location_text" value={location} placeholder="e.g. Arcadia, Pretoria"
          onChange={(event) => setLocation(event.target.value)} />
      </label>
      {location.trim() && <a href={googleMapsSearch(location)} target="_blank" rel="noreferrer">Check location in Google Maps</a>}
    </div>
  );
}
