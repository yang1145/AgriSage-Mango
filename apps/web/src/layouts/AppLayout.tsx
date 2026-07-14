import { useMemo } from 'react'
import { Layout, Menu, Dropdown, Avatar, Typography, Space, theme } from 'antd'
import { LogoutOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { APP_NAME } from '@agri-sage/shared'
import { useAuthStore } from '@/stores/auth'
import { buildMenuItems, resolveSelectedKey } from '@/config/nav'
import styles from './AppLayout.module.scss'
import iconUrl from '@/assets/icon.svg'

const { Header, Sider, Content } = Layout

export function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const { token } = theme.useToken()

  const menuItems = useMemo(() => buildMenuItems(), [])
  const selectedKey = useMemo(
    () => resolveSelectedKey(location.pathname),
    [location.pathname],
  )

  const openKeys = useMemo(() => {
    if (location.pathname.startsWith('/analytics')) return ['analytics']
    if (location.pathname.startsWith('/sales')) return ['sales']
    if (location.pathname.startsWith('/system')) return ['system']
    return ['orchard']
  }, [location.pathname])

  return (
    <Layout className={styles.layout}>
      <Sider
        width={248}
        theme="light"
        className={styles.sider}
        breakpoint="lg"
        collapsedWidth={72}
      >
        <div className={styles.brand} onClick={() => navigate('/')}>
          <img src={iconUrl} alt="logo" className={styles.logo} />
          <div className={styles.brandText}>
            <div className={styles.brandTitle}>桂收 · 芒果</div>
            <div className={styles.brandSub}>果园管理台</div>
          </div>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={({ key }) => {
            if (typeof key === 'string' && key.startsWith('/')) navigate(key)
          }}
          className={styles.menu}
        />
      </Sider>

      <Layout>
        <Header className={styles.header} style={{ background: token.colorBgContainer }}>
          <Typography.Text type="secondary">{APP_NAME}</Typography.Text>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'settings',
                  icon: <SettingOutlined />,
                  label: '设置',
                  onClick: () => navigate('/system/settings'),
                },
                {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: '退出登录',
                  onClick: async () => {
                    await logout()
                    navigate('/login')
                  },
                },
              ],
            }}
          >
            <Space className={styles.user} size={10}>
              <Avatar size={36} icon={<UserOutlined />} style={{ background: '#2d8a4e' }} />
              <div className={styles.userMeta}>
                <div className={styles.userName}>{user?.name ?? '用户'}</div>
                <div className={styles.userRole}>{user?.orgName ?? '本地账号'}</div>
              </div>
            </Space>
          </Dropdown>
        </Header>

        <Content className={styles.content}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
