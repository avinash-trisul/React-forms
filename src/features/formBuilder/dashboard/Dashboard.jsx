import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, ButtonBase, Chip, CircularProgress, IconButton, InputAdornment, Menu, MenuItem,
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import MoreIcon from '@mui/icons-material/MoreVert';
import { loadLibrary, createForm, renameForm, duplicateForm, deleteForm, deleteTemplate, saveTemplate, clearLibraryError } from '../store';
import { BUILTIN_TEMPLATES } from '../model/templates';
import { CATEGORIES } from '../model/categories';
import TemplateCard from './TemplateCard';
import TemplatePreview from './TemplatePreview';
import { ORANGE } from '../ui';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import BusinessCenterOutlinedIcon from '@mui/icons-material/BusinessCenterOutlined';
import CableIcon from '@mui/icons-material/Cable';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import PanToolAltOutlinedIcon from '@mui/icons-material/PanToolAltOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import { ConfirmDialog, PromptDialog } from '../editor/controls';

const date = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');

const ICONS = {
  all: GridViewOutlinedIcon, business: BusinessCenterOutlinedIcon, lead: CableIcon, ecommerce: ShoppingCartOutlinedIcon, rules: CallSplitIcon,
  order: Inventory2OutlinedIcon, feedback: RateReviewOutlinedIcon, requests: PanToolAltOutlinedIcon, working: AssignmentOutlinedIcon,
  contact: MailOutlineIcon, rsvp: EventOutlinedIcon, registration: PersonAddAltIcon, mine: DescriptionOutlinedIcon,
};

function SideItem({ id, label, count, active, onClick }) {
  const Icon = ICONS[id];
  return (
    <ButtonBase onClick={onClick} aria-current={active ? 'true' : undefined}
      sx={{ width: '100%', justifyContent: 'flex-start', gap: 1.5, px: 2, height: 39, flex: 'none', borderRadius: '14px', fontSize: 15, fontWeight: active ? 700 : 500,
        color: active ? ORANGE : 'text.secondary', border: '2px solid', borderColor: active ? ORANGE : 'transparent',
        bgcolor: active ? 'rgba(254, 95, 0, 0.13)' : 'transparent', '&:hover': { bgcolor: 'rgba(254, 95, 0, 0.08)' },
        '&.Mui-focusVisible': { borderColor: ORANGE } }}>
      <Icon sx={{ fontSize: 18 }} />{label}
      {count !== undefined && <Box component="span" sx={{ ml: 'auto', fontSize: 13 }}>{count}</Box>}
    </ButtonBase>
  );
}

