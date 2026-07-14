import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Checkbox, Col, Row, Spin, message } from 'antd'
import { PERMISSION_KEYS, ROLES, type RoleKey } from '@agri-sage/shared'
import { systemApi } from '@/api/modules'

export function PermissionsPage() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['system-permissions'],
    queryFn: () => systemApi.listPermissions(),
  })
  const [matrix, setMatrix] = useState<Record<string, string[]>>({})

  useEffect(() => {
    if (query.data?.items) {
      const m: Record<string, string[]> = {}
      for (const item of query.data.items) m[item.role] = item.permissions
      setMatrix(m)
    }
  }, [query.data])

  const saveMut = useMutation({
    mutationFn: async () => {
      for (const [role, permissions] of Object.entries(matrix)) {
        await systemApi.updatePermissions(role, permissions)
      }
    },
    onSuccess: () => {
      message.success('权限已保存')
      qc.invalidateQueries({ queryKey: ['system-permissions'] })
    },
    onError: (e: Error) => message.error(e.message),
  })

  if (query.isLoading) return <Spin />

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>用户权限管理</h1>
          <p>角色功能权限矩阵（仅户主可改）</p>
        </div>
        <Button type="primary" loading={saveMut.isPending} onClick={() => saveMut.mutate()}>
          保存
        </Button>
      </div>
      <Row gutter={[16, 16]}>
        {(Object.keys(ROLES) as RoleKey[]).map((role) => (
          <Col xs={24} md={12} lg={8} key={role}>
            <Card title={ROLES[role]} style={{ borderRadius: 16 }}>
              <Checkbox.Group
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                options={PERMISSION_KEYS.map((p) => ({
                  label: p.label,
                  value: p.key,
                }))}
                value={matrix[role] || []}
                onChange={(vals) =>
                  setMatrix((prev) => ({ ...prev, [role]: vals as string[] }))
                }
              />
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}
