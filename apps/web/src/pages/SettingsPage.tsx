import { Button, Descriptions, Divider, Switch, Typography, message } from 'antd'
import { APP_NAME, APP_VERSION, ROLES } from '@agri-sage/shared'
import { useAuthStore } from '@/stores/auth'
import { useNavigate } from 'react-router-dom'

export function SettingsPage() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>设置</h1>
          <p>账号、备份路径与关于</p>
        </div>
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          当前用户
        </Typography.Title>
        <Descriptions column={1} size="middle">
          <Descriptions.Item label="姓名">{user?.name}</Descriptions.Item>
          <Descriptions.Item label="用户名">{user?.username}</Descriptions.Item>
          <Descriptions.Item label="电话">{user?.phone || '—'}</Descriptions.Item>
          <Descriptions.Item label="角色">
            {user ? ROLES[user.role] : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="组织">{user?.orgName || '—'}</Descriptions.Item>
        </Descriptions>
        <Button
          danger
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          退出登录
        </Button>
        <div style={{ marginTop: 12, color: '#6b7280', fontSize: 13 }}>
          路径：/system/settings · 与沙糖桔系统管理菜单对齐
        </div>
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          本地偏好
        </Typography.Title>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
          <span>删除业务记录时保留原图</span>
          <Switch defaultChecked onChange={() => message.info('偏好将写入本地配置')} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
          <span>数据源</span>
          <span style={{ color: '#2d8a4e', fontWeight: 600 }}>真实 API（/api）</span>
        </div>
        <Divider />
        <Typography.Text type="secondary">
          备份路径将在安装包阶段默认指向 %LOCALAPPDATA%\AgriSage-Mango
        </Typography.Text>
      </div>

      <div className="page-card">
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          关于
        </Typography.Title>
        <Descriptions column={1} size="small">
          <Descriptions.Item label="产品">{APP_NAME}</Descriptions.Item>
          <Descriptions.Item label="版本">{APP_VERSION}</Descriptions.Item>
          <Descriptions.Item label="技术">React + Hono + SQLite · 本地优先</Descriptions.Item>
          <Descriptions.Item label="API 前缀">/api</Descriptions.Item>
        </Descriptions>
      </div>
    </div>
  )
}
