/* ============================================================
   FORM BUILDER — Interactive Engine
   ============================================================ */

'use strict';

// ── State ──────────────────────────────────────────────────
let formFields   = [];
let history      = [];          // undo stack
let redoStack    = [];          // redo stack
let selectedId   = null;        // currently-editing field id
let pendingDeleteId = null;     // for delete confirmation toast

// Drag state — palette → canvas
let dragSourceType = null;      // type being dragged from palette

// Drag state — canvas reorder
let reorderDragId  = null;      // id of card being reordered
let reorderTarget  = null;      // { id, position: 'above'|'below' }

// ── Field metadata ─────────────────────────────────────────
const FIELD_LABELS = {
    text:        'Text Input',
    textarea:    'Text Area',
    number:      'Number Input',
    email:       'Email Input',
    phone:       'Phone Input',
    dropdown:    'Dropdown',
    radio:       'Radio Buttons',
    checkbox:    'Checkboxes',
    date:        'Date Picker',
    file:        'File Upload',
    title:       'Title',
    description: 'Description',
    newline:     'New Line',
    pagebreak:   'Page Break',
    hidden:      'Hidden Field',
    state:       'State',
    city:        'City',
    statecity:   'State & City',
};

const OPTION_FIELDS      = ['dropdown', 'radio', 'checkbox'];
const PLACEHOLDER_FIELDS = ['text', 'textarea', 'number', 'email', 'phone', 'city', 'statecity'];
const MIN_MAX_FIELDS     = ['text', 'textarea'];
const DEFAULT_VAL_FIELDS = ['text', 'number', 'email', 'hidden', 'description', 'title'];
const STRUCTURAL_FIELDS  = ['title', 'description', 'newline', 'pagebreak'];
const NO_REQUIRED_FIELDS = ['title', 'description', 'newline', 'pagebreak', 'hidden'];

// ── Helpers ────────────────────────────────────────────────
function uid() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function saveHistory() {
    history.push(deepClone(formFields));
    if (history.length > 50) history.shift();
    redoStack = [];
    updateUndoRedoBtns();
}

function updateUndoRedoBtns() {
    document.getElementById('undoBtn').disabled = history.length === 0;
    document.getElementById('redoBtn').disabled = redoStack.length === 0;
}

function showNotif(msg, duration = 1800) {
    const el = document.getElementById('notifToast');
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = 'none'; }, duration);
}

// ── Init ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    bindPaletteDrag();
    bindCanvasDrop();
    bindOptionsInputs();
    bindKeyboard();
    bindTitleCounter();
    updateUndoRedoBtns();
});

// ── Title counter ──────────────────────────────────────────
function bindTitleCounter() {
    const input = document.getElementById('formTitle');
    input.addEventListener('input', () => {
        document.getElementById('titleCount').textContent = input.value.length;
        persistToStorage();
    });
}

// ── Keyboard shortcuts ─────────────────────────────────────
function bindKeyboard() {
    document.addEventListener('keydown', (e) => {
        const tag = document.activeElement.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
        if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redo(); }
        if (e.key === 'Escape') { cancelDelete(); closeJsonModal(); closePreviewModal(); }
    });
}

// ── Undo / Redo ────────────────────────────────────────────
function undo() {
    if (history.length === 0) return;
    redoStack.push(deepClone(formFields));
    formFields = history.pop();
    renderCanvas();
    updateUndoRedoBtns();
    persistToStorage();
    showNotif('Undo');
}

function redo() {
    if (redoStack.length === 0) return;
    history.push(deepClone(formFields));
    formFields = redoStack.pop();
    renderCanvas();
    updateUndoRedoBtns();
    persistToStorage();
    showNotif('Redo');
}

// ── LocalStorage persistence ───────────────────────────────
function persistToStorage() {
    try {
        localStorage.setItem('fb_fields', JSON.stringify(formFields));
        localStorage.setItem('fb_title', document.getElementById('formTitle').value);
    } catch (_) {}
}

