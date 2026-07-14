import { ComingSoonPage } from '@/components/ComingSoonPage'

export function AnalyticsRisksPage() {
  return (
    <ComingSoonPage
      title="风险提醒"
      phase="P2"
      description="基于物候、农事与气象摘要的芒果规则引擎（非本地 AI）"
      highlights={[
        '花期阴雨 → 炭疽病窗口',
        '开花后缺蓟马防治 → 巡查提醒',
        '转色期缺套袋/果实蝇防治 → 高风险',
        '与病虫图鉴条目联动',
      ]}
      apiHint="/api/analytics/risks"
    />
  )
}

export function AnalyticsCalendarPage() {
  return (
    <ComingSoonPage
      title="物候日历"
      phase="P2"
      description="月视图展示物候节点与早中晚熟采收窗"
      highlights={['按品种成熟类着色', '物候打卡挂载农事', '采收窗口一目了然']}
      apiHint="/api/analytics/calendar"
    />
  )
}

export function AnalyticsAdvicePage() {
  return (
    <ComingSoonPage
      title="农技建议"
      phase="P2"
      description="按当前物候窗口给出可编辑的本地农技文案模板"
      highlights={['催花控梢窗口建议', '花果期病虫要点', '采后修剪与施肥提醒']}
      apiHint="/api/analytics/advice"
    />
  )
}

export function AnalyticsWeatherPage() {
  return (
    <ComingSoonPage
      title="气象辅助"
      phase="P2"
      description="主产区离线气象摘要；有网时可选用在线接口"
      highlights={['离线可查历史摘要', '服务花期/膨果规则', '断网自动降级']}
      apiHint="/api/analytics/weather"
    />
  )
}

export function SalesBatchesPage() {
  return (
    <ComingSoonPage
      title="采后批次"
      phase="P3"
      description="采后分批建档：等级、成熟度、鲜果/加工分流、后熟状态"
      highlights={['关联地块与采收农事', '预冷与后熟/催熟状态', '产值自动汇总']}
      apiHint="/api/sales/batches"
    />
  )
}

export function SalesChannelsPage() {
  return (
    <ComingSoonPage
      title="客户渠道"
      phase="P3"
      description="批发、商超、电商、加工厂等本地客户与渠道通讯录"
      apiHint="/api/sales/channels"
    />
  )
}

export function SalesOrdersPage() {
  return (
    <ComingSoonPage
      title="订单回款"
      phase="P3"
      description="订单状态：待出库 / 在途 / 已回款"
      apiHint="/api/sales/orders"
    />
  )
}

export function SalesPricesPage() {
  return (
    <ComingSoonPage
      title="价格行情"
      phase="P3"
      description="按品种、等级、渠道录入行情，与批次售价对比"
      apiHint="/api/sales/prices"
    />
  )
}

export function SalesReportsPage() {
  return (
    <ComingSoonPage
      title="经营报表"
      phase="P3"
      description="成本收益与经营报表导出"
      highlights={['亩产/株产', '鲜果 vs 加工收入', '农事费用粗算']}
      apiHint="/api/sales/reports"
    />
  )
}

export function MapTilesPage() {
  return (
    <ComingSoonPage
      title="离线地图瓦片"
      phase="P1-B"
      description="导入本地瓦片包，保证断网下地块地图可用"
      highlights={['用户自备或可选安装包', '存储路径可配置', '默认可无底图仅显示边界']}
      apiHint="/api/system/map-tiles"
    />
  )
}

export function UsersPage() {
  return (
    <ComingSoonPage
      title="用户管理"
      phase="P1-B"
      description="本地多用户账号维护"
      highlights={['户主 / 工人 / 农技员 / 产销员等角色', '密码重置', '所属组织']}
      apiHint="/api/users"
    />
  )
}

export function GroupsPage() {
  return (
    <ComingSoonPage
      title="用户组管理"
      phase="P1-B"
      description="按家庭、班组、合作社分组授权"
      apiHint="/api/groups"
    />
  )
}

export function PermissionsPage() {
  return (
    <ComingSoonPage
      title="用户权限管理"
      phase="P1-B"
      description="角色权限矩阵与数据隔离策略"
      highlights={['功能权限', '地块数据范围', '产销模块访问控制']}
      apiHint="/api/permissions"
    />
  )
}
