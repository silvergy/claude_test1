import { useState, useEffect } from 'react';
import { Table, Tag, Select, Space, Typography, Modal, Input, message, Button, Descriptions } from 'antd';
import { certificates } from '../api';
import dayjs from 'dayjs';

const statusMap: Record<string, { color: string; text: string }> = {
  valid: { color: 'green', text: '有效' },
  expired: { color: 'red', text: '已过期' },
  revoked: { color: 'default', text: '已注销' },
};

export default function CertificateList() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [detailModal, setDetailModal] = useState(false);
  const [currentCert, setCurrentCert] = useState<any>(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await certificates.list({ status: statusFilter });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const handleRevoke = async (id: number) => {
    try {
      await certificates.revoke(id, '管理员注销');
      message.success('已注销');
      fetch();
    } catch (err: any) {
      message.error(err.response?.data?.message || '操作失败');
    }
  };

  const columns = [
    { title: '证书编号', dataIndex: 'certNo', key: 'certNo' },
    { title: '证件类型', dataIndex: ['certType', 'name'], key: 'certType', render: (_: any, r: any) => r.certType?.name },
    { title: '持有人', dataIndex: ['user', 'realName'], key: 'user', render: (_: any, r: any) => r.user?.realName || r.user?.username },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: (s: string) => <Tag color={statusMap[s]?.color}>{statusMap[s]?.text || s}</Tag>,
    },
    { title: '签发日期', dataIndex: 'issuedAt', key: 'issuedAt', render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '到期日期', dataIndex: 'expireAt', key: 'expireAt', render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD') : '永久有效' },
    {
      title: '操作', key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" onClick={() => { setCurrentCert(record); setDetailModal(true); }}>详情</Button>
          {record.status === 'valid' && user.role === 'admin' && (
            <Button type="link" danger onClick={() => handleRevoke(record.id)}>注销</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>证件管理</Typography.Title>
        <Select
          allowClear placeholder="筛选状态" style={{ width: 120 }}
          value={statusFilter} onChange={setStatusFilter}
          options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))}
        />
      </div>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 10 }} />

      <Modal title="证件详情" open={detailModal} onCancel={() => setDetailModal(false)} footer={null}>
        {currentCert && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="证书编号">{currentCert.certNo}</Descriptions.Item>
            <Descriptions.Item label="证件类型">{currentCert.certType?.name}</Descriptions.Item>
            <Descriptions.Item label="持有人">{currentCert.user?.realName || currentCert.user?.username}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={statusMap[currentCert.status]?.color}>{statusMap[currentCert.status]?.text}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="签发日期">{currentCert.issuedAt ? dayjs(currentCert.issuedAt).format('YYYY-MM-DD') : '-'}</Descriptions.Item>
            <Descriptions.Item label="到期日期">{currentCert.expireAt ? dayjs(currentCert.expireAt).format('YYYY-MM-DD') : '永久有效'}</Descriptions.Item>
            <Descriptions.Item label="备注">{currentCert.remark || '-'}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