function loadFromStorage() {
    try {
        const saved = localStorage.getItem('fb_fields');
        const title = localStorage.getItem('fb_title');
        if (saved) {
            formFields = JSON.parse(saved);
            renderCanvas();
        }
        if (title) {
            document.getElementById('formTitle').value = title;
            document.getElementById('titleCount').textContent = title.length;
        }
    } catch (_) {}
}

// ── Palette drag (from right panel → canvas) ───────────────
function bindPaletteDrag() {
    document.querySelectorAll('.fb-field-tile').forEach(tile => {
        tile.addEventListener('dragstart', (e) => {
            dragSourceType = tile.dataset.type;
            reorderDragId  = null;
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', tile.dataset.type);
        });
        tile.addEventListener('dragend', () => { dragSourceType = null; });

        // keyboard accessible: press Enter/Space to add
        tile.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                addField(tile.dataset.type);
            }
        });
    });
}

// ── Canvas drop ────────────────────────────────────────────
function bindCanvasDrop() {
    const canvas = document.getElementById('dropCanvas');

    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = dragSourceType ? 'copy' : 'move';
        if (dragSourceType) canvas.classList.add('drag-over');
    });

    canvas.addEventListener('dragleave', (e) => {
        if (!canvas.contains(e.relatedTarget)) {
            canvas.classList.remove('drag-over');
        }
    });

    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        canvas.classList.remove('drag-over');

        if (dragSourceType) {
            // drop from palette
            addField(dragSourceType);
            dragSourceType = null;
        } else if (reorderDragId && reorderTarget) {
            // reorder within canvas
            commitReorder();
        }
        clearReorderHighlights();
    });
}

function addField(type) {
    saveHistory();
    const field = {
        id:           uid(),
        type,
        label:        FIELD_LABELS[type] || type,
        placeholder:  '',
        cssClass:     '',
        required:     false,
        options:      OPTION_FIELDS.includes(type) ? ['Option 1', 'Option 2', 'Option 3'] : [],
        min:          '',
        max:          '',
        defaultValue: '',
    };
    formFields.push(field);
    renderCanvas();
    persistToStorage();
}

// ── Canvas reorder drag ────────────────────────────────────
function onCardDragStart(e, id) {
    reorderDragId = id;
    dragSourceType = null;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
    setTimeout(() => {
        const card = document.querySelector(`[data-field-id="${id}"]`);
        if (card) card.classList.add('dragging');
    }, 0);
}

function onCardDragOver(e, id) {
    // ignore palette drags — only handle canvas reorders
    if (!reorderDragId || dragSourceType || reorderDragId === id) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const card  = e.currentTarget;
    const rect  = card.getBoundingClientRect();
    const midY  = rect.top + rect.height / 2;
    const pos   = e.clientY < midY ? 'above' : 'below';

    clearReorderHighlights();
    card.classList.add(pos === 'above' ? 'drag-target-above' : 'drag-target-below');
    reorderTarget = { id, position: pos };
}

function onCardDragEnd(id) {
    const card = document.querySelector(`[data-field-id="${id}"]`);
    if (card) card.classList.remove('dragging');
    clearReorderHighlights();
    reorderDragId = null;
    reorderTarget = null;
}

function clearReorderHighlights() {
    document.querySelectorAll('.drag-target-above, .drag-target-below').forEach(el => {
        el.classList.remove('drag-target-above', 'drag-target-below');
    });
}

function commitReorder() {
    if (!reorderTarget) return;
    saveHistory();

    const fromIdx = formFields.findIndex(f => f.id === reorderDragId);
    let   toIdx   = formFields.findIndex(f => f.id === reorderTarget.id);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = formFields.splice(fromIdx, 1);
    toIdx = formFields.findIndex(f => f.id === reorderTarget.id);
    const insertAt = reorderTarget.position === 'above' ? toIdx : toIdx + 1;
    formFields.splice(insertAt, 0, moved);

    renderCanvas();
    persistToStorage();
}

