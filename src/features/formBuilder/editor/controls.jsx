import React, { useState, useEffect } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, IconButton, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ClearIcon from '@mui/icons-material/Close';

export const Group = ({ title, children }) => (
  <Box sx={{ mb: 3 }}>
    <Typography variant="overline" color="text.secondary" component="h3">{title}</Typography>
    <Stack spacing={1.5} sx={{ mt: 0.5 }}>{children}</Stack>
  </Box>
);

export const Text = ({ label, value, onChange, ...rest }) => (
  <TextField size="small" fullWidth label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
);

export const Num = ({ label, value, onChange, ...rest }) => (
  <Text label={label} type="number" value={value} onChange={(v) => onChange(v === '' ? '' : Number(v))} {...rest} />
);

export const Select = ({ label, value, onChange, options }) => (
  <Text select label={label} value={value} onChange={onChange}
    slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
    {options.map(([v, l]) => <MenuItem key={String(v)} value={v}>{l}</MenuItem>)}
  </Text>
);

/** Colour swatch plus hex input. Empty means "inherit from theme". */
export function Color({ label, value, onChange }) {
  const hex = /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#ffffff';
  return (
    <Text label={label} value={value} onChange={onChange} placeholder="Theme default"
      slotProps={{
        inputLabel: { shrink: true },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <input type="color" aria-label={`${label} picker`} value={hex} onChange={(e) => onChange(e.target.value)}
                style={{ width: 26, height: 26, padding: 0, border: 0, background: 'none' }} />
            </InputAdornment>
          ),
          endAdornment: value ? <IconButton size="small" aria-label={`Reset ${label}`} onClick={() => onChange('')}><ClearIcon fontSize="inherit" /></IconButton> : null,
        },
      }} />
  );
}

export const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

export function ImagePicker({ label, value, onChange }) {
  const [error, setError] = useState('');
  const pick = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Choose an image file.'); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError('Image must be under 1.5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { setError(''); onChange(reader.result); };
    reader.readAsDataURL(file);
  };
  return (
    <Box>
      <Stack direction="row" spacing={1}>
        <Button component="label" variant="outlined" size="small">Upload {label}<input hidden type="file" accept="image/*" onChange={pick} /></Button>
        {value && <Button size="small" color="error" onClick={() => onChange('')}>Remove</Button>}
      </Stack>
      {error && <Typography variant="caption" color="error">{error}</Typography>}
      <Text sx={{ mt: 1.5 }} label={`${label} URL`} value={value?.startsWith('data:') ? '' : value} onChange={onChange}
        placeholder={value?.startsWith('data:') ? 'Uploaded image' : 'https://…'} slotProps={{ inputLabel: { shrink: true } }} />
    </Box>
  );
}

export function PromptDialog({ open, title, label, initial = '', confirmText = 'Save', onClose, onConfirm, children }) {
  const [value, setValue] = useState(initial);
  useEffect(() => { if (open) setValue(initial); }, [open, initial]);
  const submit = (e) => { e.preventDefault(); if (value.trim()) onConfirm(value.trim()); };
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth margin="dense" label={label} value={value} onChange={(e) => setValue(e.target.value)} />
          {children}
        </DialogContent>
        <DialogActions><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="contained" disabled={!value.trim()}>{confirmText}</Button></DialogActions>
      </form>
    </Dialog>
  );
}

export function ConfirmDialog({ open, title, text, confirmText = 'Delete', onClose, onConfirm }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><DialogContentText>{text}</DialogContentText></DialogContent>
      <DialogActions><Button onClick={onClose}>Cancel</Button><Button color="error" variant="contained" onClick={onConfirm}>{confirmText}</Button></DialogActions>
    </Dialog>
  );
}
