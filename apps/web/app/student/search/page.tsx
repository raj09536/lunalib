"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function SearchLibraries() {
  const [libraries, setLibraries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    async function loadLibraries() {
      try {
        const { data, error } = await supabase
          .from("libraries")
          .select("id, name, address, city, photos, timings, status")
          .eq("status", "active");

        if (error) throw error;
        setLibraries(data || []);

        // Extract unique cities
        const uniqueCities = Array.from(new Set(data?.map(lib => lib.city).filter(Boolean)));
        setCities(uniqueCities as string[]);

      } catch (e) {
        console.error("Error loading libraries list:", e);
      } finally {
        setLoading(false);
      }
    }
    loadLibraries();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  // Filter libraries
  const filteredLibraries = libraries.filter(lib => {
    const matchesSearch = 
      lib.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lib.address.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCity = 
      cityFilter === "all" || lib.city === cityFilter;

    return matchesSearch && matchesCity;
  });

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Discover Libraries</h1>
        <p className="text-sm text-on-surface-variant">Find other affiliated study rooms and libraries in your area.</p>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col sm:flex-row gap-md items-center justify-between bg-white p-md rounded-xl border border-outline-variant/30 shadow-sm">
        <div className="relative w-full sm:w-80 group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input 
            className="w-full pl-10 pr-md py-2 border border-outline-variant rounded-lg outline-none text-sm focus:border-secondary focus:ring-1 focus:ring-secondary"
            placeholder="Search by library name or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-sm w-full sm:w-auto">
          <select 
            className="w-full sm:w-40 px-sm py-2 border rounded-lg text-sm bg-white"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          >
            <option value="all">All Cities</option>
            {cities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Libraries Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
        {filteredLibraries.length === 0 ? (
          <div className="col-span-full py-xxl text-center text-on-surface-variant font-medium">
            No libraries match your search criteria.
          </div>
        ) : (
          filteredLibraries.map((lib) => (
            <div key={lib.id} className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-all group">
              <div className="relative h-40 bg-surface-container overflow-hidden">
                {lib.photos && lib.photos.length > 0 ? (
                  <img 
                    src={lib.photos[0]} 
                    alt={lib.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-outline">
                    <span className="material-symbols-outlined text-[64px]">local_library</span>
                  </div>
                )}
                {lib.city && (
                  <span className="absolute top-3 left-3 bg-secondary text-white text-[10px] font-bold uppercase tracking-widest px-sm py-1 rounded-full shadow-sm">
                    {lib.city}
                  </span>
                )}
              </div>
              <div className="p-md space-y-md flex-1 flex flex-col justify-between">
                <div className="space-y-xs">
                  <h3 className="font-bold text-primary text-lg leading-snug">{lib.name}</h3>
                  <p className="text-xs text-on-surface-variant line-clamp-2">{lib.address}</p>
                </div>
                <div className="pt-sm border-t border-outline-variant/30 flex justify-between items-center text-xs">
                  <span className="text-on-surface-variant font-medium">Timings: {lib.timings?.open || "06:00"} - {lib.timings?.close || "22:00"}</span>
                  <Link 
                    href={`/register/${lib.id}`}
                    className="bg-primary text-on-primary hover:bg-slate-800 px-lg py-1.5 rounded font-bold transition-all text-xs"
                  >
                    Self Register
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
