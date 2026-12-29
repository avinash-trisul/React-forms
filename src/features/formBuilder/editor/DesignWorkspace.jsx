/* Design tab: palette + preview/HTML/canvas + settings panel, wired with dnd-kit. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, PointerSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import { Box, Button, ButtonBase, Chip, Fab, IconButton, Paper, Snackbar, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import DragIcon from '@mui/icons-material/DragIndicator';
import CopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import UpIcon from '@mui/icons-material/KeyboardArrowUp';
import DownIcon from '@mui/icons-material/KeyboardArrowDown';
import LeftIcon from '@mui/icons-material/ChevronLeft';
import RightIcon from '@mui/icons-material/ChevronRight';
import AddIcon from '@mui/icons-material/Add';
import PersonIcon from '@mui/icons-material/PersonOutline';
import MailIcon from '@mui/icons-material/MailOutline';
import WorkIcon from '@mui/icons-material/WorkOutline';
import RoleIcon from '@mui/icons-material/HowToRegOutlined';
import PhoneIcon from '@mui/icons-material/PhoneOutlined';
import WebIcon from '@mui/icons-material/Language';
import PlaceIcon from '@mui/icons-material/PlaceOutlined';
import TextIcon from '@mui/icons-material/ShortText';
import NotesIcon from '@mui/icons-material/Notes';
import NumberIcon from '@mui/icons-material/Numbers';
import LockIcon from '@mui/icons-material/LockOutlined';
import DropdownIcon from '@mui/icons-material/ArrowDropDownCircleOutlined';
import RadioIcon from '@mui/icons-material/RadioButtonChecked';
import CheckIcon from '@mui/icons-material/CheckBoxOutlined';
import ToggleIcon from '@mui/icons-material/ToggleOnOutlined';
import ListIcon from '@mui/icons-material/Checklist';
import DateIcon from '@mui/icons-material/EventOutlined';
import TimeIcon from '@mui/icons-material/Schedule';
import FileIcon from '@mui/icons-material/UploadFileOutlined';
import ImageIcon from '@mui/icons-material/ImageOutlined';
import SignIcon from '@mui/icons-material/DrawOutlined';
import HiddenIcon from '@mui/icons-material/VisibilityOffOutlined';
import StarIcon from '@mui/icons-material/StarBorder';
import RangeIcon from '@mui/icons-material/Tune';
import TitleIcon from '@mui/icons-material/Title';
import DividerIcon from '@mui/icons-material/HorizontalRule';
import SpacerIcon from '@mui/icons-material/Height';
import SectionIcon from '@mui/icons-material/CropSquare';
import Columns2Icon from '@mui/icons-material/ViewColumnOutlined';
import Columns3Icon from '@mui/icons-material/ViewWeekOutlined';
import ContentIcon from '@mui/icons-material/DescriptionOutlined';
import GridIcon from '@mui/icons-material/GridViewOutlined';
import FieldsIcon from '@mui/icons-material/DashboardCustomizeOutlined';
import EyeIcon from '@mui/icons-material/VisibilityOutlined';
import CodeIcon from '@mui/icons-material/Code';
import CollapseIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import ExpandIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import SparkIcon from '@mui/icons-material/AutoAwesomeOutlined';
import { editorActions as ed, uiActions } from '../store';
import { ORANGE } from '../ui';
import { generateHtml } from '../render/exportHtml';
import HtmlTab from './HtmlTab';
import BodySettings from './BodySettings';
import ImportButton, { editFieldsSx } from './ImportButton';
import { FIELD_TYPES, isLayout } from '../model/fieldTypes';
import { findNode } from '../model/tree';
import { FieldView, LayoutView, wrapperStyle, itemStyle } from '../render/FieldView';
import { buildCss, safe, splitImports } from '../render/css';
import Properties from './Properties';

const preset = (label, type, Icon, props) => ({ label, type, Icon, props });
const BASIC = [
  preset('Name', 'name', PersonIcon), preset('First Name', 'text', PersonIcon, { label: 'First Name' }), preset('Last Name', 'text', PersonIcon, { label: 'Last Name' }),
  preset('Email', 'email', MailIcon), preset('Company', 'text', WorkIcon, { label: 'Company' }), preset('Role', 'text', RoleIcon, { label: 'Role' }),
  preset('Phone', 'phone', PhoneIcon), preset('Website', 'url', WebIcon), preset('Full Address', 'address', PlaceIcon, { label: 'Full Address' }),
];
const ICON_BY_TYPE = {
  text: TextIcon, textarea: NotesIcon, number: NumberIcon, password: LockIcon, dropdown: DropdownIcon, radio: RadioIcon, checkbox: CheckIcon,
  yesno: ToggleIcon, multiplechoice: ListIcon, date: DateIcon, time: TimeIcon, file: FileIcon, image: ImageIcon, signature: SignIcon,
  hidden: HiddenIcon, rating: StarIcon, range: RangeIcon, heading: TitleIcon, paragraph: NotesIcon, imageblock: ImageIcon,
  divider: DividerIcon, spacer: SpacerIcon, section: SectionIcon, columns2: Columns2Icon, columns3: Columns3Icon,
};
const taken = new Set(BASIC.filter((p) => !p.props || p.type === 'address').map((p) => p.type));
const rest = (layout) => Object.keys(FIELD_TYPES).filter((t) => isLayout(t) === layout && !taken.has(t))
  .map((t) => preset(FIELD_TYPES[t].label, t, ICON_BY_TYPE[t] || TextIcon));
const PALETTE = { content: [...BASIC, ...rest(false)], grids: rest(true) };

function PaletteItem({ item, onAdd }) {
  const { label, type, Icon, props } = item;
  const { setNodeRef, listeners, attributes } = useDraggable({ id: `new:${label}`, data: { kind: 'new', type, props, label } });
  return (
    <ButtonBase ref={setNodeRef} {...attributes} {...listeners} onClick={() => onAdd({ type, props })}
      sx={{ flex: 'none', height: 67, justifyContent: 'flex-start', gap: 2, px: 2, border: 1, borderColor: 'divider', borderRadius: '14px', bgcolor: 'background.paper', fontFamily: 'inherit', fontSize: 15, fontWeight: 600, textAlign: 'left', cursor: 'grab', touchAction: 'none', '&:hover': { borderColor: ORANGE } }}>
      <DragIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
      <Box component="span" sx={{ width: 40, height: 40, flex: 'none', display: 'grid', placeItems: 'center', borderRadius: '10px', bgcolor: 'action.hover', color: ORANGE }}><Icon sx={{ fontSize: 20 }} /></Box>
      {label}
    </ButtonBase>
  );
}

const tabsSx = { flex: 'none', borderBottom: 1, borderColor: 'divider', minHeight: 60, '& .MuiTab-root': { minHeight: 60, fontWeight: 600, textTransform: 'none', fontSize: 15 }, '& .MuiTabs-indicator': { height: 3 } };

function Palette({ onAdd }) {
  const [tab, setTab] = useState('content');
  return (
    <>
      <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="fullWidth" sx={tabsSx} aria-label="Element groups">
        <Tab value="content" label="Content" icon={<ContentIcon fontSize="small" />} iconPosition="start" />
        <Tab value="grids" label="Grids" icon={<GridIcon fontSize="small" />} iconPosition="start" />
      </Tabs>
      <Box component="nav" aria-label="Form elements" sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'text.secondary' }}>{tab === 'content' ? 'FIELDS' : 'LAYOUTS'}</Typography>
        {PALETTE[tab].map((item) => <PaletteItem key={item.label} item={item} onAdd={onAdd} />)}
      </Box>
    </>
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

/* The canvas shares the page with the host theme, so restate the form's own colours.
   !important is needed to beat the !important input rules in host-theme-dark.css. */
