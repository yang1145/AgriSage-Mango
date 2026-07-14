import { Button, Card, Col, Row, Space, Upload, message } from 'antd'
import { CloudDownloadOutlined, CloudUploadOutlined, FileExcelOutlined, FilePdfOutlined, SaveOutlined } from '@ant-design/icons'
import { ioApi } from '@/api/modules'

export function ImportExportPage() {
  const run = async (fn: () => Promise<{ ok: boolean; message: string }>) => {
    try {
      const res = await fn()
      message.success(res.message)
    } catch (e) {
      message.error(e instanceof Error ? e.message : '操作失败')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>导入导出与备份</h1>
          <p>Excel / PDF / 一键备份 · 接口已预留</p>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="Excel 导入" style={{ borderRadius: 16 }}>
            <p style={{ color: '#6b7280' }}>支持地块 / 农事 / 采收模板导入（后端就绪后生效）</p>
            <Upload
              beforeUpload={() => {
                message.info('导入接口预留：POST /api/import/excel')
                return false
              }}
              maxCount={1}
            >
              <Button icon={<CloudUploadOutlined />}>选择文件</Button>
            </Upload>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Excel / PDF 导出" style={{ borderRadius: 16 }}>
            <p style={{ color: '#6b7280' }}>汇总产量产值，或导出单地块档案</p>
            <Space wrap>
              <Button
                icon={<FileExcelOutlined />}
                onClick={() => run(() => ioApi.exportExcel())}
              >
                导出 Excel
              </Button>
              <Button
                icon={<FilePdfOutlined />}
                onClick={() => run(() => ioApi.exportPdf('plot_1'))}
              >
                导出 PDF 样例
              </Button>
            </Space>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="一键备份" style={{ borderRadius: 16 }}>
            <p style={{ color: '#6b7280' }}>导出单一数据文件，便于 U 盘换机</p>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={() => run(() => ioApi.backup())}
            >
              立即备份
            </Button>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="恢复" style={{ borderRadius: 16 }}>
            <p style={{ color: '#6b7280' }}>从备份包恢复本地业务数据</p>
            <Button
              icon={<CloudDownloadOutlined />}
              onClick={() => run(() => ioApi.restore('agri_sage_mango.backup'))}
            >
              模拟恢复
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
