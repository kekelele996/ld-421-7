import type { User } from "../types/interfaces.ts";
import { ownerTransferService } from "../services/ownerTransfer.service.ts";
import { auditLogMiddleware } from "../middlewares/auditLog.middleware.ts";
import { rbacMiddleware } from "../middlewares/rbac.middleware.ts";

export const ownerTransferController = {
  list(query: URLSearchParams) {
    return ownerTransferService.list(query.get("status") ?? "");
  },
  detail(id: string) {
    return ownerTransferService.detail(id);
  },
  listByEquipment(equipmentId: string) {
    return ownerTransferService.listByEquipment(equipmentId);
  },
  create(user: User, body: Record<string, unknown>) {
    const record = ownerTransferService.create(body);
    auditLogMiddleware(user, "SUBMIT_OWNER_TRANSFER", "OwnerTransferRecord", record.id);
    return record;
  },
  approve(user: User, id: string, approved: boolean) {
    rbacMiddleware(user, ["Admin", "LabManager"]);
    const record = ownerTransferService.approve(id, user.id, approved);
    auditLogMiddleware(user, approved ? "APPROVE_OWNER_TRANSFER" : "REJECT_OWNER_TRANSFER", "OwnerTransferRecord", record.id);
    return record;
  }
};
