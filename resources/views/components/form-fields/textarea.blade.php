@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <textarea class="fb-input {{ $field['cssClass'] ?? '' }}" placeholder="{{ $field['placeholder'] ?? '' }}" rows="3" disabled></textarea>
</div>
