@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <select class="fb-input {{ $field['cssClass'] ?? '' }}" disabled>
        <option value="">Select State...</option>
        <option>Alabama</option><option>Alaska</option><option>Arizona</option>
        <option>California</option><option>Colorado</option><option>Florida</option>
        <option>Georgia</option><option>Illinois</option><option>New York</option>
        <option>Texas</option><option>Washington</option>
    </select>
</div>
