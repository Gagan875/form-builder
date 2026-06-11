@props(['field' => []])
<div class="field-preview fb-structural">
    <p class="fb-description-text {{ $field['cssClass'] ?? '' }}">{{ $field['defaultValue'] ?? 'Enter description text here...' }}</p>
</div>
