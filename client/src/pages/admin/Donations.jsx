import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import Layout from "../../components/Layout";
import { Table, Card, Spin, Empty, Modal, Descriptions, Tag, Button, Row, Col, Input, Space, Select, Tabs } from "antd";
import { cities } from "../../Data/data";
import { EyeOutlined } from "@ant-design/icons";
import moment from "moment";
import "../../styles/AdminDonations.css";

const statusColor = (status) => {
  switch (status) {
    case "pending":
      return "orange";
    case "confirmed":
      return "blue";
    case "completed":
      return "green";
    case "cancelled":
      return "red";
    default:
      return "default";
  }
};

const Donations = () => {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredDonations, setFilteredDonations] = useState([]);
  const [selectedCity, setSelectedCity] = useState(undefined);
  const [selectedStatus, setSelectedStatus] = useState(undefined);
  const [activeTab, setActiveTab] = useState("food");

  // Fund donations
  const [fundDonations, setFundDonations] = useState([]);
  const [fundLoading, setFundLoading] = useState(false);

  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  useEffect(() => {
    fetchDonations();
  }, []);

  // Redirect non-admin users away from admin donations page
  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    applyFilter();
  }, [donations, searchQuery, selectedCity, selectedStatus]);

  // Lazy-load fund donations when switching tabs the first time
  useEffect(() => {
    if (activeTab === "fund" && fundDonations.length === 0) {
      fetchFundDonations();
    }
  }, [activeTab]);

  const fetchDonations = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/v1/admin/donations", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        const data = res.data.data || [];
        setDonations(data);
        setFilteredDonations(data);
      }
    } catch (err) {
      console.error("Failed to fetch donations", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFundDonations = async () => {
    setFundLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/v1/funds/all", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setFundDonations(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch fund donations", err);
    } finally {
      setFundLoading(false);
    }
  };

  const showDetails = (record) => {
    setSelected(record);
    setDetailVisible(true);
  };

  const applyFilter = () => {
    const q = (searchQuery || "").trim().toLowerCase();

    const filtered = donations.filter((d) => {
      const donor = (d.userId?.name || "").toLowerCase();
      const ngo = (d.ngoId?.ngoName || "").toLowerCase();
      const city = (d.pickupCity || "").toLowerCase();
      const status = (d.status || "").toLowerCase();

      const matchesQuery = !q || donor.includes(q) || ngo.includes(q) || city.includes(q);

      const matchesCity = !selectedCity || (d.pickupCity || "") === selectedCity;

      const matchesStatus = !selectedStatus || (d.status || "") === selectedStatus;

      return matchesQuery && matchesCity && matchesStatus;
    });

    setFilteredDonations(filtered);
  };

  const columns = [
    {
      title: "Donor",
      dataIndex: ["userId", "name"],
      key: "donor",
      sorter: (a, b) => (a.userId?.name || "").localeCompare(b.userId?.name || ""),
      render: (_, record) => (
        <div>
          <div className="font-semibold">{record.userId?.name || "-"}</div>
          <div className="text-xs muted">{record.userId?.email || "-"}</div>
        </div>
      ),
      width: 220,
    },
    {
      title: "NGO",
      dataIndex: ["ngoId", "ngoName"],
      key: "ngo",
      sorter: (a, b) => (a.ngoId?.ngoName || "").localeCompare(b.ngoId?.ngoName || ""),
      render: (_, record) => (
        <div>
          <div className="font-semibold">{record.ngoId?.ngoName || "-"}</div>
          <div className="text-xs muted">{record.ngoId?.city || "-"}</div>
        </div>
      ),
      width: 220,
    },
    {
      title: "Meals",
      key: "meals",
      render: (_, record) => {
        const veg = record.vegMemberCount || 0;
        const nonveg = record.nonvegMemberCount || 0;
        return `${veg + nonveg} (${veg} veg / ${nonveg} non-veg)`;
      },
      width: 160,
    },
    {
      title: "Pickup",
      key: "pickup",
      sorter: (a, b) => (a.pickupCity || "").localeCompare(b.pickupCity || ""),
      render: (_, record) => (
        <div>
          <div>{record.pickupAddress}</div>
          <div className="text-xs muted">
            {record.pickupCity} • {record.pickupPincode}
          </div>
          <div className="text-xs muted">
            {record.pickupDate ? moment(record.pickupDate).format("DD MMM YYYY") : "-"} @ {record.pickupTime || "-"}
          </div>
        </div>
      ),
      width: 300,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => <Tag color={statusColor(status)}>{status}</Tag>,
      width: 120,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Button icon={<EyeOutlined />} onClick={() => showDetails(record)}>
          View
        </Button>
      ),
      width: 120,
    },
  ];

  const fundColumns = [
    {
      title: "User",
      dataIndex: ["userId", "name"],
      key: "user",
      sorter: (a, b) => (a.userId?.name || "").localeCompare(b.userId?.name || ""),
      render: (_, record) => (
        <div>
          <div className="font-semibold">{record.userId?.name || "-"}</div>
          <div className="text-xs muted">{record.userId?.email || "-"}</div>
        </div>
      ),
      width: 220,
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      render: (val) => `₹ ${Number(val || 0).toFixed(2)}`,
      sorter: (a, b) => (a.amount || 0) - (b.amount || 0),
      width: 140,
    },
    {
      title: "Admin Share",
      dataIndex: "adminShare",
      key: "adminShare",
      render: (val) => `₹ ${Number(val || 0).toFixed(2)}`,
      sorter: (a, b) => (a.adminShare || 0) - (b.adminShare || 0),
      width: 160,
    },
    {
      title: "Payment Type",
      dataIndex: "paymentType",
      key: "paymentType",
      width: 140,
    },
    {
      title: "Transaction ID",
      dataIndex: "transactionId",
      key: "transactionId",
      ellipsis: true,
    },
    {
      title: "Date & Time",
      key: "datetime",
      render: (_, record) => (
        <div>
          <div>{record.createdAt ? moment(record.createdAt).format("DD MMM YYYY") : "-"}</div>
          <div className="text-xs muted">{record.createdAt ? moment(record.createdAt).format("hh:mm A") : "-"}</div>
        </div>
      ),
      sorter: (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
      defaultSortOrder: "descend",
      width: 180,
    },
  ];

  const DetailModal = () => (
    <Modal
      title="Donation Details"
      open={detailVisible}
      onCancel={() => setDetailVisible(false)}
      footer={null}
      width={800}
    >
      {selected ? (
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="Donor">
            <div className="font-semibold">{selected.userId?.name}</div>
            <div className="text-xs muted">{selected.userId?.email}</div>
          </Descriptions.Item>

          <Descriptions.Item label="NGO">
            <div className="font-semibold">{selected.ngoId?.ngoName}</div>
            <div className="text-xs muted">{selected.ngoId?.email} • {selected.ngoId?.phone}</div>
          </Descriptions.Item>

          <Descriptions.Item label="Meals">
            {(selected.vegMemberCount || 0) + (selected.nonvegMemberCount || 0)} meals ({selected.vegMemberCount || 0} veg / {selected.nonvegMemberCount || 0} non-veg)
          </Descriptions.Item>

          <Descriptions.Item label="Pickup">
            {selected.pickupAddress}, {selected.pickupCity} - {selected.pickupPincode}
            <div className="mt-6">{selected.pickupDate ? moment(selected.pickupDate).format("DD MMM YYYY") : '-'} @ {selected.pickupTime || '-'}</div>
          </Descriptions.Item>

          <Descriptions.Item label="Contact">
            {selected.contactPhone} • {selected.contactEmail}
          </Descriptions.Item>

          <Descriptions.Item label="Status & Timeline">
            <div className="mb-8">
              <Tag color={statusColor(selected.status)}>{selected.status}</Tag>
            </div>
            <div className="text-sm">
              <div><strong>Created:</strong> {moment(selected.createdAt).format("DD MMM YYYY, hh:mm A")}</div>
              {selected.updatedAt && <div><strong>Updated:</strong> {moment(selected.updatedAt).format("DD MMM YYYY, hh:mm A")}</div>}
              {selected.cancellationReason && <div className="mt-8"><strong>Cancellation Reason:</strong> {selected.cancellationReason}</div>}
              {selected.specialInstructions && <div className="mt-8"><strong>Instructions:</strong> {selected.specialInstructions}</div>}
            </div>
          </Descriptions.Item>
        </Descriptions>
      ) : (
        <div className="empty-center-40">
          <Spin />
        </div>
      )}
    </Modal>
  );

  return (
    <Layout>
      <div className="admin-donations">
        <h1 className="admin-donations-title">All Donations</h1>
        <p className="admin-donations-subtitle">List of all donations on the platform. Use this page to view donation details and track status.</p>

        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key)}
          items={[
            { key: "food", label: "Food Donations" },
            { key: "fund", label: "Fund Donations" },
          ]}
        />

        {activeTab === "food" && (
          <>
            <Card className="filters-card">
              <Row gutter={[12, 12]} align="middle">
                <Col xs={24} md={10}>
                  <Input.Search
                    placeholder="Search by donor, NGO or city"
                    enterButton
                    allowClear
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onSearch={(value) => setSearchQuery(value)}
                  />
                </Col>

                <Col xs={12} md={6}>
                  <Select
                    placeholder="Filter by city"
                    allowClear
                    value={selectedCity}
                    onChange={(value) => setSelectedCity(value)}
                    className="w-100"
                  >
                    {cities.map((c) => (
                      <Select.Option key={c} value={c}>
                        {c}
                      </Select.Option>
                    ))}
                  </Select>
                </Col>

                <Col xs={12} md={4}>
                  <Select
                    placeholder="Filter by status"
                    allowClear
                    value={selectedStatus}
                    onChange={(value) => setSelectedStatus(value)}
                    className="w-100"
                  >
                    <Select.Option value="pending">pending</Select.Option>
                    <Select.Option value="confirmed">confirmed</Select.Option>
                    <Select.Option value="completed">completed</Select.Option>
                    <Select.Option value="cancelled">cancelled</Select.Option>
                  </Select>
                </Col>

                <Col xs={24} md={4} className="text-right">
                  <Space>
                    <Button
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCity(undefined);
                        setSelectedStatus(undefined);
                        setFilteredDonations(donations);
                      }}
                    >
                      Reset
                    </Button>
                    <Button onClick={() => fetchDonations()}>Refresh</Button>
                  </Space>
                </Col>
              </Row>
            </Card>

            <Card>
              {loading ? (
                <div className="center-60"><Spin size="large" /></div>
              ) : donations.length > 0 ? (
                <Table
                  columns={columns}
                  dataSource={filteredDonations.map(d => ({ ...d, key: d._id }))}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 1000 }}
                />
              ) : (
                <Empty description="No donations found" />
              )}
            </Card>
            <DetailModal />
          </>
        )}

        {activeTab === "fund" && (
          <Card>
            {fundLoading ? (
              <div className="center-60"><Spin size="large" /></div>
            ) : fundDonations.length > 0 ? (
              <>
                <div className="text-right mb-12">
                  <Button onClick={() => fetchFundDonations()}>Refresh</Button>
                </div>
                <Table
                  columns={fundColumns}
                  dataSource={fundDonations.map((d) => ({ ...d, key: d._id }))}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 900 }}
                />
              </>
            ) : (
              <Empty description="No fund donations found" />
            )}
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Donations;
