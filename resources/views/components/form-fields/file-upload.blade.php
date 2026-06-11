@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <div class="fb-file-upload {{ $field['cssClass'] ?? '' }}">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        <span>Click to upload or drag &amp; drop</span>
    </div>
</div>
