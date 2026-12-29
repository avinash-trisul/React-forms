import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, FormControlLabel, Switch, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import { ORANGE } from '../ui';
import { editorActions as ed } from '../store';
import { FIELD_TYPES } from '../model/fieldTypes';
import { findNode } from '../model/tree';
import { Group, Text, Num, Select, Color, ImagePicker } from './controls';

export default function Properties() {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const selectedId = useSelector((s) => s.formBuilder.editor.selectedId);
  const stepIndex = useSelector((s) => s.formBuilder.editor.stepIndex);
  const node = selectedId ? findNode(form, selectedId)?.node : null;

  if (!node) {
    return (
      <Box sx={{ height: '100%', minHeight: 320, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', px: 4 }}>
        <Box sx={{ width: 80, height: 80, display: 'grid', placeItems: 'center', borderRadius: '16px', border: '2px dashed #bfdbfe', bgcolor: 'rgba(59, 130, 246, 0.07)' }}>
          <SettingsIcon sx={{ fontSize: 38, color: ORANGE, opacity: 0.6 }} />
        </Box>
        <Typography sx={{ mt: 3, fontSize: 18, fontWeight: 600 }}>No field selected</Typography>
        <Typography sx={{ mt: 1, maxWidth: 340 }} color="text.secondary">Select a field or the side image from the canvas to customize its settings.</Typography>
      </Box>
    );
  }

  const def = FIELD_TYPES[node.type];
  const has = (c) => def.caps.includes(c);
  const set = (patch) => dispatch(ed.updateField({ id: node.id, patch }));
  const v = node.validation || {};
  const setV = (patch) => set({ validation: { ...v, ...patch } });
  const style = node.style || {};
  const setS = (patch) => set({ style: { ...style, ...patch } });
  const toggle = (label, key) => (
    <FormControlLabel label={label} control={<Switch checked={!!node[key]} onChange={(e) => set({ [key]: e.target.checked })} />} />
  );
  const hidden = node.type === 'hidden';
  const hasRules = has('length') || has('minmax') || has('select') || has('daterange') || has('pattern') || node.multiple;
  const widths = [[25, '25%'], [33, '33%'], [50, '50%'], [66, '66%'], [75, '75%'], [100, '100%']];
  const aligns = [['left', 'Left'], ['center', 'Center'], ['right', 'Right']];

  return (
    <Box sx={{ p: 2 }} key={node.id}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>{def.label}</Typography>

      <Group title="Content">
        {!def.layout && <Text label={hidden ? 'Field name' : 'Field Label'} value={node.label} onChange={(label) => set({ label })} />}
        {!def.layout && <Text label="Submission name (optional)" value={node.key} onChange={(key) => set({ key })} />}
        {has('content') && <Text label={node.type === 'section' ? 'Section title' : 'Text'} value={node.content} multiline={node.type === 'paragraph'} minRows={node.type === 'paragraph' ? 3 : undefined} onChange={(content) => set({ content })} />}
        {has('level') && <Select label="Heading level" value={node.level} onChange={(level) => set({ level })} options={[[1, 'H1'], [2, 'H2'], [3, 'H3'], [4, 'H4']]} />}
        {has('imageSrc') && <><ImagePicker label="Image" value={node.src} onChange={(src) => set({ src })} /><Text label="Alt text" value={node.alt} onChange={(alt) => set({ alt })} /></>}
        {has('height') && <Num label="Height (px)" value={node.height} onChange={(height) => set({ height })} />}
        {has('placeholder') && <Text label="Placeholder" value={node.placeholder} onChange={(placeholder) => set({ placeholder })} />}
        {has('options') && (
          <Text label="Options (one per line)" multiline minRows={3} value={node.options.join('\n')}
            onChange={(t) => set({ options: t.split('\n') })}
            onBlur={() => set({ options: [...new Set(node.options.map((o) => o.trim()).filter(Boolean))] })} />
        )}
        {has('default') && (node.type === 'yesno'
          ? <Select label="Default Value" value={node.defaultValue} onChange={(defaultValue) => set({ defaultValue })} options={[['', 'None'], ['Yes', 'Yes'], ['No', 'No']]} />
          : ['dropdown', 'radio'].includes(node.type)
            ? <Select label="Default Value" value={node.options.includes(node.defaultValue) ? node.defaultValue : ''} onChange={(defaultValue) => set({ defaultValue })} options={[['', 'None'], ...node.options.map((o) => [o, o])]} />
            : <Text label="Default Value" value={node.defaultValue} type={['date', 'time'].includes(node.type) ? node.type : ['number', 'range', 'rating'].includes(node.type) ? 'number' : 'text'}
              slotProps={{ inputLabel: { shrink: true } }} onChange={(defaultValue) => set({ defaultValue })} />)}
        {!def.layout && !hidden && <>
          <Text label="Description" value={node.description} onChange={(description) => set({ description })} />
          <Text label="Help Text" value={node.helpText} onChange={(helpText) => set({ helpText })} />
          {toggle('Required', 'required')}
        </>}
        {has('rows') && <Num label="Rows" value={node.rows} onChange={(rows) => set({ rows })} />}
        {has('inlineOptions') && toggle('Show options in a row', 'inlineOptions')}
        {has('multiple') && toggle('Allow multiple selections', 'multiple')}
        {has('rating') && <Num label="Number of stars (2–10)" value={node.max} onChange={(max) => set({ max })} />}
        {has('range') && <><Num label="Minimum" value={node.min} onChange={(min) => set({ min })} /><Num label="Maximum" value={node.max} onChange={(max) => set({ max })} /><Num label="Step" value={node.step} onChange={(step) => set({ step })} /></>}
        {has('upload') && <>
          <Text label="Accepted types (e.g. .pdf,image/*)" value={node.accept} onChange={(accept) => set({ accept })} />
          <Num label="Max file size (MB)" value={node.maxSizeMB} onChange={(maxSizeMB) => set({ maxSizeMB })} />
          {toggle('Allow multiple files', 'multiple')}
        </>}
      </Group>

      {!def.layout && !hidden && hasRules && (
        <Group title="Validation Rules">
          {has('length') && <><Num label="Minimum Length" value={v.minLength} onChange={(minLength) => setV({ minLength })} /><Num label="Maximum Length" value={v.maxLength} onChange={(maxLength) => setV({ maxLength })} /></>}
          {has('minmax') && <><Num label="Minimum value" value={v.min} onChange={(min) => setV({ min })} /><Num label="Maximum value" value={v.max} onChange={(max) => setV({ max })} /></>}
          {has('daterange') && ['minDate', 'maxDate'].map((k) => <Text key={k} type="date" label={k === 'minDate' ? 'Earliest date' : 'Latest date'} value={v[k]} slotProps={{ inputLabel: { shrink: true } }} onChange={(val) => setV({ [k]: val })} />)}
          {(has('select') || node.multiple) && !has('upload') && <><Num label="Minimum selections" value={v.minSelect} onChange={(minSelect) => setV({ minSelect })} /><Num label="Maximum selections" value={v.maxSelect} onChange={(maxSelect) => setV({ maxSelect })} /></>}
          {has('pattern') && <><Text label="Pattern (regular expression)" value={v.pattern} onChange={(pattern) => setV({ pattern })} /><Text label="Pattern error message" value={v.patternMessage} onChange={(patternMessage) => setV({ patternMessage })} /></>}
        </Group>
      )}

      {!hidden && (
        <Group title="Layout">
          <Select label="Field Width" value={node.width} onChange={(width) => set({ width })} options={widths} />
          {(!def.layout || ['heading', 'paragraph', 'imageblock'].includes(node.type)) && <Select label="Field Alignment" value={node.align || 'left'} onChange={(align) => set({ align })} options={aligns} />}
          {!def.layout && <Select label="Label Position" value={node.labelPosition || ''} onChange={(labelPosition) => set({ labelPosition })} options={[['', 'Form default'], ['top', 'Top'], ['left', 'Left'], ['hidden', 'Hidden']]} />}
        </Group>
      )}

      {!hidden && (
        <Group title="Style">
          <Color label="Input Background Color" value={style.inputBg} onChange={(inputBg) => setS({ inputBg })} />
          <Color label="Border Color" value={style.borderColor} onChange={(borderColor) => setS({ borderColor })} />
          <Num label="Border Radius (px)" value={style.radius} onChange={(radius) => setS({ radius })} />
          <Num label="Font Size (px)" value={style.fontSize} onChange={(fontSize) => setS({ fontSize })} />
          <Color label="Label Color" value={style.labelColor} onChange={(labelColor) => setS({ labelColor })} />
        </Group>
      )}

      {form.steps.length > 1 && (
        <Group title="Step">
          <Select label="Move to step" value={form.steps[stepIndex].id} options={form.steps.map((s) => [s.id, s.title])}
            onChange={(stepId) => { if (stepId !== form.steps[stepIndex].id) dispatch(ed.moveFieldToStep({ id: node.id, stepId })); }} />
        </Group>
      )}
    </Box>
  );
}
