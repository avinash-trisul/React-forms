/* Palette + canvas + properties, wired with dnd-kit. */
import React, { useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, PointerSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import { Box, Button, ButtonBase, Chip, IconButton, Paper, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import DragIcon from '@mui/icons-material/DragIndicator';
import CopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import UpIcon from '@mui/icons-material/KeyboardArrowUp';
import DownIcon from '@mui/icons-material/KeyboardArrowDown';
import LeftIcon from '@mui/icons-material/ChevronLeft';
import RightIcon from '@mui/icons-material/ChevronRight';
import AddIcon from '@mui/icons-material/Add';
import { editorActions as ed, uiActions } from '../store';
import { FIELD_TYPES, isLayout } from '../model/fieldTypes';
import { findNode } from '../model/tree';
import { FieldView, LayoutView, wrapperStyle, itemStyle } from '../render/FieldView';
import { buildCss, splitImports } from '../render/css';
import Properties from './Properties';

const GROUPS = [...new Set(Object.values(FIELD_TYPES).map((d) => d.group))];

function PaletteItem({ type }) {
  const dispatch = useDispatch();
  const { setNodeRef, listeners, attributes } = useDraggable({ id: `new:${type}`, data: { kind: 'new', type } });
  return (
    <ButtonBase ref={setNodeRef} {...attributes} {...listeners} onClick={() => dispatch(ed.addField({ type }))}
      sx={{ justifyContent: 'flex-start', gap: 0.5, p: 0.75, border: 1, borderColor: 'divider', borderRadius: 1, fontSize: 13, cursor: 'grab', bgcolor: 'background.paper', textAlign: 'left', touchAction: 'none', '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' } }}>
      <DragIcon fontSize="small" color="disabled" />{FIELD_TYPES[type].label}
    </ButtonBase>
  );
}

function Palette() {
  return (
    <Box component="nav" aria-label="Form elements" sx={{ p: 1.5 }}>
      <Typography variant="caption" color="text.secondary">Drag onto the canvas, or click to add.</Typography>
      {GROUPS.map((group) => (
        <Box key={group} sx={{ mt: 1.5 }}>
          <Typography variant="overline" color="text.secondary">{group}</Typography>
          <Stack spacing={0.75}>
            {Object.keys(FIELD_TYPES).filter((t) => FIELD_TYPES[t].group === group).map((t) => <PaletteItem key={t} type={t} />)}
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

function DropList({ containerId, nodes, empty }) {
  const { setNodeRef } = useDroppable({ id: containerId, data: { kind: 'container', containerId } });
  const over = useSelector((s) => s.formBuilder.ui.over);
  const active = over?.containerId === containerId && !over.targetId;
  return (
    <div ref={setNodeRef} className="fb-list" data-container={containerId}
      style={{ minHeight: nodes.length ? 16 : 56, margin: 0, outline: active ? '2px dashed #4f46e5' : undefined }}>
      {nodes.map((node, index) => <CanvasNode key={node.id} node={node} index={index} containerId={containerId} />)}
      {!nodes.length && (
        <Box sx={{ width: '100%', border: '1px dashed #94a3b8', borderRadius: 1, p: 1.5, textAlign: 'center', fontSize: 13, opacity: 0.7 }}>{empty || 'Drop fields here'}</Box>
      )}
    </div>
  );
}

function CanvasNode({ node, index, containerId }) {
  const dispatch = useDispatch();
  const selected = useSelector((s) => s.formBuilder.editor.selectedId === node.id);
  const design = useSelector((s) => s.formBuilder.editor.present.design);
  const settings = useSelector((s) => s.formBuilder.editor.present.settings);
  const over = useSelector((s) => (s.formBuilder.ui.over?.targetId === node.id ? s.formBuilder.ui.over : null));
  const data = { kind: 'node', id: node.id, containerId, index };
  const drag = useDraggable({ id: node.id, data });
  const drop = useDroppable({ id: `over:${node.id}`, data });
  const layout = isLayout(node.type);
  const act = (fn) => (e) => { e.stopPropagation(); dispatch(fn); };

  const tools = [
    ['Move up', UpIcon, ed.nudgeField({ id: node.id, delta: -1 })],
    ['Move down', DownIcon, ed.nudgeField({ id: node.id, delta: 1 })],
    ['Duplicate', CopyIcon, ed.duplicateField(node.id)],
    ['Delete', DeleteIcon, ed.deleteField(node.id)],
  ];

  const labelSlot = !layout && (
    <span className="fb-label-size" data-value={node.label}><input size={1} className="fb-label-edit" aria-label="Field label" value={node.label}
      onFocus={() => dispatch(ed.selectField(node.id))}
      onPointerDown={(e) => e.stopPropagation()}
      onChange={(e) => dispatch(ed.updateField({ id: node.id, patch: { label: e.target.value } }))} /></span>
  );

  return (
    <Box ref={(el) => { drag.setNodeRef(el); drop.setNodeRef(el); }} className="fb-item" data-node={node.id}
      onClick={(e) => { e.stopPropagation(); dispatch(ed.selectField(node.id)); }}
      onPointerDown={drag.listeners?.onPointerDown}
      style={{ ...itemStyle(node), ...wrapperStyle(node), opacity: drag.isDragging ? 0.35 : 1 }} sx={{ position: 'relative', cursor: 'grab' }}>
      {over && <Box sx={{ position: 'absolute', left: 8, right: 8, height: 4, borderRadius: 2, bgcolor: 'primary.main', [over.after ? 'bottom' : 'top']: -2, zIndex: 3 }} />}
      <Box sx={{ position: 'relative', border: '2px solid', borderColor: selected ? 'primary.main' : 'transparent', borderRadius: 1, p: 1, '&:hover': { borderColor: selected ? 'primary.main' : 'primary.light' }, '&:hover > .fb-tools, &:focus-within > .fb-tools': { opacity: 1 } }}>
        <Paper className="fb-tools" elevation={3} sx={{ position: 'absolute', top: -16, right: 6, zIndex: 2, display: 'flex', opacity: selected ? 1 : 0, fontSize: 14 }}>
          <IconButton size="small" aria-label={`Drag ${node.label || FIELD_TYPES[node.type].label}`} {...drag.attributes} {...drag.listeners} sx={{ cursor: 'grab', touchAction: 'none' }}><DragIcon fontSize="inherit" /></IconButton>
          {tools.map(([label, Icon, action]) => (
            <Tooltip key={label} title={label}><IconButton size="small" aria-label={label} onClick={act(action)}><Icon fontSize="inherit" /></IconButton></Tooltip>
          ))}
        </Paper>
        {node.type === 'hidden' ? (
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><Chip size="small" label="Hidden" />{labelSlot}</Box>
        ) : layout ? (
          <Box sx={node.columns ? { border: '1px dashed #cbd5e1', borderRadius: 1 } : undefined}>
            <LayoutView node={node} renderColumn={(col, i) => <DropList containerId={`col:${node.id}:${i}`} nodes={col} />} />
          </Box>
        ) : (
          <FieldView node={node} design={design} settings={settings} labelSlot={labelSlot} idPrefix="canvas"
            // inputs on the canvas are for looking at, not typing into
            key={JSON.stringify([node.defaultValue, node.options, node.multiple])} />
        )}
      </Box>
    </Box>
  );
}

function StepBar() {
  const dispatch = useDispatch();
  const steps = useSelector((s) => s.formBuilder.editor.present.steps);
  const index = useSelector((s) => s.formBuilder.editor.stepIndex);
  const step = steps[index];
  return (
    <Paper variant="outlined" sx={{ mb: 1.5, maxWidth: 900, mx: 'auto' }}>
      <Stack direction="row" alignItems="center">
        <Tabs value={index} onChange={(e, v) => dispatch(ed.setStepIndex(v))} variant="scrollable" sx={{ flex: 1, minHeight: 40 }}>
          {steps.map((s, i) => <Tab key={s.id} label={s.title || `Page ${i + 1}`} sx={{ minHeight: 40 }} />)}
        </Tabs>
        <Button size="small" startIcon={<AddIcon />} onClick={() => dispatch(ed.addStep())} sx={{ mr: 1, whiteSpace: 'nowrap' }}>Add step</Button>
      </Stack>
      {steps.length > 1 && (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ px: 1.5, py: 1, borderTop: 1, borderColor: 'divider' }}>
          <TextField size="small" label="Step title" value={step.title} onChange={(e) => dispatch(ed.renameStep({ id: step.id, title: e.target.value }))} />
          <IconButton aria-label="Move step left" disabled={index === 0} onClick={() => dispatch(ed.moveStep(-1))}><LeftIcon /></IconButton>
          <IconButton aria-label="Move step right" disabled={index === steps.length - 1} onClick={() => dispatch(ed.moveStep(1))}><RightIcon /></IconButton>
          <IconButton aria-label="Delete step" onClick={() => dispatch(ed.deleteStep())}><DeleteIcon /></IconButton>
          <Typography variant="caption" color="text.secondary">While dragging, drop on a “Move to” chip to change steps.</Typography>
        </Stack>
      )}
    </Paper>
  );
}

function StepDrops() {
  const steps = useSelector((s) => s.formBuilder.editor.present.steps);
  const index = useSelector((s) => s.formBuilder.editor.stepIndex);
  const drag = useSelector((s) => s.formBuilder.ui.drag);
  if (!drag || steps.length < 2) return null;
  return (
    <Stack direction="row" spacing={1} sx={{ position: 'sticky', top: 0, zIndex: 5, justifyContent: 'center', mb: 1 }}>
      {steps.map((s, i) => i !== index && <StepDrop key={s.id} step={s} />)}
    </Stack>
  );
}
function StepDrop({ step }) {
  const containerId = `step:${step.id}`;
  const { setNodeRef, isOver } = useDroppable({ id: `tab:${step.id}`, data: { kind: 'container', containerId } });
  return <Chip ref={setNodeRef} color={isOver ? 'primary' : 'default'} label={`Move to ${step.title}`} />;
}

function Canvas() {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const index = useSelector((s) => s.formBuilder.editor.stepIndex);
  const step = form.steps[index];
  const d = form.design;
  const [imports, custom] = splitImports(d.customCss);
  const balanced = custom.split('{').length === custom.split('}').length;
  const css = `${imports}${buildCss(d, '.fb-canvas')}${balanced && custom ? `\n.fb-canvas { ${custom.replace(/<\/style/gi, '')} }` : ''}
.fb-canvas .fb-page { min-height: 100%; padding: 24px 12px; }
.fb-canvas .fb-form { overflow: visible; }
.fb-canvas .fb-item { padding: 6px; }
.fb-canvas .fb-control { pointer-events: none; }
.fb-label-edit { font: inherit; font-weight: 600; color: inherit; background: transparent; border: 0; border-bottom: 1px dashed transparent; padding: 0; width: 100%; min-width: 0; text-transform: inherit; letter-spacing: inherit; grid-area: 1 / 1; }
.fb-label-size { display: inline-grid; max-width: calc(100% - 16px); vertical-align: bottom; }
.fb-label-size::after { content: attr(data-value) ' '; grid-area: 1 / 1; visibility: hidden; white-space: pre; overflow: hidden; }
.fb-label-edit:hover, .fb-label-edit:focus { border-bottom-color: #6366f1; outline: none; }`;
  return (
    <Box onClick={() => dispatch(ed.selectField(null))}>
      <style>{css}</style>
      <StepBar />
      <StepDrops />
      <div className="fb-canvas">
        <div className="fb-page">
          <div className="fb-form">
            <div className="fb-header">{form.settings.badge && <div><span className="fb-badge">{form.settings.badge}</span></div>}<h1>{form.name}</h1>{form.settings.description && <p>{form.settings.description}</p>}</div>
            <div className="fb-body">
              <DropList containerId={`step:${step.id}`} nodes={step.fields} empty="Drag your first field here" />
              <div className="fb-actions"><button type="button" className="fb-button">{form.settings.submitText}</button></div>
            </div>
          </div>
        </div>
      </div>
    </Box>
  );
}

/** Prefer the innermost droppable under the pointer. */
const deepest = (args) => {
  const area = (id) => { const r = args.droppableRects.get(id); return r ? r.width * r.height : Infinity; };
  return pointerWithin(args)
    .filter((c) => c.id !== `over:${args.active.id}`)
    .sort((a, b) => area(a.id) - area(b.id));
};

/** Where would a drop land? Exported for tests. */
export function dropTarget(overData, pointerY, rect) {
  if (!overData) return null;
  if (overData.kind === 'container') return { containerId: overData.containerId, index: undefined, targetId: null };
  const after = pointerY > rect.top + rect.height / 2;
  return { containerId: overData.containerId, index: overData.index + (after ? 1 : 0), targetId: overData.id, after };
}

export default function BuildTab() {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const drag = useSelector((s) => s.formBuilder.ui.drag);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const pointerY = useRef(0);
  const collide = (args) => {
    // Real pointer position (stays correct while the canvas auto-scrolls); keyboard drags use the box centre.
    pointerY.current = args.pointerCoordinates?.y ?? args.collisionRect.top + args.collisionRect.height / 2;
    return args.pointerCoordinates ? deepest(args) : closestCenter(args);
  };
  const target = ({ over }) => (over ? dropTarget(over.data.current, pointerY.current, over.rect) : null);

  const onDragEnd = (event) => {
    const to = target(event);
    const from = event.active.data.current;
    dispatch(uiActions.dragEnd());
    if (!to) return;
    if (from.kind === 'new') dispatch(ed.addField({ type: from.type, containerId: to.containerId, index: to.index }));
    else dispatch(ed.moveField({ id: from.id, containerId: to.containerId, index: to.index }));
  };

  const dragged = drag && (drag.kind === 'new' ? FIELD_TYPES[drag.type].label : findNode(form, drag.id)?.node.label || 'Element');
  const pane = { overflowY: 'auto', minHeight: 0 };

  return (
    <DndContext sensors={sensors} collisionDetection={collide}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={(e) => dispatch(uiActions.dragStart(e.active.data.current))}
      onDragMove={(e) => dispatch(uiActions.dragOver(target(e)))}
      onDragCancel={() => dispatch(uiActions.dragEnd())}
      onDragEnd={onDragEnd}>
      <Box sx={{ display: 'grid', height: '100%', gridTemplateColumns: { xs: '150px 1fr', md: '230px 1fr 310px' }, gridTemplateRows: { xs: '1fr 40%', md: '1fr' } }}>
        <Box sx={{ ...pane, borderRight: 1, borderColor: 'divider', bgcolor: 'background.paper' }}><Palette /></Box>
        <Box sx={{ ...pane, bgcolor: 'grey.100', p: 2 }}><Canvas /></Box>
        <Box sx={{ ...pane, borderLeft: 1, borderColor: 'divider', bgcolor: 'background.paper', gridColumn: { xs: '1 / -1', md: 'auto' } }}><Properties /></Box>
      </Box>
      <DragOverlay dropAnimation={null}>{dragged ? <Chip color="primary" label={dragged} /> : null}</DragOverlay>
    </DndContext>
  );
}