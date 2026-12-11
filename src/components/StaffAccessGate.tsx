import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { BRAND } from '../data';
import { playChime, useStaffWorkspaceAccess, useStore, verifyStaffAccessCode } from '../store';
import { showSakugaToast } from '../sakuga';
import { DeveloperContactButton, Logo } from '../ui';
import { FloatingFoodAmbience } from './FloatingFoodAmbience';

export default function StaffAccessGate({
  workspaceTitle,
  children,
}: {
  workspaceTitle: string;
  children: ReactNode;
}) {
  const state = useStore();
  const brandName = (state.brandName || BRAND).trim();
  const hasAccess = useStaffWorkspaceAccess();
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [shakeCount, setShakeCount] = useState(0);

  if (hasAccess) {
    return <>{children}</>;
  }

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    const res = verifyStaffAccessCode(code);
    if (res.ok) {
      setErr('');
      setCode('');
      playChime(true);
      showSakugaToast(`${workspaceTitle} unlock ho gaya!`, 'green', 'UNLOCKED!');
    } else {
      setErr(res.error);
      setShakeCount((c) => c + 1);
    }
  }

  return (
    <div className="admin-login-screen admin-food-themed-page">
      <FloatingFoodAmbience variant="admin" />
      <div className="admin-login-card crm-login-card admin-login-card-polished">
        <div className="admin-login-logo-ring">
          <Logo size={68} />
        </div>
        <span className="crm-eyebrow" style={{ marginTop: 4 }}>
          STAFF ACCESS REQUIRED
        </span>
        <h1 style={{ fontSize: 26 }}>{workspaceTitle}</h1>
        <p className="dark-sub">
          {brandName} ke Floor Map, Kitchen aur Reports sirf Admin ke set kiye gaye Unique Code se
          khulte hain.
        </p>

        <form className="admin-login-form" onSubmit={handleUnlock}>
          <motion.div
            key={shakeCount}
            animate={shakeCount > 0 ? { x: [0, -8, 8, -6, 6, 0] } : undefined}
            transition={{ duration: 0.36 }}
          >
            <label htmlFor="staff-gate-code-input" className="d-label">
              Admin Unique Access Code
            </label>
            <div className="pass-input-wrap">
              <input
                id="staff-gate-code-input"
                type="password"
                className="d-input"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (err) setErr('');
                }}
                placeholder="Unique code daalo"
                autoComplete="off"
                autoFocus
              />
            </div>
          </motion.div>

          {err && (
            <div role="alert" className="admin-error">
              {err}
            </div>
          )}

          <button type="submit" className="btn big">
            <KeyRound size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Unlock {workspaceTitle}</span>
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </form>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginTop: 10,
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <a href="#/" className="dark-sub dish-inline-label" style={{ textDecoration: 'underline' }}>
            <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Home par wapas</span>
          </a>
          <a href="#/admin" className="dark-sub dish-inline-label" style={{ textDecoration: 'underline' }}>
            <ShieldCheck size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Admin CRM Login</span>
          </a>
          <DeveloperContactButton dark compact />
        </div>
      </div>
    </div>
  );
}
