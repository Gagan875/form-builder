@extends('layouts.admin')

@section('content')

{{-- ===================== PREVIEW MODAL ===================== --}}
<div id="previewModal" class="fb-modal-overlay" style="display:none;" role="dialog" aria-modal="true" aria-label="Form Preview">
    <div class="fb-modal-box fb-modal-lg">
        <div class="fb-modal-header">
            <span id="previewModalTitle">Form Preview</span>
            <button class="fb-modal-close" onclick="closePreviewModal()" aria-label="Close">&times;</button>
        </div>
        <div class="fb-modal-body" id="previewModalBody"></div>
        <div class="fb-modal-footer">
            <button class="fb-btn fb-btn-ghost" onclick="closePreviewModal()">Close Preview</button>
        </div>
    </div>
</div>

{{-- ===================== JSON MODAL ===================== --}}
<div id="jsonModal" class="fb-modal-overlay" style="display:none;" role="dialog" aria-modal="true" aria-label="Form JSON Schema">
    <div class="fb-modal-box fb-modal-md">
        <div class="fb-modal-header">
            <span>Form JSON Schema</span>
            <button class="fb-modal-close" onclick="closeJsonModal()" aria-label="Close">&times;</button>
        </div>
        <div class="fb-modal-body">
            <div class="fb-json-toolbar">
                <button class="fb-btn fb-btn-sm fb-btn-ghost" onclick="copyJson()" id="copyJsonBtn">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                    Copy JSON
                </button>
            </div>
            <pre id="jsonOutput" class="fb-json-pre"></pre>
        </div>
    </div>
</div>

{{-- ===================== DELETE CONFIRM TOAST ===================== --}}
<div id="deleteToast" class="fb-toast" style="display:none;">
    <div class="fb-toast-content">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
        <span>Remove this field?</span>
        <button class="fb-btn fb-btn-sm fb-btn-danger" id="confirmDeleteBtn">Remove</button>
        <button class="fb-btn fb-btn-sm fb-btn-ghost" onclick="cancelDelete()">Cancel</button>
    </div>
</div>

{{-- ===================== NOTIFICATION TOAST ===================== --}}
<div id="notifToast" class="fb-notif-toast" style="display:none;"></div>

