@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <input type="tel" class="fb-input {{ $field['cssClass'] ?? '' }}" placeholder="{{ $field['placeholder'] ?? '+1 (000) 000-0000' }}" disabled>
</div>
