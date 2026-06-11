@props(['field' => []])
<div class="field-preview">
    @if(!empty($field['label']))
        <label class="fb-label">{{ $field['label'] }}@if(!empty($field['required']))<span class="required-star">*</span>@endif</label>
    @endif
    <div class="fb-options-list {{ $field['cssClass'] ?? '' }}">
        @foreach($field['options'] ?? ['Option 1', 'Option 2'] as $option)
            <label class="fb-option-item">
                <input type="checkbox" disabled> {{ $option }}
            </label>
        @endforeach
    </div>
</div>
