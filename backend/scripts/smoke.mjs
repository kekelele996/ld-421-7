import { strict as assert } from "node:assert";
import { dashboardService } from "../src/services/dashboard.service.ts";
import { equipmentRoutes } from "../src/routes/equipment.routes.ts";
import { borrowRoutes } from "../src/routes/borrow.routes.ts";
import { reservationRoutes } from "../src/routes/reservation.routes.ts";
import { maintenanceRoutes } from "../src/routes/maintenance.routes.ts";
import { categoryRoutes } from "../src/routes/category.routes.ts";
import { ownerTransferRoutes } from "../src/routes/ownerTransfer.routes.ts";
import { auditLogs } from "../src/database/seeds/seed.ts";

const manager = { id: "u-manager", name: "实验室经理 林", role: "LabManager" };
const admin = { id: "u-admin", name: "管理员 高", role: "Admin" };
const query = new URLSearchParams();

const dashboard = dashboardService.summary();
assert.equal(dashboard.stats.totalEquipment >= 3, true);

const categories = categoryRoutes("GET", "/api/categories");
assert.equal(Array.isArray(categories), true);

const equipment = equipmentRoutes("GET", "/api/equipment", query, manager, {});
assert.equal(equipment.length >= 3, true);
assert.equal(equipment[0].owner !== undefined, true, "equipment should have owner info");

const newEquipment = equipmentRoutes("POST", "/api/equipment", query, manager, {
  name: "烟雾测试设备",
  equipmentNo: "LAB-SMOKE-001",
  purchasePrice: 1000
});
assert.equal(newEquipment.name, "烟雾测试设备");

const borrow = borrowRoutes("POST", "/api/borrow", query, manager, {
  equipmentId: equipment[0].id,
  purpose: "smoke borrow"
});
assert.equal(borrow.status, "Pending");

const approvedBorrow = borrowRoutes("PATCH", `/api/borrow/${borrow.id}/approve`, query, manager, { approved: true });
assert.equal(approvedBorrow.status, "Approved");

const returnedBorrow = borrowRoutes("PATCH", `/api/borrow/${borrow.id}/return`, query, manager, { condition: "Good" });
assert.equal(returnedBorrow.status, "Returned");

const reservation = reservationRoutes("POST", "/api/reservations", query, manager, {
  equipmentId: equipment[0].id,
  startsAt: "2026-06-16T09:00:00+08:00",
  endsAt: "2026-06-16T11:00:00+08:00"
});
assert.equal(reservation.status, "Pending");

const maintenance = maintenanceRoutes("POST", "/api/maintenance", query, manager, {
  equipmentId: equipment[0].id,
  type: "Cleaning",
  content: "smoke maintenance"
});
assert.equal(maintenance.result, "Pass");

const equipmentDetail = equipmentRoutes("GET", `/api/equipment/${equipment[0].id}`, query, manager, {});
assert.equal(equipmentDetail.ownerTransferHistory !== undefined, true, "equipment detail should have ownerTransferHistory");

const transferListBefore = ownerTransferRoutes("GET", "/api/owner-transfers", query, manager, {});
assert.equal(transferListBefore.length >= 3, true, "should have seed transfer records");

const newTransfer = ownerTransferRoutes("POST", "/api/owner-transfers", query, manager, {
  equipmentId: equipment[0].id,
  newOwnerId: "u-researcher",
  reason: "smoke test transfer: 设备分配给课题组使用"
});
assert.equal(newTransfer.status, "Pending", "new transfer should be Pending");
assert.equal(newTransfer.equipmentId, equipment[0].id);
assert.equal(newTransfer.newOwnerId, "u-researcher");
assert.equal(newTransfer.previousOwner !== undefined, true, "transfer should have previousOwner info");
assert.equal(newTransfer.newOwner !== undefined, true, "transfer should have newOwner info");

const pendingList = ownerTransferRoutes("GET", "/api/owner-transfers", new URLSearchParams("status=Pending"), manager, {});
assert.equal(pendingList.length >= 1, true, "should have pending transfers");

const approvedTransfer = ownerTransferRoutes("PATCH", `/api/owner-transfers/${newTransfer.id}/approve`, query, admin, { approved: true });
assert.equal(approvedTransfer.status, "Approved", "transfer should be Approved after approval");
assert.equal(approvedTransfer.approverId, "u-admin", "should have approver id");

const equipmentAfterTransfer = equipmentRoutes("GET", `/api/equipment/${equipment[0].id}`, query, manager, {});
assert.equal(equipmentAfterTransfer.ownerId, "u-researcher", "equipment owner should be updated after transfer approval");

const transferHistory = ownerTransferRoutes("GET", `/api/owner-transfers/equipment/${equipment[0].id}`, query, manager, {});
assert.equal(Array.isArray(transferHistory), true, "transfer history by equipment should be array");

const transferDetail = ownerTransferRoutes("GET", `/api/owner-transfers/${newTransfer.id}`, query, manager, {});
assert.equal(transferDetail.id, newTransfer.id, "transfer detail should match");

assert.equal(auditLogs.length >= 8, true, "audit logs should include transfer operations");

console.log("ld-421 backend route smoke passed (including owner transfer)");
