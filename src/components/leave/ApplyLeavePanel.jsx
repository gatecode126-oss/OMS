import React, { useState, useEffect } from 'react';
import { X as MdClose, CircleCheck as MdCheckCircle, CircleAlert as MdError, Umbrella as MdBeachAccess, HeartPulse as MdLocalHospital, CalendarRange as MdDateRange, Baby as MdChildCare, Users as MdPeople, ClipboardList as MdAssignment } from 'lucide-react';
import { Calendar as BsCalendar2Date, Info as BsInfoCircle } from 'lucide-react';
import { Send as IoSendSharp } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const LEAVE_TYPES = [
  { code: 'CL',        label: 'Casual Leave',    Icon: MdBeachAccess },
  { code: 'SL',        label: 'Sick Leave',       Icon: MdLocalHospital },
  { code: 'PL',        label: 'Earned Leave',     Icon: MdDateRange },
  { code: 'Maternity', label: 'Maternity Leave',  Icon: MdChildCare },
  { code: 'Paternity', label: 'Paternity Leave',  Icon: MdPeople },
  { code: 'Other',     label: 'Other',            Icon: MdAssignment },
];

import YearFixedDateInput from '../common/YearFixedDateInput';

const sanitizeYearInput = (dateStr) => {
  if (!dateStr) return '';
  const currentYr = String(new Date().getFullYear());
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0]) {
    let [, month, day] = parts;
    return `${currentYr}-${month}-${day}`;
  }
  return dateStr;
};

const isValidYYYY = (dateStr) => {
  if (!dateStr) return true;
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const yrStr = parts[0];
    const yr = parseInt(yrStr, 10);
    return yrStr.length === 4 && yr >= 1900 && yr <= 2099;
  }
  return true;
};

