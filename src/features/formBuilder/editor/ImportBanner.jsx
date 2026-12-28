import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Snackbar, Typography } from '@mui/material';
import { editorActions as ed } from '../store';
import { readHtml } from '../model/importHtml';

/** Shown while a form is hand-edited HTML; converts it into draggable fields. */
export default function ImportBanner({ onImported }) {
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
      <Alert severity="warning" sx={{ borderRadius: 0 }}
        action={<Button color="inherit" variant="outlined" size="small" disabled={busy} onClick={read}>{busy ? 'Reading…' : 'Edit as form fields'}</Button>}>
        This form is your own HTML. To drag, add and edit its fields in Build and Design, convert it first.
      </Alert>
      <Dialog open={!!result} onClose={() => setResult(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Convert to form fields?</DialogTitle>
        <DialogContent>
          <Typography paragraph>Found {result?.fieldCount} fields. They replace the fields now in Build, and the look is copied as closely as possible. You can Undo.</Typography>
          {result?.warnings.map((w) => <Typography key={w} variant="body2" color="text.secondary">• {w}</Typography>)}
        </DialogContent>
        <DialogActions><Button onClick={() => setResult(null)}>Cancel</Button><Button variant="contained" onClick={apply}>Convert</Button></DialogActions>
      </Dialog>
      <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError('')} message={error} />
    </>
  );
}
