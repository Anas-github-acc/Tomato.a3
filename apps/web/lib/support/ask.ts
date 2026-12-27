import { authFetch } from "@/lib/api/fetch";

export type SourceTool = "get_order" | "get_rider_location" | "get_rider_eta" | "classify_delay";
export interface SupportSource {
  tool: SourceTool;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
}
export interface SupportResponse {
  answer: string;
  sources: SupportSource[];
}

export async function askSupport(orderId: string, question: string): Promise<SupportResponse> {
  return authFetch<SupportResponse>("/api/support/ask", {
    method: "POST",
    json: { order_id: orderId, question },
  });
}
