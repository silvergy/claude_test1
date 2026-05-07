import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import {
  Layout, Menu, Button, Badge, Dropdown, Avatar, Drawer, List, Typography,
} from 'antd';
import {
  DashboardOutlined, FileTextOutlined, CheckCircleOutlined, SafetyCertificateOutlined,
  TeamOutlined, NotificationOutlined, BellOutlined, LogoutOutlined, UserOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import AuthGuard from './components/AuthGuard';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CertTypeList from './pages/CertTypeList';
import ApplicationList from './pages/ApplicationList';
import ApplicationForm from './pages/ApplicationForm';
import ReviewList from './pages/ReviewList';
import CertificateList from './pages/CertificateList';
import UserList from './pages/UserList';
import NotificationList from './pages/NotificationList';
import { notifications as notifApi } from './api';

const { Header, Sider, Content } = Layout;

function getUser() {
  const u = localStorage.getItem('user');
  return u ? JSON.parse(u) : null;
}

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const [collapsed, setCollapsed] = useState(false);
  const [notifDrawer, setNotifDrawer] = useState(false);
  const [notifList, setNotifList] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifs = async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        notifApi.list(),
        notifApi.unreadCount(),
      ]);
      setNotifList(listRes.data);
      setUnreadCount(countRes.data.count);
    } catch {}
  };

  useEffect(() => {
    fetchNotifs();
    const timer = setInterval(fetchNotifs, 30000);
    return () => clearInterval(timer);
  }, []);

  const menuItems: any[] = [
    { key: '/', icon: <DashboardOutlined />, label: '工作台' },
    { key: '/applications', icon: <FileTextOutlined />, label: '申请管理' },
  ];

  if (user?.role !== 'applicant') {
    menuItems.push({ key: '/reviews', icon: <CheckCircleOutlined />, label: '审核管理' });
  }
  if (user?.role === 'admin' || user?.role === 'reviewer') {
    menuItems.push({ key: '/cert-types', icon: <AppstoreOutlined />, label: '证件类型' });
  }
  menuItems.push({ key: '/certificates', icon: <SafetyCertificateOutlined />, label: '证件管理' });

  if (user?.role === 'admin') {
    menuItems.push({ key: '/users', icon: <TeamOutlined />, label: '用户管理' });
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const userMenu = {
    items: [
      { key: 'notifications', icon: <NotificationOutlined />, label: '消息中心', onClick: () => navigate('/notifications') },
      { type: 'divider' as const },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed} theme="dark">
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: collapsed ? 14 : 18, fontWeight: 'bold', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          {collapsed ? '办证' : '办证管理平台'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f0f0f0' }}>
          <Button type="text" icon={collapsed ? <DashboardOutlined /> : <DashboardOutlined />} onClick={() => setCollapsed(!collapsed)} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Badge count={unreadCount} size="small">
              <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} onClick={() => setNotifDrawer(true)} />
            </Badge>
            <Dropdown menu={userMenu}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} size="small" />
                <span>{user?.realName || user?.username}</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 16, padding: 24, background: '#fff', borderRadius: 8, minHeight: 280 }}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="/applications" element={<ApplicationList />} />
            <Route path="/applications/new" element={<ApplicationForm />} />
            <Route path="/applications/:id/edit" element={<ApplicationForm />} />
            <Route path="/reviews" element={<ReviewList />} />
            <Route path="/cert-types" element={<CertTypeList />} />
            <Route path="/certificates" element={<CertificateList />} />
            <Route path="/users" element={<UserList />} />
            <Route path="/notifications" element={<NotificationList />} />
          </Routes>
        </Content>
      </Layout>

      <Drawer title="消息通知" placement="right" onClose={() => setNotifDrawer(false)} open={notifDrawer} width={380}>
        <List
          dataSource={notifList}
          renderItem={(item: any) => (
            <List.Item
              style={{ background: item.isRead ? 'transparent' : '#e6f4ff', padding: '12px', borderRadius: 4, marginBottom: 4, cursor: 'pointer' }}
              onClick={async () => {
                if (!item.isRead) {
                  await notifApi.markRead(item.id);
                  fetchNotifs();
                }
              }}
            >
              <List.Item.Meta title={<Typography.Text strong>{item.title}</Typography.Text>} description={<Typography.Text type="secondary" style={{ fontSize: 12 }}>{item.content}</Typography.Text>} />
            </List.Item>
          )}
          locale={{ emptyText: '暂无通知' }}
        />
      </Drawer>
    </Layout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/*" element={<AuthGuard><AppLayout /></AuthGuard>} />
    </Routes>
  );
}
