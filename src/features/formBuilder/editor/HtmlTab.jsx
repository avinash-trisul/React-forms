import React, { useDeferredValue, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import CodeMirror from '@uiw/react-codemirror';
import { html as htmlLang } from '@codemirror/lang-html';
import { Alert, Box, Button, Snackbar, Stack } from '@mui/material';
import { editorActions as ed } from '../store';
import { generateHtml } from '../render/exportHtml';
import { ConfirmDialog } from './controls';

export function downloadFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/html;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function HtmlTab({ onVisual }) {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const generated = useMemo(() => generateHtml(form), [form.name, form.steps, form.design, form.settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const code = form.customHtml ?? generated;
  const preview = useDeferredValue(code);
  const extensions = useMemo(() => [htmlLang()], []);
  const [toast, setToast] = useState('');
  const [confirm, setConfirm] = useState(false);
  const edited = form.customHtml !== null;

  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setToast('HTML copied'); }
    catch { setToast('Copy was blocked by the browser. Select the code and copy it manually.'); }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ p: 1, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Button variant="contained" size="small" onClick={copy}>Copy HTML</Button>
        <Button variant="outlined" size="small" onClick={() => downloadFile(`${form.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'form'}.html`, code)}>Download HTML</Button>
        <Button size="small" onClick={onVisual}>Back to visual editor</Button>
        {edited && <Button size="small" color="warning" onClick={() => setConfirm(true)}>Discard HTML edits</Button>}
      </Stack>
      <Alert severity={edited ? 'warning' : 'info'} sx={{ borderRadius: 0 }}>
        {edited
          ? 'Hand-edited: this HTML is saved with the form and used for preview and download. Visual changes do not merge into it until you discard the edits.'
          : 'Generated from your visual design and kept in sync. Typing here creates a hand-edited copy.'}
      </Alert>
      <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gridTemplateRows: { xs: '1fr 1fr', md: '1fr' } }}>
        <Box sx={{ overflow: 'auto', minHeight: 0, fontSize: 13 }}>
          <CodeMirror value={code} extensions={extensions} theme="dark" height="100%" style={{ height: '100%' }}
            onChange={(value) => { if (value !== code) dispatch(ed.setCustomHtml(value)); }} />
        </Box>
        <iframe title="HTML preview" sandbox="allow-scripts allow-forms" srcDoc={preview} style={{ border: 0, width: '100%', height: '100%' }} />
      </Box>
      <ConfirmDialog open={confirm} title="Discard HTML edits?" text="The HTML will be regenerated from the visual design. You can still use Undo." confirmText="Discard"
        onClose={() => setConfirm(false)} onConfirm={() => { dispatch(ed.setCustomHtml(null)); setConfirm(false); }} />
      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
