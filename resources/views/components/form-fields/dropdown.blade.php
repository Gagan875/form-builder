@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <select class="fb-input {{ $field['cssClass'] ?? '' }}" disabled>
        <option value="">{{ $field['placeholder'] ?? 'Select an option...' }}</option>
        @foreach($field['options'] ?? [] as $option)
            <option>{{ $option }}</option>
        @endforeach
    </select>
</div>
