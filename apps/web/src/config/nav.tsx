import type { ReactNode } from 'react'
import {
  AppstoreOutlined,
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CloudOutlined,
  CloudUploadOutlined,
  EnvironmentOutlined,
  FormOutlined,
  FundOutlined,
  GlobalOutlined,
  PictureOutlined,
  SettingOutlined,
  ShopOutlined,
  TeamOutlined,
  AlertOutlined,
  ReadOutlined,
  DollarOutlined,
  UserOutlined,
  UsergroupAddOutlined,
  SafetyCertificateOutlined,
  AccountBookOutlined,
} from '@ant-design/icons'
import { NAV_GROUPS } from '@agri-sage/shared'

const iconMap: Record<string, ReactNode> = {
  '/': <AppstoreOutlined />,
  '/plots': <EnvironmentOutlined />,
  '/trees': <TeamOutlined />,
  '/seasons': <CalendarOutlined />,
  '/farm-works': <FormOutlined />,
  '/media': <PictureOutlined />,
  '/dictionary': <BookOutlined />,
  '/analytics/dashboard': <BarChartOutlined />,
  '/analytics/risks': <AlertOutlined />,
  '/analytics/calendar': <CalendarOutlined />,
  '/analytics/advice': <ReadOutlined />,
  '/analytics/weather': <CloudOutlined />,
  '/sales/batches': <ShopOutlined />,
  '/sales/channels': <GlobalOutlined />,
  '/sales/orders': <AccountBookOutlined />,
  '/sales/prices': <DollarOutlined />,
  '/sales/reports': <FundOutlined />,
  '/system/import-export': <CloudUploadOutlined />,
  '/system/map-tiles': <GlobalOutlined />,
  '/system/users': <UserOutlined />,
  '/system/groups': <UsergroupAddOutlined />,
  '/system/permissions': <SafetyCertificateOutlined />,
  '/system/settings': <SettingOutlined />,
}

export function buildMenuItems() {
  return NAV_GROUPS.map((group) => {
    if (group.key === 'orchard') {
      return {
        key: 'orchard',
        type: 'group' as const,
        label: group.label,
        children: group.children.map((item) => ({
          key: item.path,
          icon: iconMap[item.path],
          label: item.label,
        })),
      }
    }

    return {
      key: group.key,
      label: group.label,
      icon:
        group.key === 'analytics' ? (
          <BarChartOutlined />
        ) : group.key === 'sales' ? (
          <ShopOutlined />
        ) : (
          <SettingOutlined />
        ),
      children: group.children.map((item) => ({
        key: item.path,
        icon: iconMap[item.path],
        label: item.label,
      })),
    }
  })
}

export function resolveSelectedKey(pathname: string): string {
  if (pathname === '/') return '/'
  if (pathname.startsWith('/plots')) return '/plots'
  const all = NAV_GROUPS.flatMap((g) => g.children.map((c) => c.path))
  const hit = all
    .filter((p) => p !== '/')
    .sort((a, b) => b.length - a.length)
    .find((p) => pathname === p || pathname.startsWith(`${p}/`))
  return hit ?? '/'
}