// ── Render canvas ──────────────────────────────────────────
function renderCanvas() {
    const canvas = document.getElementById('dropCanvas');

    // Update field count badge
    document.getElementById('fieldCount').textContent =
        formFields.length === 1 ? '1 field' : `${formFields.length} fields`;

    if (formFields.length === 0) {
        canvas.innerHTML = `
            <div id="emptyState" class="fb-empty-state">
                <div class="fb-empty-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                </div>
                <p class="fb-empty-title">Your form is empty</p>
                <p class="fb-empty-hint">Drag elements from the right panel to build your form →</p>
            </div>`;
        return;
    }

    canvas.innerHTML = formFields.map(f => buildFieldCard(f)).join('');

    // Attach reorder drag listeners to each card
    formFields.forEach(f => {
        const card   = document.querySelector(`[data-field-id="${f.id}"]`);
        const handle = card.querySelector('.fb-drag-handle');
        if (!card || !handle) return;

        // Make the handle itself draggable — avoids number input spin-button interference
        handle.setAttribute('draggable', 'true');

        handle.addEventListener('dragstart', (e) => {
            e.stopPropagation();
            onCardDragStart(e, f.id);
        });
        handle.addEventListener('dragend', () => onCardDragEnd(f.id));

        card.addEventListener('dragover',  (e) => onCardDragOver(e, f.id));
        card.addEventListener('drop', (e) => {
            // only handle reorder drops, let palette drops bubble to canvas
            if (!reorderDragId || dragSourceType) return;
            e.preventDefault();
            e.stopPropagation();
            if (reorderTarget) commitReorder();
            clearReorderHighlights();
        });
    });

    // Re-highlight selected
    if (selectedId) {
        const sel = document.querySelector(`[data-field-id="${selectedId}"]`);
        if (sel) sel.classList.add('selected');
    }
}

function buildFieldCard(field) {
    const isSelected = field.id === selectedId;
    return `
    <div class="fb-field-card${isSelected ? ' selected' : ''}" data-field-id="${field.id}">
        <div class="fb-card-header">
            <div class="fb-card-left">
                <span class="fb-drag-handle" title="Drag to reorder" aria-label="Drag to reorder">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                </span>
                <span class="fb-card-type-badge">${FIELD_LABELS[field.type] || field.type}</span>
            </div>
            <div class="fb-card-actions">
                <button class="fb-icon-btn edit" onclick="editField(${field.id})" title="Configure field" aria-label="Edit field">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="fb-icon-btn" onclick="duplicateField(${field.id})" title="Duplicate field" aria-label="Duplicate field">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                </button>
                <button class="fb-icon-btn danger" onclick="requestDeleteField(${field.id})" title="Remove field" aria-label="Remove field">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
                </button>
            </div>
        </div>
        <div class="fb-card-body">
            ${buildFieldPreview(field)}
        </div>
    </div>`;
}

