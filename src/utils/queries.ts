// src/utils/queries.ts
// The lists that several pages share. Each is loaded once and reused.
import { useMutation, useQuery, useQueryClient } from "react-query";
import { toast } from "sonner";
import { userRequest } from "@/utils/requestMethods";
import type { AdminProduct } from "@/utils/productFilters";
import type { Order } from "@/utils/orders";

export interface Customer {
  id: string;
  firstname: string | null;
  lastname: string | null;
  email: string;
  telephone: string | null;
  isverified: boolean | null;
  created_at: string | null;
  totalOrders: number;
  totalSpent: number;
  lastPurchase: string | null;
}

export interface PriceOption { id: number; name: string; price: number }

export interface Astrologer {
  id: string;
  full_name: string | null;
  experience: string;
  contact_no: string;
  address: string;
  /** { Monday: ["10:00-13:00"] }. The column is spelled this way in the database. */
  availibity: Record<string, string[]> | null;
}

const EMPTY: never[] = []; // one array, so lists built from it are not rebuilt on every render

const useList = <T,>(key: string, url: string, options: { refetchInterval?: number; staleTime?: number } = {}) => {
  const query = useQuery<T[], Error>(key, async () => (await userRequest({ url })).data, options);
  return { ...query, list: query.data ?? (EMPTY as T[]) };
};

// Checked every minute, so new orders appear without a reload
export const useOrders = () => useList<Order>("get-all-orders", "/order/get-all-orders", { refetchInterval: 60_000 });
export const useCustomers = () => useList<Customer>("get-customers", "/user/get-user");
export const useAstrologers = () => useList<Astrologer>("astrologers", "/astrologers");
export const useMetals = () => useList<PriceOption>("metal-dhatu", "/metal-dhatu");
export const usePoojas = () => useList<PriceOption>("pooja-energization", "/pooja-energization");
// Photo links expire after an hour, so the list is refreshed well before that
export const useProducts = () => useList<AdminProduct>("get-all-products", "/product", { staleTime: 5 * 60_000 });

/** Sends a change, says how it went, and reloads the lists it affects. */
export const useSave = <T,>(
  request: (input: T) => { url: string; method: string; data?: unknown },
  { done, refresh, onSuccess }: { done: string; refresh: string[]; onSuccess?: (data: any) => void }
) => {
  const queryClient = useQueryClient();
  return useMutation<any, Error, T>(async (input) => (await userRequest(request(input))).data, {
    onSuccess: (data) => {
      toast.success(done);
      onSuccess?.(data);
    },
    onError: (error) => { toast.error(error.message); },
    onSettled: () => { refresh.forEach((key) => queryClient.invalidateQueries(key)); },
  });
};
