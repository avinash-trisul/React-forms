import React from 'react';
import { Box, Button, Card, IconButton, Typography } from '@mui/material';
import MoreIcon from '@mui/icons-material/MoreVert';
import Thumbnail from './Thumbnail';
import { ORANGE, ORANGE_DARK, PEACH } from '../ui';

const overlayButton = { height: 38, borderRadius: '8px', fontSize: 13, fontWeight: 700, px: 2.5 };

/** Gallery card. Hover or keyboard focus blurs the picture and asks: Use or Preview. */
export default function TemplateCard({ template: t, busy, onUse, onPreview, onMenu }) {
  return (
    <Card variant="outlined" data-testid="template-card"
      sx={{
        position: 'relative', borderRadius: '14px', borderColor: 'rgba(254, 95, 0, 0.32)', transition: 'border-color .2s, box-shadow .2s',
        '&:hover, &:focus-within': { borderColor: ORANGE, boxShadow: '0 8px 20px rgba(254, 95, 0, 0.12)' },
        '&:hover .fb-thumb-pic, &:focus-within .fb-thumb-pic': { filter: 'blur(5px)' },
        '&:hover .fb-reveal, &:focus-within .fb-reveal': { opacity: 1, pointerEvents: 'auto' },
      }}>
      <Box sx={{ position: 'relative', height: 211, p: '11px', borderBottom: '1px solid rgba(254, 95, 0, 0.2)', boxSizing: 'border-box' }}>
        <Box className="fb-thumb-pic" sx={{ transition: 'filter .2s' }}><Thumbnail template={t} /></Box>
        <Box className="fb-reveal" sx={{ position: 'absolute', inset: '11px', borderRadius: '10px', bgcolor: 'rgba(15, 23, 42, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, opacity: 0, pointerEvents: 'none', transition: 'opacity .2s' }}>
          <Button variant="contained" disabled={busy} aria-label={`Use ${t.name}`} onClick={onUse}
            sx={{ ...overlayButton, bgcolor: ORANGE_DARK, color: '#fff', '&:hover': { bgcolor: '#9a3412' } }}>Use</Button>
          <Button variant="contained" aria-label={`Preview ${t.name}`} onClick={onPreview}
            sx={{ ...overlayButton, bgcolor: '#fff', color: '#111827', '&:hover': { bgcolor: '#f3f4f6' } }}>Preview</Button>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, pt: 2, pb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap fontSize={16} fontWeight={600} title={t.name}>{t.name}</Typography>
          <Typography noWrap fontSize={13} color="text.secondary">{t.label}</Typography>
        </Box>
        {/* A mouse shortcut; keyboard and screen readers use the Use button above. */}
        <Button className="fb-reveal" tabIndex={-1} aria-hidden="true" disabled={busy} onClick={onUse}
          sx={{ flex: 'none', minWidth: 52, height: 30, borderRadius: '999px', bgcolor: PEACH, color: ORANGE_DARK, fontSize: 13, fontWeight: 700, opacity: 0, pointerEvents: 'none', '&:hover': { bgcolor: '#ffd6bd' } }}>Use</Button>
      </Box>
      {onMenu && (
        <IconButton size="small" aria-label={`Template actions for ${t.name}`} onClick={onMenu}
          sx={{ position: 'absolute', top: 14, right: 14, bgcolor: 'background.paper', '&:hover': { bgcolor: 'background.paper' } }}><MoreIcon fontSize="small" /></IconButton>
      )}
    </Card>
  );
}
