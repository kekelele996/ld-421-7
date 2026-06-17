import { API_PATHS } from "../constants/apiPaths";
import { request } from "../utils/request";
import type { Equipment } from "../types/equipment";

export const equipmentApi = {
  list: (search = "", categoryId = "") =>
    request<Equipment[]>(
      `${API_PATHS.equipment}?search=${encodeURIComponent(search)}&categoryId=${encodeURIComponent(categoryId)}`
    ),
  create: (payload: Partial<Equipment>) =>
    request<Equipment>(API_PATHS.equipment, { method: "POST", body: JSON.stringify(payload) }),
  detail: (id: string) => request<Equipment>(`${API_PATHS.equipment}/${id}`)
};
