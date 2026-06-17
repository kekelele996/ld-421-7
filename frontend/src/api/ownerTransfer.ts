import { API_PATHS } from "../constants/apiPaths";
import { request } from "../utils/request";
import type { OwnerTransferRecord } from "../types/equipment";

export const ownerTransferApi = {
  list: (status = "") =>
    request<OwnerTransferRecord[]>(`${API_PATHS.ownerTransfers}?status=${encodeURIComponent(status)}`),
  detail: (id: string) => request<OwnerTransferRecord>(`${API_PATHS.ownerTransfers}/${id}`),
  listByEquipment: (equipmentId: string) =>
    request<OwnerTransferRecord[]>(`${API_PATHS.ownerTransfers}/equipment/${equipmentId}`),
  create: (payload: { equipmentId: string; newOwnerId: string; reason: string }) =>
    request<OwnerTransferRecord>(API_PATHS.ownerTransfers, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  approve: (id: string, approved: boolean) =>
    request<OwnerTransferRecord>(`${API_PATHS.ownerTransfers}/${id}/approve`, {
      method: "PATCH",
      body: JSON.stringify({ approved })
    })
};
