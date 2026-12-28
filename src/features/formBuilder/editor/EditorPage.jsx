import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, AppBar, Box, Button, Checkbox, CircularProgress, FormControlLabel, IconButton, Snackbar, Tab, Tabs, TextField, Toolbar, Tooltip, Typography } from '@mui/material';
import BackIcon from '@mui/icons-material/ArrowBack';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import { openForm, saveForm, saveTemplate, editorActions as ed, loadLibrary } from '../store';
import BuildTab from './BuildTab';
import DesignTab from './DesignTab';
import PreviewPane from './PreviewPane';
import HtmlTab from './HtmlTab';
import SettingsTab from './SettingsTab';
import { ConfirmDialog, PromptDialog } from './controls';
import ImportBanner from './ImportBanner';

export default function EditorPage() {
  const { formId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { present: form, past, future, dirty, saving, loadError } = useSelector((s) => s.formBuilder.editor);
  const templates = useSelector((s) => s.formBuilder.library.templates);
  const [tab, setTab] = useState('build');
  const [toast, setToast] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [asTemplate, setAsTemplate] = useState(false);
  const [overwrite, setOverwrite] = useState(false);

  useEffect(() => {
    dispatch(loadLibrary());
    dispatch(openForm(formId));
    return () => { dispatch(ed.closeEditor()); };
  }, [formId, dispatch]);

  const save = async (patch, message = 'Saved') => {
    const res = await dispatch(saveForm(patch));
    const ok = saveForm.fulfilled.match(res);
    setToast({ severity: ok ? 'success' : 'error', text: ok ? message : res.error.message });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 's') { e.preventDefault(); save(); return; }
      // Leave native undo alone while typing.
      if (e.target.closest?.('input, textarea, .cm-editor')) return;
      if (key === 'z') { e.preventDefault(); dispatch(e.shiftKey ? ed.redo() : ed.undo()); }
      if (key === 'y') { e.preventDefault(); dispatch(ed.redo()); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (loadError) return <Box sx={{ p: 4 }}><Alert severity="error" action={<Button onClick={() => navigate('..')}>Back</Button>}>Could not open this form: {loadError}</Alert></Box>;
  if (!form || form.id !== formId) return <Box sx={{ p: 8, textAlign: 'center' }}><CircularProgress aria-label="Loading form" /></Box>;

  const published = form.status === 'published';
  const source = templates.find((t) => t.id === form.templateId);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar variant="dense" sx={{ gap: 1, flexWrap: 'wrap', py: 0.5 }}>
          <IconButton aria-label="Back to dashboard" onClick={() => (dirty ? setLeaving(true) : navigate('..'))}><BackIcon /></IconButton>
          <TextField variant="standard" value={form.name} onChange={(e) => dispatch(ed.setName(e.target.value))} inputProps={{ 'aria-label': 'Form name' }} sx={{ width: 200 }} />
          <Typography variant="caption" color="text.secondary" sx={{ minWidth: 100 }}>{dirty ? 'Unsaved changes' : `${published ? 'Published' : 'Draft'} · saved`}</Typography>
          <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ flex: 1 }} variant="scrollable">
            {[['build', 'Build'], ['design', 'Design'], ['preview', 'Preview'], ['html', 'HTML Code'], ['settings', 'Settings']].map(([v, l]) => <Tab key={v} value={v} label={l} />)}
          </Tabs>
          <Tooltip title="Undo"><span><IconButton aria-label="Undo" disabled={!past.length} onClick={() => dispatch(ed.undo())}><UndoIcon /></IconButton></span></Tooltip>
          <Tooltip title="Redo"><span><IconButton aria-label="Redo" disabled={!future.length} onClick={() => dispatch(ed.redo())}><RedoIcon /></IconButton></span></Tooltip>
          <Button size="small" onClick={() => { setOverwrite(false); setAsTemplate(true); }}>Save as template</Button>
          <Button size="small" variant="outlined" disabled={saving} onClick={() => save()} startIcon={saving ? <CircularProgress size={14} /> : null}>Save</Button>
          <Button size="small" variant="contained" disabled={saving} onClick={() => save({ status: published ? 'draft' : 'published' }, published ? 'Unpublished' : 'Published')}>{published ? 'Unpublish' : 'Publish'}</Button>
          {published && !dirty && <Button size="small" onClick={() => navigate(`../${form.id}/view`)}>Open live form</Button>}
        </Toolbar>
      </AppBar>

      {form.customHtml !== null && tab !== 'settings' && <ImportBanner onImported={() => setTab('build')} />}

      <Box sx={{ flex: 1, minHeight: 0 }}>
        {tab === 'build' && <BuildTab />}
        {tab === 'design' && <DesignTab />}
        {tab === 'preview' && <PreviewPane />}
        {tab === 'html' && <HtmlTab onVisual={() => setTab('build')} />}
        {tab === 'settings' && <SettingsTab />}
      </Box>

      <ConfirmDialog open={leaving} title="Leave without saving?" text="Your unsaved changes will be lost." confirmText="Discard changes" onClose={() => setLeaving(false)} onConfirm={() => navigate('..')} />
      <PromptDialog open={asTemplate} title="Save as template" label="Template name" initial={form.name} onClose={() => setAsTemplate(false)}
        onConfirm={async (name) => {
          setAsTemplate(false);
          const res = await dispatch(saveTemplate({ id: overwrite ? source?.id : undefined, name, form }));
          setToast({ severity: saveTemplate.fulfilled.match(res) ? 'success' : 'error', text: saveTemplate.fulfilled.match(res) ? 'Template saved' : res.error.message });
        }}>
        {source && <FormControlLabel label={`Update existing template "${source.name}"`} control={<Checkbox checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />} />}
      </PromptDialog>
      <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {toast ? <Alert severity={toast.severity} variant="filled">{toast.text}</Alert> : undefined}
      </Snackbar>
    </Box>
  );
}