function buildFieldPreview(f) {
    const lbl = f.label
        ? `<label class="fb-label">${escHtml(f.label)}${f.required ? '<span class="required-star">*</span>' : ''}</label>`
        : '';
    const ph  = escHtml(f.placeholder || '');
    const cls = escHtml(f.cssClass || '');

    switch (f.type) {
        case 'text':
            return `<div class="field-preview">${lbl}<input type="text" class="fb-input ${cls}" placeholder="${ph || 'Text...'}" disabled></div>`;
        case 'textarea':
            return `<div class="field-preview">${lbl}<textarea class="fb-input ${cls}" placeholder="${ph || 'Text...'}" rows="3" disabled></textarea></div>`;
        case 'number':
            return `<div class="field-preview">${lbl}<input type="number" class="fb-input ${cls}" placeholder="${ph || '0'}" disabled></div>`;
        case 'email':
            return `<div class="field-preview">${lbl}<input type="email" class="fb-input ${cls}" placeholder="${ph || 'name@example.com'}" disabled></div>`;
        case 'phone':
            return `<div class="field-preview">${lbl}<input type="tel" class="fb-input ${cls}" placeholder="${ph || '+1 (000) 000-0000'}" disabled></div>`;
        case 'date':
            return `<div class="field-preview">${lbl}<input type="date" class="fb-input ${cls}" disabled></div>`;
        case 'file':
            return `<div class="field-preview">${lbl}
                <div class="fb-file-upload ${cls}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span>Click to upload or drag &amp; drop</span>
                </div></div>`;
        case 'dropdown':
            return `<div class="field-preview">${lbl}
                <select class="fb-input ${cls}" disabled>
                    <option value="">${ph || 'Select an option...'}</option>
                    ${(f.options||[]).map(o => `<option>${escHtml(o)}</option>`).join('')}
                </select></div>`;
        case 'radio':
            return `<div class="field-preview">${lbl}
                <div class="fb-options-list ${cls}">
                    ${(f.options||[]).map(o => `<label class="fb-option-item"><input type="radio" disabled> ${escHtml(o)}</label>`).join('')}
                </div></div>`;
        case 'checkbox':
            return `<div class="field-preview">${lbl}
                <div class="fb-options-list ${cls}">
                    ${(f.options||[]).map(o => `<label class="fb-option-item"><input type="checkbox" disabled> ${escHtml(o)}</label>`).join('')}
                </div></div>`;
        case 'title':
            return `<div class="field-preview fb-structural"><h3 class="fb-title ${cls}">${escHtml(f.label||'Form Title')}</h3>${f.defaultValue ? `<p class="fb-description-text">${escHtml(f.defaultValue)}</p>` : ''}</div>`;
        case 'description':
            return `<div class="field-preview fb-structural"><p class="fb-description-text ${cls}">${escHtml(f.defaultValue||'Enter description text here...')}</p></div>`;
        case 'newline':
            return `<div class="field-preview fb-structural"><div class="fb-newline-indicator">— new line —</div></div>`;
        case 'pagebreak':
            return `<div class="field-preview fb-structural"><div class="fb-pagebreak"><span>Page Break</span></div></div>`;
        case 'hidden':
            return `<div class="field-preview">
                <label class="fb-label">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ${escHtml(f.label||'Hidden Field')}
                </label>
                <input type="text" class="fb-input fb-hidden-preview ${cls}" value="${escHtml(f.defaultValue||'')}" placeholder="Hidden value..." disabled>
            </div>`;
        case 'state':
            return `<div class="field-preview">${lbl}
                <select class="fb-input ${cls}" disabled>
                    <option value="">Select State...</option>
                    <option>Alabama</option><option>Alaska</option><option>Arizona</option>
                    <option>California</option><option>Florida</option><option>Georgia</option>
                    <option>Illinois</option><option>New York</option><option>Texas</option>
                </select></div>`;
        case 'city':
            return `<div class="field-preview">${lbl}<input type="text" class="fb-input ${cls}" placeholder="${ph || 'Enter city...'}" disabled></div>`;
        case 'statecity':
            return `<div class="field-preview">${lbl}
                <div class="fb-row">
                    <select class="fb-input ${cls}" disabled>
                        <option value="">Select State...</option>
                        <option>California</option><option>New York</option><option>Texas</option>
                    </select>
                    <input type="text" class="fb-input" placeholder="Enter city..." disabled>
                </div></div>`;
        default:
            return `<div class="field-preview">${lbl}<input type="text" class="fb-input" placeholder="${ph}" disabled></div>`;
    }
}

function escHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ── Edit field ─────────────────────────────────────────────
function editField(id) {
    selectedId = id;
    const field = formFields.find(f => f.id === id);
    if (!field) return;

    // Highlight selected card
    document.querySelectorAll('.fb-field-card').forEach(c => c.classList.remove('selected'));
    const card = document.querySelector(`[data-field-id="${id}"]`);
    if (card) card.classList.add('selected');

    // Switch to options panel
    switchPanelTab('options');

    // Show options form
    document.getElementById('noFieldSelected').style.display  = 'none';
    document.getElementById('fieldOptionsForm').style.display = 'block';

    // Type badge
    document.getElementById('optionsTypeBadge').textContent = FIELD_LABELS[field.type] || field.type;

    // Populate
    document.getElementById('optionLabel').value       = field.label       || '';
    document.getElementById('optionPlaceholder').value = field.placeholder || '';
    document.getElementById('optionClass').value       = field.cssClass    || '';
    document.getElementById('optionRequired').checked  = !!field.required;
    document.getElementById('optionMin').value         = field.min         || '';
    document.getElementById('optionMax').value         = field.max         || '';
    document.getElementById('optionDefault').value     = field.defaultValue|| '';

    // Show/hide conditional groups
    document.getElementById('placeholderGroup').style.display   = PLACEHOLDER_FIELDS.includes(field.type)  ? '' : 'none';
    document.getElementById('minMaxGroup').style.display        = MIN_MAX_FIELDS.includes(field.type)       ? '' : 'none';
    document.getElementById('defaultValueGroup').style.display  = DEFAULT_VAL_FIELDS.includes(field.type)  ? '' : 'none';
    document.getElementById('optionsListGroup').style.display   = OPTION_FIELDS.includes(field.type)       ? '' : 'none';
    document.getElementById('requiredGroup').style.display      = NO_REQUIRED_FIELDS.includes(field.type)  ? 'none' : '';

    if (OPTION_FIELDS.includes(field.type)) {
        renderOptionsList(field);
    }
}

function renderOptionsList(field) {
    const list = document.getElementById('optionsList');
    list.innerHTML = (field.options || []).map((opt, i) => `
        <div class="fb-option-row">
            <input
                type="text"
                value="${escHtml(opt)}"
                placeholder="Option ${i + 1}"
                oninput="updateOption(${i}, this.value)"
            >
            <button type="button" class="fb-option-remove" onclick="removeOption(${i})" aria-label="Remove option">&times;</button>
        </div>`).join('');
}

function updateOption(index, value) {
    const field = formFields.find(f => f.id === selectedId);
    if (!field) return;
    field.options[index] = value;
    renderCanvas();
    persistToStorage();
}

function addOption() {
    const field = formFields.find(f => f.id === selectedId);
    if (!field) return;
    field.options.push('New Option');
    renderOptionsList(field);
    renderCanvas();
    persistToStorage();
}

function removeOption(index) {
    const field = formFields.find(f => f.id === selectedId);
    if (!field) return;
    field.options.splice(index, 1);
    renderOptionsList(field);
    renderCanvas();
    persistToStorage();
}

// ── Live update from options panel ────────────────────────
function bindOptionsInputs() {
    const ids = ['optionLabel', 'optionPlaceholder', 'optionClass', 'optionMin', 'optionMax', 'optionDefault'];
    ids.forEach(id => {
        document.getElementById(id).addEventListener('input', updateSelectedField);
    });
    document.getElementById('optionRequired').addEventListener('change', updateSelectedField);
}

function updateSelectedField() {
    const field = formFields.find(f => f.id === selectedId);
    if (!field) return;

    field.label        = document.getElementById('optionLabel').value;
    field.placeholder  = document.getElementById('optionPlaceholder').value;
    field.cssClass     = document.getElementById('optionClass').value;
    field.required     = document.getElementById('optionRequired').checked;
    field.min          = document.getElementById('optionMin').value;
    field.max          = document.getElementById('optionMax').value;
    field.defaultValue = document.getElementById('optionDefault').value;

    renderCanvas();
    persistToStorage();
}

// ── Duplicate / Delete ─────────────────────────────────────
function duplicateField(id) {
    const idx = formFields.findIndex(f => f.id === id);
    if (idx === -1) return;
    saveHistory();
    const copy = { ...deepClone(formFields[idx]), id: uid() };
    formFields.splice(idx + 1, 0, copy);
    renderCanvas();
    persistToStorage();
    showNotif('Field duplicated');
}

