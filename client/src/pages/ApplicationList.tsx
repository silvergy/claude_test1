import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Select, message, Popconfirm, Typography } from 'antd';
import { PlusOutlined, EyeOutlined, DeleteOutlined, SendOutlined } from '@ant-design/icons';
import { applications } from '../api';

const statusMap: Record<string, { color: string; text: string }> = {
  draft: { color: 'default', text: '草稿' },
  pending: { color: 'processing', text: '待审核' },
  approved: { color: 'success', text: '已通过' },
  rejected: { color: 'error', text: '已驳回' },
  issued: { color: 'purple', text: '已发证' },
};

export default function ApplicationList() {
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await applications.list({ status: statusFilter });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const handleSubmit = async (id: number) => {
    await applications.submit(id);
    message.success('已提交申请');
    fetch();
  };

  const handleDelete = async (id: number) => {
    await applications.delete(id);
    message.success('删除成功');
    fetch();
  };

  const columns = [
    { title: '申请编号', dataIndex: 'applicationNo', key: 'applicationNo', width: 180 },
    { title: '证件类型', dataIndex: ['certType', 'name'], key: 'certType', render: (_: any, r: any) => r.certType?.name },
    { title: '申请人', dataIndex: ['user', 'realName'], key: 'user', render: (_: any, r: any) => r.user?.realName || r.user?.username },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: (s: string) => <Tag color={statusMap[s]?.color}>{statusMap[s]?.text || s}</Tag>,
    },
    { title: '提交时间', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => v ? new Date(v).toLocaleString() : '-' },
    {
      title: '操作', key: 'action', width: 250,
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/applications/${record.id}/edit`)}>查看</Button>
          {record.status === 'draft' && record.userId === user.id && (
            <>
              <Button type="link" icon={<SendOutlined />} onClick={() => handleSubmit(record.id)}>提交</Button>
              <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
                <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Typography.Title level={4} style={{ margin: 0 }}>申请管理</Typography.Title>
          <Select
            allowClear placeholder="筛选状态" style={{ width: 120 }}
            value={statusFilter} onChange={setStatusFilter}
            options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))}
          />
        </div>
        {user.role === 'applicant' && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/applications/new')}>新建申请</Button>
        )}
      </div>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 10 }} />
    </div>
  );
}
