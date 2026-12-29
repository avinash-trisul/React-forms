import React, { useMemo } from 'react';
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import { templateHtml } from './Thumbnail';
import { ORANGE } from '../ui';

export default function TemplatePreview({ template, busy, onClose, onUse }) {
  const html = useMemo(() => (template ? templateHtml(template) : ''), [template]);
  return (
    <Dialog open={!!template} onClose={onClose} fullWidth maxWidth={false} aria-labelledby="fb-preview-title"
      PaperProps={{ sx: { maxWidth: 720, borderRadius: '16px', height: 'min(888px, calc(100% - 32px))', m: 2 } }}>
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 3, py: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box component="h2" id="fb-preview-title" sx={{ m: 0, fontSize: 16, fontWeight: 500, minWidth: 0 }}>{template?.name}</Box>
        <Chip size="small" label={template?.label} sx={{ bgcolor: '#f4cbff', color: '#7e22ce', fontWeight: 500 }} />
        <IconButton aria-label="Close preview" onClick={onClose} sx={{ ml: 'auto' }}><CloseIcon fontSize="small" /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: '0 !important', bgcolor: (t) => (t.palette.mode === 'dark' ? 'background.default' : '#e9edf2') }}>
        <Box sx={{ height: '100%', p: { xs: 1, sm: 4 }, pb: { xs: 0, sm: 0 }, boxSizing: 'border-box' }}>
          <iframe title="Template preview" sandbox="allow-scripts allow-forms" srcDoc={html} style={{ display: 'block', border: 0, width: '100%', height: '100%' }} />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1, borderTop: 1, borderColor: 'divider' }}>
        <Button variant="outlined" color="inherit" onClick={onClose} sx={{ borderRadius: '8px', borderColor: 'divider', px: 2.5 }}>Close</Button>
        <Button variant="contained" startIcon={<CheckIcon />} disabled={busy} onClick={() => onUse(template)}
          sx={{ borderRadius: '8px', bgcolor: ORANGE, color: '#fff', px: 2.5, '&:hover': { bgcolor: '#e25500' } }}>Use Template</Button>
      </DialogActions>
    </Dialog>
  );
}
