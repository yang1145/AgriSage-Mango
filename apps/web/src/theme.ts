import type { ThemeConfig } from 'antd'

export const colors = {
  bg: '#f7f8fa',
  card: '#ffffff',
  primary: '#2d8a4e',
  accent: '#f5a623',
  text: '#1f2937',
  textSecondary: '#6b7280',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  border: '#e5e7eb',
}

export const themeConfig: ThemeConfig = {
  token: {
    colorPrimary: colors.primary,
    colorSuccess: colors.success,
    colorWarning: colors.warning,
    colorError: colors.danger,
    colorInfo: colors.primary,
    colorText: colors.text,
    colorTextSecondary: colors.textSecondary,
    colorBgLayout: colors.bg,
    colorBgContainer: colors.card,
    colorBorder: colors.border,
    borderRadius: 12,
    borderRadiusLG: 16,
    borderRadiusSM: 8,
    fontFamily:
      '"Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
    controlHeight: 40,
  },
  components: {
    Layout: {
      bodyBg: colors.bg,
      headerBg: colors.card,
      siderBg: colors.card,
    },
    Card: {
      borderRadiusLG: 16,
      paddingLG: 20,
    },
    Button: {
      borderRadius: 10,
      controlHeight: 40,
    },
    Input: {
      borderRadius: 10,
    },
    Select: {
      borderRadius: 10,
    },
    Menu: {
      itemBorderRadius: 10,
      itemMarginInline: 8,
      itemHeight: 44,
    },
    Table: {
      borderRadius: 12,
      headerBg: '#f3f4f6',
    },
    Modal: {
      borderRadiusLG: 16,
    },
  },
}
