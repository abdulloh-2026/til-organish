import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { PARTS_OF_SPEECH } from '../../config/languages.js';

const EMPTY = { word: '', translation: '', pronunciation: '', partOfSpeech: '', example: '', exampleTranslation: '' };

export default function WordFormModal({ open, onClose, onSubmit, initial, languageName }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const editing = Boolean(initial?._id);

  useEffect(() => {
    if (open) setForm(initial ? { ...EMPTY, ...initial } : EMPTY);
  }, [open, initial]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await onSubmit(form); } finally { setSaving(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'So‘zni tahrirlash' : `Yangi so‘z (${languageName})`}
      footer={<><button type="button" className="btn-secondary" onClick={onClose}>Bekor qilish</button><button form="word-form" className="btn-primary" disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Saqlash'}</button></>}>
      <form id="word-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">So‘z *</label><input className="input" value={form.word} onChange={set('word')} required maxLength={120} autoFocus /></div>
          <div><label className="label">Tarjimasi *</label><input className="input" value={form.translation} onChange={set('translation')} required maxLength={200} /></div>
          <div><label className="label">Talaffuzi</label><input className="input" value={form.pronunciation} onChange={set('pronunciation')} placeholder="masalan: privET" maxLength={120} /></div>
          <div>
            <label className="label">So‘z turkumi</label>
            <select className="input" value={form.partOfSpeech} onChange={set('partOfSpeech')}>
              <option value="">— tanlanmagan —</option>
              {PARTS_OF_SPEECH.map((p) => <option key={p} value={p}>{p}</option>)}
              {form.partOfSpeech && !PARTS_OF_SPEECH.includes(form.partOfSpeech) && <option value={form.partOfSpeech}>{form.partOfSpeech}</option>}
            </select>
          </div>
        </div>
        <div><label className="label">Misol gap</label><input className="input" value={form.example} onChange={set('example')} maxLength={400} /></div>
        <div><label className="label">Misol gap tarjimasi</label><input className="input" value={form.exampleTranslation} onChange={set('exampleTranslation')} maxLength={400} /></div>
      </form>
    </Modal>
  );
}
