import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Button, Chip, Stack } from '@mui/material';
import { editorActions as ed, saveTheme, deleteTheme } from '../store';
import { THEMES } from '../model/themes';
import PreviewPane from './PreviewPane';
import { Group, Text, Num, Select, Color, ImagePicker, PromptDialog } from './controls';

const FONTS = ['Inter, system-ui, sans-serif', 'Helvetica, Arial, sans-serif', 'Arial, sans-serif', 'Georgia, serif', '"Times New Roman", serif', '"Trebuchet MS", sans-serif', 'Verdana, sans-serif', '"Courier New", monospace'];

export default function DesignTab() {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const themes = useSelector((s) => s.formBuilder.library.themes);
  const [naming, setNaming] = useState(false);
  const d = form.design;
  const set = (patch) => dispatch(ed.updateDesign(patch));
  const color = (label, key) => <Color label={label} value={d[key]} onChange={(v) => set({ [key]: v })} />;
  const num = (label, key) => <Num label={label} value={d[key]} onChange={(v) => set({ [key]: v })} />;
  const select = (label, key, options) => <Select label={label} value={d[key]} onChange={(v) => set({ [key]: v })} options={options} />;

  return (
    <Box sx={{ display: 'grid', height: '100%', gridTemplateColumns: { xs: '1fr', md: '340px 1fr' } }}>
      <Box sx={{ overflowY: 'auto', p: 2, bgcolor: 'background.paper', borderRight: 1, borderColor: 'divider' }}>
        <Group title="Themes">
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {Object.entries(THEMES).map(([key, t]) => <Chip key={key} label={t.name} variant="outlined" onClick={() => dispatch(ed.applyThemeDesign(t.design))} />)}
            {themes.map((t) => <Chip key={t.id} label={t.name} color="primary" variant="outlined" onClick={() => dispatch(ed.applyThemeDesign(t.design))} onDelete={() => dispatch(deleteTheme(t.id))} />)}
          </Stack>
          <Button variant="outlined" size="small" onClick={() => setNaming(true)}>Save current as theme</Button>
        </Group>
        <Group title="Background">
          {color('Background Color', 'bgColor')}
          <ImagePicker label="Background Image" value={d.bgImage} onChange={(bgImage) => set({ bgImage })} />
          {color('Form Container Background', 'containerBg')}
          {color('Header Background', 'headerBg')}
          {color('Header Text Color', 'headerColor')}
        </Group>
        <Group title="Buttons">{color('Button Background Color', 'buttonBg')}{color('Button Text Color', 'buttonColor')}</Group>
        <Group title="Typography">
          {select('Font Family', 'fontFamily', [...new Set([...FONTS, d.fontFamily])].map((f) => [f, f.split(',')[0].replace(/["']/g, '')]))}
          {num('Font Size (px)', 'fontSize')}
          {color('Text Color', 'textColor')}
          {color('Label Color', 'labelColor')}
        </Group>
        <Group title="Inputs">{color('Input Background', 'inputBg')}{color('Input Border Color', 'inputBorderColor')}{num('Input Border Radius (px)', 'inputRadius')}</Group>
        <Group title="Form box">
          {num('Form Width (px)', 'formWidth')}
          {num('Form Minimum Height (px)', 'formMinHeight')}
          {num('Form Padding (px)', 'padding')}
          {select('Form Alignment', 'formAlign', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']])}
          {select('Label Position', 'labelPosition', [['top', 'Top'], ['left', 'Left'], ['hidden', 'Hidden']])}
        </Group>
        <Group title="Border & shadow">
          {select('Shadow', 'shadow', [['none', 'None'], ['soft', 'Soft'], ['medium', 'Medium'], ['strong', 'Strong']])}
          {num('Border Width (px)', 'borderWidth')}
          {select('Border Style', 'borderStyle', [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted'], ['double', 'Double']])}
          {color('Form Border Color', 'borderColor')}
          {num('Corner Radius (px)', 'borderRadius')}
        </Group>
        <Group title="Custom CSS">
          <Text label="CSS" multiline minRows={6} value={d.customCss} onChange={(customCss) => set({ customCss })}
            placeholder={'.fb-button { text-transform: uppercase; }'} slotProps={{ inputLabel: { shrink: true }, htmlInput: { style: { fontFamily: 'monospace', fontSize: 12 }, spellCheck: false } }} />
        </Group>
      </Box>
      <PreviewPane />
      <PromptDialog open={naming} title="Save theme" label="Theme name" onClose={() => setNaming(false)}
        onConfirm={(name) => { const { customCss, ...design } = d; dispatch(saveTheme({ name, design: { ...design, customCss } })); setNaming(false); }} />
    </Box>
  );
}
