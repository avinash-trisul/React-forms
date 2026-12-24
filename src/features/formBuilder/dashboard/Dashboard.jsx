import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardActionArea, CardActions, CardContent, Chip, CircularProgress, Container, IconButton, InputAdornment, Menu, MenuItem,
  Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import MoreIcon from '@mui/icons-material/MoreVert';
import { loadLibrary, createForm, renameForm, duplicateForm, deleteForm, deleteTemplate, saveTemplate, clearLibraryError } from '../store';
import { BUILTIN_TEMPLATES } from '../model/templates';
import { ConfirmDialog, PromptDialog } from '../editor/controls';

const date = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 2 };

export default function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { forms, templates, loading, error } = useSelector((s) => s.formBuilder.library);
  const [tab, setTab] = useState('forms');
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dispatch(loadLibrary()); }, [dispatch]);

  const match = (x) => x.name.toLowerCase().includes(query.trim().toLowerCase());
  const sorted = [...forms].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const shown = sorted.filter(match);

  const create = async (source) => {
    setBusy(true);
    const res = await dispatch(createForm(source));
    setBusy(false);
    if (createForm.fulfilled.match(res)) navigate(res.payload.id);
  };

  const action = (fn) => () => { const { form } = menu; setMenu(null); fn(form); };

  const templateCard = (t, custom) => (
    <Card key={t.id} variant="outlined">
      <CardActionArea disabled={busy} onClick={() => create(custom ? { ...t.form, name: t.name, templateId: t.id } : t.build())} aria-label={`Use ${t.name}`}>
        <CardContent sx={{ minHeight: 96 }}>
          <Typography fontWeight={700}>{t.name}</Typography>
          <Typography variant="body2" color="text.secondary">{t.description || 'Saved template'}</Typography>
        </CardContent>
      </CardActionArea>
      {custom && (
        <CardActions>
          <Button size="small" onClick={() => dispatch(saveTemplate({ name: `${t.name} (copy)`, form: t.form }))}>Duplicate</Button>
          <Button size="small" onClick={() => create({ ...t.form, name: t.name, templateId: t.id })}>Edit</Button>
          <Button size="small" color="error" onClick={() => setDeleting({ kind: 'template', item: t })}>Delete</Button>
        </CardActions>
      )}
    </Card>
  );

  return (
    <Box sx={{ height: '100%', overflowY: 'auto', bgcolor: 'grey.50' }}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
          <Typography variant="h4" component="h1" fontWeight={800}>Form Builder</Typography>
          <Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <AddIcon />} disabled={busy} onClick={() => create()}>Create New Form</Button>
        </Stack>
        {error && <Alert severity="error" sx={{ mt: 2 }} onClose={() => dispatch(clearLibraryError())}>{error}</Alert>}

        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} sx={{ my: 3 }}>
          <Tabs value={tab} onChange={(e, v) => setTab(v)}><Tab value="forms" label="My Forms" /><Tab value="templates" label="Form Templates" /></Tabs>
          <TextField size="small" placeholder={tab === 'forms' ? 'Search forms' : 'Search templates'} value={query} onChange={(e) => setQuery(e.target.value)}
            inputProps={{ 'aria-label': 'Search' }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} />
        </Stack>

        {loading && !forms.length && tab === 'forms' ? <Box sx={{ textAlign: 'center', p: 6 }}><CircularProgress aria-label="Loading" /></Box> : tab === 'forms' ? (
          <>
            {!query && sorted.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="h6" gutterBottom>Recently edited</Typography>
                <Box sx={grid}>
                  {sorted.slice(0, 4).map((f) => (
                    <Card key={f.id} variant="outlined"><CardActionArea onClick={() => navigate(f.id)}><CardContent>
                      <Typography fontWeight={700} noWrap>{f.name}</Typography>
                      <Typography variant="caption" color="text.secondary">Edited {date(f.updatedAt)}</Typography>
                    </CardContent></CardActionArea></Card>
                  ))}
                </Box>
              </Box>
            )}
            <Typography variant="h6" gutterBottom>My Forms</Typography>
            {!shown.length ? <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}><Typography color="text.secondary">{query ? 'No forms match your search.' : 'No forms yet. Create one or start from a template.'}</Typography></Paper> : (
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
          </>
        ) : (
          <>
            {templates.length > 0 && <><Typography variant="h6" gutterBottom>Your templates</Typography><Box sx={{ ...grid, mb: 4 }}>{templates.filter(match).map((t) => templateCard(t, true))}</Box></>}
            <Typography variant="h6" gutterBottom>Ready-made templates</Typography>
            <Box sx={grid}>{BUILTIN_TEMPLATES.filter(match).map((t) => templateCard(t, false))}</Box>
          </>
        )}
      </Container>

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