export default function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { forms, templates, loading, error } = useSelector((s) => s.formBuilder.library);
  const [view, setView] = useState('all');
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(null);
  const [templateMenu, setTemplateMenu] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => { dispatch(loadLibrary()); }, [dispatch]);

  const match = (x) => x.name.toLowerCase().includes(query.trim().toLowerCase());
  const sorted = [...forms].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const shown = sorted.filter(match);
  // Saved templates are listed under "Working Forms".
  const library = [
    ...templates.map((t) => ({ ...t, custom: true, category: 'working', label: 'Saved template' })),
    ...BUILTIN_TEMPLATES,
  ];
  const cards = library.filter((t) => (view === 'all' || t.category === view) && match(t));

  const create = async (source) => {
    setBusy(true);
    const res = await dispatch(createForm(source));
    setBusy(false);
    if (createForm.fulfilled.match(res)) navigate(res.payload.id);
  };

  const action = (fn) => () => { const { form } = menu; setMenu(null); fn(form); };

  const use = (t) => create(t.custom ? { ...t.form, name: t.name, templateId: t.id } : { ...t.build(), templateId: t.id });
  const templateCard = (t) => (
    <TemplateCard key={t.id} template={t} busy={busy} onUse={() => use(t)} onPreview={() => setPreview(t)}
      onMenu={t.custom ? (e) => setTemplateMenu({ el: e.currentTarget, template: t }) : undefined} />
  );

  const templateAction = (fn) => () => { const { template } = templateMenu; setTemplateMenu(null); fn(template); };
  const open = (id) => () => { setView(id); setQuery(''); };

  return (
    <Box sx={{ height: '100%', overflow: 'hidden', bgcolor: 'background.default', p: { xs: 0, md: 1.75 }, boxSizing: 'border-box' }}>
      <Box sx={{ height: '100%', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: { md: '16px' }, overflow: 'hidden' }}>
        <Box component="aside" sx={{ width: { md: 255 }, maxHeight: { xs: '40%', md: 'none' }, flex: 'none', overflowY: 'auto', p: '10px', boxSizing: 'border-box', borderRight: { md: 1 }, borderBottom: { xs: 1, md: 0 }, borderColor: { xs: 'divider', md: 'divider' }, display: 'flex', flexDirection: 'column' }}>
          <Typography sx={{ px: 1.75, pt: 1.5, pb: 1.5, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'text.secondary' }}>CATEGORIES</Typography>
          <SideItem id="all" label="All" count={library.length} active={view === 'all'} onClick={open('all')} />
          {CATEGORIES.map(([id, label]) => <SideItem key={id} id={id} label={label} active={view === id} onClick={open(id)} />)}

          <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <SideItem id="mine" label="My Forms" count={forms.length} active={view === 'mine'} onClick={open('mine')} />
            <Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <AddIcon />} disabled={busy} onClick={() => create()}
              sx={{ flex: 'none', borderRadius: '14px', bgcolor: ORANGE, color: '#fff', '&:hover': { bgcolor: '#e25500' } }}>Create New Form</Button>
            <TextField size="small" placeholder={view === 'mine' ? 'Search forms' : 'Search templates'} value={query} onChange={(e) => setQuery(e.target.value)}
              inputProps={{ 'aria-label': 'Search' }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
          </Box>
        </Box>

        <Box component="main" sx={{ flex: 1, minWidth: 0, minHeight: 0, overflowY: 'auto', p: 2 }}>
          {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => dispatch(clearLibraryError())}>{error}</Alert>}
          {view !== 'mine' ? (
            cards.length ? <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>{cards.map(templateCard)}</Box>
              : <Typography color="text.secondary" sx={{ p: 5, textAlign: 'center' }}>{query ? 'No templates match your search.' : 'No templates in this category yet.'}</Typography>
          ) : loading && !forms.length ? <Box sx={{ textAlign: 'center', p: 6 }}><CircularProgress aria-label="Loading" /></Box>
            : !shown.length ? <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}><Typography color="text.secondary">{query ? 'No forms match your search.' : 'No forms yet. Create one or start from a template.'}</Typography></Paper> : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead><TableRow><TableCell>Form name</TableCell><TableCell>Status</TableCell><TableCell>Created</TableCell><TableCell>Last modified</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
                  <TableBody>
                    {shown.map((f) => (
                      <TableRow key={f.id} hover>
                        <TableCell><Button onClick={() => navigate(f.id)} sx={{ textTransform: 'none' }}>{f.name}</Button></TableCell>
                        <TableCell><Chip size="small" label={f.status === 'published' ? 'Published' : 'Draft'} color={f.status === 'published' ? 'success' : 'default'} /></TableCell>
                        <TableCell>{date(f.createdAt)}</TableCell>
                        <TableCell>{date(f.updatedAt)}</TableCell>
                        <TableCell align="right"><IconButton aria-label={`Actions for ${f.name}`} onClick={(e) => setMenu({ el: e.currentTarget, form: f })}><MoreIcon /></IconButton></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
        </Box>
      </Box>

      <TemplatePreview template={preview} busy={busy} onClose={() => setPreview(null)} onUse={use} />
      <Menu anchorEl={templateMenu?.el} open={!!templateMenu} onClose={() => setTemplateMenu(null)}>
        <MenuItem onClick={templateAction((t) => use(t))}>Edit</MenuItem>
        <MenuItem onClick={templateAction((t) => dispatch(saveTemplate({ name: `${t.name} (copy)`, form: t.form })))}>Duplicate</MenuItem>
        <MenuItem onClick={templateAction((t) => setDeleting({ kind: 'template', item: t }))} sx={{ color: 'error.main' }}>Delete</MenuItem>
      </Menu>
      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem onClick={action((f) => navigate(f.id))}>Edit</MenuItem>
        <MenuItem onClick={action((f) => setRenaming(f))}>Rename</MenuItem>
        <MenuItem onClick={action((f) => dispatch(duplicateForm(f.id)))}>Duplicate</MenuItem>
        {menu?.form.status === 'published' && <MenuItem onClick={action((f) => navigate(`${f.id}/view`))}>Open live form</MenuItem>}
        <MenuItem onClick={action((f) => setDeleting({ kind: 'form', item: f }))} sx={{ color: 'error.main' }}>Delete</MenuItem>
      </Menu>
      <PromptDialog open={!!renaming} title="Rename form" label="Form name" initial={renaming?.name} onClose={() => setRenaming(null)}
        onConfirm={(name) => { dispatch(renameForm({ id: renaming.id, name })); setRenaming(null); }} />
      <ConfirmDialog open={!!deleting} title={`Delete ${deleting?.kind}?`} text={`"${deleting?.item.name}" will be permanently deleted.`} onClose={() => setDeleting(null)}
        onConfirm={() => { dispatch((deleting.kind === 'form' ? deleteForm : deleteTemplate)(deleting.item.id)); setDeleting(null); }} />
    </Box>
  );
}