function requestDeleteField(id) {
    pendingDeleteId = id;
    const toast = document.getElementById('deleteToast');
    document.getElementById('confirmDeleteBtn').onclick = () => confirmDelete();
    toast.style.display = 'block';
}

function confirmDelete() {
    if (pendingDeleteId === null) return;
    saveHistory();
    formFields = formFields.filter(f => f.id !== pendingDeleteId);
    if (selectedId === pendingDeleteId) {
        selectedId = null;
        document.getElementById('noFieldSelected').style.display  = 'block';
        document.getElementById('fieldOptionsForm').style.display = 'none';
    }
    pendingDeleteId = null;
    document.getElementById('deleteToast').style.display = 'none';
    renderCanvas();
    persistToStorage();
}

function cancelDelete() {
    pendingDeleteId = null;
    document.getElementById('deleteToast').style.display = 'none';
}

// ── Tab switching ──────────────────────────────────────────
function switchTab(tab) {
    document.getElementById('tabEditor').classList.toggle('active', tab === 'editor');
    document.getElementById('tabSettings').classList.toggle('active', tab === 'settings');
    document.getElementById('editorTab').style.display   = tab === 'editor'   ? '' : 'none';
    document.getElementById('settingsTab').style.display = tab === 'settings' ? '' : 'none';
}

function switchPanelTab(tab) {
    document.getElementById('panelTabAdd').classList.toggle('active',     tab === 'add');
    document.getElementById('panelTabOptions').classList.toggle('active', tab === 'options');
    document.getElementById('addFieldsPanel').style.display    = tab === 'add'     ? '' : 'none';
    document.getElementById('fieldOptionsPanel').style.display = tab === 'options' ? '' : 'none';
}

// ── JSON output ────────────────────────────────────────────
function showJson() {
    const schema = {
        title:  document.getElementById('formTitle').value || 'Untitled Form',
        fields: formFields.map(f => {
            const out = { id: f.id, type: f.type, label: f.label };
            if (f.placeholder)  out.placeholder  = f.placeholder;
            if (f.required)     out.required      = true;
            if (f.cssClass)     out.cssClass      = f.cssClass;
            if (f.defaultValue) out.defaultValue  = f.defaultValue;
            if (f.min)          out.min            = f.min;
            if (f.max)          out.max            = f.max;
            if (f.options && f.options.length) out.options = f.options;
            return out;
        }),
    };
    document.getElementById('jsonOutput').textContent = JSON.stringify(schema, null, 2);
    document.getElementById('jsonModal').style.display = 'flex';
    console.log('Form JSON Schema:', schema);
}

function closeJsonModal() {
    document.getElementById('jsonModal').style.display = 'none';
}

function copyJson() {
    const text = document.getElementById('jsonOutput').textContent;
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById('copyJsonBtn');
        btn.textContent = '✓ Copied!';
        setTimeout(() => { btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy JSON'; }, 2000);
    });
}

// ── Preview Mode ───────────────────────────────────────────
function togglePreview() {
    const title = document.getElementById('formTitle').value || 'Untitled Form';
    document.getElementById('previewModalTitle').textContent = title + ' — Preview';
    document.getElementById('previewModalBody').innerHTML = buildPreviewHTML();
    document.getElementById('previewModal').style.display = 'flex';
}

function closePreviewModal() {
    document.getElementById('previewModal').style.display = 'none';
}

function buildPreviewHTML() {
    if (formFields.length === 0) {
        return '<p style="text-align:center;color:#94a3b8;padding:40px 0;">No fields yet. Add some fields to preview your form.</p>';
    }
    return formFields.map(f => buildPreviewField(f)).join('');
}

