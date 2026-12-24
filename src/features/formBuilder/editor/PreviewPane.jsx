import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Box, Button, IconButton, Snackbar, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import DesktopIcon from '@mui/icons-material/DesktopWindows';
import TabletIcon from '@mui/icons-material/TabletMac';
import PhoneIcon from '@mui/icons-material/PhoneIphone';
import RestartIcon from '@mui/icons-material/RestartAlt';
import { uiActions } from '../store';
import { getApi } from '../api/formsApi';
import Frame from '../render/Frame';
import PreviewForm from '../render/PreviewForm';

const WIDTHS = { desktop: '100%', tablet: 768, mobile: 390 };

export default function PreviewPane() {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const { device, previewRun } = useSelector((s) => s.formBuilder.ui);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  // Remount when steps are added or removed so React Hook Form starts from a clean registry.
  const shape = useMemo(() => JSON.stringify(form.steps.map((s) => s.id)), [form.steps]);
  const custom = form.customHtml !== null;

  const submitted = async (data) => {
    setResult(data);
    if (!form.settings.submission.store) return;
    try { await getApi().submissions.create(form.id, data); } catch (e) { setError(e.message); }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%', bgcolor: 'grey.200' }}>
      <Stack direction="row" spacing={2} justifyContent="center" alignItems="center" sx={{ p: 1, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <ToggleButtonGroup size="small" exclusive value={device} onChange={(e, v) => v && dispatch(uiActions.setDevice(v))}>
          <ToggleButton value="desktop" aria-label="Desktop preview"><DesktopIcon fontSize="small" /></ToggleButton>
          <ToggleButton value="tablet" aria-label="Tablet preview"><TabletIcon fontSize="small" /></ToggleButton>
          <ToggleButton value="mobile" aria-label="Mobile preview"><PhoneIcon fontSize="small" /></ToggleButton>
        </ToggleButtonGroup>
        <IconButton aria-label="Reset preview" onClick={() => { dispatch(uiActions.resetPreview()); setResult(null); }}><RestartIcon /></IconButton>
      </Stack>
      {custom && <Alert severity="info">Showing your hand-edited HTML. Visual changes will not appear until you discard the edits in the HTML Code tab.</Alert>}
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'flex', justifyContent: 'center', p: device === 'desktop' ? 0 : 2 }}>
        <Box data-testid="preview-viewport" sx={{ width: WIDTHS[device], flex: 'none', maxWidth: device === 'desktop' ? '100%' : 'none', height: '100%', bgcolor: '#fff', boxShadow: device === 'desktop' ? 0 : 6 }}>
          {custom
            ? <iframe key={previewRun} title="Form preview" sandbox="allow-scripts allow-forms" srcDoc={form.customHtml} style={{ border: 0, width: '100%', height: '100%' }} />
            : <Frame title="Form preview" design={form.design}><PreviewForm key={`${previewRun}-${shape}`} form={form} onSubmitted={submitted} /></Frame>}
        </Box>
      </Box>
      {result && (
        <Box sx={{ maxHeight: 180, overflow: 'auto', p: 1.5, bgcolor: 'grey.900', color: 'grey.100' }}>
          <Stack direction="row" justifyContent="space-between"><Typography variant="caption">Test submission received</Typography><Button size="small" color="inherit" onClick={() => setResult(null)}>Close</Button></Stack>
          <pre data-testid="payload" style={{ margin: 0, fontSize: 12 }}>{JSON.stringify(result, null, 2)}</pre>
        </Box>
      )}
      <Snackbar open={!!error} autoHideDuration={5000} onClose={() => setError('')} message={error} />
    </Box>
  );
}
