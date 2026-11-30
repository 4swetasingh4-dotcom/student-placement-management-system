import { useCallback, useEffect, useState } from 'react';
import { Building2, ExternalLink, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';

const TIERS = ['Super Dream', 'Dream', 'Core', 'Startup'];

const EMPTY_COMPANY = {
  name: '',
  industry: '',
  location: '',
  website: '',
  tier: 'Dream',
  hr_name: '',
  hr_email: '',
  hr_phone: '',
  description: ''
};

export default function CompaniesPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COMPANY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.companies.list({ search, tier });
      setCompanies(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, tier, showToast]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_COMPANY);
    setModalOpen(true);
  };

  const openEdit = (company) => {
    setEditing(company);
    setForm({
      name: company.name,
      industry: company.industry,
      location: company.location,
      website: company.website || '',
      tier: company.tier,
      hr_name: company.hr_name,
      hr_email: company.hr_email,
      hr_phone: company.hr_phone || '',
      description: company.description || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.companies.update(editing.id, form);
        showToast('Company updated.', 'success');
      } else {
        await api.companies.create(form);
        showToast('Company added.', 'success');
      }
      setModalOpen(false);
      loadCompanies();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.companies.remove(deleteTarget.id);
      showToast('Company deleted.', 'success');
      setDeleteTarget(null);
      loadCompanies();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 style={{ margin: 0 }}>Recruiting Companies</h2>
          <p className="page-subtitle">Partner organizations visiting campus and their HR points of contact.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Company
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Search companies by name, industry, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={tier} onChange={(e) => setTier(e.target.value)}>
          <option value="ALL">All Tiers</option>
          {TIERS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading companies...</div>
      ) : companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description="No recruiting companies match your current filter."
        />
      ) : (
        <div className="cards-grid">
          {companies.map((c) => (
            <div key={c.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{c.name}</h3>
                  <div className="muted" style={{ marginTop: 2 }}>
                    {c.industry}
                  </div>
                </div>
                <StatusBadge status={c.tier} />
              </div>

              {c.description && (
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{c.description}</p>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
                  <MapPin size={14} /> {c.location}
                </div>
                <div>
                  <strong>HR:</strong> {c.hr_name} · <span className="muted">{c.hr_email}</span>
                </div>
                <div>
                  <strong>Active Drives:</strong> {c.open_jobs ?? 0} open / {c.total_jobs ?? 0} total
                </div>
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                {c.website ? (
                  <a
                    href={c.website}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.84rem' }}
                  >
                    Website <ExternalLink size={13} />
                  </a>
                ) : (
                  <span className="muted">No website listed</span>
                )}

                {isAdmin && (
                  <div className="icon-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => setDeleteTarget(c)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        title={editing ? `Edit Company — ${editing.name}` : 'Add Recruiting Company'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="company-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Company'}
            </button>
          </>
        }
      >
        <form id="company-form" onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label>Company Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Industry</label>
            <input required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Location</label>
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Placement Tier</label>
            <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>HR Contact Name</label>
            <input required value={form.hr_name} onChange={(e) => setForm({ ...form, hr_name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>HR Email</label>
            <input
              type="email"
              required
              value={form.hr_email}
              onChange={(e) => setForm({ ...form, hr_email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>HR Phone</label>
            <input value={form.hr_phone} onChange={(e) => setForm({ ...form, hr_phone: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Website</label>
            <input
              type="url"
              placeholder="https://..."
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>
          <div className="form-field full-span">
            <label>Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Company"
        message={`Delete ${deleteTarget?.name}? All job opportunities under this company will also be removed.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={saving}
      />
    </div>
  );
}
