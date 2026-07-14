import { Button, Form, Input, Tabs, message } from 'antd'
import { useAuthStore } from '@/stores/auth'
import { useLocation, useNavigate } from 'react-router-dom'

export function LoginPage() {
  const login = useAuthStore((s) => s.login)
  const register = useAuthStore((s) => s.register)
  const loading = useAuthStore((s) => s.loading)
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from || '/'

  const onLogin = async (values: { username: string; password: string }) => {
    try {
      await login(values.username, values.password)
      message.success('登录成功')
      navigate(from, { replace: true })
    } catch (e) {
      message.error(e instanceof Error ? e.message : '登录失败')
    }
  }

  const onRegister = async (values: {
    username: string
    password: string
    name: string
    phone?: string
  }) => {
    try {
      await register(values)
      message.success('注册成功')
      navigate('/', { replace: true })
    } catch (e) {
      message.error(e instanceof Error ? e.message : '注册失败')
    }
  }

  return (
    <Tabs
      items={[
        {
          key: 'login',
          label: '登录',
          children: (
            <Form
              layout="vertical"
              onFinish={onLogin}
              initialValues={{ username: 'demo', password: 'demo123' }}
            >
              <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
                <Input placeholder="demo" size="large" />
              </Form.Item>
              <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
                <Input.Password placeholder="密码" size="large" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block size="large" loading={loading}>
                进入果园
              </Button>
              <div style={{ marginTop: 12, color: '#6b7280', fontSize: 12 }}>
                演示账号 demo / demo123（需先启动后端 pnpm dev:server）
              </div>
            </Form>
          ),
        },
        {
          key: 'register',
          label: '注册',
          children: (
            <Form layout="vertical" onFinish={onRegister}>
              <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
                <Input size="large" />
              </Form.Item>
              <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
                <Input size="large" />
              </Form.Item>
              <Form.Item name="phone" label="电话">
                <Input size="large" />
              </Form.Item>
              <Form.Item name="password" label="密码" rules={[{ required: true, min: 6 }]}>
                <Input.Password size="large" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block size="large" loading={loading}>
                创建本地账号
              </Button>
            </Form>
          ),
        },
      ]}
    />
  )
}
