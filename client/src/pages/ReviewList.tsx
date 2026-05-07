import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, message, Modal, Input } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, EyeOutlined } from '@ant-design/icons';
import { reviews as reviewApi, certificates } from '../api';

export default function ReviewList() {
  const navigate = useNavigate();
  const [pendingApps, setPendingApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [currentApp, setCurrentApp] = useState<any>(null);
  const [comment, setComment] = useState('');

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await reviewApi.pending();
      setPendingApps(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleReview = async (action: string) => {
    try {
      await reviewApi.submit({ applicationId: currentApp.id, action, comment });
      message.success(action === 'approved' ? '已通过' : '已驳回');
      setReviewModal(false);
      setCurrentApp(null);
      setComment('');
      fetch();
    } catch (err: any) {
      message.error(err.response?.data?.message || '操作失败');
    }
  };

  const handleIssue = async (appId: number) => {
    try {
      await certificates.issue(appId);
      message.success('已发证');
      fetch();
    } catch (err: any) {
      message.error(err.response?.data?.message || '发证失败');
    }
  };

  const columns = [
    { title: '申请编号', dataIndex: 'applicationNo', key: 'applicationNo' },
    { title: '证件类型', dataIndex: ['certType', 'name'], key: 'certType', render: (_: any, r: any) => r.certType?.name },
    { title: '申请人', dataIndex: ['user', 'realName'], key: 'user', render: (_: any, r: any) => r.user?.realName || r.user?.username },
    { title: '提交时间', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => v ? new Date(v).toLocaleString() : '-' },
    {
      title: '操作', key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/applications/${record.id}/edit`)}>查看</Button>
          <Button type="link" icon={<CheckCircleOutlined />} style={{ color: '#52c41a' }}
            onClick={() => { setCurrentApp(record); setComment(''); setReviewModal(true); }}>
            审核
          </Button>
          {record.status === 'approved' && (
            <Button type="link" icon={<CheckCircleOutlined />} style={{ color: '#722ed1' }}
              onClick={() => handleIssue(record.id)}>
              发证
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h3 style={{ marginBottom: 16 }}>待审核申请</h3>
      <Table dataSource={pendingApps} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 10 }}
        locale={{ emptyText: '暂无待审核申请' }}
      />

      <Modal title="审核申请" open={reviewModal} onCancel={() => setReviewModal(false)} footer={null}>
        {currentApp && (
          <div>
            <p><strong>申请编号：</strong>{currentApp.applicationNo}</p>
            <p><strong>证件类型：</strong>{currentApp.certType?.name}</p>
            <p><strong>申请人：</strong>{currentApp.user?.realName || currentApp.user?.username}</p>
            <div style={{ margin: '16px 0' }}>
              <p><strong>审核意见：</strong></p>
              <Input.TextArea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="请输入审核意见（选填）" />
            </div>
            <Space style={{ marginTop: 16 }}>
              <Button type="primary" style={{ background: '#52c41a' }} onClick={() => handleReview('approved')}>
                <CheckCircleOutlined /> 通过
              </Button>
              <Button danger onClick={() => handleReview('rejected')}>
                <CloseCircleOutlined /> 驳回
              </Button>
            </Space>
          </div>
        )}
      </Modal>
    </div>
  );
}
