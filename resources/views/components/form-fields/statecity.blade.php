@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <div class="fb-row">
        <select class="fb-input {{ $field['cssClass'] ?? '' }}" disabled>
            <option value="">Select State...</option>
            <option>California</option><option>New York</option><option>Texas</option>
        </select>
        <input type="text" class="fb-input" placeholder="Enter city..." disabled>
    </div>
</div>
