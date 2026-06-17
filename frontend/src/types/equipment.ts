import type { AssetStatus, TransferStatus, UserRole } from "./enums";

export type User = {
  id: string;
  name: string;
  role: UserRole;
};

export type Equipment = {
  id: string;
  name: string;
  equipmentNo: string;
  categoryId: string;
  brandModel: string;
  serialNumber: string;
  purchaseDate: string;
  purchasePrice: number;
  location: string;
  status: AssetStatus;
  ownerId: string;
  supplier: string;
  warrantyExpiresAt: string;
  imageUrl: string;
  owner?: User;
  category?: EquipmentCategory;
  ownerTransferHistory?: OwnerTransferRecord[];
  borrowHistory?: unknown[];
  maintenanceHistory?: unknown[];
  reservationCalendar?: unknown[];
};

export type EquipmentCategory = {
  id: string;
  name: string;
  parentId?: string;
  description: string;
  icon: string;
};

export type OwnerTransferRecord = {
  id: string;
  equipmentId: string;
  previousOwnerId: string;
  newOwnerId: string;
  reason: string;
  status: TransferStatus;
  createdAt: string;
  approvedAt?: string;
  approverId?: string;
  equipment?: Equipment;
  previousOwner?: User;
  newOwner?: User;
  approver?: User;
};
