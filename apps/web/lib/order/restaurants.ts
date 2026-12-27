import { authFetch } from "@/lib/api/fetch";

export interface Restaurant {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export async function fetchRestaurants(): Promise<Restaurant[]> {
  const res = await authFetch<{ restaurants: Restaurant[] | null }>("/api/restaurants", {
    method: "GET",
  });
  // An empty Go slice can serialize as null.
  return res.restaurants ?? [];
}
