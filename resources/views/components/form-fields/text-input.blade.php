@props([
    'field' => [],
])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <input
        type="text"
        class="fb-input {{ $field['cssClass'] ?? '' }}"
        placeholder="{{ $field['placeholder'] ?? '' }}"
        @if(!empty($field['defaultValue'])) value="{{ $field['defaultValue'] }}" @endif
        disabled
    >
</div>
