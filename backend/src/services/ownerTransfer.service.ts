import { ownerTransferRecords, equipment, users } from "../database/seeds/seed.ts";
import { TransferStatus } from "../types/enums.ts";
import type { OwnerTransferRecord } from "../types/interfaces.ts";
import { ApiError } from "../utils/response.ts";

export const ownerTransferService = {
  list(status = "") {
    const records = status ? ownerTransferRecords.filter((record) => record.status === status) : [...ownerTransferRecords];
    return records.map((record) => ({
      ...record,
      equipment: equipment.find((item) => item.id === record.equipmentId),
      previousOwner: users.find((user) => user.id === record.previousOwnerId),
      newOwner: users.find((user) => user.id === record.newOwnerId),
      approver: record.approverId ? users.find((user) => user.id === record.approverId) : undefined
    }));
  },
  detail(id: string) {
    const record = ownerTransferRecords.find((item) => item.id === id);
    if (!record) throw new ApiError(404, "TRANSFER_NOT_FOUND", "交接记录不存在");
    return {
      ...record,
      equipment: equipment.find((item) => item.id === record.equipmentId),
      previousOwner: users.find((user) => user.id === record.previousOwnerId),
      newOwner: users.find((user) => user.id === record.newOwnerId),
      approver: record.approverId ? users.find((user) => user.id === record.approverId) : undefined
    };
  },
  listByEquipment(equipmentId: string) {
    const records = ownerTransferRecords
      .filter((record) => record.equipmentId === equipmentId && record.status === TransferStatus.Approved)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return records.map((record) => ({
      ...record,
      previousOwner: users.find((user) => user.id === record.previousOwnerId),
      newOwner: users.find((user) => user.id === record.newOwnerId),
      approver: record.approverId ? users.find((user) => user.id === record.approverId) : undefined
    }));
  },
  create(input: Partial<OwnerTransferRecord>) {
    if (!input.equipmentId) throw new ApiError(400, "EQUIPMENT_REQUIRED", "必须选择设备");
    if (!input.newOwnerId) throw new ApiError(400, "NEW_OWNER_REQUIRED", "必须选择新责任人");
    if (!input.reason || input.reason.trim() === "") throw new ApiError(400, "REASON_REQUIRED", "必须填写交接原因");

    const item = equipment.find((entry) => entry.id === input.equipmentId);
    if (!item) throw new ApiError(404, "EQUIPMENT_NOT_FOUND", "设备不存在");

    const newOwner = users.find((user) => user.id === input.newOwnerId);
    if (!newOwner) throw new ApiError(404, "USER_NOT_FOUND", "新责任人不存在");

    if (item.ownerId === input.newOwnerId) {
      throw new ApiError(400, "SAME_OWNER", "新责任人与当前责任人相同");
    }

    const pendingTransfer = ownerTransferRecords.find(
      (record) => record.equipmentId === input.equipmentId && record.status === TransferStatus.Pending
    );
    if (pendingTransfer) {
      throw new ApiError(400, "PENDING_TRANSFER_EXISTS", "该设备存在待审批的交接申请");
    }

    const record: OwnerTransferRecord = {
      id: `ot-${Date.now()}`,
      equipmentId: input.equipmentId,
      previousOwnerId: item.ownerId,
      newOwnerId: input.newOwnerId,
      reason: input.reason,
      status: TransferStatus.Pending,
      createdAt: new Date().toISOString()
    };
    ownerTransferRecords.unshift(record);
    return this.detail(record.id);
  },
  approve(id: string, approverId: string, approved = true) {
    const record = ownerTransferRecords.find((item) => item.id === id);
    if (!record) throw new ApiError(404, "TRANSFER_NOT_FOUND", "交接记录不存在");
    if (record.status !== TransferStatus.Pending) {
      throw new ApiError(400, "INVALID_STATUS", "该交接申请已处理，无需重复审批");
    }

    record.status = approved ? TransferStatus.Approved : TransferStatus.Rejected;
    record.approverId = approverId;
    record.approvedAt = new Date().toISOString();

    if (approved) {
      const item = equipment.find((entry) => entry.id === record.equipmentId);
      if (item) {
        item.ownerId = record.newOwnerId;
      }
    }

    return this.detail(id);
  }
};
