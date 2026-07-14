import { Outlet, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth'
import styles from './AuthLayout.module.scss'
import iconUrl from '@/assets/icon.svg'
import { APP_NAME } from '@agri-sage/shared'

export function AuthLayout() {
  const token = useAuthStore((s) => s.token)
  if (token) return <Navigate to="/" replace />

  return (
    <div className={styles.wrap}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <img src={iconUrl} alt="logo" className={styles.logo} />
          <div>
            <h1>{APP_NAME}</h1>
            <p>本地优先 · 果园数字化管理</p>
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  )
}
