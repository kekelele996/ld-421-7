import { ownerTransferController } from "../controllers/ownerTransfer.controller.ts";

export function ownerTransferRoutes(method: string, path: string, query: URLSearchParams, user: never, body: Record<string, unknown>) {
  if (method === "GET" && path === "/api/owner-transfers") return ownerTransferController.list(query);
  if (method === "GET" && path.startsWith("/api/owner-transfers/equipment/")) return ownerTransferController.listByEquipment(path.split("/").at(-1) ?? "");
  if (method === "GET" && path.startsWith("/api/owner-transfers/")) return ownerTransferController.detail(path.split("/").at(-1) ?? "");
  if (method === "POST" && path === "/api/owner-transfers") return ownerTransferController.create(user, body);
  if (method === "PATCH" && path.endsWith("/approve")) return ownerTransferController.approve(user, path.split("/").at(-2) ?? "", body.approved !== false);
  return undefined;
}
