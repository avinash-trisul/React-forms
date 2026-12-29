import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Snackbar, Typography } from '@mui/material';
import FieldsIcon from '@mui/icons-material/DashboardCustomizeOutlined';
import { editorActions as ed } from '../store';
import { readHtml } from '../model/importHtml';

export const editFieldsSx = {
  flex: 'none', whiteSpace: 'nowrap', px: 2, borderRadius: '8px', border: '1px solid #fed7aa', bgcolor: '#fff7ed', color: '#c2410c', fontWeight: 600,
  '&:hover': { bgcolor: '#ffedd5' },
};

/** For hand-edited HTML: converts it into draggable fields. */
export default function ImportButton({ onImported }) {
  const dispatch = useDispatch();
  const html = useSelector((s) => s.formBuilder.editor.present.customHtml);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const read = async () => {
    setBusy(true);
    try { setResult(await readHtml(html)); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const apply = () => {
    const { warnings, fieldCount, ...form } = result;
    dispatch(ed.importForm(form));
    setResult(null);
    onImported();
  };

  return (
    <>
      <Button startIcon={<FieldsIcon />} disabled={busy} onClick={read} sx={editFieldsSx}>{busy ? 'Reading…' : 'Edit as form fields'}</Button>
      <Dialog open={!!result} onClose={() => setResult(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Convert to form fields?</DialogTitle>
        <DialogContent>
          <Typography paragraph>Found {result?.fieldCount} fields. They replace the fields in the builder, and the look is copied as closely as possible. You can Undo.</Typography>
          {result?.warnings.map((w) => <Typography key={w} variant="body2" color="text.secondary">• {w}</Typography>)}
        </DialogContent>
        <DialogActions><Button onClick={() => setResult(null)}>Cancel</Button><Button variant="contained" onClick={apply}>Convert</Button></DialogActions>
      </Dialog>
      <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError('')} message={error} />
    </>
  );
}