{{-- ===================== MAIN LAYOUT ===================== --}}
<div class="fb-wrapper">

    {{-- Header --}}
    <div class="fb-header">
        <div class="fb-header-left">
            <div class="fb-title-group">
                <input
                    type="text"
                    id="formTitle"
                    maxlength="200"
                    class="fb-title-input"
                    placeholder="Untitled Form"
                    aria-label="Form title"
                >
                <div class="fb-title-meta">
                    <span id="titleCount" class="fb-char-count">0</span><span class="fb-char-max">/200</span>
                    <span class="fb-meta-sep">·</span>
                    <span class="fb-submission-url">
                        Submission URL: <a href="#" class="fb-url-link">{{ url('/') }}/submit</a>
                    </span>
                </div>
            </div>
        </div>
        <div class="fb-header-right">
            <button class="fb-btn fb-btn-ghost fb-btn-sm" id="undoBtn" onclick="undo()" title="Undo (Ctrl+Z)" disabled>
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 00-4-4H4"/></svg>
                Undo
            </button>
            <button class="fb-btn fb-btn-ghost fb-btn-sm" id="redoBtn" onclick="redo()" title="Redo (Ctrl+Y)" disabled>
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 014-4h12"/></svg>
                Redo
            </button>
            <button class="fb-btn fb-btn-ghost fb-btn-sm" id="previewBtn" onclick="togglePreview()">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Preview
            </button>
        </div>
    </div>

    {{-- Tab Bar --}}
    <div class="fb-tabbar">
        <button class="fb-tab active" id="tabEditor" onclick="switchTab('editor')">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Form Editor
        </button>
        <button class="fb-tab" id="tabSettings" onclick="switchTab('settings')">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
            Settings
        </button>
        <div class="fb-tab-indicator"></div>
    </div>

    {{-- Editor Tab Content --}}
    <div id="editorTab" class="fb-tab-content">
        <div class="fb-editor-layout">

            {{-- Left: Drop Canvas --}}
            <div class="fb-canvas-col">
                <div class="fb-canvas-label">
                    <span>Form Canvas</span>
                    <span class="fb-field-count" id="fieldCount">0 fields</span>
                </div>
                <div
                    id="dropCanvas"
                    class="fb-drop-canvas"
                    role="region"
                    aria-label="Form drop canvas"
                >
                    <div id="emptyState" class="fb-empty-state">
                        <div class="fb-empty-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                        </div>
                        <p class="fb-empty-title">Your form is empty</p>
                        <p class="fb-empty-hint">Drag elements from the right panel to build your form →</p>
                    </div>
                </div>
            </div>

            {{-- Right: Field Palette --}}
            <div class="fb-palette-col">
                <div class="fb-panel-card">

                    {{-- Sub-tabs --}}
                    <div class="fb-panel-tabs">
                        <button class="fb-panel-tab active" id="panelTabAdd" onclick="switchPanelTab('add')">
                            Add Fields
                        </button>
                        <button class="fb-panel-tab" id="panelTabOptions" onclick="switchPanelTab('options')">
                            Field Options
                        </button>
                    </div>

                    {{-- Add Fields Panel --}}
                    <div id="addFieldsPanel" class="fb-panel-body">
                        <div class="fb-palette-section-label">Input Fields</div>
                        <div class="fb-palette-grid">
                            @php
                                $fieldIcon = function($name) {
                                    $icons = [
                                        'type' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
                                        'align-left' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>',
                                        'hash' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>',
                                        'at-sign' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-3.92 7.94"/></svg>',
                                        'phone' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.8a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .87h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>',
                                        'calendar' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
                                        'upload' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
                                        'chevron-down' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
                                        'radio' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>',
                                        'check-square' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>',
                                        'file-text' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
                                        'corner-down-left' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 01-4 4H4"/></svg>',
                                        'minus' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
                                        'eye-off' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
                                        'map-pin' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
                                        'map' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
                                        'globe' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>',
                                    ];
                                    return $icons[$name] ?? $icons['type'];
                                };
                                $inputFields = [
                                    ['type'=>'text','label'=>'Text Input','icon'=>'type'],
                                    ['type'=>'textarea','label'=>'Text Area','icon'=>'align-left'],
                                    ['type'=>'number','label'=>'Number Input','icon'=>'hash'],
                                    ['type'=>'email','label'=>'Email Input','icon'=>'at-sign'],
                                    ['type'=>'phone','label'=>'Phone Input','icon'=>'phone'],
                                    ['type'=>'date','label'=>'Date Picker','icon'=>'calendar'],
                                    ['type'=>'file','label'=>'File Upload','icon'=>'upload'],
                                    ['type'=>'dropdown','label'=>'Dropdown','icon'=>'chevron-down'],
                                    ['type'=>'radio','label'=>'Radio Buttons','icon'=>'radio'],
                                    ['type'=>'checkbox','label'=>'Checkboxes','icon'=>'check-square'],
                                ];
                                $structuralFields = [
                                    ['type'=>'title','label'=>'Title','icon'=>'type'],
                                    ['type'=>'description','label'=>'Description','icon'=>'file-text'],
                                    ['type'=>'newline','label'=>'New Line','icon'=>'corner-down-left'],
                                    ['type'=>'pagebreak','label'=>'Page Break','icon'=>'minus'],
                                    ['type'=>'hidden','label'=>'Hidden Field','icon'=>'eye-off'],
                                ];
                                $locationFields = [
                                    ['type'=>'state','label'=>'State','icon'=>'map-pin'],
                                    ['type'=>'city','label'=>'City','icon'=>'map'],
                                    ['type'=>'statecity','label'=>'State & City','icon'=>'globe'],
                                ];
                            @endphp
                            @foreach($inputFields as $f)
                                <div
                                    class="fb-field-tile"
                                    draggable="true"
                                    data-type="{{ $f['type'] }}"
                                    role="button"
                                    tabindex="0"
                                    aria-label="Drag {{ $f['label'] }} field"
                                    title="{{ $f['label'] }}"
                                >
                                    <span class="fb-tile-icon">{!! $fieldIcon($f['icon']) !!}</span>
                                    <span class="fb-tile-label">{{ $f['label'] }}</span>
                                </div>
                            @endforeach
                        </div>

                        <div class="fb-palette-section-label" style="margin-top:16px;">Structural</div>
                        <div class="fb-palette-grid">
                            @foreach($structuralFields as $f)
                                <div
                                    class="fb-field-tile"
                                    draggable="true"
                                    data-type="{{ $f['type'] }}"
                                    role="button"
                                    tabindex="0"
                                    aria-label="Drag {{ $f['label'] }} field"
                                    title="{{ $f['label'] }}"
                                >
                                    <span class="fb-tile-icon">{!! $fieldIcon($f['icon']) !!}</span>
                                    <span class="fb-tile-label">{{ $f['label'] }}</span>
                                </div>
                            @endforeach
                        </div>

                        <div class="fb-palette-section-label" style="margin-top:16px;">Location</div>
                        <div class="fb-palette-grid">
                            @foreach($locationFields as $f)
                                <div
                                    class="fb-field-tile"
                                    draggable="true"
                                    data-type="{{ $f['type'] }}"
                                    role="button"
                                    tabindex="0"
                                    aria-label="Drag {{ $f['label'] }} field"
                                    title="{{ $f['label'] }}"
                                >
                                    <span class="fb-tile-icon">{!! $fieldIcon($f['icon']) !!}</span>
                                    <span class="fb-tile-label">{{ $f['label'] }}</span>
                                </div>
                            @endforeach
                        </div>
                    </div>

                    {{-- Field Options Panel --}}
                    <div id="fieldOptionsPanel" class="fb-panel-body" style="display:none;">
                        <div id="noFieldSelected" class="fb-no-field">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                            <p>Click the edit icon on a field to configure it</p>
                        </div>
                        <div id="fieldOptionsForm" style="display:none;">
                            <div class="fb-options-type-badge" id="optionsTypeBadge"></div>

                            <div class="fb-form-group">
                                <label class="fb-form-label" for="optionLabel">Label</label>
                                <input type="text" id="optionLabel" class="fb-form-input" placeholder="Field label...">
                            </div>

                            <div class="fb-form-group" id="placeholderGroup">
                                <label class="fb-form-label" for="optionPlaceholder">Placeholder</label>
                                <input type="text" id="optionPlaceholder" class="fb-form-input" placeholder="Placeholder text...">
                            </div>

                            <div class="fb-form-group" id="minMaxGroup" style="display:none;">
                                <div class="fb-row-2">
                                    <div>
                                        <label class="fb-form-label" for="optionMin">Min Characters</label>
                                        <input type="number" id="optionMin" class="fb-form-input" placeholder="0" min="0">
                                    </div>
                                    <div>
                                        <label class="fb-form-label" for="optionMax">Max Characters</label>
                                        <input type="number" id="optionMax" class="fb-form-input" placeholder="∞" min="0">
                                    </div>
                                </div>
                            </div>

                            <div class="fb-form-group" id="defaultValueGroup">
                                <label class="fb-form-label" for="optionDefault">Default Value</label>
                                <input type="text" id="optionDefault" class="fb-form-input" placeholder="Default value...">
                            </div>

                            <div class="fb-form-group" id="optionsListGroup" style="display:none;">
                                <label class="fb-form-label">Options</label>
                                <div id="optionsList" class="fb-options-list-editor"></div>
                                <button type="button" class="fb-btn fb-btn-ghost fb-btn-sm fb-btn-full" onclick="addOption()" style="margin-top:8px;">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                    Add Option
                                </button>
                            </div>

                            <div class="fb-form-group">
                                <label class="fb-form-label" for="optionClass">CSS Class</label>
                                <input type="text" id="optionClass" class="fb-form-input" placeholder="e.g. my-custom-class">
                            </div>

                            <div class="fb-form-group fb-toggle-group" id="requiredGroup">
                                <label class="fb-form-label" for="optionRequired">Required field</label>
                                <label class="fb-toggle" for="optionRequired">
                                    <input type="checkbox" id="optionRequired" role="switch">
                                    <span class="fb-toggle-slider"></span>
                                </label>
                            </div>

                            <button type="button" class="fb-btn fb-btn-danger fb-btn-full" style="margin-top:8px;" onclick="requestDeleteField(selectedId)">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
                                Remove Element
                            </button>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    </div>

    {{-- Settings Tab Content --}}
    <div id="settingsTab" class="fb-tab-content" style="display:none;">
        <div class="fb-settings-placeholder">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
            <p>Settings panel — coming soon</p>
        </div>
    </div>

    {{-- Footer --}}
    <div class="fb-footer">
        <button class="fb-btn fb-btn-outline" id="cancelBtn" onclick="cancelForm()">Cancel</button>
        <div class="fb-footer-right">
            <button class="fb-btn fb-btn-ghost" onclick="togglePreview()">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Preview Form
            </button>
            <button class="fb-btn fb-btn-primary" id="nextBtn" onclick="showJson()">
                Next
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
        </div>
    </div>

</div>


@endsection
