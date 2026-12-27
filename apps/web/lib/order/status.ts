import { authFetch, ApiError } from "@/lib/api/fetch";

export type ApiOrderStatus =
  | "PLACED" | "ACCEPTED" | "READY" | "PICKED_UP" | "DELIVERED" | "CANCELLED";

export async function transitionOrder(id: string, status: ApiOrderStatus, reason?: string): Promise<void> {
  await authFetch(`/api/orders/${id}/status`, {
    method: "POST",
    json: reason ? { status, reason } : { status },
  });
}

export { ApiError };
