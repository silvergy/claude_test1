import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form, Select, Input, Button, Card, Descriptions, Tag, message, Spin, Space
} from 'antd';
import { applications, certTypes, reviews, certificates } from '../api';

const statusMap: Record<string, { color: string; text: string }> = {
  draft: { color: 'default', text: '草稿' },
  pending: { color: 'processing', text: '待审核' },
  approved: { color: 'success', text: '已通过' },
  rejected: { color: 'error', text: '已驳回' },
  issued: { color: 'purple', text: '已发证' },
};

export default function ApplicationForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [app, setApp] = useState<any>(null);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = !!id;
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isReviewer = user.role === 'admin' || user.role === 'reviewer';

  useEffect(() => {
    certTypes.list().then((res) => setTypes(res.data.filter((t: any) => t.isActive)));
    if (isEdit) {
      setLoading(true);
      applications.get(parseInt(id!)).then((res) => {
        setApp(res.data);
        form.setFieldsValue(res.data);
      }).finally(() => setLoading(false));
    }
  }, [id]);

  const handleSave = async (values: any) => {
    setSaving(true);
    try {
      if (isEdit) {
        await applications.update(parseInt(id!), values);
        message.success('更新成功');
      } else {
        const res = await applications.create(values);
        message.success('创建成功');
        navigate(`/applications/${res.data.id}/edit`);
        return;
      }
      navigate('/applications');
    } catch (err: any) {
      message.error(err.response?.data?.message || '操作失败');
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (action: string) => {
    try {
      await reviews.submit({ applicationId: parseInt(id!), action, comment: form.getFieldValue('reviewComment') });
      message.success(action === 'approved' ? '已通过' : '已驳回');
      navigate('/reviews');
    } catch (err: any) {
      message.error(err.response?.data?.message || '操作失败');
    }
  };

  const handleIssue = async () => {
    try {
      await certificates.issue(parseInt(id!));
      message.success('已发证');
      navigate('/certificates');
    } catch (err: any) {
      message.error(err.response?.data?.message || '发证失败');
    }
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => navigate('/applications')}>返回列表</Button>
        <h3 style={{ margin: 0 }}>{isEdit ? '申请详情' : '新建申请'}</h3>
      </Space>

      {app && (
        <Card title="基本信息" style={{ marginBottom: 16 }}>
          <Descriptions column={2}>
            <Descriptions.Item label="申请编号">{app.applicationNo}</Descriptions.Item>
            <Descriptions.Item label="状态"><Tag color={statusMap[app.status]?.color}>{statusMap[app.status]?.text}</Tag></Descriptions.Item>
            <Descriptions.Item label="证件类型">{app.certType?.name}</Descriptions.Item>
            <Descriptions.Item label="申请人">{app.user?.realName || app.user?.username}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{new Date(app.createdAt).toLocaleString()}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}

      <Card title={app ? '申请表单' : '新建申请'}>
        <Form form={form} layout="vertical" onFinish={handleSave} style={{ maxWidth: 600 }}>
          <Form.Item name="certTypeId" label="证件类型" rules={[{ required: true, message: '请选择证件类型' }]}>
            <Select
              placeholder="选择证件类型"
              disabled={!!app && app.status !== 'draft'}
              options={types.map((t) => ({ value: t.id, label: `${t.name} (${t.code})` }))}
            />
          </Form.Item>
          <Form.Item name={['formData', 'name']} label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入姓名" />
          </Form.Item>
          <Form.Item name={['formData', 'idNumber']} label="身份证号">
            <Input placeholder="请输入身份证号" />
          </Form.Item>
          <Form.Item name={['formData', 'phone']} label="联系电话">
            <Input placeholder="请输入联系电话" />
          </Form.Item>
          <Form.Item name={['formData', 'address']} label="联系地址">
            <Input.TextArea rows={2} placeholder="请输入联系地址" />
          </Form.Item>
          <Form.Item name="remark" label="备注说明">
            <Input.TextArea rows={3} placeholder="备注说明" />
          </Form.Item>

          {(!app || app.status === 'draft') && (
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit" loading={saving}>保存</Button>
                <Button onClick={() => navigate('/applications')}>取消</Button>
              </Space>
            </Form.Item>
          )}
        </Form>
      </Card>

      {app && app.status === 'pending' && isReviewer && (
        <Card title="审核操作" style={{ marginTop: 16 }}>
          <Form.Item label="审核意见">
            <Input.TextArea rows={3} placeholder="请输入审核意见" value={form.getFieldValue('reviewComment')} onChange={(e) => form.setFieldValue('reviewComment', e.target.value)} />
          </Form.Item>
          <Space>
            <Button type="primary" style={{ background: '#52c41a' }} onClick={() => handleReview('approved')}>通过</Button>
            <Button danger onClick={() => handleReview('rejected')}>驳回</Button>
          </Space>
        </Card>
      )}

      {app && app.status === 'approved' && isReviewer && (
        <Card title="发证操作" style={{ marginTop: 16 }}>
          <Button type="primary" onClick={handleIssue}>签发证件</Button>
        </Card>
      )}
    </div>
  );
}