const diffWorkingDays = (from, to, holidays = []) => {
  if (!from || !to) return 0;
  if (from === to) return 1;
  const start = new Date(from);
  const end = new Date(to);
  if (isNaN(start) || isNaN(end) || end < start) return 0;
  let count = 0;
  const cur = new Date(start);
  const holidaySet = new Set(holidays.map(h => h.date));
  while (cur <= end) {
    const day = cur.getUTCDay();
    const dateStr = cur.toISOString().split('T')[0];
    if (day !== 0 && !holidaySet.has(dateStr)) count++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
};

const ApplyLeavePanel = ({ open, onClose, onSubmit, balances = [], holidays = [], editingLeave = null }) => {
  const { leaveRequests = [], currentUser, leavePolicyConfigs = [] } = useApp();
  const [form, setForm] = useState({ type: '', from: '', to: '', reason: '' });
  const [customType, setCustomType] = useState('');
  const [days, setDays] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const activePolicies = React.useMemo(() => {
    return leavePolicyConfigs && leavePolicyConfigs.length > 0
      ? leavePolicyConfigs.filter(p => p.isActive)
      : [
          { leaveCode: 'CL', leaveName: 'Casual Leave' },
          { leaveCode: 'SL', leaveName: 'Sick Leave' },
          { leaveCode: 'PL', leaveName: 'Paid Leave' },
          { leaveCode: 'ML', leaveName: 'Maternity Leave' },
          { leaveCode: 'UL', leaveName: 'Unpaid Leave' },
          { leaveCode: 'Other', leaveName: 'Other' }
        ];
  }, [leavePolicyConfigs]);

  useEffect(() => {
    const calculatedDays = diffWorkingDays(form.from, form.to, holidays);
    setDays(calculatedDays);
    
    if (form.from && form.to) {
      const myLeaves = leaveRequests.filter(l => l.employeeId === currentUser?.id && l.id !== editingLeave?.id);
      const overlap = myLeaves.some(l => {
        if (l.status !== 'Approved' && l.status !== 'Pending') return false;
        return l.fromDate <= form.to && form.from <= l.toDate;
      });
      if (overlap) {
        setError('You already have an approved or pending leave request that overlaps with this date range.');
      } else {
        setError('');
      }
    } else {
      setError('');
    }
  }, [form.from, form.to, holidays, leaveRequests, currentUser, editingLeave]);

  useEffect(() => {
    if (open) {
      if (editingLeave) {
        const typeCode = editingLeave.type === 'Casual Leave' ? 'CL' : 
                         editingLeave.type === 'Sick Leave' ? 'SL' : 
                         editingLeave.type === 'Earned Leave' || editingLeave.type === 'PL' ? 'PL' : 
                         editingLeave.type;
        
        const isStandard = ['CL', 'SL', 'PL', 'ML', 'Paternity', 'Other'].includes(typeCode) || 
                           activePolicies.some(p => p.leaveCode === typeCode);
        
        if (isStandard) {
          setForm({
            type: typeCode,
            from: editingLeave.fromDate,
            to: editingLeave.toDate,
            reason: editingLeave.reason || '',
          });
          setCustomType('');
        } else {
          setForm({
            type: 'custom',
            from: editingLeave.fromDate,
            to: editingLeave.toDate,
            reason: editingLeave.reason || '',
          });
          setCustomType(editingLeave.type);
        }
      } else {
        setForm({ type: '', from: '', to: '', reason: '' });
        setCustomType('');
      }
    } else {
      setForm({ type: '', from: '', to: '', reason: '' });
      setCustomType('');
      setDays(0);
      setSuccess(false);
      setError('');
    }
  }, [open, editingLeave, activePolicies]);

  const selectedBalance = balances.find(b => {
    const t = (form.type || '').trim().toLowerCase();
    return b.type.toLowerCase() === t || (b.label || '').toLowerCase() === t;
  });
  const remaining = selectedBalance ? Math.max(0, (selectedBalance.total || 0) - (selectedBalance.used || 0)) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.type || !form.type.trim()) { setError('Please select Leave Type.'); return; }
    if (form.type === 'custom' && (!customType || !customType.trim())) { setError('Please specify custom Leave Type.'); return; }
    if (!isValidYYYY(form.from) || !isValidYYYY(form.to)) {
      setError('Invalid year format. Please enter a valid 4-digit year (YYYY).');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (form.from < today) {
      setError('Start date cannot be before today.');
      return;
    }

    if (days > 365) {
      setError('Leave request range cannot exceed 365 days.');
      return;
    }

    if (form.type !== 'UL' && form.type !== 'Other' && form.type !== 'custom' && remaining !== null && remaining < days) {
      setError('Insufficient leave balance for the selected leave type.');
      return;
    }

    const myLeaves = leaveRequests.filter(l => l.employeeId === currentUser?.id && l.id !== editingLeave?.id);
    const hasOverlap = myLeaves.some(l => {
      if (l.status !== 'Approved' && l.status !== 'Pending') return false;
      return l.fromDate <= form.to && form.from <= l.toDate;
    });

    if (hasOverlap) {
      setError('You already have an approved or pending leave request that overlaps with this date range.');
      return;
    }

    const finalType = form.type === 'custom' ? customType : form.type;

    setSubmitting(true);
    try {
      await onSubmit({ type: finalType, fromDate: form.from, toDate: form.to, days, reason: form.reason });
      setSuccess(true);
      setTimeout(() => { setSuccess(false); onClose(); }, 1800);
    } catch (err) {
      setError(err?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const inputStyle = {
    width: '100%', minHeight: '48px', padding: '12px 14px',
    background: 'var(--bg-elevated)',
    border: '1px solid transparent',
    borderRadius: '14px',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.82rem', fontWeight: 600,
    color: 'var(--text-secondary)',
    marginBottom: '8px',
  };

  const SelectedTypeIcon = LEAVE_TYPES.find(t => t.code === form.type)?.Icon || MdAssignment;
  const selectedTypeLabel = LEAVE_TYPES.find(t => t.code === form.type)?.label || form.type;

  return (
    <div style={{
      background: 'var(--bg-card)',
      borderRadius: '24px',
      padding: '24px',
      marginBottom: '4px',
      boxShadow: '0 8px 20px rgba(23, 24, 29, 0.07)',
      animation: 'slideDown 0.25s ease',
    }}>
      <style>{`@keyframes slideDown { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }`}</style>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'var(--color-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BsCalendar2Date size={20} />
          </div>
          <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {editingLeave ? 'Edit Leave Request' : 'Apply for Leave'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-elevated)', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <MdClose size={18} />
        </button>
      </div>

      {success ? (
        <div style={{ textAlign: 'center', padding: '28px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
          <MdCheckCircle size={48} style={{ color: 'var(--color-success, #10b981)' }} />
          <p style={{ margin: 0, fontWeight: 700, color: 'var(--color-success)', fontSize: '0.95rem' }}>
            {editingLeave ? 'Leave request updated!' : 'Leave request submitted!'}
          </p>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem' }}>Your request is pending approval.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '14px', marginBottom: '14px' }}>
            {/* Leave Type */}
            <div style={{ gridColumn: '1 / -1' }} role="group" aria-label="Leave Type">
              <span style={labelStyle}>Leave Type</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {[...activePolicies, { leaveCode: 'custom', leaveName: 'Other / Custom' }].map(p => {
                  const active = form.type === p.leaveCode;
                  return (
                    <button
                      key={p.leaveCode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setForm(f => ({ ...f, type: p.leaveCode }))}
                      style={{ minHeight: '40px', padding: '0 18px', borderRadius: '999px', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.86rem', fontWeight: 600, background: active ? 'var(--text-primary)' : 'var(--bg-elevated)', color: active ? 'var(--bg-card)' : 'var(--text-primary)' }}
                    >
                      {p.leaveCode === 'custom' || p.leaveCode === p.leaveName ? p.leaveName : `${p.leaveName} (${p.leaveCode})`}
                    </button>
                  );
                })}
              </div>
              {form.type === 'custom' && (
                <div style={{ marginTop: '10px' }}>
                  <input
                    type="text"
                    aria-label="Custom leave type"
                    placeholder="Enter custom leave type..."
                    value={customType}
                    onChange={e => setCustomType(e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>
              )}
            </div>

            {/* From Date */}
            <div>
              <label style={labelStyle}>From Date</label>
              <YearFixedDateInput
                value={form.from}
                onChange={val => {
                  setForm(p => {
                    const next = { ...p, from: val };
                    if (p.to && p.to < val) {
                      next.to = '';
                    }
                    return next;
                  });
                }}
                style={inputStyle}
              />
            </div>

            {/* To Date */}
            <div>
              <label style={labelStyle}>To Date</label>
              <YearFixedDateInput
                value={form.to}
                disabled={!form.from}
                min={form.from}
                onChange={val => {
                  setForm(p => ({ ...p, to: val }));
                }}
                style={inputStyle}
              />
            </div>

            {/* Auto-calc days */}
            <div>
              <label style={labelStyle}>Working Days</label>
              <div style={{
                ...inputStyle,
                background: days > 0 ? 'var(--color-primary)' : 'var(--bg-elevated)',
                color: days > 0 ? '#fff' : 'var(--text-muted)',
                fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px'
              }}>
                {days > 0 ? `${days} day${days !== 1 ? 's' : ''}` : '— auto calc'}
              </div>
            </div>
          </div>

          {/* Reason */}
          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>Reason <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none' }}>(optional)</span></label>
            <textarea
              rows={3}
              value={form.reason}
              onChange={e => setForm(p => ({ ...p, reason: e.target.value }))}
              placeholder="Briefly describe your reason for leave..."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          {/* Balance preview */}
          {remaining !== null && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              fontSize: '0.78rem',
              color: remaining > 2 ? 'var(--color-success)' : remaining > 0 ? 'var(--color-warning)' : 'var(--color-danger)',
              marginBottom: '14px', padding: '9px 12px',
              background: 'var(--bg-elevated)', borderRadius: '14px',
            }}>
              <BsInfoCircle size={14} style={{ flexShrink: 0 }} />
              Balance for <strong style={{ marginLeft: '3px' }}>{selectedTypeLabel}</strong>:&nbsp;
              <strong>{remaining} day{remaining !== 1 ? 's' : ''} remaining</strong>
              {days > 0 && remaining < days && (
                <span style={{ color: 'var(--color-danger)', marginLeft: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MdError size={13} /> Insufficient balance
                </span>
              )}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-danger)', fontSize: '0.8rem', marginBottom: '12px' }}>
              <MdError size={15} /> {error}
            </div>
          )}

          {/* Footer buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ height: '46px', padding: '0 24px', background: 'var(--bg-elevated)', border: 'none', borderRadius: '999px', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                height: '46px', padding: '0 28px',
                background: 'var(--color-primary)', color: '#fff',
                border: 'none', borderRadius: '999px',
                cursor: submitting ? 'not-allowed' : 'pointer',
                fontSize: '0.9rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: '8px',
                opacity: submitting ? 0.7 : 1, transition: 'opacity 0.2s',
              }}
            >
              <IoSendSharp size={15} />
              {submitting ? 'Submitting…' : (editingLeave ? 'Update Request' : 'Submit Request')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ApplyLeavePanel;
