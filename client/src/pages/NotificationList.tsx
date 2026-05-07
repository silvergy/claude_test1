import { useState, useEffect } from 'react';
import { List, Typography, Button, Empty, Spin } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import { notifications } from '../api';
import dayjs from 'dayjs';

export default function NotificationList() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await notifications.list();
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleMarkRead = async (id: number) => {
    await notifications.markRead(id);
    fetch();
  };

  const handleMarkAllRead = async () => {
    await notifications.markAllRead();
    fetch();
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>消息中心</Typography.Title>
        <Button icon={<CheckOutlined />} onClick={handleMarkAllRead}>全部已读</Button>
      </div>
      {loading ? <Spin style={{ display: 'block', margin: '40px auto' }} /> : (
        <List
          dataSource={data}
          renderItem={(item: any) => (
            <List.Item
              style={{
                background: item.isRead ? '#fff' : '#e6f4ff',
                padding: '16px',
                borderRadius: 8,
                marginBottom: 8,
                cursor: 'pointer',
              }}
              actions={!item.isRead ? [<Button size="small" onClick={() => handleMarkRead(item.id)}>标为已读</Button>] : []}
            >
              <List.Item.Meta
                title={<Typography.Text strong>{item.title}</Typography.Text>}
                description={
                  <div>
                    <Typography.Text>{item.content}</Typography.Text>
                    <br />
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}
                    </Typography.Text>
                  </div>
                }
              />
            </List.Item>
          )}
          locale={{ emptyText: <Empty description="暂无通知" /> }}
        />
      )}
    </div>
  );
}