function buildPreviewField(f) {
    const req  = f.required ? ' required' : '';
    const reqMark = f.required ? '<span style="color:#ef4444;margin-left:3px;">*</span>' : '';

    switch (f.type) {
        case 'title':
            return `<h2 class="fb-preview-title">${escHtml(f.label)}</h2>${f.defaultValue ? `<p class="fb-preview-description">${escHtml(f.defaultValue)}</p>` : ''}`;
        case 'description':
            return `<p class="fb-preview-description">${escHtml(f.defaultValue || '')}</p>`;
        case 'newline':
            return `<br>`;
        case 'pagebreak':
            return `<div class="fb-preview-pagebreak"><span>Page Break</span></div>`;
        case 'hidden':
            return `<input type="hidden" name="${escHtml(f.label)}" value="${escHtml(f.defaultValue||'')}">`;
        case 'textarea':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label><textarea class="fb-preview-input" placeholder="${escHtml(f.placeholder||'')}" rows="4"${req}></textarea></div>`;
        case 'dropdown':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label>
                <select class="fb-preview-input"${req}>
                    <option value="">${escHtml(f.placeholder||'Select...')}</option>
                    ${(f.options||[]).map(o => `<option>${escHtml(o)}</option>`).join('')}
                </select></div>`;
        case 'radio':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label>
                <div class="fb-preview-options">
                    ${(f.options||[]).map((o,i) => `<label class="fb-preview-option"><input type="radio" name="field_${f.id}" value="${escHtml(o)}"${i===0&&f.required?' required':''}> ${escHtml(o)}</label>`).join('')}
                </div></div>`;
        case 'checkbox':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label>
                <div class="fb-preview-options">
                    ${(f.options||[]).map(o => `<label class="fb-preview-option"><input type="checkbox" value="${escHtml(o)}"> ${escHtml(o)}</label>`).join('')}
                </div></div>`;
        case 'file':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label><input type="file" class="fb-preview-input"${req}></div>`;
        case 'date':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label><input type="date" class="fb-preview-input"${req}></div>`;
        case 'state':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label>
                <select class="fb-preview-input"${req}>
                    <option value="">Select State...</option>
                    <option>Alabama</option><option>Alaska</option><option>Arizona</option>
                    <option>California</option><option>Florida</option><option>Georgia</option>
                    <option>Illinois</option><option>New York</option><option>Texas</option>
                </select></div>`;
        case 'city':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label><input type="text" class="fb-preview-input" placeholder="${escHtml(f.placeholder||'Enter city...')}"${req}></div>`;
        case 'statecity':
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <select class="fb-preview-input"${req}><option value="">Select State...</option><option>California</option><option>New York</option><option>Texas</option></select>
                    <input type="text" class="fb-preview-input" placeholder="Enter city...">
                </div></div>`;
        default: {
            const typeMap = { number:'number', email:'email', phone:'tel' };
            const itype = typeMap[f.type] || 'text';
            return `<div class="fb-preview-field"><label class="fb-preview-label">${escHtml(f.label)}${reqMark}</label>
                <input type="${itype}" class="fb-preview-input" placeholder="${escHtml(f.placeholder||'')}" value="${escHtml(f.defaultValue||'')}"${req}>
            </div>`;
        }
    }
}

// ── Cancel form ────────────────────────────────────────────
function cancelForm() {
    if (formFields.length === 0) return;
    if (confirm('Clear the form? This cannot be undone.')) {
        saveHistory();
        formFields  = [];
        selectedId  = null;
        document.getElementById('formTitle').value = '';
        document.getElementById('titleCount').textContent = '0';
        switchPanelTab('add');
        document.getElementById('noFieldSelected').style.display  = 'block';
        document.getElementById('fieldOptionsForm').style.display = 'none';
        renderCanvas();
        persistToStorage();
    }
}

// Close modals on overlay click
document.getElementById('jsonModal').addEventListener('click', function(e) {
    if (e.target === this) closeJsonModal();
});
document.getElementById('previewModal').addEventListener('click', function(e) {
    if (e.target === this) closePreviewModal();
});
