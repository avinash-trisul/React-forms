import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Checkbox, CircularProgress, Dialog, FormControlLabel, IconButton, InputBase, Menu, MenuItem, Snackbar, Tab, Tabs, Tooltip, Typography, useTheme } from '@mui/material';
import BackIcon from '@mui/icons-material/ArrowBack';
import CodeIcon from '@mui/icons-material/Code';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import EyeIcon from '@mui/icons-material/VisibilityOutlined';
import LightIcon from '@mui/icons-material/LightModeOutlined';
import DarkIcon from '@mui/icons-material/DarkModeOutlined';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import SendIcon from '@mui/icons-material/SendOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { openForm, saveForm, saveTemplate, editorActions as ed, loadLibrary } from '../store';
import DesignWorkspace from './DesignWorkspace';
import PreviewPane from './PreviewPane';
import SettingsTab, { ThankYouTab } from './SettingsTab';
import { ConfirmDialog, PromptDialog } from './controls';
import { ORANGE } from '../ui';
import logo from './logo';

export default function EditorPage() {
  const { formId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { present: form, past, future, dirty, saving, loadError } = useSelector((s) => s.formBuilder.editor);
  const templates = useSelector((s) => s.formBuilder.library.templates);
  const [tab, setTab] = useState('design');
  const [chosenMode, setMode] = useState(null);
  const [menu, setMenu] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const theme = useTheme().palette.mode;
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
  // Template and HTML forms open on the live preview; blank forms open on the canvas.
  const mode = chosenMode || (form.customHtml !== null || form.templateId ? 'preview' : 'fields');
  const fromMenu = (fn) => () => { setMenu(null); fn(); };
  const setTheme = (value) => document.documentElement.setAttribute('data-bs-theme', value);
  const square = { width: 52, height: 45, border: 1, borderColor: 'divider', borderRadius: '10px' };
  const outlined = { height: 45, minWidth: 104, borderRadius: '10px', borderColor: 'divider', fontSize: 15, fontWeight: 500 };
  const themeButton = (value, label, Icon) => (
    <IconButton aria-label={label} aria-pressed={theme === value} onClick={() => setTheme(value)}
      sx={{ width: 40, height: 35, borderRadius: '8px', color: theme === value ? '#fff' : 'text.secondary', bgcolor: theme === value ? ORANGE : 'transparent', '&:hover': { bgcolor: theme === value ? ORANGE : 'action.hover' } }}><Icon fontSize="small" /></IconButton>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}>
      <Box component="header" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, px: { xs: 1.5, md: 3.75 }, minHeight: 70, py: 0.5, boxSizing: 'border-box', borderBottom: 1, borderColor: 'divider' }}>
        <IconButton aria-label="Back to dashboard" onClick={() => (dirty ? setLeaving(true) : navigate('..'))} sx={{ ...square, width: 45 }}><BackIcon fontSize="small" /></IconButton>
        {/* The logo has dark lettering, so it sits on a light chip in dark mode. */}
        <Box component="img" src={logo} alt="goFox" sx={{ height: 36, borderRadius: 1, bgcolor: '#fff', display: { xs: 'none', sm: 'block' } }} />
        <Box sx={{ width: '1px', height: 26, mx: 1, bgcolor: 'divider', display: { xs: 'none', sm: 'block' } }} />
        <InputBase value={form.name} onChange={(e) => dispatch(ed.setName(e.target.value))} inputProps={{ 'aria-label': 'Form name' }} sx={{ flex: '1 1 160px', fontSize: 15, fontWeight: 600 }} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 0.5 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: dirty ? '#ef4444' : '#22c55e' }} />
          <Typography fontSize={15} color="text.secondary">{dirty ? 'Unsaved' : published ? 'Published' : 'Saved'}</Typography>
        </Box>
        <Button variant="outlined" color="inherit" startIcon={<CodeIcon />} onClick={() => { setTab('design'); setMode('html'); }} sx={outlined}>Code</Button>
        <Tooltip title="Settings and more"><IconButton aria-label="Settings and more" onClick={(e) => setMenu(e.currentTarget)} sx={square}><SettingsIcon fontSize="small" /></IconButton></Tooltip>
        <Tooltip title="Preview"><IconButton aria-label="Preview form" onClick={() => setPreviewing(true)} sx={square}><EyeIcon fontSize="small" /></IconButton></Tooltip>
        <Box sx={{ display: 'flex', gap: 0.5, p: '4px', border: 1, borderColor: 'divider', borderRadius: '10px', bgcolor: 'action.hover' }}>
          {themeButton('light', 'Light theme', LightIcon)}
          {themeButton('dark', 'Dark theme', DarkIcon)}
        </Box>
        <Button variant="outlined" color="inherit" disabled={saving} onClick={() => save()} startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />} sx={outlined}>Save</Button>
        <Button variant="contained" disabled={saving} startIcon={<SendIcon sx={{ transform: 'rotate(-35deg)' }} />} onClick={() => save({ status: 'published' }, 'Published')}
          sx={{ height: 45, minWidth: 136, borderRadius: '10px', fontSize: 15, fontWeight: 700, bgcolor: ORANGE, color: '#fff', '&:hover': { bgcolor: '#e25500' } }}>Publish</Button>
      </Box>

      <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable" sx={{ flex: 'none', px: { md: 2.5 }, borderBottom: 1, borderColor: 'divider', minHeight: 50, '& .MuiTab-root': { minHeight: 50, textTransform: 'none', fontSize: 17, px: 3 } }}>
        <Tab value="design" label="Design" />
        <Tab value="settings" label="Settings" />
        <Tab value="thanks" label="Thank You Settings" />
      </Tabs>

      <Box sx={{ flex: 1, minHeight: 0 }}>
        {tab === 'design' && <DesignWorkspace mode={mode} onMode={setMode} />}
        {tab === 'settings' && <SettingsTab />}
        {tab === 'thanks' && <ThankYouTab />}
      </Box>

      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem onClick={fromMenu(() => setTab('settings'))}>Form settings</MenuItem>
        <MenuItem disabled={!past.length} onClick={fromMenu(() => dispatch(ed.undo()))}>Undo</MenuItem>
        <MenuItem disabled={!future.length} onClick={fromMenu(() => dispatch(ed.redo()))}>Redo</MenuItem>
        <MenuItem onClick={fromMenu(() => { setOverwrite(false); setAsTemplate(true); })}>Save as template</MenuItem>
        {published && <MenuItem onClick={fromMenu(() => save({ status: 'draft' }, 'Unpublished'))}>Unpublish</MenuItem>}
        {published && !dirty && <MenuItem onClick={fromMenu(() => navigate(`../${form.id}/view`))}>Open live form</MenuItem>}
      </Menu>
      <Dialog open={previewing} onClose={() => setPreviewing(false)} fullScreen aria-label="Form preview">
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 0.5 }}><IconButton aria-label="Close preview" onClick={() => setPreviewing(false)}><CloseIcon /></IconButton></Box>
        <Box sx={{ flex: 1, minHeight: 0 }}><PreviewPane /></Box>
      </Dialog>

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
