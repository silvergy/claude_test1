import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Spin } from 'antd';
import { FileTextOutlined, CheckCircleOutlined, SafetyCertificateOutlined, AppstoreOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { dashboard as dashboardApi } from '../api';

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.stats().then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  const chartData = (data?.monthlyApps || []).map((m: any) => ({ month: m.month, 申请数: parseInt(m.count) }));

  return (
    <div>
      <Row gutter={16}>
        <Col span={6}>
          <Card><Statistic title="总申请数" value={data?.totalApps || 0} prefix={<FileTextOutlined />} valueStyle={{ color: '#1677ff' }} /></Card>
        </Col>
        <Col span={6}>
          <Card><Statistic title="待审核" value={data?.pendingApps || 0} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#faad14' }} /></Card>
        </Col>
        <Col span={6}>
          <Card><Statistic title="有效证件" value={data?.totalCerts || 0} prefix={<SafetyCertificateOutlined />} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
        <Col span={6}>
          <Card><Statistic title="证件类型" value={data?.totalTypes || 0} prefix={<AppstoreOutlined />} valueStyle={{ color: '#722ed1' }} /></Card>
        </Col>
      </Row>

      <Card title="近6个月申请趋势" style={{ marginTop: 16 }}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="申请数" fill="#1677ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>暂无数据</div>}
      </Card>
    </div>
  );
}