function hostShield(d) {
  const c = '.fb-canvas[data-canvas-container]';
  return `${c} h1, ${c} h2, ${c} h3, ${c} h4 { color: inherit; }
${c} .fb-input { color: ${safe(d.textColor)} !important; background-color: var(--fb-input-bg, ${safe(d.inputBg)}) !important; border-color: var(--fb-border, ${safe(d.inputBorderColor)}) !important; }
${c} input:not(.fb-input) { background-color: transparent !important; }
${c} input.fb-label-edit { color: inherit !important; border-color: transparent !important; }
${c} input.fb-label-edit:hover, ${c} input.fb-label-edit:focus { border-bottom-color: #6366f1 !important; }`;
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
.fb-canvas .fb-header { border-radius: ${Number(d.borderRadius) || 0}px ${Number(d.borderRadius) || 0}px 0 0; }
.fb-canvas .fb-item { padding: 6px; }
.fb-canvas .fb-control { pointer-events: none; }
.fb-label-edit { font: inherit; font-weight: 600; color: inherit; background: transparent; border: 0; border-bottom: 1px dashed transparent; padding: 0; width: 100%; min-width: 0; text-transform: inherit; letter-spacing: inherit; grid-area: 1 / 1; }
.fb-label-size { display: inline-grid; max-width: calc(100% - 16px); vertical-align: bottom; }
.fb-label-size::after { content: attr(data-value) ' '; grid-area: 1 / 1; visibility: hidden; white-space: pre; overflow: hidden; }
.fb-label-edit:hover, .fb-label-edit:focus { border-bottom-color: #6366f1; outline: none; }
${hostShield(d)}`;
  return (
    <Box onClick={() => dispatch(ed.selectField(null))}>
      <style>{css}</style>
      <StepBar />
      <StepDrops />
      <div className="fb-canvas" data-canvas-container="">
        <div className="fb-page">
          <div className="fb-form">
            <div className="fb-header">{form.settings.badge && <div><span className="fb-badge">{form.settings.badge}</span></div>}<h1>{form.settings.heading || form.name}</h1>{form.settings.description && <p>{form.settings.description}</p>}</div>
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

/** The form exactly as it will be published. */
function LivePreview() {
  const form = useSelector((s) => s.formBuilder.editor.present);
  const custom = form.customHtml !== null;
  const generated = useMemo(() => (custom ? '' : generateHtml(form)), [custom, form.name, form.steps, form.design, form.settings]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Box sx={{ height: '100%', p: 2.5, boxSizing: 'border-box' }}>
      <Box sx={{ height: '100%', bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: '16px', py: 3.5, px: 1, boxSizing: 'border-box' }}>
        <iframe title="HTML preview" sandbox="allow-scripts allow-forms" srcDoc={custom ? form.customHtml : generated}
          style={{ display: 'block', margin: '0 auto', border: 0, width: '100%', maxWidth: custom ? '100%' : (Number(form.design.formWidth) || 720) + 10, height: '100%' }} />
      </Box>
    </Box>
  );
}

function ModeBar({ mode, onMode }) {
  const custom = useSelector((s) => s.formBuilder.editor.present.customHtml !== null);
  const segment = (value, label, Icon) => (
    <Button size="small" color="inherit" aria-pressed={mode === value} startIcon={<Icon />} onClick={() => onMode(value)}
      sx={{ px: 1.75, borderRadius: '8px', whiteSpace: 'nowrap', bgcolor: mode === value ? 'background.paper' : 'transparent', boxShadow: mode === value ? '0 1px 3px rgba(15,23,42,.14)' : 'none', color: mode === value ? 'text.primary' : 'text.secondary' }}>{label}</Button>
  );
  return (
    <Box sx={{ flex: 'none', display: 'flex', alignItems: 'center', flexWrap: { xs: 'wrap', lg: 'nowrap' }, gap: 1.5, px: 2.5, py: 1, minHeight: 60, boxSizing: 'border-box', borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap color="text.secondary" fontSize={14}>
          <Box component="b" sx={{ color: 'text.primary', fontSize: 16, fontWeight: 600, mr: 2 }}>{mode === 'fields' ? 'Form fields' : 'HTML form design'}</Box>
          {mode === 'fields' ? 'Drag, drop and edit fields.' : 'Preview the live HTML, or convert it to form fields.'}
        </Typography>
        {mode !== 'fields' && <Typography noWrap color="text.secondary" fontSize={14}>To rearrange fields with drag-and-drop from the left panel, click <b>Edit as form fields</b>.</Typography>}
      </Box>
      {mode !== 'fields' && (custom ? <ImportButton onImported={() => onMode('fields')} />
        : <Button startIcon={<FieldsIcon />} onClick={() => onMode('fields')} sx={editFieldsSx}>Edit as form fields</Button>)}
      <Box sx={{ display: 'flex', flex: 'none', gap: 0.5, p: 0.5, borderRadius: '10px', bgcolor: 'action.hover', border: 1, borderColor: 'divider' }}>
        {segment('preview', 'Preview', EyeIcon)}
        {segment('html', 'Edit HTML', CodeIcon)}
      </Box>
    </Box>
  );
}

export default function DesignWorkspace({ mode, onMode }) {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const drag = useSelector((s) => s.formBuilder.ui.drag);
  const selectedId = useSelector((s) => s.formBuilder.editor.selectedId);
  const [panel, setPanel] = useState('content');
  const [open, setOpen] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );
  useEffect(() => { if (selectedId) setPanel('content'); }, [selectedId]);

  // Hand-edited HTML has no fields to add to until it is converted.
  const add = (payload) => {
    if (form.customHtml !== null) { setBlocked(true); return; }
    onMode('fields');
    dispatch(ed.addField(payload));
  };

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
    if (from.kind === 'new') dispatch(ed.addField({ type: from.type, props: from.props, containerId: to.containerId, index: to.index }));
    else dispatch(ed.moveField({ id: from.id, containerId: to.containerId, index: to.index }));
  };

  const dragged = drag && (drag.kind === 'new' ? drag.label : findNode(form, drag.id)?.node.label || 'Element');
  const column = { display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 };
  const right = open ? { md: '300px', xl: '450px' } : { md: '0px', xl: '0px' };

  return (
    <DndContext sensors={sensors} collisionDetection={collide}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={(e) => dispatch(uiActions.dragStart(e.active.data.current))}
      onDragMove={(e) => dispatch(uiActions.dragOver(target(e)))}
      onDragCancel={() => dispatch(uiActions.dragEnd())}
      onDragEnd={onDragEnd}>
      <Box sx={{ position: 'relative', display: 'grid', height: '100%', gridTemplateColumns: { xs: '150px 1fr', md: `250px 1fr ${right.md}`, xl: `324px 1fr ${right.xl}` }, gridTemplateRows: { xs: open ? '1fr 40%' : '1fr', md: '1fr' } }}>
        <Box sx={{ ...column, borderRight: 1, borderColor: 'divider', bgcolor: 'background.default' }}><Palette onAdd={add} /></Box>
        <Box sx={{ ...column, bgcolor: 'background.default' }}>
          <ModeBar mode={mode} onMode={onMode} />
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: mode === 'fields' ? 2 : 0 }}>
            {mode === 'fields' && <Canvas />}
            {mode === 'preview' && <LivePreview />}
            {mode === 'html' && <HtmlTab />}
          </Box>
        </Box>
        {open && (
          <Box sx={{ ...column, borderLeft: 1, borderColor: 'divider', bgcolor: 'background.default', gridColumn: { xs: '1 / -1', md: 'auto' } }}>
            <Tabs value={panel} onChange={(e, v) => setPanel(v)} variant="fullWidth" sx={{ ...tabsSx, bgcolor: 'background.paper' }} aria-label="Settings panel">
              <Tab value="content" label="Content Settings" />
              <Tab value="body" label="Body Settings" />
            </Tabs>
            <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>{panel === 'content' ? <Properties /> : <BodySettings />}</Box>
          </Box>
        )}
        <IconButton aria-label={open ? 'Hide settings panel' : 'Show settings panel'} onClick={() => setOpen(!open)} size="small"
          sx={{ position: 'absolute', zIndex: 4, top: '45%', right: open ? { md: 284, xl: 434 } : 8, display: { xs: open ? 'none' : 'flex', md: 'flex' }, bgcolor: 'background.paper', border: 1, borderColor: 'divider', boxShadow: 1, '&:hover': { bgcolor: 'background.paper' } }}>
          {open ? <CollapseIcon fontSize="small" /> : <ExpandIcon fontSize="small" />}
        </IconButton>
        {/* Design only for now: hook your AI assistant up here. */}
        <Fab aria-label="AI assistant" sx={{ position: 'absolute', right: 24, bottom: 24, width: 70, height: 70, bgcolor: ORANGE, color: '#fff', '&:hover': { bgcolor: '#e25500' } }}>
          <SparkIcon sx={{ fontSize: 30 }} />
        </Fab>
      </Box>
      <DragOverlay dropAnimation={null}>{dragged ? <Chip color="primary" label={dragged} /> : null}</DragOverlay>
      <Snackbar open={blocked} autoHideDuration={4000} onClose={() => setBlocked(false)} message='Click "Edit as form fields" first, then add fields.' />
    </DndContext>
  );
}
