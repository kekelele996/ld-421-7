import { Tag } from "antd";

const colorMap: Record<string, string> = {
  Available: "green",
  Approved: "green",
  Returned: "green",
  Pending: "gold",
  InUse: "blue",
  Maintenance: "orange",
  Rejected: "red",
  Lost: "red",
  Retired: "default"
};

const labelMap: Record<string, string> = {
  Available: "可用",
  Approved: "已通过",
  Returned: "已归还",
  Pending: "待审批",
  InUse: "使用中",
  Maintenance: "维护中",
  Rejected: "已拒绝",
  Lost: "已丢失",
  Retired: "已报废"
};

export function StatusBadge({ value }: { value: string }) {
  return <Tag color={colorMap[value] ?? "default"}>{labelMap[value] ?? value}</Tag>;
}
