import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// ── Shared patient data ───────────────────────────────────────────────────────
const RISK_STYLE = {
    high: { color: '#ef4444', bg: '#fff7f7', border: '#fca5a5', label: '🔴 High Risk', badge: 'badge-red' },
    medium: { color: '#f97316', bg: '#fff7ed', border: '#fed7aa', label: '🟡 Medium', badge: 'badge-yellow' },
    low: { color: '#22c55e', bg: '#f0fdf4', border: '#86efac', label: '🟢 Low Risk', badge: 'badge-green' },
};

const FILTERS = [
    { key: 'all', label: 'All Patients' },
    { key: 'high', label: '🔴 High Risk' },
    { key: 'medium', label: '🟡 Medium Risk' },
    { key: 'low', label: '🟢 Low Risk' },
    { key: 'recent', label: '📅 Recent (3 days)' },
];

function daysSince(dateStr) {
    const d = new Date(dateStr);
    return Math.floor((Date.now() - d) / 86400000);
}

export default function PatientList() {
    const navigate = useNavigate();
    const { user, fetchPatients } = useAuth();
    const [patients, setPatients] = useState([]);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        const load = async () => {
            const data = await fetchPatients();
            setPatients(data);
        };
        load();
    }, [fetchPatients]);

    const filtered = (patients || []).filter(p => {
        if (!p) return false;
        const matchQuery = !query.trim() ||
            (p.name || '').toLowerCase().includes(query.toLowerCase()) ||
            (p.phone || '').includes(query) ||
            (p.abha || '').toLowerCase().includes(query.toLowerCase()) ||
            (p.village || '').toLowerCase().includes(query.toLowerCase());

        const matchFilter =
            filter === 'all' ? true :
                filter === 'recent' ? (p.lastConsultation ? daysSince(p.lastConsultation) <= 3 : false) :
                    p.risk === filter;

        return matchQuery && matchFilter;
    });

    const counts = {
        all: (patients || []).length,
        high: (patients || []).filter(p => p?.risk === 'high').length,
        medium: (patients || []).filter(p => p?.risk === 'medium').length,
        low: (patients || []).filter(p => p?.risk === 'low').length,
        recent: (patients || []).filter(p => p?.lastConsultation && daysSince(p.lastConsultation) <= 3).length,
    };

    return (
        <div>
            {/* Header */}
            <div className="page-header">
                <h2>👥 Village Patient List</h2>
                <p>{user?.village || 'Rampur'} Village · {(patients || []).length} registered patients</p>
            </div>

            {/* Summary cards */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                    { label: 'Total', value: (patients || []).length, color: '#6366f1', emoji: '👥' },
                    { label: 'High Risk', value: counts.high, color: '#ef4444', emoji: '🔴' },
                    { label: 'Medium Risk', value: counts.medium, color: '#f97316', emoji: '🟡' },
                    { label: 'Low Risk', value: counts.low, color: '#22c55e', emoji: '🟢' },
                    { label: 'Recent Visits', value: counts.recent, color: '#0ea5e9', emoji: '📅' },
                ].map(s => (
                    <div key={s.label} style={{ padding: '10px 16px', background: `${s.color}10`, border: `1.5px solid ${s.color}30`, borderRadius: '12px', display: 'flex', gap: '8px', alignItems: 'center', minWidth: '100px' }}>
                        <span style={{ fontSize: '20px' }}>{s.emoji}</span>
                        <div>
                            <div style={{ fontWeight: 900, fontSize: '22px', color: s.color, lineHeight: 1 }}>{s.value}</div>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>{s.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Search + Filters */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {/* Search */}
                <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: '16px' }}>🔍</span>
                    <input
                        className="form-input"
                        style={{ paddingLeft: '36px' }}
                        placeholder="Search by name, village, phone, or ABHA ID..."
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                </div>
                {/* Filter pills */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {FILTERS.map(f => (
                        <button key={f.key}
                            onClick={() => setFilter(f.key)}
                            className={`btn btn-sm ${filter === f.key ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ fontSize: '12px' }}>
                            {f.label} {counts[f.key] !== undefined ? `(${counts[f.key]})` : ''}
                        </button>
                    ))}
                </div>
            </div>

            {/* Patient table */}
            {filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', fontSize: '14px' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🔍</div>
                    No patients found matching your search.
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {filtered.map(p => {
                        const rs = RISK_STYLE[p.risk] || RISK_STYLE.low;
                        const days = daysSince(p.lastConsultation || Date.now());
                        const isSelected = selected === p._id;
                        return (
                            <div key={p._id}
                                onClick={() => setSelected(isSelected ? null : p._id)}
                                style={{
                                    background: isSelected ? '#f0f4ff' : '#fff',
                                    border: `1.5px solid ${isSelected ? '#6366f1' : '#e2e8f0'}`,
                                    borderLeft: `4px solid ${rs.color}`,
                                    borderRadius: '12px',
                                    padding: '12px 16px',
                                    cursor: 'pointer',
                                    transition: 'all 180ms',
                                }}>
                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    {/* Avatar */}
                                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: `linear-gradient(135deg, #6366f1, #8b5cf6)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: '17px', flexShrink: 0 }}>
                                        {p.name.charAt(0)}
                                    </div>
                                    {/* Info */}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>{p.name}</div>
                                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                                            🏘️ {p.village || 'N/A'} &nbsp;·&nbsp; {p.age || '??'}y &nbsp;·&nbsp; 🩸 {p.bloodGroup || 'N/A'} &nbsp;·&nbsp; 📞 {p.phone || 'N/A'}
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{p.abha || 'No ABHA ID'}</div>
                                    </div>
                                    {/* Last consultation */}
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>{p.lastConsultation || 'No visit'}</div>
                                        <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: 700, marginTop: '2px' }}>{p.lastDiagnosis || 'Routine Checkup'}</div>
                                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>{p.lastConsultation ? (daysSince(p.lastConsultation) === 0 ? 'Today' : `${daysSince(p.lastConsultation)}d ago`) : '--'}</div>
                                    </div>
                                    {/* Risk badge */}
                                    <div style={{ flexShrink: 0 }}>
                                        <span className={`badge ${rs.badge}`} style={{ fontWeight: 800, fontSize: '11px', whiteSpace: 'nowrap' }}>
                                            {rs.label}
                                        </span>
                                        {p.riskReason && <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '3px', maxWidth: '110px', textAlign: 'right' }}>{p.riskReason}</div>}
                                    </div>
                                </div>

                                {/* Expanded row */}
                                {isSelected && (
                                    <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #e2e8f0', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                        <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); navigate('/healthworker/record-vitals'); }}>
                                            📈 Record Vitals
                                        </button>
                                        <button className="btn btn-sm btn-ghost" onClick={e => { e.stopPropagation(); navigate('/healthworker/consultation-requests'); }}>
                                            📋 Consultation
                                        </button>
                                        <button className="btn btn-sm btn-ghost" onClick={e => e.stopPropagation()}>
                                            📞 Call {p.phone}
                                        </button>
                                        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '4px 10px', background: rs.bg, border: `1px solid ${rs.border}`, borderRadius: '8px', color: rs.color, fontWeight: 700 }}>
                                            ⚕️ {p.lastDiagnosis}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Footer */}
            <div style={{ marginTop: '16px', padding: '10px 14px', background: '#f0f4ff', borderRadius: '10px', fontSize: '12px', color: '#4338ca', fontWeight: 600, textAlign: 'center' }}>
                🔴 High risk patients are those with chronic conditions or critical vitals. Click any row to expand options.
            </div>
        </div>
    );
}