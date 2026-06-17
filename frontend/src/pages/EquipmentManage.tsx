import { useState, useEffect, useCallback } from "react";
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Tag,
  Modal,
  Form,
  Select,
  Drawer,
  Descriptions,
  Tabs,
  Timeline,
  Avatar,
  Divider,
  Row,
  Col,
  Statistic,
  App,
  Tooltip,
  Typography,
  Steps,
  Spin,
  Alert as AntdAlert
} from "antd";
import {
  SearchOutlined,
  PlusOutlined,
  EyeOutlined,
  SwapOutlined,
  CheckOutlined,
  CloseOutlined,
  UserOutlined,
  ClockCircleOutlined,
  FileTextOutlined
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { equipmentApi } from "../api/equipment";
import { ownerTransferApi } from "../api/ownerTransfer";
import type { Equipment, OwnerTransferRecord, User } from "../types/equipment";
import { StatusBadge } from "../components/common/StatusBadge";
import { EmptyState } from "../components/common/EmptyState";

const { Title, Text } = Typography;
const { TextArea } = Input;

const userList: User[] = [
  { id: "u-admin", name: "管理员 高", role: "Admin" },
  { id: "u-manager", name: "实验室经理 林", role: "LabManager" },
  { id: "u-researcher", name: "研究员 周", role: "Researcher" },
  { id: "u-student", name: "学生 陈", role: "Student" }
];

const roleMap: Record<string, string> = {
  Admin: "管理员",
  LabManager: "实验室经理",
  Researcher: "研究员",
  Student: "学生"
};

function formatDateTime(iso: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function EquipmentManage() {
  const { message, modal } = App.useApp();

  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [activeTab, setActiveTab] = useState("equipment");

  const [detailVisible, setDetailVisible] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [currentDetail, setCurrentDetail] = useState<Equipment | null>(null);

  const [transferFormVisible, setTransferFormVisible] = useState(false);
  const [transferForm] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [transferTarget, setTransferTarget] = useState<Equipment | null>(null);

  const [pendingTransfers, setPendingTransfers] = useState<OwnerTransferRecord[]>([]);
  const [allTransfers, setAllTransfers] = useState<OwnerTransferRecord[]>([]);
  const [transfersLoading, setTransfersLoading] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const loadEquipmentList = useCallback(async () => {
    setLoading(true);
    try {
      const data = await equipmentApi.list(searchText);
      setEquipmentList(data);
    } catch (e) {
      message.error((e as Error).message || "加载设备列表失败");
    } finally {
      setLoading(false);
    }
  }, [searchText, message]);

  useEffect(() => {
    loadEquipmentList();
  }, [loadEquipmentList]);

  const loadTransfers = useCallback(async () => {
    setTransfersLoading(true);
    try {
      const [all, pending] = await Promise.all([
        ownerTransferApi.list(""),
        ownerTransferApi.list("Pending")
      ]);
      setAllTransfers(all);
      setPendingTransfers(pending);
    } catch (e) {
      message.error((e as Error).message || "加载交接记录失败");
    } finally {
      setTransfersLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (activeTab === "transfers" || activeTab === "approvals") {
      loadTransfers();
    }
  }, [activeTab, loadTransfers]);

  const openDetail = async (id: string) => {
    setDetailVisible(true);
    setDetailLoading(true);
    try {
      const data = await equipmentApi.detail(id);
      setCurrentDetail(data);
    } catch (e) {
      message.error((e as Error).message || "加载设备详情失败");
    } finally {
      setDetailLoading(false);
    }
  };

  const openTransferForm = (equipment: Equipment) => {
    setTransferTarget(equipment);
    transferForm.setFieldsValue({
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      currentOwner: equipment.owner?.name || "-",
      newOwnerId: undefined,
      reason: undefined
    });
    setTransferFormVisible(true);
  };

  const handleSubmitTransfer = async () => {
    try {
      const values = await transferForm.validateFields();
      setSubmitting(true);
      await ownerTransferApi.create({
        equipmentId: values.equipmentId,
        newOwnerId: values.newOwnerId,
        reason: values.reason
      });
      message.success("交接申请已提交，等待审批");
      setTransferFormVisible(false);
      transferForm.resetFields();
      loadEquipmentList();
      if (activeTab === "approvals" || activeTab === "transfers") loadTransfers();
    } catch (e) {
      if ((e as Error).message?.includes("validateFields")) return;
      message.error((e as Error).message || "提交交接申请失败");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = (record: OwnerTransferRecord, approved: boolean) => {
    const title = approved ? "通过交接申请" : "拒绝交接申请";
    const content = approved
      ? `确认将「${record.equipment?.name || record.equipmentId}」的责任人从「${record.previousOwner?.name || record.previousOwnerId}」变更为「${record.newOwner?.name || record.newOwnerId}」？`
      : "确认拒绝该交接申请？";
    modal.confirm({
      title,
      content,
      okText: approved ? "确认通过" : "确认拒绝",
      okButtonProps: { danger: !approved, type: approved ? "primary" : "default" },
      cancelText: "取消",
      onOk: async () => {
        setApprovingId(record.id);
        try {
          await ownerTransferApi.approve(record.id, approved);
          message.success(approved ? "已通过交接申请" : "已拒绝交接申请");
          loadTransfers();
          loadEquipmentList();
        } catch (e) {
          message.error((e as Error).message || "操作失败");
        } finally {
          setApprovingId(null);
        }
      }
    });
  };

  const equipmentColumns: ColumnsType<Equipment> = [
    {
      title: "设备信息",
      dataIndex: "name",
      key: "name",
      render: (_, record) => (
        <Space>
          <Avatar shape="square" size={48} src={record.imageUrl} icon={<FileTextOutlined />} />
          <div>
            <div style={{ fontWeight: 600 }}>{record.name}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>{record.equipmentNo}</Text>
          </div>
        </Space>
      )
    },
    {
      title: "分类",
      dataIndex: ["category", "name"],
      key: "category",
      render: (v) => v || "-"
    },
    {
      title: "品牌型号",
      dataIndex: "brandModel",
      key: "brandModel"
    },
    {
      title: "存放位置",
      dataIndex: "location",
      key: "location"
    },
    {
      title: "责任人",
      dataIndex: ["owner", "name"],
      key: "owner",
      render: (v, record) => (
        <Space>
          <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: "#1677ff" }} />
          <span>{v || record.ownerId || "-"}</span>
        </Space>
      )
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      render: (v) => <StatusBadge value={v} />
    },
    {
      title: "操作",
      key: "action",
      width: 220,
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(record.id)}>
            详情
          </Button>
          <Button type="link" size="small" icon={<SwapOutlined />} onClick={() => openTransferForm(record)}>
            责任人交接
          </Button>
        </Space>
      )
    }
  ];

  const approvalColumns: ColumnsType<OwnerTransferRecord> = [
    {
      title: "设备",
      dataIndex: ["equipment", "name"],
      key: "equipment",
      render: (v, r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{v || r.equipmentId}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>{r.equipment?.equipmentNo || ""}</Text>
        </div>
      )
    },
    {
      title: "原责任人",
      dataIndex: ["previousOwner", "name"],
      key: "previousOwner",
      render: (v, r) => (
        <Space>
          <Avatar size="small" icon={<UserOutlined />} />
          <div>
            <div>{v || r.previousOwnerId}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.previousOwner?.role ? roleMap[r.previousOwner.role] : ""}
            </Text>
          </div>
        </Space>
      )
    },
    {
      title: "新责任人",
      dataIndex: ["newOwner", "name"],
      key: "newOwner",
      render: (v, r) => (
        <Space>
          <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: "#52c41a" }} />
          <div>
            <div>{v || r.newOwnerId}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.newOwner?.role ? roleMap[r.newOwner.role] : ""}
            </Text>
          </div>
        </Space>
      )
    },
    {
      title: "交接原因",
      dataIndex: "reason",
      key: "reason",
      ellipsis: true,
      width: 200,
      render: (v) => <Tooltip title={v}>{v}</Tooltip>
    },
    {
      title: "申请时间",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (v) => formatDateTime(v)
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      render: (v) => <StatusBadge value={v} />
    },
    {
      title: "操作",
      key: "action",
      width: 160,
      render: (_, record) => {
        if (record.status !== "Pending") return <Text type="secondary">-</Text>;
        return (
          <Space size="small">
            <Button
              type="primary"
              size="small"
              icon={<CheckOutlined />}
              loading={approvingId === record.id}
              onClick={() => handleApprove(record, true)}
            >
              通过
            </Button>
            <Button
              size="small"
              danger
              icon={<CloseOutlined />}
              loading={approvingId === record.id}
              onClick={() => handleApprove(record, false)}
            >
              拒绝
            </Button>
          </Space>
        );
      }
    }
  ];

  const allTransferColumns: ColumnsType<OwnerTransferRecord> = [
    ...approvalColumns.slice(0, 5),
    {
      title: "审批人",
      dataIndex: ["approver", "name"],
      key: "approver",
      render: (v) => v || "-"
    },
    {
      title: "审批时间",
      dataIndex: "approvedAt",
      key: "approvedAt",
      render: (v) => formatDateTime(v || "")
    },
    approvalColumns[5],
    {
      title: "操作",
      key: "action",
      render: () => null
    }
  ];

  const renderOwnerTransferTimeline = (history: OwnerTransferRecord[] = []) => {
    if (!history.length) {
      return <EmptyState description="暂无责任人变更记录" />;
    }
    return (
      <Timeline
        mode="left"
        items={history.map((record, index) => {
          const isLast = index === history.length - 1;
          return {
            color: isLast ? "green" : "blue",
            dot: <Avatar size={32} icon={<UserOutlined />} style={{ backgroundColor: isLast ? "#52c41a" : "#1677ff" }} />,
            children: (
              <Card size="small" style={{ marginBottom: 16 }}>
                <Row gutter={16}>
                  <Col span={12}>
                    <Steps
                      size="small"
                      current={1}
                      items={[
                        {
                          title: (
                            <Space>
                              <Avatar size="small" />
                              <span>{record.previousOwner?.name || record.previousOwnerId}</span>
                            </Space>
                          ),
                          description: "原责任人"
                        },
                        {
                          title: (
                            <Space>
                              <Avatar size="small" style={{ backgroundColor: "#52c41a" }} />
                              <span>{record.newOwner?.name || record.newOwnerId}</span>
                            </Space>
                          ),
                          description: "新责任人"
                        }
                      ]}
                    />
                  </Col>
                  <Col span={12}>
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="交接原因">{record.reason}</Descriptions.Item>
                      <Descriptions.Item label="审批人">
                        {record.approver?.name || "-"}
                      </Descriptions.Item>
                      <Descriptions.Item label="生效时间">
                        <Space>
                          <ClockCircleOutlined style={{ color: "#52c41a" }} />
                          {formatDateTime(record.approvedAt || record.createdAt)}
                        </Space>
                      </Descriptions.Item>
                    </Descriptions>
                  </Col>
                </Row>
              </Card>
            )
          };
        })}
      />
    );
  };

  return (
    <div style={{ padding: 24 }}>
      <Card
        bordered={false}
        title={
          <Space>
            <Title level={4} style={{ margin: 0 }}>设备管理</Title>
          </Space>
        }
        extra={
          <Space>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索设备名称/编号/型号..."
              style={{ width: 320 }}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={loadEquipmentList}
            />
            {activeTab === "equipment" && (
              <Button type="primary" icon={<PlusOutlined />}>
                新增设备
              </Button>
            )}
          </Space>
        }
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: "equipment",
              label: (
                <Space>
                  <FileTextOutlined />
                  设备列表
                  <Tag color="blue">{equipmentList.length}</Tag>
                </Space>
              ),
              children: (
                <Table<Equipment>
                  rowKey="id"
                  columns={equipmentColumns}
                  dataSource={equipmentList}
                  loading={loading}
                  pagination={{ pageSize: 10, showSizeChanger: false }}
                  locale={{ emptyText: <EmptyState description="暂无设备数据" /> }}
                />
              )
            },
            {
              key: "approvals",
              label: (
                <Space>
                  <ClockCircleOutlined />
                  待审批
                  {pendingTransfers.length > 0 && <Tag color="red">{pendingTransfers.length}</Tag>}
                </Space>
              ),
              children: (
                <Table<OwnerTransferRecord>
                  rowKey="id"
                  columns={approvalColumns}
                  dataSource={pendingTransfers}
                  loading={transfersLoading}
                  pagination={{ pageSize: 10 }}
                  locale={{ emptyText: <EmptyState description="暂无待审批的交接申请" /> }}
                />
              )
            },
            {
              key: "transfers",
              label: (
                <Space>
                  <SwapOutlined />
                  交接历史
                  <Tag color="default">{allTransfers.length}</Tag>
                </Space>
              ),
              children: (
                <Table<OwnerTransferRecord>
                  rowKey="id"
                  columns={allTransferColumns}
                  dataSource={allTransfers}
                  loading={transfersLoading}
                  pagination={{ pageSize: 10 }}
                  locale={{ emptyText: <EmptyState description="暂无交接记录" /> }}
                />
              )
            }
          ]}
        />
      </Card>

      <Drawer
        title={
          <Space>
            <FileTextOutlined />
            <span>设备详情</span>
          </Space>
        }
        width={900}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
        extra={
          currentDetail && (
            <Button type="primary" icon={<SwapOutlined />} onClick={() => {
              setDetailVisible(false);
              openTransferForm(currentDetail);
            }}>
              责任人交接
            </Button>
          )
        }
      >
        <Spin spinning={detailLoading}>
          {currentDetail && (
            <>
              <Row gutter={24}>
                <Col span={8}>
                  <Card
                    hoverable
                    style={{ marginBottom: 16 }}
                    cover={
                      <div style={{ height: 200, background: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {currentDetail.imageUrl ? (
                          <img
                            alt={currentDetail.name}
                            src={currentDetail.imageUrl}
                            style={{ maxHeight: 200, maxWidth: "100%", objectFit: "contain" }}
                          />
                        ) : (
                          <FileTextOutlined style={{ fontSize: 64, color: "#ccc" }} />
                        )}
                      </div>
                    }
                  >
                    <Card.Meta
                      title={<Title level={5} style={{ margin: 0 }}>{currentDetail.name}</Title>}
                      description={
                        <Space direction="vertical" size={4} style={{ marginTop: 8 }}>
                          <Text type="secondary">编号：{currentDetail.equipmentNo}</Text>
                          <StatusBadge value={currentDetail.status} />
                        </Space>
                      }
                    />
                  </Card>
                  <Row gutter={8}>
                    <Col span={12}>
                      <Card size="small">
                        <Statistic
                          title="购置价格"
                          prefix="¥"
                          value={currentDetail.purchasePrice}
                          precision={2}
                          valueStyle={{ fontSize: 16 }}
                        />
                      </Card>
                    </Col>
                    <Col span={12}>
                      <Card size="small">
                        <Statistic
                          title="保修到期"
                          value={currentDetail.warrantyExpiresAt}
                          valueStyle={{ fontSize: 14 }}
                        />
                      </Card>
                    </Col>
                  </Row>
                </Col>
                <Col span={16}>
                  <Card title="基本信息" size="small" style={{ marginBottom: 16 }}>
                    <Descriptions column={2} size="small">
                      <Descriptions.Item label="设备分类">
                        {currentDetail.category?.name || "-"}
                      </Descriptions.Item>
                      <Descriptions.Item label="品牌型号">{currentDetail.brandModel}</Descriptions.Item>
                      <Descriptions.Item label="序列号">{currentDetail.serialNumber}</Descriptions.Item>
                      <Descriptions.Item label="购置日期">{currentDetail.purchaseDate}</Descriptions.Item>
                      <Descriptions.Item label="存放位置">{currentDetail.location}</Descriptions.Item>
                      <Descriptions.Item label="供应商">{currentDetail.supplier}</Descriptions.Item>
                    </Descriptions>
                  </Card>
                  <Card
                    title={
                      <Space>
                        <UserOutlined />
                        <span>当前责任人</span>
                      </Space>
                    }
                    size="small"
                    style={{ marginBottom: 16 }}
                    extra={
                      <Tag color="blue">{currentDetail.owner?.role ? roleMap[currentDetail.owner.role] : ""}</Tag>
                    }
                  >
                    <Space size={16}>
                      <Avatar size={56} icon={<UserOutlined />} style={{ backgroundColor: "#1677ff" }} />
                      <div>
                        <Title level={5} style={{ margin: 0 }}>{currentDetail.owner?.name || currentDetail.ownerId}</Title>
                        <Text type="secondary">自设备入库起负责</Text>
                      </div>
                    </Space>
                  </Card>
                </Col>
              </Row>

              <Divider />

              <Card
                title={
                  <Space>
                    <SwapOutlined />
                    <span>历任负责人流转</span>
                    <Tag color="default">{currentDetail.ownerTransferHistory?.length || 0} 次变更</Tag>
                  </Space>
                }
                size="small"
              >
                {renderOwnerTransferTimeline(currentDetail.ownerTransferHistory)}
              </Card>
            </>
          )}
        </Spin>
      </Drawer>

      <Modal
        title={
          <Space>
            <SwapOutlined />
            <span>责任人交接申请</span>
          </Space>
        }
        open={transferFormVisible}
        onCancel={() => {
          setTransferFormVisible(false);
          transferForm.resetFields();
        }}
        onOk={handleSubmitTransfer}
        confirmLoading={submitting}
        okText="提交申请"
        cancelText="取消"
        width={560}
      >
        <Form form={transferForm} layout="vertical">
          <Form.Item name="equipmentId" hidden>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="设备名称">
                <Form.Item name="equipmentName" noStyle>
                  <Input disabled />
                </Form.Item>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="当前责任人">
                <Form.Item name="currentOwner" noStyle>
                  <Input disabled prefix={<UserOutlined />} />
                </Form.Item>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="newOwnerId"
            label="新责任人"
            rules={[{ required: true, message: "请选择新责任人" }]}
          >
            <Select
              placeholder="请选择新的责任人"
              options={userList
                .filter((u) => transferTarget && u.id !== transferTarget.ownerId)
                .map((u) => ({
                  value: u.id,
                  label: (
                    <Space>
                      <Avatar size="small" icon={<UserOutlined />} />
                      <span>{u.name}</span>
                      <Tag color="default">{roleMap[u.role]}</Tag>
                    </Space>
                  )
                }))}
              />
            </Select>
          </Form.Item>
          <Form.Item
            name="reason"
            label="交接原因"
            rules={[
              { required: true, message: "请填写交接原因" },
              { min: 5, message: "交接原因至少5个字" }
            ]}
          >
            <TextArea
              rows={4}
              placeholder="请详细说明交接原因，例如：人员调动、设备分配调整、离职交接等..."
              showCount
              maxLength={200}
            />
          </Form.Item>
          <AntdAlert
            type="info"
            showIcon
            message="提交后将由管理员或实验室经理审批，审批通过后责任人自动变更"
          />
        </Form>
      </Modal>
    </div>
  );
}
